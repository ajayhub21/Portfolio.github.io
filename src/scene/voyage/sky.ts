import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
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

export function createSky(shared: SharedUniforms) {
  const uniforms = {
    ...shared,
    top: { value: new Color() },
    sun: { value: new Color() },
    toSun: { value: new Vector3() },
  }
  const mesh = new Mesh(
    new SphereGeometry(800, 32, 20),
    new ShaderMaterial({
      uniforms,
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
        uniform vec3 top;
        uniform vec3 haze;
        uniform vec3 sun;
        uniform vec3 toSun;
        uniform float night;
        uniform float time;
        varying vec3 way;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 97.7))) * 43758.5); }
        void main() {
          vec3 d = normalize(way);
          vec3 color = mix(haze, top, pow(clamp(d.y * 1.55, 0.0, 1.0), 0.62));
          float facing = max(dot(d, toSun), 0.0);
          float disc = smoothstep(0.99825, 0.9986, facing);
          float halo = pow(facing, 240.0) * 0.35 + pow(facing, 24.0) * 0.16;
          // The glow dies out towards the horizon, where the sea's haze has to meet the same colour.
          halo *= smoothstep(0.0, 0.16, d.y);
          color = mix(color, sun, clamp(halo * mix(1.0, 0.7, night), 0.0, 1.0));
          // The moon has a few soft grey seas.
          float seas = 0.10 * smoothstep(0.5, 0.9, sin(d.x * 160.0) * sin(d.y * 190.0 + 1.0)) * night;
          color = mix(color, sun * (1.0 - seas), disc);
          // Stars, twinkling slowly.
          vec3 cell = floor(d * 190.0);
          float star = step(0.9968, hash(cell)) * smoothstep(0.04, 0.35, d.y) * night;
          float dot_ = smoothstep(0.42, 0.1, length(fract(d * 190.0) - 0.5));
          color += star * dot_ * (0.55 + 0.45 * sin(time * 1.3 + hash(cell + 3.0) * 40.0)) * (1.0 - disc);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return { mesh, uniforms }
}
