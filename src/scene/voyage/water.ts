import { skyGLSL } from './sky'
import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4, type CatmullRomCurve3, type DataTexture, BufferAttribute, BufferGeometry } from 'three'

/** The same swell in the shader and in code, so the boat and balloons ride the waves you see. */
export const swell = (x: number, z: number, t: number) =>
  0.24 * Math.sin(x * 0.21 + t * 0.9) + 0.18 * Math.sin(z * 0.28 - t * 1.1 + x * 0.08) + 0.09 * Math.sin((x + z) * 0.52 + t * 1.6)

const swellGLSL = /* glsl */ `
  float swell(vec2 p, float t) {
    return 0.24 * sin(p.x * 0.21 + t * 0.9) + 0.18 * sin(p.y * 0.28 - t * 1.1 + p.x * 0.08)
      + 0.09 * sin((p.x + p.y) * 0.52 + t * 1.6);
  }
`

/** Fades distant things into the sky at the horizon. Shared by water and route. */
const hazeGLSL = /* glsl */ `
  uniform vec2 hazeRange;
  float hazeAt(float distance) { return smoothstep(hazeRange.x, hazeRange.y, distance); }
`

export interface SharedUniforms {
  time: { value: number }
  haze: { value: Color }
  hazeRange: { value: Vector2 }
  night: { value: number }
  /** Ripples, cloudy noise and fine grain; see grain.ts. */
  grain: { value: DataTexture }
  /** Colour of the sky overhead, of the sun or moon, and where that stands. */
  top: { value: Color }
  sun: { value: Color }
  toSun: { value: Vector3 }
}

/** Only the islands close to the view need a shore; the rest are lost in the haze. */
const NEAR_SHORES = 5

export function createWater(shared: SharedUniforms, shores: Vector3[], drops: Vector4[]) {
  const uniforms = {
    ...shared,
    deep: { value: new Color() },
    shallow: { value: new Color() },
    boat: { value: new Vector4() },
    shores: { value: shores.slice(0, NEAR_SHORES) },
    drops: { value: drops },
    rippling: { value: false },
  }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float time;
      varying vec3 place;
      ${swellGLSL}
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        float calm = 1.0 - smoothstep(120.0, 260.0, distance(world.xyz, cameraPosition));
        world.y += swell(world.xz, time) * calm;
        place = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec4 boat; // x, z and heading
      uniform vec3 shores[${NEAR_SHORES}]; // x, z and radius of the nearest islands
      uniform bool rippling; // whether any stone landed lately
      uniform vec4 drops[${drops.length}]; // x, z, time and strength of every stone that landed
      varying vec3 place;
      ${skyGLSL}
      ${hazeGLSL}

      vec2 ripples(vec2 uv) { return texture2D(grain, uv).rg * 2.0 - 1.0; }

      void main() {
        vec2 p = place.xz;
        vec3 toEye = cameraPosition - place;
        float far = length(toEye);
        vec3 eye = toEye / far;

        // Three sizes of ripples crossing each other, on top of the slope of the swell itself.
        vec2 slope = ripples(p * 0.021 + time * vec2(0.002, 0.008)) * 0.15
          + ripples(mat2(0.94, 0.34, -0.34, 0.94) * p * 0.057 + time * vec2(-0.005, 0.017)) * 0.2
          + ripples(mat2(0.9, -0.44, 0.44, 0.9) * p * 0.15 + time * vec2(0.009, 0.037)) * 0.17;
        float calm = 1.0 - smoothstep(60.0, 240.0, far);
        slope *= 0.45 + 0.55 * calm;
        slope -= calm * vec2(
          0.05 * cos(p.x * 0.21 + time * 0.9) + 0.0144 * cos(p.y * 0.28 - time * 1.1 + p.x * 0.08) + 0.047 * cos((p.x + p.y) * 0.52 + time * 1.6),
          0.05 * cos(p.y * 0.28 - time * 1.1 + p.x * 0.08) + 0.047 * cos((p.x + p.y) * 0.52 + time * 1.6));

        // Rings spreading from thrown stones: they tilt the water, and their crests catch the light.
        float rings = 0.0;
        if (rippling) for (int i = 0; i < ${drops.length}; i++) {
          float age = time - drops[i].z;
          if (drops[i].w <= 0.0 || age < 0.0 || age > 5.0) continue;
          vec2 off = p - drops[i].xy;
          float r = length(off);
          float front = 0.5 + age * 3.4;
          float reach = smoothstep(front + 0.5, front - 0.3, r) * smoothstep(front - 7.0, front - 1.0, r);
          float strength = drops[i].w * exp(-age * 0.6) * reach;
          float wave = cos((r - front) * 3.6);
          slope += off / max(r, 0.1) * sin((r - front) * 3.6) * strength * 0.5;
          rings += smoothstep(0.7, 1.0, wave) * strength * 0.7;
          // A burst of white where it went in.
          rings += drops[i].w * smoothstep(1.3, 0.2, r) * smoothstep(0.7, 0.0, age);
        }
        vec3 normal = normalize(vec3(slope.x, 1.0, slope.y));

        vec4 broad = texture2D(grain, p * 0.016 + time * 0.001);

        // Looking into the water: sand through the shallows, then turquoise, then the deep.
        float shore = 1e4;
        for (int i = 0; i < ${NEAR_SHORES}; i++) shore = min(shore, distance(p, shores[i].xy) - shores[i].z);
        float depth = shore + (broad.b - 0.5) * 3.0;
        vec3 body = mix(shallow, deep * 0.8, smoothstep(0.5, 12.5, depth));
        body = mix(vec3(0.74, 0.64, 0.45) * mix(vec3(1.0), vec3(0.12, 0.2, 0.32), night), body, smoothstep(-1.6, 2.6, depth) * 0.75 + 0.25);
        // Light dancing on the sea floor.
        if (depth < 8.0) {
          float dance = 1.0 - abs(textureLod(grain, p * 0.11 + slope * 0.3 + time * 0.012, 0.0).b + textureLod(grain, p * 0.13 - time * 0.014, 0.0).b - 1.0);
          body += shallow * pow(dance, 14.0) * 0.32 * smoothstep(8.0, 0.5, depth) * (1.0 - 0.75 * night);
        }
        // Darker and lighter patches, and light shining through the sides of the waves.
        body *= 0.88 + 0.24 * broad.b;
        body += shallow * max(dot(slope, eye.xz), 0.0) * 0.55 * calm;

        // The sky mirrored in every wave; more of it the flatter you look.
        vec3 mirror = reflect(-eye, normal);
        mirror.y = abs(mirror.y);
        float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(eye, normal), 0.0), 5.0);
        // Clouds in the mirror are broken up by the waves, so their broad shape is enough.
        vec3 up = normalize(mirror + vec3(0.0, 0.04, 0.0));
        vec2 cloud = vec2(smoothstep(0.46, 0.7, texture2D(grain, up.xz / (up.y + 0.2) * vec2(0.23, 0.3)).b) * 0.8, 0.75);
        vec3 color = mix(body, skyAt(up, cloud), min(fresnel, 0.82));

        // The sun or moon mirrored: sharp sparks close by, a soft path far away.
        float facing = max(dot(mirror, toSun), 0.0);
        color += sun * (pow(facing, 420.0) * 2.2 * calm + pow(facing, 60.0) * 0.28 + pow(facing, 12.0) * 0.05) * mix(1.0, 0.75, night);

        // Foam: where waves run up the beach, and behind the boat. The noise tears it into lace.
        float wash = sin(time * 0.7 + broad.b * 5.0) * 0.6;
        float foam = smoothstep(1.7, 0.0, abs(depth - 0.4 - wash)) * 0.85 + smoothstep(1.5, 0.0, abs(depth - 4.2 + wash * 1.5)) * 0.5;
        vec2 rel = p - boat.xy;
        vec2 ahead = vec2(cos(boat.z), sin(boat.z));
        float along = dot(rel, ahead);
        float across = abs(dot(rel, vec2(-ahead.y, ahead.x)));
        float behind = max(-along, 0.0);
        float trail = smoothstep(26.0, 1.0, behind) * step(-2.2, -along);
        foam += smoothstep(0.75, 0.0, abs(across - 0.75 - behind * 0.17)) * trail * 0.8;
        foam += smoothstep(1.1 + behind * 0.05, 0.0, across) * smoothstep(14.0, 2.0, behind) * step(1.5, behind) * 0.6;
        if (foam + rings > 0.01) {
          vec4 lace = textureLod(grain, p * 0.085 + slope * 0.25 + time * vec2(0.004, -0.003), log2(max(far / 55.0, 1.0)));
          float torn = lace.b * 0.55 + lace.a * 0.45;
          foam = smoothstep(0.0, 0.42, foam - torn * 1.05) + rings * (0.6 + 0.6 * lace.a);
          color = mix(color, mix(vec3(0.96, 0.98, 0.98), vec3(0.42, 0.56, 0.72), night), clamp(foam, 0.0, 1.0) * 0.86);
        }

        color = mix(color, haze, hazeAt(far));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  // Fine mesh where the swell can be seen, coarse far away.
  const fine = new PlaneGeometry(520, 520, 150, 150)
  fine.rotateX(-Math.PI / 2)
  const position = fine.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / 260
    const z = position.getZ(i) / 260
    position.setXYZ(i, Math.sign(x) * Math.abs(x) ** 1.8 * 900, 0, Math.sign(z) * Math.abs(z) ** 1.8 * 900)
  }
  const mesh = new Mesh(fine, material)
  mesh.frustumCulled = false
  // After everything solid, so water hidden behind an island is never worked out.
  mesh.renderOrder = 1
  return {
    mesh,
    uniforms,
    /** Before each picture: follow the view. */
    follow(x: number, z: number) {
      mesh.position.set(Math.round(x / 8) * 8, 0, Math.round(z / 8) * 8)
      const away = (shore: Vector3) => Math.hypot(shore.x - x, shore.y - z)
      uniforms.shores.value = [...shores].sort((a, b) => away(a) - away(b)).slice(0, NEAR_SHORES)
      uniforms.rippling.value = drops.some((drop) => drop.w > 0 && shared.time.value - drop.z < 5)
    },
  }
}

/** The route itself: dashes on the water ahead of the boat, a bright line where it has been. */
export function createRouteLine(shared: SharedUniforms, route: CatmullRomCurve3) {
  const samples = 1400
  const length = route.getLength()
  const positions: number[] = []
  const along: number[] = []
  const index: number[] = []
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const point = route.getPoint(t)
    const way = route.getTangent(t)
    for (const side of [-1, 1]) {
      positions.push(point.x - way.z * side * 0.3, 0, point.z + way.x * side * 0.3)
      along.push(t, side)
    }
    if (i < samples) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  shape.setAttribute('along', new BufferAttribute(new Float32Array(along), 2))
  shape.setIndex(index)
  const uniforms = { ...shared, travelled: { value: 0 }, ahead: { value: new Color() }, done: { value: new Color() } }
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: 2,
    vertexShader: /* glsl */ `
      attribute vec2 along;
      uniform float time;
      varying vec2 vAlong;
      varying float far;
      ${swellGLSL}
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        world.y = swell(world.xz, time) + 0.14;
        vAlong = along;
        far = distance(world.xyz, cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float travelled;
      uniform vec3 ahead;
      uniform vec3 done;
      varying vec2 vAlong;
      varying float far;
      ${hazeGLSL}
      void main() {
        float dash = fract(vAlong.x * ${(length / 3.2).toFixed(1)});
        float dashes = smoothstep(0.0, 0.08, dash) * smoothstep(0.62, 0.54, dash);
        float past = step(vAlong.x, travelled);
        float edge = 1.0 - smoothstep(0.6, 1.0, abs(vAlong.y));
        float alpha = edge * mix(dashes * 0.95, 0.06, past) * (1.0 - hazeAt(far));
        gl_FragColor = vec4(mix(ahead, done, past), alpha);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return { mesh, uniforms }
}
