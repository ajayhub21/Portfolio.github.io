import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Euler,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { IslandKind } from '../../data/voyage'
import { C, Kit, ball, boulder, box, bulge, dome, drum, random, reuse, rough, shade, sheet, skin, solid } from './kit'

export interface Moment {
  /** Seconds since the scene started. */
  time: number
  /** 0 by day, 1 by night. */
  night: number
  /** 0 when the boat is far away, 1 when it has arrived. */
  near: number
}

export interface Island {
  group: Group
  update?: (moment: Moment) => void
}

/** Size of each island, the height the camera looks at, and how far back it stands. */
export const framing: Record<IslandKind, { radius: number; focus: number; distance: number }> = {
  home: { radius: 11, focus: 4.5, distance: 47 },
  lighthouse: { radius: 9, focus: 8, distance: 47 },
  airport: { radius: 13, focus: 5, distance: 50 },
  bridges: { radius: 7, focus: 4, distance: 49 },
  form: { radius: 9, focus: 6.6, distance: 45 },
  beacon: { radius: 8.6, focus: 8, distance: 46 },
  containers: { radius: 10, focus: 4.4, distance: 44 },
  laptop: { radius: 9.4, focus: 4.6, distance: 44 },
  balloons: { radius: 9.6, focus: 8.4, distance: 52 },
  summit: { radius: 11.5, focus: 8, distance: 52 },
  beach: { radius: 11.5, focus: 3.8, distance: 45 },
  harbour: { radius: 12.5, focus: 4.6, distance: 48 },
}

const place = (x: number, y: number, z: number): [number, number, number] => [x, y, z]

const mixed = (a: string, b: string, t: number) => shade(a).clone().lerp(shade(b), Math.min(1, Math.max(0, t)))
const step = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Land rising out of the sea in one piece: a beach sloping under the water, then a higher top. */
function land(kit: Kit, radius: number, seed: number, top: string, height: number, plateau: number, [cx, cz] = [0, 0]) {
  const coast = (angle: number) => 1 + bulge(angle, seed) * 0.085
  const rise = (n: number, angle: number) => step(plateau * 1.1, plateau * 0.9, n + bulge(angle, seed + 1.7) * 0.045)
  kit.add(
    skin(
      84,
      34,
      (u, v) => {
        const angle = -u * Math.PI * 2
        const n = v * 1.2
        const r = n * radius * (1 + (coast(angle) - 1) * v)
        const beach = 0.78 - 1.13 * Math.max(0, (n - plateau) / (1.04 - plateau)) ** 1.5
        const up = rise(n, angle)
        const lumps = (Math.sin(angle * 4 + n * 9 + seed) + Math.sin(angle * 7 - n * 14)) * 0.05 * Math.min(1, n * 3)
        return [cx + Math.cos(angle) * r, beach + (height + 0.3 - beach) * up + lumps * (0.4 + up), cz + Math.sin(angle) * r]
      },
      (u, v) => {
        const angle = -u * Math.PI * 2
        const patches = Math.sin(angle * 6 + v * 11 + seed) * 0.5 + Math.sin(angle * 11 - v * 23) * 0.5
        const green = step(0.3, 0.62, rise(v * 1.2, angle) + patches * 0.12)
        const ground = top === C.grass ? mixed(C.grass, C.grassDark, 0.45 + patches * 0.4) : shade(top)
        return mixed(C.wetSand, C.sand, 0.65 + patches * 0.35).lerp(ground, green)
      },
    ),
    top,
  )
}

/** Clumps of long grass, so a meadow doesn't end in a clean line. */
function meadow(kit: Kit, radius: number, height: number, seed: number, count: number) {
  const rand = random(Math.round(seed * 31) + 5)
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2
    const r = radius * Math.sqrt(0.12 + rand() * 0.88)
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r
    const tone = mixed(C.grassDark, C.leafLight, rand())
    for (let blade = 0; blade < 6; blade++) {
      const way = rand() * Math.PI * 2
      const tall = 0.28 + rand() * 0.34
      const [dx, dz] = [Math.cos(way), Math.sin(way)]
      const [bx, bz] = [x + dx * 0.1, z + dz * 0.1]
      position.push(bx - dz * 0.045, height - 0.1, bz + dx * 0.045, bx + dz * 0.045, height - 0.1, bz - dx * 0.045, bx + dx * tall * 0.45, height + tall, bz + dz * tall * 0.45)
      // Lit like the ground they grow from.
      for (let v = 0; v < 3; v++) {
        normal.push(0, 1, 0)
        const shade = v === 2 ? 1.18 : 0.78
        color.push(tone.r * shade, tone.g * shade, tone.b * shade)
      }
    }
  }
  const both = new Float32Array(position.length * 2)
  both.set(position)
  for (let i = 0; i < position.length; i += 9) {
    both.set(position.slice(i, i + 3), position.length + i)
    both.set(position.slice(i + 6, i + 9), position.length + i + 3)
    both.set(position.slice(i + 3, i + 6), position.length + i + 6)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(both, 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array([...normal, ...normal]), 3))
  shape.setAttribute('color', new BufferAttribute(new Float32Array([...color, ...color]), 3))
  kit.add(shape, C.leaf)
}

/** Beach, boulders and a grassy (or rocky) top. */
function ground(kit: Kit, radius: number, seed: number, { top = C.grass, height = 1.6, plateau = 0.74, grass = 170 } = {}) {
  land(kit, radius, seed, top, height, plateau)
  if (top !== C.rock && top !== C.wetSand && grass) meadow(kit, radius * plateau * 0.92, height + 0.3, seed, grass)
  const rand = random(Math.round(seed * 13) + 3)
  for (let i = 0; i < 9; i++) {
    const angle = rand() * Math.PI * 2
    const r = radius * (0.92 + rand() * 0.16)
    const size = i < 6 ? 0.5 + rand() * 0.8 : 0.25 + rand() * 0.25
    kit.add(rough(boulder(size), size * 0.24, i * 1.7, 0.8), i % 2 ? C.rock : C.rockDark, {
      at: [Math.cos(angle) * r, 0.1, Math.sin(angle) * r],
      turn: [rand() * 3, rand() * 3, 0],
      scale: [1.15, 0.8, 1],
    })
  }
}

function palm(kit: Kit, x: number, y: number, z: number, size = 1, lean = 0.25, turn = 0) {
  // A trunk in one curved piece, thicker at the foot, with the rings old leaves leave behind.
  const path = [[x, y - 0.2, z, 0]]
  for (let i = 0; i < 18; i++) {
    const tilt = lean * (0.4 + (i / 3) * 0.22)
    const [px, py, pz] = path[i]
    const length = 0.325 * size
    path.push([px + Math.sin(tilt) * Math.cos(turn) * length, py + Math.cos(tilt) * length, pz + Math.sin(tilt) * Math.sin(turn) * length, tilt])
  }
  kit.add(
    skin(9, 36, (u, v) => {
      const along = v * 18
      const i = Math.min(17, Math.floor(along))
      const f = along - i
      const at = [0, 1, 2].map((k) => path[i][k] + (path[i + 1][k] - path[i][k]) * f)
      const width = size * (0.13 + 0.1 * (1 - v) ** 2 + 0.05 * Math.exp(-v * 14) + 0.016 * Math.sin(v * 56))
      const a = -u * Math.PI * 2
      return [at[0] + Math.cos(a) * width, at[1], at[2] + Math.sin(a) * width]
    }),
    C.trunk,
  )
  const [px, py, pz] = path[18]
  for (let i = 0; i < 13; i++) {
    const old = i % 3 === 2
    const droop = old ? 1.35 : 0.72 + (i % 2) * 0.22
    const length = size * (2.5 + (i % 4) * 0.16)
    kit.add(reuse(`frond ${droop}`, () => frond(1, droop)).scale(length, length, length), old ? C.leaf : i % 2 ? C.leaf : C.leafLight, { at: [px, py, pz], turn: [0, i * 2.4 + turn, 0] })
  }
  for (let i = 0; i < 4; i++) kit.add(ball(0.17 * size, 1), C.woodDark, { at: [px + Math.cos(i * 1.7) * 0.24 * size, py - 0.18 * size, pz + Math.sin(i * 1.7) * 0.24 * size] })
}

/** One palm leaf: a rib that arches out and droops, with narrow leaflets hanging from both sides. */
function frond(length: number, droop: number): BufferGeometry {
  const points: number[] = []
  const rib = (t: number) => [length * t * (1 - 0.16 * droop * t), length * (0.42 * t - droop * t * t)]
  const parts = 16
  for (let i = 1; i <= parts; i++) {
    const t = i / parts
    const [x, y] = rib(t)
    const [x0, y0] = rib(t - 0.8 / parts)
    const reach = length * 0.3 * Math.sin(Math.PI * (0.1 + 0.86 * t)) ** 0.7
    for (const s of [-1, 1]) {
      const tip = [x + reach * 0.55, y - reach * (0.35 + 0.25 * t), s * reach * 0.85]
      points.push(...(s > 0 ? [x0, y0, 0, ...tip, x, y, 0] : [x0, y0, 0, x, y, 0, ...tip]))
    }
    const wide = length * 0.012 * (1.4 - t)
    points.push(x0, y0 + 0.01, -wide, x0, y0 + 0.01, wide, x, y + 0.01, wide, x0, y0 + 0.01, -wide, x, y + 0.01, wide, x, y + 0.01, -wide)
  }
  return sheet(points)
}

/** A spruce: many drooping skirts of branches with ragged ends. */
function pine(kit: Kit, x: number, y: number, z: number, size = 1) {
  kit.add(drum(0.05 * size, 0.18 * size, 3.2 * size, 10), C.trunk, { at: [x, y + 1.5 * size, z] })
  const rand = random(Math.round((x + z * 3) * 10) + 400)
  const layers = 9
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1)
    const wide = (1.2 * (1 - t) ** 0.85 + 0.16) * size
    const tall = (0.95 - t * 0.3) * size
    const ends = Array.from({ length: 26 }, (_, k) => (k % 2 ? 0.68 : 1) * (0.85 + rand() * 0.3))
    kit.add(
      skin(
        26,
        3,
        (u, v) => {
          const k = Math.round(u * 26) % 26
          const r = v * wide * (1 + (ends[k] - 1) * v)
          const a = -(k / 26) * Math.PI * 2
          return [Math.cos(a) * r, tall * (1 - v) ** 1.3 - v * v * 0.16 * size * ends[k], Math.sin(a) * r]
        },
        // Dark close to the trunk, fresh at the tips.
        (_, v) => mixed('#23452f', i % 2 ? C.pine : C.pineLight, v * 1.15),
      ),
      C.pine,
      { at: [x, y + (0.5 + t * 2.75) * size, z], turn: [0, i * 1.3, 0] },
    )
  }
}

const roofs = new Map([
  [C.coral, '#b5553f'],
  [C.teal, '#2c6f78'],
  [C.navy, '#34485f'],
])

/** A cottage: gabled roof with eaves, framed windows, a door with a step, and a chimney. */
function house(kit: Kit, x: number, y: number, z: number, turn = 0, roof = C.coral, size = 1) {
  const s = Math.sin(turn)
  const c = Math.cos(turn)
  const put = (dx: number, dy: number, dz: number) => place(x + (dx * c + dz * s) * size, y + dy * size, z + (-dx * s + dz * c) * size)
  const add = (shape: BufferGeometry, color: string, dx: number, dy: number, dz: number) => kit.add(shape, color, { at: put(dx, dy, dz), turn: [0, turn, 0], scale: size })
  add(box(3.1, 0.4, 2.5), C.rock, 0, 0.1, 0)
  add(new BoxGeometry(3, 1.9, 2.4), C.white, 0, 1.05, 0)
  // Both gable ends, then the two sides of the roof.
  const gable: number[] = []
  for (const side of [-1, 1]) {
    const face = [side * 1.5, 2, side * 1.2, side * 1.5, 2, -side * 1.2, side * 1.5, 3.05, 0]
    gable.push(...face)
  }
  const ends = new BufferGeometry()
  ends.setAttribute('position', new BufferAttribute(new Float32Array(gable), 3))
  add(ends, C.white, 0, 0, 0)
  const tiles = roofs.get(roof) ?? roof
  for (const side of [-1, 1]) {
    // Rows of tiles, each lying a little over the next.
    for (let row = 0; row < 7; row++) {
      const t = (row + 0.5) / 7
      const slab = new BoxGeometry(3.5, 0.09, 0.3)
      slab.rotateX(side * 0.76)
      add(slab, tiles, 0, 3.2 - t * 1.4, side * t * 1.53)
    }
  }
  add(new BoxGeometry(3.52, 0.12, 0.2), tiles, 0, 3.24, 0)
  add(box(0.42, 1, 0.42), '#a7604c', 0.85, 3.2, -0.5)
  add(new BoxGeometry(0.52, 0.1, 0.52), C.rock, 0.85, 3.72, -0.5)
  add(new BoxGeometry(0.78, 1.32, 0.08), C.woodLight, 0, 0.92, 1.21)
  add(new BoxGeometry(0.62, 1.2, 0.1), roof === C.teal ? C.navy : C.teal, 0, 0.88, 1.23)
  add(new BoxGeometry(1, 0.16, 0.5), C.rock, 0, 0.26, 1.42)
  const windows = [
    [-0.98, 1.22, 0],
    [0.98, 1.22, 0],
    [0, 1.51, Math.PI / 2],
    [0, -1.51, Math.PI / 2],
  ]
  for (const [across, out, way] of windows) {
    const spot = way ? put(out, 1.25, across) : put(across, 1.25, out)
    const facing = { at: spot, turn: [0, turn + way, 0] as [number, number, number], scale: size }
    kit.add(new BoxGeometry(0.76, 0.84, 0.07), C.woodLight, facing)
    kit.light(new BoxGeometry(0.6, 0.68, 0.1), C.lamp, facing)
    kit.add(new BoxGeometry(0.05, 0.68, 0.13), C.woodLight, facing).add(new BoxGeometry(0.6, 0.05, 0.13), C.woodLight, facing)
  }
}

/** A wooden jetty reaching from the shore towards the boat. */
function jetty(kit: Kit, from: number, to: number, z = 0) {
  for (let x = Math.min(from, to); x <= Math.max(from, to); x += 0.62) kit.add(box(0.52, 0.12, 1.7), Math.round(x * 3) % 2 ? C.wood : '#b58658', { at: [x, 0.78, z] })
  for (let x = Math.min(from, to); x <= Math.max(from, to); x += 2.4) for (const s of [-1, 1]) kit.add(drum(0.12, 0.14, 2.4, 10), C.woodDark, { at: [x, 0.1, z + s * 0.8] })
}

const flat = (color: string, opacity = 1) =>
  new MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: DoubleSide, depthWrite: opacity >= 1 })

/** Shows gently from nothing to full size, with a small overshoot, as the boat arrives. */
const arrive = (near: number, delay = 0) => {
  const t = Math.min(1, Math.max(0, (near - delay) / (1 - delay)))
  return t <= 0 ? 0.0001 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
}

/** `side` is where the island sits, seen from the boat: jetties face the other way. */
const makers: Record<IslandKind, (side: 1 | -1) => Island> = {
  home(side) {
    const kit = new Kit()
    ground(kit, 11, 1.2)
    house(kit, 1, 1.9, -1.5, -side * 0.5)
    house(kit, 5.2, 1.9, 1.6, -side * 0.9, C.teal, 0.72)
    palm(kit, -3.4, 1.6, 2.4, 1.15, 0.3, side > 0 ? 3 : 0)
    palm(kit, -4.6, 1.6, -2.6, 0.95, 0.22, 2)
    palm(kit, 3.2, 1.6, -5.4, 1.2, 0.18, 5)
    pine(kit, 6.4, 1.8, -2.4, 0.9)
    jetty(kit, -side * 9.5, -side * 15)
    kit.light(ball(0.26), C.lamp, { at: [-side * 15, 2.3, 0.8] }).add(drum(0.06, 0.08, 1.6, 10), C.woodDark, { at: [-side * 15, 1.5, 0.8] })
    return { group: kit.build() }
  },

  lighthouse() {
    const kit = new Kit()
    ground(kit, 9, 3.1, { top: C.rock, height: 2.2, plateau: 0.62 })
    // One smooth tapering tower, painted in bands.
    const girth = (h: number) => 1.02 + 0.9 * (1 - h) ** 1.35
    for (let i = 0; i < 6; i++) kit.add(drum(girth((i + 1) / 6), girth(i / 6), 1.75, 40), i % 2 ? C.coral : C.white, { at: [0, 3.3 + i * 1.75, 0] })
    kit.add(drum(2.15, 2.3, 0.5, 40), C.rock, { at: [0, 2.6, 0] })
    // Gallery with its railing, the glazed lantern and a dome.
    kit.add(drum(1.62, 1.16, 0.4, 40), C.navy, { at: [0, 13.1, 0] })
    for (const h of [13.62, 13.95]) kit.add(new TorusGeometry(1.52, 0.03, 6, 48), C.white, { at: [0, h, 0], turn: [Math.PI / 2, 0, 0] })
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      kit.add(drum(0.025, 0.025, 0.7, 10), C.white, { at: [Math.cos(a) * 1.52, 13.6, Math.sin(a) * 1.52] })
      if (i % 3 === 0) kit.add(drum(0.045, 0.045, 1.4, 10), C.navy, { at: [Math.cos(a) * 0.82, 14, Math.sin(a) * 0.82] })
    }
    kit.light(drum(0.76, 0.76, 1.4, 24), C.lamp, { at: [0, 14, 0] })
    kit.add(drum(0.98, 0.98, 0.14, 32), C.navy, { at: [0, 14.75, 0] }).add(dome(0.92), C.coral, { at: [0, 14.8, 0] }).add(drum(0.03, 0.06, 0.8, 8), C.navy, { at: [0, 16, 0] })
    kit.add(box(0.95, 1.6, 0.3), C.rock, { at: [0, 3.5, 1.83] }).add(new BoxGeometry(0.7, 1.35, 0.2), C.teal, { at: [0, 3.4, 1.94] })
    for (const [h, a] of [[6.2, 0.4], [9.2, -0.3], [11.6, 0.5]]) {
      const out = girth((h - 2.4) / 10.5)
      kit.add(new BoxGeometry(0.46, 0.72, 0.16), C.white, { at: [Math.sin(a) * out, h, Math.cos(a) * out], turn: [0, a, 0] })
      kit.light(new BoxGeometry(0.32, 0.56, 0.2), C.lamp, { at: [Math.sin(a) * out, h, Math.cos(a) * out], turn: [0, a, 0] })
    }
    house(kit, 4.2, 1.6, 0.6, -0.4, C.navy, 0.72)
    pine(kit, -4.6, 1.2, -1.6, 0.9)
    pine(kit, -3.4, 1.6, -3.4, 1.1)
    const group = kit.build()
    const beamMaterial = new MeshBasicMaterial({ color: C.lamp, vertexColors: true, fog: false, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
    const beam = new Group()
    for (const s of [0, Math.PI]) {
      const shape = new ConeGeometry(3.4, 34, 20, 8, true)
      shape.translate(0, -17, 0)
      shape.rotateZ(Math.PI / 2)
      // Bright at the lamp, fading to nothing.
      const p = shape.getAttribute('position')
      const fade = Array.from({ length: p.count }, (_, i) => (1 - Math.min(1, Math.abs(p.getX(i)) / 34)) ** 1.5)
      shape.setAttribute('color', new BufferAttribute(new Float32Array(fade.flatMap((v) => [v, v, v])), 3))
      const ray = new Mesh(shape, beamMaterial)
      ray.rotation.y = s
      beam.add(ray)
    }
    beam.position.y = 14
    group.add(beam)
    return {
      group,
      update: ({ time, night }) => {
        beam.rotation.y = time * 0.55
        beam.visible = night > 0.02
        beamMaterial.opacity = 0.42 * night
      },
    }
  },

  airport(side) {
    const kit = new Kit()
    ground(kit, 13, 5.4, { height: 1.2, plateau: 0.86, grass: 0 })
    // Runway with its markings.
    kit.add(box(20, 0.12, 3.6), C.road, { at: [0, 1.56, 3.6] })
    for (let i = -4; i <= 4; i++) kit.add(box(1.1, 0.04, 0.2), C.white, { at: [i * 2.1, 1.64, 3.6] })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.add(box(1.2, 0.04, 0.3), C.white, { at: [s * 9, 1.64, 2.4 + i * 0.8] })
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) kit.light(ball(0.11, 0), C.lamp, { at: [i * 1.9, 1.7, 3.6 + s * 2] })
    // Terminal with a curved glass front, and the control tower.
    kit.add(box(8.4, 2.1, 3.2), C.white, { at: [-1.4, 2.5, -3.4] })
    kit.add(box(9, 0.3, 3.9), C.teal, { at: [-1.4, 3.7, -3.3] })
    for (let i = 0; i < 7; i++) kit.light(box(0.86, 1.05, 0.1), C.screen, { at: [-4.8 + i * 1.13, 2.6, -1.76] })
    kit.add(drum(0.62, 0.86, 6.4, 28), C.white, { at: [6, 4.5, -3.2] })
    kit.light(drum(1.5, 1.12, 1.2, 28), C.screen, { at: [6, 8.2, -3.2] })
    kit.add(drum(1.72, 1.62, 0.34, 28), C.navy, { at: [6, 8.95, -3.2] })
    kit.add(drum(0.04, 0.04, 1.5, 10), C.rockDark, { at: [6, 9.8, -3.2] })
    pine(kit, 9.4, 1.1, -1, 0.8)
    palm(kit, -8.6, 1.1, -3.4, 0.9, 0.2, 3)
    // A baggage cart and stairs waiting on the apron.
    kit.add(box(1, 0.5, 0.7), C.coral, { at: [2.7, 1.9, 0.2] }).add(box(1, 0.5, 0.7), C.tealLight, { at: [4, 1.9, 0.2] })
    const group = kit.build()
    const parked = plane()
    parked.position.set(-2.6, 2.62, 0.5)
    parked.rotation.y = 0.35
    parked.scale.setScalar(0.72)
    const flying = plane()
    group.add(parked, flying)
    return {
      group,
      update: ({ time }) => {
        // Round the island, banking into the turn.
        const a = -side * time * 0.3 + 1
        flying.position.set(Math.cos(a) * 15, 12.5 + Math.sin(time * 0.6) * 0.5, Math.sin(a) * 11 - 2)
        flying.rotation.set(0, -a + (side > 0 ? Math.PI / 2 : -Math.PI / 2), 0)
        flying.rotateX(side * 0.3)
      },
    }
  },

  bridges() {
    // Three small old islets joined to one new tower.
    const kit = new Kit()
    ground(kit, 6.4, 2.4, { height: 1.5 })
    const spots = [
      [-10.5, 4.5],
      [10.2, 5.5],
      [1.5, -11],
    ]
    spots.forEach(([x, z], i) => {
      land(kit, 3.3, i + 2, C.sand, 0.45, 0.66, [x, z])
      kit.add(box(2.1, 1.7 + i * 0.35, 1.9), i === 1 ? '#a8adb3' : '#9aa1a9', { at: [x, 1.4 + i * 0.17, z], turn: [0, i * 0.7, 0] })
      kit.light(box(0.5, 0.4, 0.1), C.lamp, { at: [x + Math.sin(i * 0.7) * 1, 1.6, z + Math.cos(i * 0.7) * 1], turn: [0, i * 0.7, 0] })
      const length = Math.hypot(x, z)
      for (let d = 5.6; d < length - 2.2; d += 0.55) {
        const lift = Math.sin(((d - 5.6) / (length - 7.8)) * Math.PI) * 0.7
        kit.add(box(0.44, 0.12, 1.3), C.wood, { at: [(x / length) * d, 1 + lift, (z / length) * d], turn: [0, -Math.atan2(z, x), 0] })
      }
    })
    const group = kit.build()
    // The tower: one block per module, dropping into place as the boat arrives.
    const colors = [C.teal, C.white, C.tealLight, C.navy, C.white, C.teal, C.coral, C.white, C.tealLight]
    const blocks = colors.map((color, i) => {
      const level = Math.floor(i / 3)
      const block = new Kit().add(box(1.9, 1.7, 2.6), color)
      for (const s of [-0.45, 0.45]) block.light(box(0.5, 0.6, 0.1), C.lamp, { at: [s, 0.1, 1.32] })
      const mesh = block.build()
      const spot = { x: ((i % 3) - 1) * 1.98 * (level % 2 ? 1 : 0.98), y: 2.72 + level * 1.78, z: level % 2 ? 0.25 : -0.1 }
      mesh.position.set(spot.x, spot.y, spot.z)
      group.add(mesh)
      return { mesh, spot, delay: i * 0.055 }
    })
    return {
      group,
      update: ({ near }) =>
        blocks.forEach(({ mesh, spot, delay }) => {
          const size = arrive(near, delay)
          mesh.scale.setScalar(size)
          mesh.position.y = spot.y + (1 - Math.min(1, size)) * 7
        }),
    }
  },

  form() {
    // A form that fills itself in.
    const kit = new Kit()
    ground(kit, 9, 7.7)
    kit.add(box(7.8, 10.4, 0.5), C.wood, { at: [0, 7.2, -0.35], turn: [-0.08, 0, 0] })
    kit.add(box(7, 9.4, 0.14), C.white, { at: [0, 7, 0.02], turn: [-0.08, 0, 0] })
    kit.add(box(2.6, 0.9, 0.7), C.rock, { at: [0, 12.25, -0.6], turn: [-0.08, 0, 0] })
    for (const s of [-1, 1]) kit.add(box(0.5, 5, 0.5), C.woodDark, { at: [s * 2.6, 3.4, -1.8], turn: [0.38, 0, 0] })
    pine(kit, -6, 1.7, -2, 1)
    pine(kit, 6, 1.7, -2.4, 1.15)
    palm(kit, 5.6, 1.5, 2.6, 0.85, 0.24, 0.4)
    const group = kit.build()
    const rows = [0, 1, 2, 3].map((i) => {
      const row = new Kit()
        .add(box(2.4 + (i % 2) * 0.8, 0.26, 0.1), C.navy, { at: [-1.3 + (i % 2) * 0.4, 0.62, 0] })
        .add(box(5.6, 0.86, 0.14), '#d9e8ea', { at: [0.3, -0.12, 0] })
      const mesh = row.build()
      const y = 10 - i * 2.05
      mesh.position.set(-0.1, y, 0.14 - (y - 7) * 0.08)
      mesh.rotation.x = -0.08
      const tick = new Kit()
        .add(box(0.24, 0.62, 0.16), C.teal, { at: [-0.2, -0.02, 0], turn: [0, 0, 0.75] })
        .add(box(0.24, 1.1, 0.16), C.teal, { at: [0.24, 0.16, 0], turn: [0, 0, -0.6] })
        .build()
      tick.position.set(2.5, -0.08, 0.16)
      mesh.add(tick)
      group.add(mesh)
      return { mesh, tick, i }
    })
    return {
      group,
      update: ({ near }) =>
        rows.forEach(({ mesh, tick, i }) => {
          mesh.scale.x = Math.min(1, arrive(near, i * 0.12))
          tick.scale.setScalar(arrive(near, 0.4 + i * 0.12))
        }),
    }
  },

  beacon() {
    const kit = new Kit()
    ground(kit, 8.6, 9.2, { top: C.grassDark })
    // A lattice mast on a small station.
    const height = 11
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      kit.add(drum(0.1, 0.16, height, 10), C.white, { at: [Math.cos(a) * 0.85, 1.9 + height / 2, Math.sin(a) * 0.85], turn: [-Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1] })
    }
    for (let i = 0; i < 6; i++) {
      const w = 2.4 - i * 0.32
      kit.add(box(w, 0.13, w), i % 2 ? C.coral : C.white, { at: [0, 2.8 + i * 1.8, 0] })
    }
    kit.light(ball(0.42), C.lamp, { at: [0, 13.4, 0] })
    kit.add(box(2.6, 1.6, 2.2), C.white, { at: [3.6, 2.5, 1.2] }).add(box(3, 0.24, 2.6), C.teal, { at: [3.6, 3.4, 1.2] })
    kit.light(box(0.8, 0.6, 0.1), C.screen, { at: [3.4, 2.6, 2.34] })
    // The dish: a shallow bowl, its hollow side, and the receiver held in front.
    const dish = { at: [-3.7, 3.9, 1.4] as [number, number, number], turn: [2.1, 0, 0.4] as [number, number, number] }
    const bowl = (u: number, v: number): [number, number, number] => [Math.cos(u * Math.PI * 2) * v * 1.45, 0.5 * (1 - v * v), Math.sin(u * Math.PI * 2) * v * 1.45]
    kit.add(skin(32, 8, (u, v) => bowl(1 - u, v)), C.white, dish).add(skin(32, 8, bowl), '#d5dade', dish).add(drum(0.03, 0.03, 1.3, 6), C.rockDark, dish)
    kit.add(drum(0.14, 0.22, 2, 10), C.rockDark, { at: [-3.8, 2.6, 1.2] })
    pine(kit, -4.6, 1.7, -2.6, 1.1)
    pine(kit, 4.4, 1.7, -3, 0.95)
    const group = kit.build()
    // Signals spreading out: live updates.
    const rings = [0, 1, 2].map((i) => {
      const material = flat('#ffffff', 0.5)
      const ring = new Mesh(new TorusGeometry(1, 0.016, 6, 72), material)
      ring.rotation.x = Math.PI / 2
      ring.position.y = 13.4
      group.add(ring)
      return { ring, material, i }
    })
    const signal = { day: new Color(C.teal), night: new Color('#7ff0e0') }
    return {
      group,
      update: ({ time, near, night }) =>
        rings.forEach(({ ring, material, i }) => {
          const t = (time * 0.4 + i / 3) % 1
          ring.scale.setScalar(0.6 + t * 9)
          material.opacity = (1 - t) * 0.85 * near
          material.color.lerpColors(signal.day, signal.night, night)
        }),
    }
  },

  containers() {
    // Reading the numbers on air cargo containers (ULDs) from a photo.
    const kit = new Kit()
    ground(kit, 10, 4.6, { height: 1.1, plateau: 0.84, grass: 0 })
    const uld = (x: number, y: number, z: number, color: string, turn = 0) => {
      kit.add(box(3.5, 2.7, 2.7), color, { at: [x, y + 1.35, z], turn: [0, turn, 0] })
      for (let i = -1; i <= 1; i++) kit.add(box(0.13, 2.5, 0.1), C.white, { at: [x + Math.cos(turn) * i * 1.1 + Math.sin(turn) * 1.38, y + 1.35, z - Math.sin(turn) * i * 1.1 + Math.cos(turn) * 1.38], turn: [0, turn, 0] })
      kit.add(box(2.1, 0.62, 0.14), C.white, { at: [x + Math.sin(turn) * 1.42, y + 1.95, z + Math.cos(turn) * 1.42], turn: [0, turn, 0] })
      // The "number", as a row of marks.
      for (let i = 0; i < 6; i++) kit.add(box(i % 3 === 1 ? 0.1 : 0.17, 0.34, 0.06), C.navy, { at: [x + Math.cos(turn) * (i * 0.3 - 0.75) + Math.sin(turn) * 1.52, y + 1.95, z - Math.sin(turn) * (i * 0.3 - 0.75) + Math.cos(turn) * 1.52], turn: [0, turn, 0] })
    }
    uld(-3.6, 1.35, 0.4, C.tealLight, 0.1)
    uld(0.6, 1.35, 0, C.coral)
    uld(4.8, 1.35, 0.5, '#e3b75f', -0.12)
    uld(-1.4, 4.05, 0.1, C.teal, 0.05)
    uld(2.8, 4.05, 0.2, C.white, -0.06)
    kit.add(drum(0.12, 0.18, 6.5, 10), C.rockDark, { at: [-6.6, 4.4, 3.4] }).add(box(0.9, 0.55, 0.6), C.navy, { at: [-6.3, 7.6, 3.2], turn: [0.3, 0.9, 0] })
    palm(kit, 7.6, 1, -2.6, 1.05, 0.25, 0)
    pine(kit, -6.6, 1.2, -3, 1)
    const group = kit.build()
    const scan = flat('#5ff0dc', 0.34)
    const sheet = new Mesh(new PlaneGeometry(13, 0.16), flat('#5ff0dc', 0.95))
    const glowSheet = new Mesh(new PlaneGeometry(13, 1.5), scan)
    sheet.position.set(0.6, 4, 2.1)
    glowSheet.position.set(0.6, 4.7, 2.08)
    // Corner marks around the number being read.
    const frame = new Group()
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const h = new Mesh(new PlaneGeometry(0.6, 0.12), flat('#5ff0dc', 0.95))
        const v = new Mesh(new PlaneGeometry(0.12, 0.45), flat('#5ff0dc', 0.95))
        h.position.set(sx * 1.3, sy * 0.62, 0)
        v.position.set(sx * 1.54, sy * 0.45, 0)
        frame.add(h, v)
      }
    const targets = [
      [-3.45, 3.3, 2.2],
      [0.6, 3.3, 1.9],
      [4.6, 3.3, 2.3],
      [2.72, 6, 1.95],
      [-1.32, 6, 1.9],
    ]
    group.add(sheet, glowSheet, frame)
    return {
      group,
      update: ({ time, near }) => {
        const y = 4.1 + Math.sin(time * 1.1) * 2.5
        sheet.position.y = y
        glowSheet.position.y = y + (Math.cos(time * 1.1) > 0 ? -0.8 : 0.8)
        const step = time / 1.5
        const [a, b] = [targets[Math.floor(step) % targets.length], targets[Math.floor(step + 1) % targets.length]]
        const t = Math.max(0, (step % 1) * 4 - 3)
        const e = t * t * (3 - 2 * t)
        frame.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e)
        sheet.visible = glowSheet.visible = frame.visible = near > 0.3
      },
    }
  },

  laptop() {
    // This site, on a screen, on an island, in this site.
    const kit = new Kit()
    ground(kit, 9.4, 6.3)
    kit.add(box(9.4, 0.5, 6), '#c9d2da', { at: [0, 2.35, 1.6] })
    for (let row = 0; row < 4; row++) for (let i = 0; i < 10; i++) kit.add(box(0.62, 0.12, 0.52), C.navy, { at: [-3.4 + i * 0.755, 2.64, 0.1 + row * 0.68] })
    kit.add(box(2.5, 0.06, 1.3), '#b4bfc9', { at: [0, 2.62, 3.6] })
    kit.add(box(9.4, 6.2, 0.34), '#c9d2da', { at: [0, 5.6, -1.75], turn: [-0.2, 0, 0] })
    const tilt = (x: number, y: number, z: number): [number, number, number] => [x, 5.6 + y * Math.cos(0.2) + z * Math.sin(0.2), -1.75 - y * Math.sin(0.2) + z * Math.cos(0.2)]
    kit.light(box(8.7, 5.5, 0.06), '#9fdcec', { at: tilt(0, 0, 0.19), turn: [-0.2, 0, 0] })
    kit.light(box(8.7, 2.1, 0.06), '#2d93b4', { at: tilt(0, -1.7, 0.22), turn: [-0.2, 0, 0] })
    kit.light(new CylinderGeometry(0.62, 0.62, 0.05, 40), '#fff6d8', { at: tilt(2.5, 1.4, 0.23), turn: [Math.PI / 2 - 0.2, 0, 0] })
    palm(kit, -6.4, 1.5, -1.6, 1.05, 0.25, 3)
    pine(kit, 6.6, 1.7, -1.6, 1.05)
    const group = kit.build()
    const little = createBoat().group
    little.scale.setScalar(0.42)
    group.add(little)
    return {
      group,
      update: ({ time }) => {
        const [x, y, z] = tilt(Math.sin(time * 0.35) * 2.6, -0.72 + Math.sin(time * 1.6) * 0.08, 0.6)
        little.position.set(x, y, z)
        little.rotation.set(-0.2, Math.cos(time * 0.35) > 0 ? 0 : Math.PI, Math.sin(time * 1.6 + 1) * 0.06)
      },
    }
  },

  balloons() {
    // One balloon for every group of skills.
    const kit = new Kit()
    ground(kit, 9.6, 8.4)
    for (const [x, z, s] of [
      [-5, -2, 1],
      [5.4, -2.6, 1.1],
      [-3.6, 3.6, 0.7],
      [6, 2.4, 0.75],
    ])
      pine(kit, x, 1.7, z, s)
    kit.add(box(1.5, 0.9, 1.1), C.wood, { at: [-0.6, 2.3, 2.4] }).add(box(1.1, 0.8, 1), C.tealLight, { at: [1, 2.25, 2.9], turn: [0, 0.5, 0] }).add(box(1, 0.7, 0.9), C.coral, { at: [-0.4, 3.1, 2.4], turn: [0, 0.3, 0] })
    const group = kit.build()
    const colors: [string, string][] = [
      [C.teal, C.white],
      [C.coral, C.white],
      [C.navy, C.tealLight],
      ['#e3b75f', C.white],
      [C.tealLight, C.teal],
      [C.white, C.coral],
      ['#7f8fd0', C.white],
      [C.leafLight, C.white],
    ]
    const balloons = colors.map(([a, b], i) => {
      const model = balloon(a, b)
      const angle = (i / colors.length) * Math.PI * 2 + 0.3
      const reach = i % 2 ? 4 : 8.4
      model.scale.setScalar(i % 2 ? 0.92 : 0.78)
      group.add(model)
      return { model, x: Math.cos(angle) * reach, z: Math.sin(angle) * reach * 0.62, y: 7.4 + ((i * 5) % 8) * 1.15, i }
    })
    return {
      group,
      update: ({ time, near }) =>
        balloons.forEach(({ model, x, y, z, i }) => {
          const up = Math.min(1, arrive(near, i * 0.05))
          model.position.set(x + Math.sin(time * 0.3 + i) * 0.5, 2.6 + (y - 2.6) * up + Math.sin(time * 0.7 + i * 1.7) * 0.4, z)
          model.rotation.y = time * 0.12 + i
        }),
    }
  },

  summit() {
    const kit = new Kit()
    ground(kit, 11.5, 2.9, { height: 1.4 })
    // Two rough peaks, the higher with a snow cap and a path up to the flag.
    peak(kit, 7, 13, 0.9, 3.3, [0, 1.1, -1.4], 9.4)
    peak(kit, 4.4, 7.4, 0.7, 5.1, [-5.4, 0.9, -3], 5.2)
    for (let i = 0; i < 34; i++) {
      // Steps winding round the front of the mountain.
      const t = i / 33
      const swing = Math.sin(t * Math.PI * 2.6) * 0.95
      const r = 6.7 * (1 - t) + 0.75
      kit.add(box(0.74, 0.22, 0.5), i % 2 ? C.sand : C.wetSand, { at: [Math.sin(swing) * r, 1.9 + t * 11.6, -1.4 + Math.cos(swing) * r], turn: [0, swing, 0] })
    }
    pine(kit, 6.8, 1.6, 2.2, 1.15)
    pine(kit, 5, 1.6, 4.4, 0.85)
    pine(kit, -6.6, 1.6, 2.8, 1)
    pine(kit, 8, 1.4, -1.6, 0.9)
    kit.add(drum(0.08, 0.1, 3.2, 10), C.white, { at: [0, 15.6, -1.4] })
    const group = kit.build()
    const cloth = banner(2.6, 1.5, C.coral)
    cloth.mesh.position.set(0.08, 16.4, -1.4)
    group.add(cloth.mesh)
    return { group, update: ({ time }) => cloth.wave(time) }
  },

  beach() {
    const kit = new Kit()
    ground(kit, 11.5, 6.8, { top: C.wetSand, height: 0.95, plateau: 0.7 })
    // Cricket: stumps, bat and ball.
    for (let i = -1; i <= 1; i++) kit.add(drum(0.13, 0.13, 3, 8), '#d9b172', { at: [2.6 + i * 0.52, 2.7, 1.6] })
    for (const s of [-0.27, 0.27]) kit.add(drum(0.07, 0.07, 0.5, 10), C.woodDark, { at: [2.6 + s, 4.24, 1.6], turn: [0, 0, Math.PI / 2] })
    kit.add(box(0.85, 3, 0.26), '#e2c08a', { at: [4.7, 2.85, 1.9], turn: [0, 0, -0.32] }).add(drum(0.12, 0.12, 1.4, 10), C.teal, { at: [5.37, 4.9, 1.9], turn: [0, 0, -0.32] })
    kit.add(ball(0.36, 3), C.coral, { at: [1, 1.6, 3.8] })
    // Badminton net, umbrella, a trophy and a campfire.
    for (const s of [-1, 1]) kit.add(drum(0.09, 0.1, 3, 10), C.white, { at: [-4.6 + s * 2.3, 2.6, -2.6] })
    for (let i = 0; i < 5; i++) kit.add(box(4.6, 0.05, 0.05), C.white, { at: [-4.6, 2.7 + i * 0.32, -2.6] })
    for (let i = 0; i < 12; i++) kit.add(box(0.05, 1.3, 0.05), C.white, { at: [-6.7 + i * 0.38, 3.33, -2.6] })
    kit.add(drum(0.08, 0.08, 4, 10), C.white, { at: [-3.4, 3, 3], turn: [0, 0, 0.12] })
    for (let i = 0; i < 8; i++) {
      const slice = new ConeGeometry(2.5, 1.1, 6, 3, false, (i / 8) * Math.PI * 2, Math.PI / 4)
      kit.add(slice, i % 2 ? C.coral : C.white, { at: [-3.64, 5.1, 3], turn: [0, 0, 0.12] })
    }
    kit.add(box(2.7, 0.1, 1.2), C.tealLight, { at: [-3.2, 1.42, 4.5], turn: [0, 0.2, 0] })
    kit.add(drum(0.62, 0.3, 0.95, 28), '#e6bd55', { at: [0, 2.6, -1.4] }).add(drum(0.1, 0.1, 0.5, 10), '#e6bd55', { at: [0, 1.95, -1.4] }).add(box(0.8, 0.5, 0.8), C.navy, { at: [0, 1.55, -1.4] })
    palm(kit, 7, 1, -2, 1.35, 0.32, 2.7)
    palm(kit, 8.2, 0.9, 0.6, 1, 0.25, 0.3)
    palm(kit, -8, 0.8, -0.6, 1.15, 0.28, 0.2)
    return { group: kit.build() }
  },

  harbour(side) {
    const kit = new Kit()
    ground(kit, 12.5, 3.8)
    house(kit, 0, 1.9, -1.8, -side * 0.45, C.coral, 1.25)
    house(kit, 5.4, 1.9, 1.4, -side * 0.7, C.teal, 0.85)
    house(kit, -5, 1.9, 1.2, side * 0.2, C.navy, 0.8)
    palm(kit, 7.6, 1.5, -3.2, 1.2, 0.25, 0.4)
    palm(kit, -7.4, 1.5, -2.2, 1.1, 0.28, 2.9)
    pine(kit, 2.8, 1.7, -5.8, 1.2)
    pine(kit, -3, 1.7, -5.6, 1)
    jetty(kit, -side * 10.6, -side * 17)
    // Lamps along the jetty, and a letterbox: this is where to write.
    for (let i = 0; i < 4; i++) {
      const x = -side * (10.8 + i * 2)
      kit.add(drum(0.05, 0.07, 1.7, 10), C.woodDark, { at: [x, 1.6, -0.8] }).light(ball(0.24), C.lamp, { at: [x, 2.55, -0.8] })
    }
    kit.add(drum(0.12, 0.14, 1.8, 10), C.woodDark, { at: [-side * 6.6, 2.3, 4.4] })
    kit.add(box(1.5, 0.95, 1), C.coral, { at: [-side * 6.6, 3.5, 4.4] }).add(new CylinderGeometry(0.5, 0.5, 1.5, 28), C.coral, { at: [-side * 6.6, 3.95, 4.4], turn: [0, 0, Math.PI / 2] })
    kit.add(box(0.7, 0.07, 0.12), C.navy, { at: [-side * 6.6, 3.75, 4.95] }).add(box(0.1, 0.8, 0.3), C.white, { at: [-side * 5.8, 4.2, 4.4] })
    // Strings of lights between the houses.
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      kit.light(ball(0.13, 0), C.lamp, { at: [-5 + t * 10.4, 4.9 - Math.sin(t * Math.PI) * 1.1, 2.6] })
    }
    return { group: kit.build() }
  },
}

export const createIsland = (kind: IslandKind, side: 1 | -1) => makers[kind](side)

/** A mountain with ridges and gullies, and snow above `snowline`. */
function peak(kit: Kit, radius: number, height: number, amount: number, seed: number, at: [number, number, number], snowline: number) {
  const crags = (angle: number, v: number) => (Math.abs(Math.sin(angle * 6.5 + seed + v * 2)) - 0.6) * 0.5 + Math.sin(angle * 13 + v * 17) * 0.16 + Math.sin(angle * 21 - v * 31) * 0.09
  kit.add(
    skin(
      88,
      40,
      (u, v) => {
        const angle = -u * Math.PI * 2
        const y = height * (1 - v)
        const r = v * radius
        const out = Math.max(0, r + (bulge(angle, seed, y - height / 2) * amount * 0.8 + crags(angle, v) * 0.9) * Math.min(1, v * 3))
        return [Math.cos(angle) * out, y + crags(angle * 1.4, v + 0.3) * 0.7 * v * (1 - v) * 2, Math.sin(angle) * out]
      },
      (u, v, [, y]) => {
        const angle = -u * Math.PI * 2
        const rock = mixed(C.rockDark, C.rock, 0.5 + Math.sin(y * 3.1 + Math.sin(angle * 5) * 1.4) * 0.35)
        return rock.lerp(shade(C.snow), step(-0.25, 0.35, y - snowline - crags(angle, v) * 3.2))
      },
    ),
    C.rock,
    { at },
  )
}

/** A small airliner, nose towards +x. */
function plane(): Group {
  const kit = new Kit()
  kit.add(new CylinderGeometry(0.62, 0.62, 4.6, 28), C.white, { turn: [0, 0, Math.PI / 2] })
  kit.add(new SphereGeometry(0.62, 28, 16), C.white, { at: [2.3, 0, 0], scale: [1.5, 1, 1] })
  kit.add(new ConeGeometry(0.62, 1.9, 28), C.white, { at: [-3.2, 0.12, 0], turn: [0, 0, Math.PI / 2] })
  kit.light(box(0.42, 0.26, 0.86), C.screen, { at: [2.62, 0.26, 0] })
  for (const s of [-1, 1]) {
    const wing = new BoxGeometry(1.2, 0.12, 4)
    const p = wing.getAttribute('position')
    // Taper and sweep the tip.
    for (let i = 0; i < p.count; i++) if (p.getZ(i) * s > 0) p.setX(i, p.getX(i) * 0.45 - 1.1)
    wing.computeVertexNormals()
    kit.add(wing, C.tealLight, { at: [0.2, -0.16, s * 2.2] })
    kit.add(drum(0.24, 0.2, 0.9, 16), C.navy, { at: [0.35, -0.46, s * 1.7], turn: [0, 0, Math.PI / 2] })
    kit.add(box(0.7, 0.1, 1.3), C.tealLight, { at: [-3.4, 0.25, s * 0.75] })
    for (let i = 0; i < 7; i++) kit.light(box(0.2, 0.2, 0.05), C.screen, { at: [-1.6 + i * 0.5, 0.16, s * 0.61] })
  }
  const fin = new BoxGeometry(1.1, 1.6, 0.14)
  const q = fin.getAttribute('position')
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setX(i, q.getX(i) * 0.55 - 0.5)
  fin.computeVertexNormals()
  kit.add(fin, C.coral, { at: [-3.1, 1.15, 0] })
  return kit.build()
}

function balloon(a: string, b: string): Group {
  const kit = new Kit()
  const gores = 16
  for (let i = 0; i < gores; i++) {
    const slice = new SphereGeometry(2, 3, 20, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores)
    const p = slice.getAttribute('position')
    for (let v = 0; v < p.count; v++) if (p.getY(v) < 0) {
      // Draw the lower half in towards the basket.
      const down = -p.getY(v) / 2
      const narrow = 1 + 0.32 * down
      p.setXYZ(v, p.getX(v) * narrow, p.getY(v) * 1.25, p.getZ(v) * narrow)
    }
    kit.add(slice, i % 2 ? a : b)
  }
  kit.add(box(0.8, 0.6, 0.8), C.wood, { at: [0, -3.7, 0] })
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.add(drum(0.025, 0.025, 1.3, 4), C.woodDark, { at: [x * 0.4, -2.95, z * 0.4] })
  kit.light(ball(0.17, 0), C.lamp, { at: [0, -2.8, 0] })
  return kit.build()
}

/** Cloth that ripples from its pole. */
function banner(width: number, height: number, color: string) {
  const shape = new PlaneGeometry(width, height, 10, 2)
  shape.translate(width / 2, 0, 0)
  const count = shape.getAttribute('position').count
  const tint = new Color(color)
  shape.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => [tint.r, tint.g, tint.b]).flat()), 3))
  const material = solid.clone()
  material.side = DoubleSide
  const mesh = new Mesh(shape, material)
  const position = shape.getAttribute('position')
  const rest = Float32Array.from(position.array)
  return {
    mesh,
    wave(time: number) {
      for (let i = 0; i < count; i++) {
        const x = rest[i * 3]
        position.setZ(i, Math.sin(x * 2.4 - time * 4.5) * 0.16 * x)
      }
      position.needsUpdate = true
      shape.computeVertexNormals()
    },
  }
}

/** Ajay's boat, bow towards +x. */
export function createBoat() {
  const kit = new Kit()
  // The hull: ribs from stern to bow, each a rounded V, planked over in one smooth skin.
  const beam = (t: number) => 0.98 * (1 - Math.max(0, (t - 0.4) / 0.6) ** 2.3) * (0.8 + 0.2 * Math.min(1, t / 0.35))
  const rail = (t: number) => 0.9 + 0.42 * Math.max(0, t - 0.25) ** 1.7 + 0.08 * (1 - t)
  const along = (t: number, depth: number) => -2.35 + t * 5.4 - depth * Math.max(0, t - 0.72) * 2.2 + depth * (1 - t) ** 6 * 0.35
  const rib = (t: number, v: number, out = 1): [number, number, number] => {
    const a = (v - 0.5) * Math.PI
    const depth = Math.cos(a) ** 0.75
    return [along(t, depth), rail(t) - depth * (1.28 - 0.25 * t), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * beam(t) * out]
  }
  const paintwork = (_u: number, _v: number, [, y]: [number, number, number]) => shade(y > 0.78 ? C.white : y > -0.02 ? C.teal : '#7c3a33')
  kit.add(skin(40, 40, (u, v) => rib(1 - u, v), paintwork), C.teal)
  // Transom, deck of narrow planks, and a wooden rail all the way round.
  kit.add(skin(4, 20, (u, v) => { const [x, y, z] = rib(0, v); return [x, y + (rail(0) - y) * u, z] }, paintwork), C.teal)
  kit.add(
    skin(20, 40, (u, v) => [along(v, 0), rail(v) - 0.07, (0.5 - u) * 2 * beam(v) * 0.98], (u) => mixed(C.woodLight, C.woodDark, Math.round(u * 20) % 3 === 0 ? 0.42 : 0)),
    C.woodLight,
  )
  for (const s of [-1, 1])
    kit.add(skin(6, 40, (u, v) => { const a = -u * Math.PI * 2; return [along(v, 0), rail(v) + Math.sin(a) * 0.05, s * beam(v) + Math.cos(a) * 0.06] }), C.woodDark)
  kit.add(box(1.7, 0.72, 1.12), C.white, { at: [-0.75, 1.22, 0] }).add(box(1.86, 0.12, 1.26), C.navy, { at: [-0.75, 1.62, 0] })
  for (const s of [-1, 1]) for (const x of [-1.2, -0.72, -0.24]) {
    kit.add(new BoxGeometry(0.36, 0.3, 0.04), C.woodDark, { at: [x, 1.3, s * 0.565] })
    kit.light(new BoxGeometry(0.28, 0.22, 0.05), C.lamp, { at: [x, 1.3, s * 0.57] })
  }
  // Mast, boom and the lines that hold them.
  kit.add(drum(0.045, 0.08, 6.4, 12), C.wood, { at: [0.35, 4.1, 0] }).add(drum(0.05, 0.05, 2.9, 10), C.wood, { at: [-1, 2.25, 0], turn: [0, 0, Math.PI / 2] })
  const line = (a: [number, number, number], b: [number, number, number]) => {
    const way = new Vector3(...b).sub(new Vector3(...a))
    const { x, y, z } = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
    kit.add(drum(0.014, 0.014, way.length(), 5), C.woodDark, { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], turn: [x, y, z] })
  }
  line([0.35, 7.2, 0], [2.95, 1.2, 0])
  line([0.35, 7.2, 0], [-2.3, 0.95, 0])
  for (const s of [-1, 1]) line([0.35, 6, 0], [0.2, 0.95, s * 0.95])
  kit.light(ball(0.13, 1), C.lamp, { at: [0.35, 7.36, 0] })
  const sail = (points: [number, number][], belly: number) => {
    const [a, b, c] = points
    const out: number[] = []
    const n = 16
    const at = (i: number, j: number) => {
      const u = i / n
      const v = j / n
      const x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v
      const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v
      return [x, y, belly * 27 * u * v * (1 - u - v) + belly * 1.6 * (u + v) * (1 - u - v)]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++) {
        out.push(...at(i, j), ...at(i + 1, j), ...at(i, j + 1))
        if (i + j < n - 1) out.push(...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1))
      }
    const shape = sheet(out)
    // Seams between the panels of cloth.
    const position = shape.getAttribute('position')
    const cloth = Array.from({ length: position.count }, (_, i) => mixed('#fbf8f0', '#d9d4c6', Math.abs(((position.getY(i) * 1.15) % 1) - 0.5) < 0.07 ? 0.6 : 0).toArray())
    shape.setAttribute('color', new BufferAttribute(new Float32Array(cloth.flat()), 3))
    return shape
  }
  kit.add(sail([[0.25, 2.4], [0.25, 6.9], [-2.4, 2.35]], 0.5), '#fdfaf2')
  kit.add(sail([[0.5, 1.9], [0.45, 6.5], [2.9, 1.5]], 0.42), '#eef3ee')
  const group = kit.build()
  const cloth = banner(0.9, 0.42, C.coral)
  cloth.mesh.position.set(0.35, 6.95, 0)
  cloth.mesh.rotation.y = Math.PI
  group.add(cloth.mesh)
  return { group, wave: cloth.wave }
}

/** A ring of light on the water around the boat's next stop. */
export const createMarker = () => {
  const ring = new Mesh(new RingGeometry(3.6, 3.85, 48), flat('#ffffff', 0.5))
  ring.rotation.x = -Math.PI / 2
  return ring
}
