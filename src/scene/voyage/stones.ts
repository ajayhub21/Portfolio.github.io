import { InstancedMesh, Matrix4, MeshBasicMaterial, Vector3, Vector4, type Color, type Scene } from 'three'
import { C, Kit, ball, boulder, rough } from './kit'

/** Rings on the water that can be seen at once. */
export const DROPS = 12
const DROPLETS = 72
const GRAVITY = 15

/** Where a stone touches the water: where it was aimed, then two shorter skips onward. */
export function skips(aim: Vector3, way: Vector3, shores: Vector3[]): Vector3[] {
  const points = [aim]
  for (const reach of [4.6, 2.8]) {
    const next = points[points.length - 1].clone().addScaledVector(way, reach)
    // A stone doesn't skip up a beach.
    if (shores.some((shore) => Math.hypot(next.x - shore.x, next.z - shore.y) < shore.z * 1.1)) break
    points.push(next)
  }
  return points
}

/** Stones thrown into the sea: they fly in from the viewer, skip, and leave spray and rings. */
export function createStones(scene: Scene, shores: Vector3[], level: (x: number, z: number) => number) {
  /** x, z, time and strength of each landing, read by the water shader. */
  const drops = Array.from({ length: DROPS }, () => new Vector4())
  let nextDrop = 0

  const stones = Array.from({ length: 4 }, (_, i) => {
    const model = new Kit().add(rough(boulder(0.42), 0.1, i), C.rock, { scale: [1.2, 0.7, 1] }).build()
    model.visible = false
    scene.add(model)
    return { model, path: [] as { from: Vector3; to: Vector3; height: number; start: number; end: number; strength: number }[] }
  })
  let nextStone = 0

  const material = new MeshBasicMaterial({ color: '#ffffff', fog: false })
  const spray = new InstancedMesh(ball(0.2, 0), material, DROPLETS)
  spray.frustumCulled = false
  scene.add(spray)
  const droplets = Array.from({ length: DROPLETS }, () => ({ from: new Vector3(), speed: new Vector3(), start: -10, size: 0 }))
  let nextDroplet = 0
  const matrix = new Matrix4()

  const land = (at: Vector3, strength: number, time: number) => {
    drops[nextDrop].set(at.x, at.z, time, strength)
    nextDrop = (nextDrop + 1) % DROPS
    const count = Math.round(16 * strength)
    for (let i = 0; i < count; i++) {
      const droplet = droplets[nextDroplet]
      nextDroplet = (nextDroplet + 1) % DROPLETS
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const out = (0.8 + Math.random() * 1.6) * strength
      droplet.from.set(at.x, level(at.x, at.z), at.z)
      droplet.speed.set(Math.cos(angle) * out, (5 + Math.random() * 4.4) * strength, Math.sin(angle) * out)
      droplet.start = time
      droplet.size = (0.6 + Math.random() * 0.9) * (0.5 + strength / 2)
    }
  }

  return {
    drops,
    /** Throw one from `hand` so that it first touches the water at `aim`. */
    throwAt(hand: Vector3, aim: Vector3, time: number) {
      const stone = stones[nextStone]
      nextStone = (nextStone + 1) % stones.length
      const way = aim.clone().sub(hand).setY(0).normalize()
      let from = hand
      let start = time
      stone.path = skips(aim, way, shores).map((to, i) => {
        const seconds = i ? 0.42 - i * 0.06 : 0.62
        const flight = { from, to, height: i ? 1.5 / i : 2.2, start, end: start + seconds, strength: [1, 0.6, 0.4][i] }
        from = to
        start = flight.end
        return flight
      })
    },
    /** Move everything on; `landed` hears about each touch of the water. */
    update(time: number, night: number, landed: (at: Vector3, strength: number) => void) {
      for (const { model, path } of stones) {
        while (path.length && time >= path[0].end) {
          const { to, strength } = path.shift()!
          land(to, strength, time)
          landed(to, strength)
        }
        model.visible = path.length > 0
        if (!path.length) continue
        const { from, to, height, start, end } = path[0]
        const t = Math.max(0, (time - start) / (end - start))
        model.position.lerpVectors(from, to, t)
        model.position.y += 4 * height * t * (1 - t)
        model.rotation.set(time * 9, time * 5, 0)
      }
      droplets.forEach(({ from, speed, start, size }, i) => {
        const age = time - start
        const y = speed.y * age - (GRAVITY * age * age) / 2
        // Gone once back in the water.
        const shown = age >= 0 && age < 2 && y > -0.1 ? size : 0
        matrix.makeScale(shown, shown, shown).setPosition(from.x + speed.x * age, from.y + y, from.z + speed.z * age)
        spray.setMatrixAt(i, matrix)
      })
      spray.instanceMatrix.needsUpdate = true
      ;(material.color as Color).setScalar(1 - 0.3 * night)
    },
  }
}
