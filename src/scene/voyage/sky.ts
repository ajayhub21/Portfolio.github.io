import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import type { SharedUniforms } from './water'

/** Colours of one moment: morning, noon or evening, by day or by night. */
export interface Hour {
  top: string
  horizon: string
  deep: string
  shallow: string
  sun: string
  sunlight: string
  bounce: string
  ground: string
}

/** The light changes along the way: the voyage starts in the morning and ends towards evening. */
export const daylight: Hour[] = [
  { top: '#4fa3dc', horizon: '#dff0f4', deep: '#1f86ad', shallow: '#7fdcd2', sun: '#fff6d8', sunlight: '#fff1d6', bounce: '#cfe9f7', ground: '#8fb7a6' },
  { top: '#3a95dd', horizon: '#d3eefa', deep: '#1879ab', shallow: '#74dcd8', sun: '#fffbe8', sunlight: '#fff8e8', bounce: '#d6eefc', ground: '#8fb7a6' },
  { top: '#6d93cf', horizon: '#fbdcd0', deep: '#2f7ba6', shallow: '#93d8d4', sun: '#fff0d0', sunlight: '#ffdcc0', bounce: '#dcd9f2', ground: '#a69a9c' },
]
export const moonlight: Hour[] = [
  { top: '#040a1c', horizon: '#1b3f68', deep: '#07223d', shallow: '#17667a', sun: '#e8f0ff', sunlight: '#9dbdf2', bounce: '#37598c', ground: '#0c2036' },
  { top: '#030716', horizon: '#15345c', deep: '#051b34', shallow: '#155d75', sun: '#eef3ff', sunlight: '#9dbdf2', bounce: '#33548a', ground: '#0c2036' },
  { top: '#0a0f2c', horizon: '#453f78', deep: '#101f45', shallow: '#2a5f86', sun: '#f1eeff', sunlight: '#b0b4f0', bounce: '#4a4a8c', ground: '#17193c' },
]

/** The sky in any direction. The dome is painted with it, and the water mirrors it. */
export const skyGLSL = /* glsl */ `
  uniform vec3 top;
  uniform vec3 haze;
  uniform vec3 sun;
  uniform vec3 toSun;
  uniform float night;
  uniform float time;
  uniform sampler2D grain;

  // Fair-weather clouds on a high flat layer; x is how much cloud, y how brightly it is lit.
  vec2 cloudsAt(vec3 d) {
    vec2 uv = d.xz / (d.y + 0.2) * vec2(0.23, 0.3) + time * vec2(0.0006, 0.0003);
    float shape = texture2D(grain, uv).b * 0.72 + texture2D(grain, uv * 3.7 + 0.31).b * 0.28;
    float towards = texture2D(grain, uv + toSun.xz * 0.02).b * 0.72 + texture2D(grain, uv * 3.7 + 0.31 + toSun.xz * 0.03).b * 0.28;
    float cover = smoothstep(0.5, 0.66, shape) * smoothstep(0.015, 0.09, d.y);
    return vec2(cover, clamp(0.72 + (shape - towards) * 4.0 - max(shape - 0.62, 0.0) * 1.1, 0.0, 1.0));
  }

  vec3 skyAt(vec3 d, vec2 cloud) {
    vec3 color = mix(haze, top, pow(clamp(d.y * 2.1, 0.0, 1.0), 0.72));
    float facing = max(dot(d, toSun), 0.0);
    // The glow dies out towards the horizon, where the sea's haze has to meet the same colour.
    float halo = (pow(facing, 240.0) * 0.4 + pow(facing, 20.0) * 0.2) * smoothstep(0.0, 0.16, d.y);
    color = mix(color, sun, halo * mix(1.0, 0.7, night));
    vec3 lit = mix(mix(top, haze, 0.75) * 0.9, vec3(1.0, 0.99, 0.97) + sun * 0.06, cloud.y);
    lit = mix(lit, mix(top, haze, 0.9) * (0.7 + 0.8 * cloud.y), night);
    return mix(color, lit, cloud.x * mix(0.94, 0.6, night));
  }
`

export function createSky(shared: SharedUniforms) {
  const mesh = new Mesh(
    new SphereGeometry(800, 32, 20),
    new ShaderMaterial({
      uniforms: { ...shared },
      side: BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 way;
        void main() {
          way = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 way;
        ${skyGLSL}
        float hash(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 97.7))) * 43758.5); }
        void main() {
          vec3 d = normalize(way);
          vec2 cloud = cloudsAt(d);
          vec3 color = skyAt(d, cloud);
          float clear = 1.0 - cloud.x;
          // The moon has a few soft grey seas.
          float disc = smoothstep(0.99825, 0.9986, dot(d, toSun)) * (0.35 + 0.65 * clear);
          float seas = 0.22 * texture2D(grain, d.xy * 3.0).b * night;
          color = mix(color, sun * (1.0 - seas), disc);
          // Stars, twinkling slowly.
          vec3 cell = floor(d * 190.0);
          float star = step(0.9968, hash(cell)) * smoothstep(0.04, 0.35, d.y) * night * clear;
          float point = smoothstep(0.42, 0.1, length(fract(d * 190.0) - 0.5));
          color += star * point * (0.55 + 0.45 * sin(time * 1.3 + hash(cell + 3.0) * 40.0)) * (1.0 - disc);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  // Last of the solid things, so it only costs work where nothing else covers it.
  mesh.renderOrder = 2
  return mesh
}
