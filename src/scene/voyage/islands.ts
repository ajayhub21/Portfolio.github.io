import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import type { IslandKind } from '../../data/voyage'
import { Kit, ball, box, cone, dome, drum, random, rough, solid } from './kit'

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

const C = {
  sand: '#ecd9ad',
  wetSand: '#d3b98a',
  grass: '#86b86b',
  grassDark: '#5f9a5c',
  leaf: '#4f9a62',
  leafLight: '#79b86a',
  rock: '#8d959e',
  rockDark: '#6d7680',
  snow: '#f6f9fb',
  wood: '#a5764c',
  woodDark: '#7c5638',
  white: '#f5f3ec',
  coral: '#d96a5b',
  teal: '#2b8f9d',
  tealLight: '#6cc7c4',
  navy: '#27476b',
  road: '#5b6672',
  lamp: '#ffe3a1',
  screen: '#bff3ec',
}

const place = (x: number, y: number, z: number): [number, number, number] => [x, y, z]

/** Beach, then a grassy (or rocky) top. */
function ground(kit: Kit, radius: number, seed: number, { top = C.grass, height = 1.6, plateau = 0.74 } = {}) {
  kit.add(rough(new CylinderGeometry(radius * 0.94, radius * 1.12, 2.4, 30, 2), radius * 0.1, seed, 0.06), C.sand, { at: [0, -0.62, 0] })
  if (height > 0.7) {
    kit.add(rough(new CylinderGeometry(radius * plateau * 0.93, radius * plateau * 1.04, height, 26, 1), radius * 0.085, seed + 1.7, 0.04), top, {
      at: [0, height / 2 + 0.3, 0],
    })
  }
  const rand = random(Math.round(seed * 13) + 3)
  for (let i = 0; i < 6; i++) {
    const angle = rand() * Math.PI * 2
    const r = radius * (0.92 + rand() * 0.18)
    kit.add(rough(ball(0.5 + rand() * 0.8), 0.18, i), i % 2 ? C.rock : C.rockDark, {
      at: [Math.cos(angle) * r, 0.25, Math.sin(angle) * r],
      turn: [rand() * 3, rand() * 3, 0],
    })
  }
}

function palm(kit: Kit, x: number, y: number, z: number, size = 1, lean = 0.25, turn = 0) {
  const steps = 6
  let px = x
  let py = y
  let pz = z
  for (let i = 0; i < steps; i++) {
    const tilt = lean * (0.4 + i * 0.22)
    const length = 0.95 * size
    kit.add(drum(0.16 * size * (1 - i * 0.07), 0.2 * size * (1 - i * 0.06), length * 1.12, 6), i % 2 ? C.wood : C.woodDark, {
      at: [px + (Math.sin(tilt) * Math.cos(turn) * length) / 2, py + (Math.cos(tilt) * length) / 2, pz + (Math.sin(tilt) * Math.sin(turn) * length) / 2],
      turn: [Math.sin(turn) * tilt, 0, -Math.cos(turn) * tilt],
    })
    px += Math.sin(tilt) * Math.cos(turn) * length
    py += Math.cos(tilt) * length
    pz += Math.sin(tilt) * Math.sin(turn) * length
  }
  for (let i = 0; i < 8; i++) kit.add(frond(2.5 * size), i % 2 ? C.leaf : C.leafLight, { at: [px, py, pz], turn: [0, (i / 8) * Math.PI * 2 + turn, 0] })
  for (let i = 0; i < 3; i++) kit.add(ball(0.2 * size), C.woodDark, { at: [px + Math.cos(i * 2.1) * 0.25, py - 0.2 * size, pz + Math.sin(i * 2.1) * 0.25] })
}

/** One palm leaf: a ridge that arches out and droops. */
function frond(length: number): BufferGeometry {
  const points: number[] = []
  const parts = 5
  const at = (i: number) => {
    const t = i / parts
    return { x: length * t * (1 - 0.12 * t), y: length * (0.34 * t - 0.72 * t * t), w: length * 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) }
  }
  for (let i = 0; i < parts; i++) {
    const a = at(i)
    const b = at(i + 1)
    for (const s of [-1, 1]) {
      const quad = [
        [a.x, a.y, 0],
        [a.x, a.y - a.w * 0.45, a.w * s],
        [b.x, b.y, 0],
        [a.x, a.y - a.w * 0.45, a.w * s],
        [b.x, b.y - b.w * 0.45, b.w * s],
        [b.x, b.y, 0],
      ]
      // Both faces, so leaves show from below too.
      for (const p of quad) points.push(...p)
      for (const p of [...quad].reverse()) points.push(...p)
    }
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  shape.setAttribute('uv', new BufferAttribute(new Float32Array((points.length / 3) * 2), 2))
  return shape
}

function pine(kit: Kit, x: number, y: number, z: number, size = 1) {
  kit.add(drum(0.14 * size, 0.2 * size, 0.8 * size, 6), C.woodDark, { at: [x, y + 0.4 * size, z] })
  for (let i = 0; i < 3; i++) {
    kit.add(cone((1.15 - i * 0.28) * size, 1.35 * size, 7), i % 2 ? C.leaf : C.grassDark, { at: [x, y + (1.25 + i * 0.75) * size, z], turn: [0, i, 0] })
  }
}

function house(kit: Kit, x: number, y: number, z: number, turn = 0, roof = C.coral, size = 1) {
  const s = Math.sin(turn)
  const c = Math.cos(turn)
  const put = (dx: number, dy: number, dz: number) => place(x + (dx * c + dz * s) * size, y + dy * size, z + (-dx * s + dz * c) * size)
  kit.add(box(3, 2, 2.4), C.white, { at: put(0, 1, 0), turn: [0, turn, 0], scale: size })
  kit.add(drum(0.02, 2.3, 1.5, 4), roof, { at: put(0, 2.74, 0), turn: [0, turn + Math.PI / 4, 0], scale: [size * 1.08, size, size * 0.92] })
  kit.add(box(0.62, 1.15, 0.1), C.teal, { at: put(0, 0.58, 1.22), turn: [0, turn, 0], scale: size })
  for (const dx of [-0.95, 0.95]) kit.light(box(0.55, 0.6, 0.1), C.lamp, { at: put(dx, 1.15, 1.22), turn: [0, turn, 0], scale: size })
}

/** A wooden jetty reaching from the shore towards the boat. */
function jetty(kit: Kit, from: number, to: number, z = 0) {
  for (let x = Math.min(from, to); x <= Math.max(from, to); x += 0.62) kit.add(box(0.52, 0.12, 1.7), Math.round(x * 3) % 2 ? C.wood : '#b58658', { at: [x, 0.78, z] })
  for (let x = Math.min(from, to); x <= Math.max(from, to); x += 2.4) for (const s of [-1, 1]) kit.add(drum(0.12, 0.14, 2.4, 6), C.woodDark, { at: [x, 0.1, z + s * 0.8] })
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
    kit.light(ball(0.26), C.lamp, { at: [-side * 15, 2.3, 0.8] }).add(drum(0.06, 0.08, 1.6, 6), C.woodDark, { at: [-side * 15, 1.5, 0.8] })
    return { group: kit.build() }
  },

  lighthouse() {
    const kit = new Kit()
    ground(kit, 9, 3.1, { top: C.rock, height: 2.2, plateau: 0.62 })
    for (let i = 0; i < 6; i++) {
      kit.add(drum(1.72 - i * 0.14, 1.86 - i * 0.14, 1.75, 16), i % 2 ? C.coral : C.white, { at: [0, 3.3 + i * 1.75, 0] })
    }
    kit.add(drum(1.6, 1.4, 0.35, 16), C.navy, { at: [0, 13.1, 0] })
    kit.light(drum(0.78, 0.78, 1.4, 12), C.lamp, { at: [0, 14, 0] })
    kit.add(cone(1.25, 1.3, 12), C.coral, { at: [0, 15.3, 0] })
    kit.add(box(0.8, 1.4, 0.2), C.teal, { at: [0.2, 3.2, 1.86] })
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
    ground(kit, 13, 5.4, { height: 1.2, plateau: 0.86 })
    // Runway with its markings.
    kit.add(box(20, 0.12, 3.6), C.road, { at: [0, 1.56, 3.6] })
    for (let i = -4; i <= 4; i++) kit.add(box(1.1, 0.04, 0.2), C.white, { at: [i * 2.1, 1.64, 3.6] })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.add(box(1.2, 0.04, 0.3), C.white, { at: [s * 9, 1.64, 2.4 + i * 0.8] })
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) kit.light(ball(0.11, 0), C.lamp, { at: [i * 1.9, 1.7, 3.6 + s * 2] })
    // Terminal with a curved glass front, and the control tower.
    kit.add(box(8.4, 2.1, 3.2), C.white, { at: [-1.4, 2.5, -3.4] })
    kit.add(box(9, 0.3, 3.9), C.teal, { at: [-1.4, 3.7, -3.3] })
    for (let i = 0; i < 7; i++) kit.light(box(0.86, 1.05, 0.1), C.screen, { at: [-4.8 + i * 1.13, 2.6, -1.76] })
    kit.add(drum(0.62, 0.86, 6.4, 10), C.white, { at: [6, 4.5, -3.2] })
    kit.light(drum(1.5, 1.12, 1.2, 10), C.screen, { at: [6, 8.2, -3.2] })
    kit.add(drum(1.72, 1.62, 0.34, 10), C.navy, { at: [6, 8.95, -3.2] })
    kit.add(drum(0.04, 0.04, 1.5, 5), C.rockDark, { at: [6, 9.8, -3.2] })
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
      kit.add(rough(new CylinderGeometry(2.7, 3.3, 2.2, 18, 1), 0.3, i + 2, 0.05), C.sand, { at: [x, -0.4, z] })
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
      kit.add(drum(0.1, 0.16, height, 5), C.white, { at: [Math.cos(a) * 0.85, 1.9 + height / 2, Math.sin(a) * 0.85], turn: [-Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1] })
    }
    for (let i = 0; i < 6; i++) {
      const w = 2.4 - i * 0.32
      kit.add(box(w, 0.13, w), i % 2 ? C.coral : C.white, { at: [0, 2.8 + i * 1.8, 0] })
    }
    kit.light(ball(0.42), C.lamp, { at: [0, 13.4, 0] })
    kit.add(box(2.6, 1.6, 2.2), C.white, { at: [3.6, 2.5, 1.2] }).add(box(3, 0.24, 2.6), C.teal, { at: [3.6, 3.4, 1.2] })
    kit.light(box(0.8, 0.6, 0.1), C.screen, { at: [3.4, 2.6, 2.34] })
    kit.add(dome(1.3), C.white, { at: [-3.7, 3.7, 1.4], turn: [2.3, 0, 0.4] }).add(drum(0.14, 0.22, 2, 6), C.rockDark, { at: [-3.8, 2.6, 1.2] })
    pine(kit, -4.6, 1.7, -2.6, 1.1)
    pine(kit, 4.4, 1.7, -3, 0.95)
    const group = kit.build()
    // Signals spreading out: live updates.
    const rings = [0, 1, 2].map((i) => {
      const material = flat('#ffffff', 0.5)
      const ring = new Mesh(new TorusGeometry(1, 0.045, 6, 48), material)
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
    ground(kit, 10, 4.6, { height: 1.1, plateau: 0.84 })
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
    kit.add(drum(0.12, 0.18, 6.5, 6), C.rockDark, { at: [-6.6, 4.4, 3.4] }).add(box(0.9, 0.55, 0.6), C.navy, { at: [-6.3, 7.6, 3.2], turn: [0.3, 0.9, 0] })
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
    kit.light(new CylinderGeometry(0.62, 0.62, 0.05, 20), '#fff6d8', { at: tilt(2.5, 1.4, 0.23), turn: [Math.PI / 2 - 0.2, 0, 0] })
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
    kit.add(rough(new ConeGeometry(7, 13, 11, 4), 0.9, 3.3, 0.5), C.rock, { at: [0, 7.6, -1.4] })
    kit.add(rough(new ConeGeometry(2.6, 4.7, 11, 2), 0.42, 3.3, 0.5), C.snow, { at: [0, 12.0, -1.4] })
    kit.add(rough(new ConeGeometry(4.4, 7.4, 9, 3), 0.7, 5.1, 0.5), C.rockDark, { at: [-5.4, 4.6, -3] })
    kit.add(rough(new ConeGeometry(1.5, 2.4, 9, 1), 0.2, 5.1, 0.4), C.snow, { at: [-5.4, 7.3, -3] })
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
    kit.add(drum(0.08, 0.1, 3.2, 6), C.white, { at: [0, 15.6, -1.4] })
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
    for (const s of [-0.27, 0.27]) kit.add(drum(0.07, 0.07, 0.5, 6), C.woodDark, { at: [2.6 + s, 4.24, 1.6], turn: [0, 0, Math.PI / 2] })
    kit.add(box(0.85, 3, 0.26), '#e2c08a', { at: [4.7, 2.85, 1.9], turn: [0, 0, -0.32] }).add(drum(0.12, 0.12, 1.4, 6), C.teal, { at: [5.37, 4.9, 1.9], turn: [0, 0, -0.32] })
    kit.add(ball(0.36, 2), C.coral, { at: [1, 1.6, 3.8] })
    // Badminton net, umbrella, a trophy and a campfire.
    for (const s of [-1, 1]) kit.add(drum(0.09, 0.1, 3, 6), C.white, { at: [-4.6 + s * 2.3, 2.6, -2.6] })
    for (let i = 0; i < 5; i++) kit.add(box(4.6, 0.05, 0.05), C.white, { at: [-4.6, 2.7 + i * 0.32, -2.6] })
    for (let i = 0; i < 12; i++) kit.add(box(0.05, 1.3, 0.05), C.white, { at: [-6.7 + i * 0.38, 3.33, -2.6] })
    kit.add(drum(0.08, 0.08, 4, 6), C.white, { at: [-3.4, 3, 3], turn: [0, 0, 0.12] })
    for (let i = 0; i < 8; i++) {
      const slice = new ConeGeometry(2.5, 1.1, 2, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4)
      kit.add(slice, i % 2 ? C.coral : C.white, { at: [-3.64, 5.1, 3], turn: [0, 0, 0.12] })
    }
    kit.add(box(2.7, 0.1, 1.2), C.tealLight, { at: [-3.2, 1.42, 4.5], turn: [0, 0.2, 0] })
    kit.add(drum(0.62, 0.3, 0.95, 10), '#e6bd55', { at: [0, 2.6, -1.4] }).add(drum(0.1, 0.1, 0.5, 6), '#e6bd55', { at: [0, 1.95, -1.4] }).add(box(0.8, 0.5, 0.8), C.navy, { at: [0, 1.55, -1.4] })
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
      kit.add(drum(0.05, 0.07, 1.7, 5), C.woodDark, { at: [x, 1.6, -0.8] }).light(ball(0.24), C.lamp, { at: [x, 2.55, -0.8] })
    }
    kit.add(drum(0.12, 0.14, 1.8, 6), C.woodDark, { at: [-side * 6.6, 2.3, 4.4] })
    kit.add(box(1.5, 0.95, 1), C.coral, { at: [-side * 6.6, 3.5, 4.4] }).add(new CylinderGeometry(0.5, 0.5, 1.5, 12), C.coral, { at: [-side * 6.6, 3.95, 4.4], turn: [0, 0, Math.PI / 2] })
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

/** A small airliner, nose towards +x. */
function plane(): Group {
  const kit = new Kit()
  kit.add(new CylinderGeometry(0.62, 0.62, 4.6, 12), C.white, { turn: [0, 0, Math.PI / 2] })
  kit.add(new SphereGeometry(0.62, 12, 8), C.white, { at: [2.3, 0, 0], scale: [1.5, 1, 1] })
  kit.add(new ConeGeometry(0.62, 1.9, 12), C.white, { at: [-3.2, 0.12, 0], turn: [0, 0, Math.PI / 2] })
  kit.light(box(0.42, 0.26, 0.86), C.screen, { at: [2.62, 0.26, 0] })
  for (const s of [-1, 1]) {
    const wing = box(1.2, 0.12, 4)
    const p = wing.getAttribute('position')
    // Taper and sweep the tip.
    for (let i = 0; i < p.count; i++) if (p.getZ(i) * s > 0) p.setX(i, p.getX(i) * 0.45 - 1.1)
    kit.add(wing, C.tealLight, { at: [0.2, -0.16, s * 2.2] })
    kit.add(drum(0.24, 0.24, 0.9, 8), C.navy, { at: [0.35, -0.46, s * 1.7], turn: [0, 0, Math.PI / 2] })
    kit.add(box(0.7, 0.1, 1.3), C.tealLight, { at: [-3.4, 0.25, s * 0.75] })
    for (let i = 0; i < 7; i++) kit.light(box(0.2, 0.2, 0.05), C.screen, { at: [-1.6 + i * 0.5, 0.16, s * 0.61] })
  }
  const fin = box(1.1, 1.6, 0.14)
  const q = fin.getAttribute('position')
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setX(i, q.getX(i) * 0.55 - 0.5)
  kit.add(fin, C.coral, { at: [-3.1, 1.15, 0] })
  return kit.build()
}

function balloon(a: string, b: string): Group {
  const kit = new Kit()
  const gores = 10
  for (let i = 0; i < gores; i++) {
    const slice = new SphereGeometry(2, 2, 9, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores)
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
  const hull = box(4.6, 1.1, 1.9)
  const shaped = new BufferGeometry().copy(hull)
  const p = shaped.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    if (x > 0) p.setXYZ(i, x + (y > 0 ? 0.9 : -0.1), y + (y > 0 ? 0.28 : 0), z * 0.1)
    else p.setXYZ(i, x, y, z * (y > 0 ? 0.92 : 0.6))
  }
  const middle = box(1.6, 1.1, 2.05)
  const m = middle.getAttribute('position')
  for (let i = 0; i < m.count; i++) if (m.getY(i) < 0) m.setZ(i, m.getZ(i) * 0.62)
  kit.add(shaped, C.teal, { at: [0, 0.35, 0] }).add(middle, C.teal, { at: [-0.35, 0.35, 0] })
  const deck = box(4.3, 0.12, 1.7)
  const d = deck.getAttribute('position')
  for (let i = 0; i < d.count; i++) if (d.getX(i) > 0) d.setXYZ(i, d.getX(i) + 0.7, d.getY(i) + 0.16, d.getZ(i) * 0.12)
  kit.add(deck, '#dcb98a', { at: [0, 0.93, 0] })
  kit.add(box(1.5, 0.8, 1.1), C.white, { at: [-1.1, 1.35, 0] }).add(box(1.7, 0.14, 1.3), C.navy, { at: [-1.1, 1.8, 0] })
  for (const s of [-1, 1]) kit.light(box(0.42, 0.32, 0.06), C.lamp, { at: [-1, 1.4, s * 0.56] })
  kit.add(drum(0.06, 0.09, 6.2, 6), C.wood, { at: [0.35, 4, 0] }).add(drum(0.05, 0.05, 2.9, 5), C.wood, { at: [-1, 2.25, 0], turn: [0, 0, Math.PI / 2] })
  kit.light(ball(0.16, 0), C.lamp, { at: [0.35, 7.2, 0] })
  const sail = (points: [number, number][], belly: number) => {
    const [a, b, c] = points
    const out: number[] = []
    const n = 6
    const at = (i: number, j: number) => {
      const u = i / n
      const v = j / n
      const x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v
      const y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v
      return [x, y, belly * 27 * u * v * (1 - u - v) + belly * 1.6 * (u + v) * (1 - u - v)]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++) {
        const tris = [[at(i, j), at(i + 1, j), at(i, j + 1)]]
        if (i + j < n - 1) tris.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
        for (const t of tris) out.push(...t.flat(), ...[...t].reverse().flat())
      }
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(new Float32Array(out), 3))
    shape.setAttribute('uv', new BufferAttribute(new Float32Array((out.length / 3) * 2), 2))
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
