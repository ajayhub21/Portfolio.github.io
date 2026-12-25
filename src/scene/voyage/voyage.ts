import {
  AmbientLight,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  BufferAttribute,
  BufferGeometry,
} from 'three'
import type { Stop } from '../../data/voyage'
import { createBoat, createIsland, createMarker, framing, type Island } from './islands'
import { Kit, ball, glowing, random } from './kit'
import { layOut, routeThrough, voyageAt, type Pinned } from './route'
import { createSky, daylight, moonlight, type Hour } from './sky'
import { createStones } from './stones'
import { createRouteLine, createWater, swell, type SharedUniforms } from './water'

export interface VoyageOptions {
  stops: Stop[]
  day: boolean
  reducedMotion: boolean
  /** The page's steps, one per stop, in the same order. */
  steps: HTMLElement[]
  onReady?: () => void
}

export interface VoyageHandle {
  setDay(day: boolean): void
  destroy(): void
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Parts of the page where a click means something else. */
const notSea = 'a, button, input, textarea, select, label, img, dialog, header, footer, [role="dialog"], [data-fade]'

/** Most pixels drawn per frame, so large and high-density screens stay smooth. */
const MAX_PIXELS = 2_600_000

/**
 * The 3D sea journey behind the page: a boat sails from island to island as the page scrolls, in one
 * continuous camera move. Returns null without usable WebGL; the painted CSS sea then stays.
 */
export async function createVoyage(canvas: HTMLCanvasElement, options: VoyageOptions): Promise<VoyageHandle | null> {
  let renderer: WebGLRenderer
  try {
    // No graphics card means no scene; the painted sea is kinder to those devices.
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: false, failIfMajorPerformanceCaveat: true })
    if (!context) return null
    renderer = new WebGLRenderer({ canvas, context, antialias: true })
  } catch {
    return null
  }
  const still = options.reducedMotion
  const small = window.matchMedia('(max-width: 820px)').matches
  // Chromium reports memory in GB. On modest computers a lighter picture matters more than a sharper one.
  const modest = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4
  // Checking for shader errors makes the browser wait for the graphics card; only useful while developing.
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 1, 1, 1000)
  const places = layOut(options.stops)
  const route = routeThrough(places)
  const lastStop = places.length - 1

  const shared: SharedUniforms = {
    time: { value: 0 },
    haze: { value: new Color() },
    hazeRange: { value: new Vector2(95, 330) },
    night: { value: options.day ? 0 : 1 },
  }
  // Solid things fade into the horizon like the water does.
  const fog = new Fog('#ffffff', shared.hazeRange.value.x, shared.hazeRange.value.y)
  scene.fog = fog
  const sky = createSky(shared)
  const line = createRouteLine(shared, route)
  scene.add(sky.mesh, line.mesh)

  const sun = new DirectionalLight('#ffffff', 2.4)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small || modest ? 1024 : 2048)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -30
  sun.shadow.camera.right = sun.shadow.camera.top = 30
  sun.shadow.camera.far = 160
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.radius = 3
  const fill = new HemisphereLight('#ffffff', '#88aa99', 1.5)
  const lift = new AmbientLight('#ffffff', 0.25)
  scene.add(sun, sun.target, fill, lift)

  let time = 14
  /** How much the boat is rocking from stones landing beside it. */
  let rock = 0
  const boat = createBoat()
  scene.add(boat.group)
  const marker = createMarker()
  scene.add(marker)

  // Islands -------------------------------------------------------------------------------------
  const islands: (Island | undefined)[] = []
  const buildIsland = (i: number) => {
    const place = places[i]
    const island = createIsland(options.stops[i].island, place.side)
    island.group.position.copy(place.island)
    island.group.position.y = 0.35
    return island
  }
  const first = clamp(Math.round(currentStop()), 0, lastStop)
  islands[first] = buildIsland(first)
  scene.add(islands[first].group)

  // Sizes are fixed per kind, so the camera's path can be planned before every island is built.
  const views = options.stops.map((stop, i) => {
    const { focus, distance, radius } = framing[stop.island]
    const place = places[i]
    const target = place.boat.clone().lerp(place.island, 0.7)
    target.y = focus
    return { target, distance: distance * (i === 0 ? 1.16 : 1), yaw: place.side * 0.16, pitch: i === 0 ? 0.13 : 0.21, side: place.side, radius }
  })
  const targets = new CatmullRomCurve3(views.map((view) => view.target), false, 'catmullrom', 0.5)
  const shores = places.map((place, i) => new Vector3(place.island.x, place.island.z, views[i].radius * 1.06))
  const stones = createStones(scene, shores, (x, z) => swell(x, z, time))
  const water = createWater(shared, shores, stones.drops)
  scene.add(water.mesh)

  // Clouds and gulls ----------------------------------------------------------------------------
  const cloudMaterial = new MeshLambertMaterial({ vertexColors: true })
  const clouds: Group[] = []
  const rand = random(21)
  const puffs = [0, 1, 2].map((kind) => {
    const kit = new Kit()
    for (let i = 0; i < 6 + kind; i++) {
      const x = (i - 3 - kind / 2) * 3.1
      const size = 3.6 - Math.abs(x) * 0.17 + rand() * 1.2
      kit.add(ball(size, 2), '#ffffff', { at: [x, rand() * 1.3, (rand() - 0.5) * 3], scale: [1.15, 0.68, 1] })
    }
    const cloud = kit.build()
    cloud.traverse((part) => {
      if (part instanceof Mesh) {
        part.material = cloudMaterial
        part.castShadow = part.receiveShadow = false
      }
    })
    return cloud
  })
  for (let i = 0; i < 26; i++) {
    const cloud = puffs[i % 3].clone()
    const side = i % 2 ? 1 : -1
    cloud.position.set(side * (58 + rand() * 95), 34 + rand() * 24, 10 - i * ((lastStop * 74 + 150) / 26) - rand() * 18)
    cloud.scale.setScalar(0.8 + rand() * 1.1)
    clouds.push(cloud)
    scene.add(cloud)
  }
  const gullMaterial = new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide })
  const wingShape = new BufferGeometry()
  wingShape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.32, 0, 0, 0.34, 1.15, 0.12, 0.05, 1.15, 0.12, 0.05, 0, 0, 0.34, 1.9, -0.04, 0.42]), 3))
  const gulls = Array.from({ length: still ? 0 : 6 }, (_, i) => {
    const bird = new Group()
    const wings = [1, -1].map((side) => {
      const wing = new Mesh(wingShape, gullMaterial)
      wing.scale.x = side * 0.62
      bird.add(wing)
      return wing
    })
    bird.scale.setScalar(0.75)
    scene.add(bird)
    return { bird, wings, phase: i * 1.9, reach: 15 + i * 3, height: 15 + (i % 3) * 2.2 }
  })

  // State ---------------------------------------------------------------------------------------
  let pinned: Pinned[] = []
  let width = 0
  let height = 0
  let portrait = false
  let quality = 1
  let at = first
  let night = shared.night.value
  let nightGoal = night
  let raf = 0
  let running = false
  let shown = false
  let last = 0
  let average = 16
  let settled = 0
  let destroyed = false
  const pointer = new Vector2()
  const lean = new Vector2()

  function currentStop() {
    return voyageAt(window.scrollY, measure())
  }

  function measure(): Pinned[] {
    const view = window.innerHeight
    return options.steps.map((step) => {
      const box = step.getBoundingClientRect()
      const start = box.top + window.scrollY
      return { start, end: start + Math.max(0, box.height - view) }
    })
  }

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    pinned = measure()
    let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2) * quality
    const most = modest ? MAX_PIXELS / 2 : MAX_PIXELS
    if (w * h * ratio * ratio > most) ratio = Math.sqrt(most / (w * h))
    if (w === width && h === height && Math.abs(renderer.getPixelRatio() - ratio) < 0.01) return
    width = w
    height = h
    portrait = w / h < 0.95
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = portrait ? 46 : 36
    draw()
  }

  const tint = { a: new Color(), b: new Color(), c: new Color(), d: new Color() }
  /** The colour of `key` now: between two hours of the day, and between day and night. */
  const colorOf = (key: keyof Hour, progress: number, into: Color) => {
    const p = clamp(progress) * (daylight.length - 1)
    const i = Math.min(daylight.length - 2, Math.floor(p))
    const t = smooth(p - i)
    tint.a.set(daylight[i][key]).lerp(tint.b.set(daylight[i + 1][key]), t)
    tint.c.set(moonlight[i][key]).lerp(tint.d.set(moonlight[i + 1][key]), t)
    return into.copy(tint.a).lerp(tint.c, night)
  }

  const paint = (progress: number) => {
    colorOf('horizon', progress, shared.haze.value)
    fog.color.copy(shared.haze.value)
    colorOf('top', progress, sky.uniforms.top.value)
    colorOf('sun', progress, sky.uniforms.sun.value)
    colorOf('deep', progress, water.uniforms.deep.value)
    colorOf('shallow', progress, water.uniforms.shallow.value)
    colorOf('sun', progress, water.uniforms.glint.value).multiplyScalar(0.55 + 0.1 * night)
    colorOf('sunlight', progress, sun.color)
    colorOf('bounce', progress, fill.color)
    colorOf('ground', progress, fill.groundColor)
    sun.intensity = 2.5 - 1.1 * night
    fill.intensity = 1.55 + 0.1 * night
    glowing.color.setScalar(0.86 + 0.24 * night)
    cloudMaterial.emissive.copy(shared.haze.value).multiplyScalar(0.42 - 0.2 * night)
    cloudMaterial.color.setScalar(1 - 0.5 * night)
    gullMaterial.color.setScalar(1 - 0.45 * night)
    line.uniforms.ahead.value.set('#ffffff')
    line.uniforms.done.value.set('#ffffff').lerp(tint.a.set('#7ff0e0'), night)
    const beam = marker.material as MeshBasicMaterial
    beam.color.set('#ffffff').lerp(tint.a.set('#7ff0e0'), night)
  }

  const toSun = new Vector3()
  const lightWay = new Vector3()
  const focus = new Vector3()
  const spot = new Vector3()
  const way = new Vector3()

  const draw = () => {
    if (destroyed || !width) return
    shared.time.value = time
    shared.night.value = night
    const progress = at / lastStop
    paint(progress)

    // Boat: on the route, riding the swell and heeling a little as it turns.
    route.getPoint(progress, spot)
    route.getTangent(clamp(progress, 0.001, 0.999), way)
    const heading = Math.atan2(way.z, way.x)
    const up = swell(spot.x, spot.z, time)
    boat.group.position.set(spot.x, up * 0.8 + 0.12, spot.z)
    boat.group.rotation.set(Math.sin(time * 1.1) * 0.05 + Math.sin(time * 6) * 0.16 * rock, -heading, (swell(spot.x + way.x * 2, spot.z + way.z * 2, time) - up) * 0.3, 'YXZ')
    boat.wave(time)
    water.uniforms.boat.value.set(spot.x, spot.z, heading, 0)
    line.uniforms.travelled.value = progress - 0.0012

    // The next place to stop.
    const goal = clamp(Math.floor(at + 0.92), 0, lastStop)
    marker.position.copy(places[goal].boat)
    marker.position.y = swell(marker.position.x, marker.position.z, time) + 0.25
    const pulse = 1 + 0.08 * Math.sin(time * 2)
    marker.scale.setScalar(pulse)
    ;(marker.material as MeshBasicMaterial).opacity = 0.65 * smooth(clamp(Math.abs(at - goal) * 5))

    islands.forEach((island, i) => {
      if (!island) return
      const away = i - at
      island.group.visible = away > -1.6 && away < 4.6
      if (island.group.visible) island.update?.({ time, night, near: still ? (Math.abs(away) < 0.5 ? 1 : 0) : smooth(clamp((0.95 - Math.abs(away)) / 0.8)) })
    })

    // Camera: between the views of the two nearest stops, rising a little on the way.
    const i = Math.min(lastStop - 1, Math.floor(at))
    const t = at - i
    const e = smooth(t)
    const from = views[i]
    const to = views[i + 1]
    const mix = (a: number, b: number) => a + (b - a) * e
    targets.getPoint(progress, focus)
    const crossing = Math.sin(t * Math.PI)
    let distance = mix(from.distance, to.distance) + crossing * 13
    if (portrait) {
      // Step back far enough for the island and boat to fit across a narrow screen.
      const across = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
      distance = Math.max(distance, (mix(from.radius, to.radius) * 2 + 19) / across)
    }
    const yaw = mix(from.yaw, to.yaw) + lean.x * 0.05
    const pitch = mix(from.pitch, to.pitch) + crossing * 0.05 - lean.y * 0.025
    camera.position.set(
      focus.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      focus.y + Math.sin(pitch) * distance,
      focus.z + Math.cos(yaw) * Math.cos(pitch) * distance,
    )
    camera.lookAt(focus)
    // Slide the picture so the island sits beside the words (or above them on a phone).
    const side = mix(from.side, to.side)
    if (portrait) camera.setViewOffset(width, height, -side * width * 0.05, height * 0.21, width, height)
    else camera.setViewOffset(width, height, -side * width * 0.2, height * 0.015, width, height)
    camera.updateMatrixWorld()

    // The sun stands high in the first half and sinks towards the end.
    toSun.set(0.2, 0.165 - 0.085 * progress, -1).normalize()
    sky.uniforms.toSun.value.copy(toSun)
    sky.mesh.position.copy(camera.position)
    water.uniforms.light.value.copy(toSun)
    water.mesh.position.set(Math.round(focus.x / 8) * 8, 0, Math.round(focus.z / 8) * 8)
    lightWay.set(0.55, 0.95 - 0.3 * progress, 0.42).normalize()
    sun.target.position.set(focus.x, 0, focus.z)
    sun.position.copy(sun.target.position).addScaledVector(lightWay, 80)

    for (const { bird, wings, phase, reach, height: h } of gulls) {
      const a = time * 0.34 + phase
      bird.position.set(focus.x + Math.cos(a) * reach, h + Math.sin(time * 0.8 + phase), focus.z - 4 + Math.sin(a) * reach * 0.8)
      bird.rotation.set(0, -a - Math.PI, 0.25)
      const flap = Math.sin(time * 7 + phase * 3) * 0.42 * (0.4 + 0.6 * Math.max(0, Math.sin(time * 0.5 + phase)))
      wings[0].rotation.z = flap
      wings[1].rotation.z = -flap
    }

    renderer.render(scene, camera)
    if (!shown) {
      shown = true
      options.onReady?.()
    }
  }

  /** Fewer pixels when frames take too long; more again when there is room. */
  const adapt = (now: number, dt: number) => {
    average += (dt - average) * 0.05
    if (now - settled < 2000) return
    if (average > 27 && quality > 0.5) quality *= 0.82
    else return
    settled = now
    resize()
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    // A frame's timestamp can be slightly earlier than the moment the loop was started.
    const dt = clamp(now - last, 0, 100)
    last = now
    time += dt / 1000
    night += (nightGoal - night) * (1 - Math.exp(-dt / 420))
    // The page may be scrolled in steps (touch, keyboard); the boat always glides.
    const goal = voyageAt(window.scrollY, pinned)
    at += (goal - at) * (1 - Math.exp(-dt / 130))
    if (Math.abs(goal - at) < 0.0002) at = goal
    lean.lerp(pointer, 1 - Math.exp(-dt / 500))
    clouds.forEach((cloud, i) => (cloud.position.x += (dt / 1000) * (0.35 + (i % 4) * 0.12)))
    rock *= Math.exp(-dt / 700)
    stones.update(time, night, (at, strength) => {
      rock = Math.min(1, rock + strength * clamp(1 - at.distanceTo(boat.group.position) / 14))
    })
    adapt(now, dt)
    draw()
  }

  const start = () => {
    if (running || still || document.hidden || destroyed) return
    running = true
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  const stop = () => {
    running = false
    cancelAnimationFrame(raf)
  }
  /** Reduced motion: no movement at all, just the view of the stop being read. */
  const drawStill = () => {
    if (!still) return
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      at = Math.round(voyageAt(window.scrollY, pinned))
      night = nightGoal
      draw()
    })
  }

  // A click or tap on open water throws a stone there. Anything else on the page keeps its click.
  const sea = new Plane(new Vector3(0, 1, 0), 0)
  const ray = new Raycaster()
  const press = { x: 0, y: 0, at: 0 }
  let thrown = 0
  const onDown = (event: PointerEvent) => {
    press.x = event.clientX
    press.y = event.clientY
    press.at = event.isPrimary && event.button === 0 ? performance.now() : 0
  }
  const onUp = (event: PointerEvent) => {
    // Not a drag, a scroll or a long press.
    if (performance.now() - press.at > 500 || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) return
    if (!running || !shown || !(event.target instanceof Element) || event.target.closest(notSea)) return
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * 2 - 1
    ray.setFromCamera(new Vector2(x, 1 - ((event.clientY - box.top) / box.height) * 2), camera)
    const aim = ray.ray.intersectPlane(sea, new Vector3())
    const far = aim?.distanceTo(camera.position) ?? Infinity
    if (!aim || far > 190) return
    // Islands and the boat are in the way of the water behind them.
    const solidThings = [boat.group, ...islands.flatMap((island) => (island?.group.visible ? [island.group] : []))]
    if (ray.intersectObjects(solidThings, true).some((hit) => hit.object.castShadow && hit.distance < far)) return
    // It comes from the viewer's hand, just below the picture.
    ray.setFromCamera(new Vector2(x * 0.5, -1.25), camera)
    stones.throwAt(ray.ray.at(12, new Vector3()), aim, time)
    canvas.dataset.stones = String(++thrown)
  }

  const onVisibility = () => (document.hidden ? stop() : start())
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
  }
  const onLost = (event: Event) => {
    event.preventDefault()
    stop()
  }
  const onRestored = () => (still ? drawStill() : start())
  const sizes = new ResizeObserver(() => {
    resize()
    drawStill()
  })
  sizes.observe(canvas)
  sizes.observe(document.body)
  window.addEventListener('scroll', drawStill, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  if (!still) {
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const destroy = () => {
    destroyed = true
    stop()
    sizes.disconnect()
    window.removeEventListener('scroll', drawStill)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
    scene.traverse((part) => {
      if (part instanceof Mesh) part.geometry.dispose()
    })
    renderer.dispose()
  }

  // Let the graphics card prepare its programs in the background; drawing first would freeze the page.
  await renderer.compileAsync(scene, camera)
  resize()
  start()
  drawStill()

  // Build the other islands one at a time, nearest first, so the page never freezes.
  const order = places.map((_, i) => i).filter((i) => i !== first)
  order.sort((a, b) => Math.abs(a - first) - Math.abs(b - first))
  void (async () => {
    for (const i of order) {
      await breathe()
      if (destroyed) return
      const island = buildIsland(i)
      await renderer.compileAsync(island.group, camera, scene)
      if (destroyed) return
      scene.add(island.group)
      islands[i] = island
    }
    drawStill()
  })()

  return {
    setDay(day) {
      nightGoal = day ? 0 : 1
      drawStill()
    },
    destroy,
  }
}
