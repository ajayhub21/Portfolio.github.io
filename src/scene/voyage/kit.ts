import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Everything solid shares one material, everything lit from within (windows, lamps) another. */
export const solid = new MeshLambertMaterial({ vertexColors: true })
export const glowing = new MeshBasicMaterial({ vertexColors: true })

type Vec = [number, number, number]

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

export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d)
export const drum = (top: number, bottom: number, h: number, sides = 10) => new CylinderGeometry(top, bottom, h, sides)
export const cone = (r: number, h: number, sides = 8) => new ConeGeometry(r, h, sides)
export const ball = (r: number, detail = 1) => new IcosahedronGeometry(r, detail)
export const dome = (r: number) => new SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)

/**
 * Builds a model out of simple shapes, merged into a single mesh so a whole island costs one draw
 * call. Faces are flat shaded, with a slight variation in tone so large surfaces look hand cut.
 */
export class Kit {
  private readonly parts = { solid: [] as BufferGeometry[], glowing: [] as BufferGeometry[] }
  private readonly rand = random(7)

  add(shape: BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: Placement = {}, glow = false): this {
    const flat = shape.index ? shape.toNonIndexed() : shape
    const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
    flat.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), size))
    flat.computeVertexNormals()
    flat.deleteAttribute('uv')
    const count = flat.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    const base = new Color(color)
    for (let i = 0; i < count; i += 3) {
      const tone = glow ? 1 : 0.95 + this.rand() * 0.1
      for (let v = i; v < i + 3; v++) colors.set([base.r * tone, base.g * tone, base.b * tone], v * 3)
    }
    flat.setAttribute('color', new BufferAttribute(colors, 3))
    this.parts[glow ? 'glowing' : 'solid'].push(flat)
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

/** Push the points of a shape in and out so it looks like rock or sand rather than a lathe turning. */
export function rough<T extends BufferGeometry>(shape: T, amount: number, seed: number, vertical = 0.4): T {
  const position = shape.getAttribute('position')
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    // The same place always moves the same way, so neighbouring faces stay joined.
    const angle = Math.atan2(point.z, point.x)
    const wave =
      Math.sin(angle * 3 + seed) * 0.5 +
      Math.sin(angle * 5 + seed * 2.3 + point.y) * 0.3 +
      Math.sin(angle * 9 + seed * 4.1 + point.y * 2) * 0.2
    const radius = Math.hypot(point.x, point.z)
    if (radius > 0.01) {
      const stretch = 1 + (wave * amount) / radius
      position.setXYZ(i, point.x * stretch, point.y + wave * amount * vertical * Math.min(1, radius / 4), point.z * stretch)
    }
  }
  return shape
}
