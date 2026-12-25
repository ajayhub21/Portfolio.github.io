import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  Euler,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
export const C = {
  sand: '#e6d3a8',
  wetSand: '#cdb488',
  grass: '#7da659',
  grassDark: '#5c8a4c',
  leaf: '#3f7f45',
  leafLight: '#6aa04f',
  pine: '#356347',
  pineLight: '#47795a',
  rock: '#8b9097',
  rockDark: '#6b7179',
  snow: '#f4f7fa',
  wood: '#a0754d',
  woodLight: '#b98f62',
  woodDark: '#6f4e35',
  trunk: '#8b7156',
  white: '#f3f0e8',
  coral: '#c95f50',
  teal: '#23808e',
  tealLight: '#62b5b4',
  navy: '#27415f',
  road: '#565e68',
  lamp: '#ffe3a1',
  screen: '#bff3ec',
}

/** How each material looks close up: change in tone, bumpiness, and how fine the grain is. */
const surfaces: Record<string, [number, number, number]> = {
  [C.sand]: [0.22, 0.12, 0.3],
  [C.wetSand]: [0.22, 0.12, 0.3],
  [C.grass]: [0.6, 0.3, 0.2],
  [C.grassDark]: [0.6, 0.3, 0.2],
  [C.leaf]: [0.45, 0.12, 0.4],
  [C.leafLight]: [0.45, 0.12, 0.4],
  [C.pine]: [0.6, 0.35, 0.5],
  [C.pineLight]: [0.6, 0.35, 0.5],
  [C.rock]: [0.6, 0.6, 0.13],
  [C.rockDark]: [0.6, 0.6, 0.13],
  [C.snow]: [0.1, 0.2, 0.15],
  [C.wood]: [0.5, 0.2, 0.45],
  [C.woodLight]: [0.5, 0.2, 0.45],
  [C.woodDark]: [0.5, 0.2, 0.45],
  [C.trunk]: [0.6, 0.35, 0.5],
  [C.road]: [0.3, 0.1, 0.4],
}
const painted: [number, number, number] = [0.1, 0.04, 0.22]

const grain: { value: DataTexture | null } = { value: null }
/** Give the shared material its texture; must happen before the first picture is drawn. */
export const setGrain = (texture: DataTexture) => void (grain.value = texture)

/** Everything solid shares one material, everything lit from within (windows, lamps) another. */
export const solid = new MeshLambertMaterial({ vertexColors: true })
export const glowing = new MeshBasicMaterial({ vertexColors: true })

solid.onBeforeCompile = (shader) => {
  shader.uniforms.grain = grain
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 surface;\nvarying vec3 vSurface;\nvarying vec3 vAt;\nvarying vec3 vFace;\nvarying float vUp;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = surface;\nvAt = position;\nvFace = normal;\nvUp = (modelMatrix * vec4(position, 1.0)).y;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform sampler2D grain;\nvarying vec3 vSurface;\nvarying vec3 vAt;\nvarying vec3 vFace;\nvarying float vUp;')
    .replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      // The same grain from three sides, so it never stretches down a steep face.
      vec3 sides = pow(abs(normalize(vFace)), vec3(4.0));
      sides /= sides.x + sides.y + sides.z;
      vec3 spot = vAt * vSurface.z;
      vec4 grit = texture2D(grain, spot.zy) * sides.x + texture2D(grain, spot.xz) * sides.y + texture2D(grain, spot.xy) * sides.z;
      diffuseColor.rgb *= 1.0 + ((grit.a - 0.5) * 1.1 + (grit.b - 0.5) * 0.9) * vSurface.x;
      // Damp where the sea reaches.
      diffuseColor.rgb *= 1.0 - 0.34 * smoothstep(0.62, 0.2, vUp);`,
    )
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (grit.rga - 0.5) * 2.0 * vSurface.y);')
}

type Vec = [number, number, number]

const read = new Map<string, Color>()
/** Reads a colour name once; islands ask for the same few thousands of times. Not to be changed: clone it first. */
export const shade = (name: string): Readonly<Color> => {
  let color = read.get(name)
  if (!color) read.set(name, (color = new Color(name)))
  return color
}

export interface Placement {
  at?: Vec
  turn?: Vec
  scale?: number | Vec
}

export const random = (seed: number) => {
  let state = seed * 16807 + 11
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

/** Large boxes get slightly rounded edges, which catch the light the way real ones do. */
export const box = (w: number, h: number, d: number): BufferGeometry => {
  const thin = Math.min(w, h, d)
  return thin < 0.28 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(0.09, thin * 0.14))
}
export const drum = (top: number, bottom: number, h: number, sides = 14) => new CylinderGeometry(top, bottom, h, sides)
export const ball = (r: number, detail = 2): BufferGeometry => new SphereGeometry(r, 8 + detail * 4, 5 + detail * 3)
export const dome = (r: number) => new SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)
/** Joining points is slow, so shapes used again and again are joined once and then copied. */
const joined = new Map<string, BufferGeometry>()
export const reuse = (name: string, make: () => BufferGeometry): BufferGeometry => {
  let shape = joined.get(name)
  if (!shape) joined.set(name, (shape = make()))
  return shape.clone()
}

const weld = (shape: BufferGeometry) => {
  shape.deleteAttribute('uv')
  shape.deleteAttribute('normal')
  return mergeVertices(shape, 1e-3)
}

/** A rounded lump whose faces are all about the same size: the start of a boulder. */
export const boulder = (r: number) => reuse('boulder', () => weld(new IcosahedronGeometry(1, 3))).scale(r, r, r)

/** A thin sheet, such as a sail or a leaf, seen from both sides. */
export function sheet(points: number[]): BufferGeometry {
  const front = new BufferGeometry()
  front.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  const smooth = mergeVertices(front, 1e-3)
  smooth.computeVertexNormals()
  const back = smooth.clone()
  const index = back.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    const first = index.getX(i)
    index.setX(i, index.getX(i + 2))
    index.setX(i + 2, first)
  }
  const normal = back.getAttribute('normal')
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i))
  return mergeGeometries([smooth, back])
}

/** A surface over a grid of points, optionally coloured point by point. */
export function skin(columns: number, rows: number, point: (u: number, v: number) => Vec, paint?: (u: number, v: number, at: Vec) => Color): BufferGeometry {
  const position = new Float32Array((columns + 1) * (rows + 1) * 3)
  const color = paint && new Float32Array(position.length)
  const index: number[] = []
  for (let j = 0, i = 0; j <= rows; j++)
    for (let c = 0; c <= columns; c++, i += 3) {
      const at = point(c / columns, j / rows)
      position.set(at, i)
      if (color) {
        const { r, g, b } = paint(c / columns, j / rows, at)
        color[i] = r
        color[i + 1] = g
        color[i + 2] = b
      }
      if (c === columns || j === rows) continue
      const a = i / 3
      index.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2)
    }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(position, 3))
  if (color) shape.setAttribute('color', new BufferAttribute(color, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

/**
 * Builds a model out of simple shapes, merged into a single mesh so a whole island costs one draw
 * call. A shape that brings its own colours keeps them; `color` then only decides its material.
 */
export class Kit {
  private readonly parts = { solid: [] as BufferGeometry[], glowing: [] as BufferGeometry[] }

  add(part: BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: Placement = {}, glow = false): this {
    if (!part.getAttribute('normal')) part.computeVertexNormals()
    // Shared points are drawn once; shapes without an index get a plain one so everything can merge.
    if (!part.index) part.setIndex(Array.from({ length: part.getAttribute('position').count }, (_, i) => i))
    const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
    part.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), size))
    part.deleteAttribute('uv')
    const count = part.getAttribute('position').count
    const fill = (values: ArrayLike<number>) => {
      const filled = new Float32Array(count * 3)
      filled.set(values)
      for (let done = 3; done < filled.length; done *= 2) filled.copyWithin(done, 0, done)
      return new BufferAttribute(filled, 3)
    }
    if (!part.getAttribute('color')) part.setAttribute('color', fill(shade(color).toArray()))
    if (glow) part.deleteAttribute('normal')
    else part.setAttribute('surface', fill(surfaces[color] ?? painted))
    this.parts[glow ? 'glowing' : 'solid'].push(part)
    return this
  }

  /** Something that shines at night: a window, a lamp, a screen. */
  light(shape: BufferGeometry, color: string, place?: Placement): this {
    return this.add(shape, color, place, true)
  }

  build(): Group {
    const group = new Group()
    for (const [kind, material] of [
      ['solid', solid],
      ['glowing', glowing],
    ] as const) {
      const parts = this.parts[kind]
      if (parts.length === 0) continue
      const mesh = new Mesh(mergeGeometries(parts), material)
      mesh.castShadow = kind === 'solid'
      mesh.receiveShadow = kind === 'solid'
      group.add(mesh)
      parts.forEach((part) => part.dispose())
    }
    return group
  }
}

/** An uneven outline: how far a coast or rock bulges in this direction, about -1 to 1. */
export const bulge = (angle: number, seed: number, y = 0) =>
  Math.sin(angle * 3 + seed) * 0.5 + Math.sin(angle * 5 + seed * 2.3 + y) * 0.3 + Math.sin(angle * 9 + seed * 4.1 + y * 2) * 0.2

/** Push the points of a boulder in and out so no two look the same. */
export function rough(shape: BufferGeometry, amount: number, seed: number, vertical = 0.4): BufferGeometry {
  const position = shape.getAttribute('position')
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const wave = bulge(Math.atan2(point.z, point.x), seed, point.y)
    const radius = Math.hypot(point.x, point.z)
    if (radius > 0.01) {
      const stretch = 1 + (wave * amount) / radius
      position.setXYZ(i, point.x * stretch, point.y + wave * amount * vertical * Math.min(1, radius / 4), point.z * stretch)
    }
  }
  shape.computeVertexNormals()
  return shape
}
