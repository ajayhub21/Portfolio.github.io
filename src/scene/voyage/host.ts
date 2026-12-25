import type { Stop } from '../../data/voyage'
import type { View, VoyageControls, VoyageEvents, VoyageOptions } from './voyage'
import type { FromWorker, ToWorker } from './voyage.worker'

/** Parts of the page where a click means something else than throwing a stone. */
const notSea = 'a, button, input, textarea, select, label, img, dialog, header, footer, [role="dialog"], [data-fade]'

export interface Host {
  setDay(day: boolean): void
  destroy(): void
}

/** The scene in a worker where the browser can draw from one, otherwise on the page's own thread. */
function connect(canvas: HTMLCanvasElement, options: VoyageOptions, events: VoyageEvents): VoyageControls {
  if (typeof Worker === 'function' && 'transferControlToOffscreen' in canvas) {
    const worker = new Worker(new URL('./voyage.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => events[data]()
    const send = (message: ToWorker, transfer: Transferable[] = []) => worker.postMessage(message, transfer)
    const start = canvas.transferControlToOffscreen()
    send({ start, options }, [start])
    return {
      view: (...args) => send({ call: 'view', args }),
      scroll: (...args) => send({ call: 'scroll', args }),
      day: (...args) => send({ call: 'day', args }),
      lean: (...args) => send({ call: 'lean', args }),
      press: (...args) => send({ call: 'press', args }),
      pace: (...args) => send({ call: 'pace', args }),
      visible: (...args) => send({ call: 'visible', args }),
      destroy: () => worker.terminate(),
    }
  }

  const voyage = import('./voyage')
    .then(({ createVoyage }) => createVoyage(canvas, options, events))
    // The download failed: the painted sea stays.
    .catch(() => null)
  return {
    view: (view) => void voyage.then((v) => v?.view(view)),
    scroll: (y) => void voyage.then((v) => v?.scroll(y)),
    day: (day) => void voyage.then((v) => v?.day(day)),
    lean: (x, y) => void voyage.then((v) => v?.lean(x, y)),
    press: (x, y) => void voyage.then((v) => v?.press(x, y)),
    pace: (ms) => void voyage.then((v) => v?.pace(ms)),
    visible: (visible) => void voyage.then((v) => v?.visible(visible)),
    destroy: () => void voyage.then((v) => v?.destroy()),
  }
}

/** Starts the voyage on `canvas` and keeps it informed about the page: scrolling, size, pointer, theme. */
export function startVoyage(canvas: HTMLCanvasElement, stops: Stop[], day: boolean, onReady: () => void): Host {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const steps = stops.flatMap(({ id }) => document.querySelector<HTMLElement>(`[data-stop="${id}"]`) ?? [])
  const measure = (): View => ({
    width: canvas.clientWidth || window.innerWidth,
    height: canvas.clientHeight || window.innerHeight,
    density: window.devicePixelRatio || 1,
    pinned: steps.map((step) => {
      const box = step.getBoundingClientRect()
      const start = box.top + window.scrollY
      return { start, end: start + Math.max(0, box.height - window.innerHeight) }
    }),
  })

  let thrown = 0
  let ready = false
  const options = { stops, day, still, small: window.matchMedia('(max-width: 820px)').matches, view: measure(), scroll: window.scrollY }
  const voyage = connect(canvas, options, {
    ready() {
      ready = true
      onReady()
    },
    thrown: () => void (canvas.dataset.stones = String(++thrown)),
  })

  const listening = new AbortController()
  const on = <K extends keyof WindowEventMap>(type: K, listener: (event: WindowEventMap[K]) => void) =>
    window.addEventListener(type, listener, { passive: true, signal: listening.signal })

  // The scene and the page share one graphics card. While the page scrolls, tell the scene how it is
  // coping, so the scene can draw a little less finely before scrolling stutters.
  let timing = 0
  let scrolled = 0
  const time = () => {
    let last = 0
    let frames: number[] = []
    const next = (now: number) => {
      if (last) frames.push(now - last)
      last = now
      if (frames.length === 20) {
        voyage.pace(frames.sort((a, b) => a - b)[10])
        frames = []
      }
      timing = now - scrolled < 200 ? requestAnimationFrame(next) : 0
    }
    timing = requestAnimationFrame(next)
  }
  on('scroll', () => {
    voyage.scroll(window.scrollY)
    scrolled = performance.now()
    if (!timing && !still) time()
  })
  document.addEventListener('visibilitychange', () => voyage.visible(!document.hidden), { signal: listening.signal })
  // Page zoom changes the density without always changing the canvas, so listen to the window as well.
  on('resize', () => voyage.view(measure()))
  const sizes = new ResizeObserver(() => voyage.view(measure()))
  sizes.observe(canvas)
  sizes.observe(document.body)

  if (!still) {
    on('pointermove', (event) => {
      if (event.pointerType === 'mouse') voyage.lean((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
    })
    // A click or tap on open water throws a stone there. Anything else on the page keeps its click.
    let down = { x: 0, y: 0, at: -Infinity }
    on('pointerdown', (event) => {
      down = { x: event.clientX, y: event.clientY, at: event.isPrimary && event.button === 0 ? performance.now() : -Infinity }
    })
    on('pointerup', (event) => {
      // Not a drag, a scroll or a long press.
      if (performance.now() - down.at > 500 || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10) return
      if (!ready || !(event.target instanceof Element) || event.target.closest(notSea)) return
      const box = canvas.getBoundingClientRect()
      voyage.press(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    })
  }

  return {
    setDay: (day) => voyage.day(day),
    destroy() {
      listening.abort()
      cancelAnimationFrame(timing)
      sizes.disconnect()
      voyage.destroy()
    },
  }
}
