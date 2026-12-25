import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4, type CatmullRomCurve3, BufferAttribute, BufferGeometry } from 'three'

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
  uniform vec3 haze;
  uniform vec2 hazeRange;
  float hazeAt(float distance) { return smoothstep(hazeRange.x, hazeRange.y, distance); }
`

export interface SharedUniforms {
  time: { value: number }
  haze: { value: Color }
  hazeRange: { value: Vector2 }
  night: { value: number }
}

export function createWater(shared: SharedUniforms, shores: Vector3[], drops: Vector4[]) {
  const uniforms = {
    ...shared,
    deep: { value: new Color() },
    shallow: { value: new Color() },
    glint: { value: new Color() },
    light: { value: new Vector3(0, 1, 0) },
    boat: { value: new Vector4() },
    shores: { value: shores },
    drops: { value: drops },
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
      uniform float time;
      uniform float night;
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec3 glint;
      uniform vec3 light;
      uniform vec4 boat; // x, z and heading
      uniform vec3 shores[${shores.length}]; // x, z and radius of every island
      uniform vec4 drops[${drops.length}]; // x, z, time and strength of every stone that landed
      varying vec3 place;
      ${hazeGLSL}

      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // Height of the small ripples on top of the swell.
      float ripples(vec2 p) {
        return noise(p * vec2(0.42, 0.75) + vec2(time * 0.3, time * 0.25)) + 0.55 * noise(p * vec2(1.1, 1.9) - vec2(time * 0.35, -time * 0.5));
      }

      void main() {
        vec2 p = place.xz;
        vec3 toEye = cameraPosition - place;
        float far = length(toEye);
        vec3 eye = toEye / far;
        float near = 1.0 - smoothstep(30.0, 170.0, far);

        float here = ripples(p);
        vec2 slope = vec2(here - ripples(p + vec2(0.35, 0.0)), here - ripples(p + vec2(0.0, 0.35))) * 0.9 * near;

        // Rings spreading from thrown stones: they tilt the water, and their crests catch the light.
        float rings = 0.0;
        for (int i = 0; i < ${drops.length}; i++) {
          float age = time - drops[i].z;
          if (drops[i].w <= 0.0 || age < 0.0 || age > 5.0) continue;
          vec2 off = p - drops[i].xy;
          float r = length(off);
          float front = 0.5 + age * 3.4;
          float reach = smoothstep(front + 0.5, front - 0.3, r) * smoothstep(front - 7.0, front - 1.0, r);
          float strength = drops[i].w * exp(-age * 0.6) * reach;
          float wave = cos((r - front) * 3.6);
          slope += off / max(r, 0.1) * sin((r - front) * 3.6) * strength * 0.55;
          rings += smoothstep(0.62, 0.95, wave) * strength;
          // A burst of white where it went in.
          rings += drops[i].w * smoothstep(1.3, 0.2, r) * smoothstep(0.7, 0.0, age);
        }
        vec3 normal = normalize(vec3(slope.x, 1.0, slope.y));

        // Water gets lighter towards a shore, with two lines of foam washing in and out.
        float shore = 1e4;
        for (int i = 0; i < ${shores.length}; i++) shore = min(shore, distance(p, shores[i].xy) - shores[i].z);
        float edge = shore + (noise(p * 0.35) - 0.5) * 2.4;
        vec3 color = mix(shallow, deep, smoothstep(0.0, 11.0, edge));
        // Broad flat bands, like brush strokes, keep the open sea from looking empty.
        color = mix(color, shallow, 0.13 * smoothstep(0.86, 0.94, here) * near);

        float fresnel = pow(1.0 - max(dot(eye, normal), 0.0), 3.0);
        color = mix(color, haze, fresnel * 0.62);

        float wash = sin(time * 0.7) * 0.5;
        float foam = smoothstep(0.55, 0.0, abs(edge - 0.9 - wash)) + 0.5 * smoothstep(0.3, 0.0, abs(edge - 3.2 + wash));
        foam *= 0.55 + 0.45 * noise(p * 1.6 + time * 0.2);

        // The boat's bow wave and wake.
        vec2 rel = p - boat.xy;
        vec2 ahead = vec2(cos(boat.z), sin(boat.z));
        float along = dot(rel, ahead);
        float across = abs(dot(rel, vec2(-ahead.y, ahead.x)));
        float behind = max(-along, 0.0);
        float wake = smoothstep(0.5, 0.0, abs(across - 0.7 - behind * 0.2)) * smoothstep(17.0, 1.0, behind) * step(-1.8, -along);
        foam += wake * (0.5 + 0.5 * noise(p * 2.2)) + rings;
        color = mix(color, mix(vec3(1.0), vec3(0.62, 0.8, 1.0), night), clamp(foam, 0.0, 1.0) * mix(0.8, 0.42, night));

        // Sun or moon glitter.
        vec3 halfway = normalize(eye + light);
        float facing = max(dot(normal, halfway), 0.0);
        // Crisp flakes of light close by, melting into a soft path further out.
        float flakes = smoothstep(0.5, 0.62, pow(facing, 160.0));
        float shine = mix(pow(facing, 90.0) * 0.6, flakes, near) + pow(facing, 24.0) * 0.12;
        color += glint * shine;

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
  return { mesh, uniforms }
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
        float alpha = edge * mix(dashes * 0.95, 0.75, past) * (1.0 - hazeAt(far));
        gl_FragColor = vec4(mix(ahead, done, past), alpha);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new Mesh(shape, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return { mesh, uniforms }
}
