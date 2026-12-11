import { fragmentShader, vertexShader } from './ocean.frag'

export interface OceanOptions {
  day: boolean
  reducedMotion: boolean
  /** Called after the first frame is drawn, so the canvas can fade in. */
  onReady?: () => void
}

export interface OceanHandle {
  setDay(day: boolean): void
  destroy(): void
}

const UNIFORMS = [
  'uRes',
  'uTime',
  'uDay',
  'uDive',
  'uDepth',
  'uScroll',
  'uPointer',
  'uLight',
  'uHorizon',
  'uBodyScale',
  'uBodyAlpha',
] as const
type UniformName = (typeof UNIFORMS)[number]

/** Most pixels we will shade per frame; the ocean is soft, so upscaling hides well. */
const MAX_PIXELS = 1_000_000
const FROZEN_TIME = 14

const COMPLETION_STATUS_KHR = 0x91b1

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

/**
 * Compiles and links the program. With KHR_parallel_shader_compile the driver works in the
 * background and we poll, so the page stays responsive while the shader builds.
 */
async function buildProgram(gl: WebGLRenderingContext): Promise<WebGLProgram | null> {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const vs = createShader(gl, gl.VERTEX_SHADER, vertexShader)
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShader)
  const program = gl.createProgram()
  if (!vs || !fs || !program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)

  if (parallel) {
    while (!gl.getProgramParameter(program, COMPLETION_STATUS_KHR)) {
      await new Promise((resolve) => setTimeout(resolve, 40))
      if (gl.isContextLost()) return null
    }
  }

  const ok = gl.getProgramParameter(program, gl.LINK_STATUS)
  if (!ok) {
    console.warn('Ocean shader failed to build:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program))
  }
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  return ok ? program : null
}

interface Framing {
  /** Resting screen position of the sun/moon (y in -1..1, x scaled by aspect). */
  light: [number, number]
  horizon: number
  /** Sun/moon size relative to desktop. */
  bodyScale: number
  /** Scroll range, in viewport heights, over which the sun/moon fades out before text reaches it. */
  fade: [number, number]
}

/** Where the sun/moon and horizon sit on screen, by viewport shape. */
function framing(aspect: number): Framing {
  if (aspect >= 1.1) return { light: [aspect * 0.5, 0.45], horizon: -0.3, bodyScale: 1, fade: [0.15, 0.6] }
  if (aspect >= 0.7) return { light: [aspect * 0.56, 0.72], horizon: -0.5, bodyScale: 0.8, fade: [0.04, 0.28] }
  return { light: [aspect * 0.66, 0.8], horizon: -0.62, bodyScale: 0.58, fade: [0.02, 0.18] }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * Renders the animated sea into `canvas`. Returns null when WebGL is unavailable,
 * in which case the CSS fallback behind the canvas stays visible.
 */
export async function createOcean(canvas: HTMLCanvasElement, options: OceanOptions): Promise<OceanHandle | null> {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'default',
    // No GPU (software rendering) → no context; the painted CSS sea is kinder to those devices.
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null

  let program: WebGLProgram | null = null
  const loc = {} as Record<UniformName, WebGLUniformLocation | null>

  const setup = async (): Promise<boolean> => {
    const prog = await buildProgram(gl)
    if (!prog) return false
    program = prog
    gl.useProgram(prog)

    // One triangle that covers the screen.
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    for (const name of UNIFORMS) loc[name] = gl.getUniformLocation(prog, name)
    return true
  }

  if (!(await setup())) return null

  const reduced = options.reducedMotion
  let quality = 0.6
  let width = 0
  let height = 0
  let docHeight = document.documentElement.scrollHeight
  let dayTarget = options.day ? 1 : 0
  let day = dayTarget
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let raf = 0
  let running = false
  let readyFired = false
  let last = performance.now()
  let elapsed = 0
  let frameAvg = 16
  let lastQualityChange = 0
  let lastDowngrade = -Infinity
  let dirty = true
  // Declared before resize() so a resize can redraw at once (see below).
  let draw: () => void = () => {}

  const resize = () => {
    const cssW = canvas.clientWidth || window.innerWidth
    const cssH = canvas.clientHeight || window.innerHeight
    let ratio = quality * Math.min(window.devicePixelRatio || 1, 2)
    const pixels = cssW * cssH * ratio * ratio
    if (pixels > MAX_PIXELS) ratio *= Math.sqrt(MAX_PIXELS / pixels)
    const w = Math.max(1, Math.round(cssW * ratio))
    const h = Math.max(1, Math.round(cssH * ratio))
    if (w !== width || h !== height) {
      width = w
      height = h
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
      // Resizing a canvas clears it to black; redraw in the same frame so a cleared
      // buffer is never shown (this was the black flash while scrolling on iOS).
      draw()
    }
    docHeight = document.documentElement.scrollHeight
    dirty = true
  }

  draw = () => {
    if (!program) return
    const vh = window.innerHeight
    const y = window.scrollY
    const firstFold = vh * 1.05
    const dive = reduced ? (y > vh * 0.6 ? 1 : 0) : clamp01((y - vh * 0.3) / (vh * 0.75))
    const depth = clamp01((y - firstFold) / Math.max(docHeight - vh - firstFold, 1))
    const { light, horizon, bodyScale, fade } = framing(width / height)
    const bodyAlpha = 1 - clamp01((y / vh - fade[0]) / (fade[1] - fade[0]))

    gl.uniform2f(loc.uRes, width, height)
    gl.uniform1f(loc.uTime, reduced ? FROZEN_TIME : elapsed)
    gl.uniform1f(loc.uDay, day)
    gl.uniform1f(loc.uDive, dive)
    gl.uniform1f(loc.uDepth, depth)
    gl.uniform1f(loc.uScroll, reduced ? 0 : y / vh)
    gl.uniform2f(loc.uPointer, pointer.x, pointer.y)
    gl.uniform2f(loc.uLight, light[0], light[1])
    gl.uniform1f(loc.uHorizon, horizon)
    gl.uniform1f(loc.uBodyScale, bodyScale)
    gl.uniform1f(loc.uBodyAlpha, bodyAlpha * bodyAlpha * (3 - 2 * bodyAlpha))
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (!readyFired) {
      readyFired = true
      options.onReady?.()
    }
  }

  /** Lower or raise the resolution to hold a smooth frame rate on slower GPUs. */
  const adapt = (now: number, dt: number) => {
    frameAvg += (dt - frameAvg) * 0.05
    if (now - lastQualityChange < 2500) return
    if (frameAvg > 26 && quality > 0.34) {
      quality = Math.max(0.34, quality * 0.82)
      lastQualityChange = now
      lastDowngrade = now
      resize()
    } else if (frameAvg < 12 && quality < 0.75 && now - lastDowngrade > 15000) {
      // Climb back slowly, and not soon after a drop, so quality doesn't bounce.
      quality = Math.min(0.75, quality * 1.08)
      lastQualityChange = now
      resize()
    }
  }

  const frame = (now: number) => {
    const dt = Math.min(now - last, 100)
    last = now
    elapsed += dt / 1000
    day += (dayTarget - day) * (1 - Math.exp(-dt / 450))
    if (Math.abs(dayTarget - day) < 0.001) day = dayTarget
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt / 400))
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt / 400))
    adapt(now, dt)
    draw()
    raf = requestAnimationFrame(frame)
  }

  const start = () => {
    if (running || reduced || document.hidden) return
    running = true
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const stop = () => {
    running = false
    cancelAnimationFrame(raf)
  }

  // Reduced motion: draw a still frame only when something changes.
  const requestStill = () => {
    if (!reduced) return
    dirty = true
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      if (dirty) draw()
      dirty = false
    })
  }

  const onScroll = () => requestStill()
  const onVisibility = () => (document.hidden ? stop() : start())
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
    pointer.ty = -((event.clientY / window.innerHeight) * 2 - 1)
  }
  const onLost = (event: Event) => {
    event.preventDefault()
    stop()
  }
  const onRestored = () => {
    void setup().then((ok) => {
      if (!ok) return
      resize()
      if (reduced) requestStill()
      else start()
    })
  }

  const resizeObserver = new ResizeObserver(() => {
    resize()
    requestStill()
  })
  resizeObserver.observe(canvas)
  resizeObserver.observe(document.body)

  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true })
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  resize()
  if (reduced) requestStill()
  else start()

  return {
    setDay(isDay: boolean) {
      dayTarget = isDay ? 1 : 0
      if (reduced) {
        day = dayTarget
        requestStill()
      }
    },
    destroy() {
      stop()
      resizeObserver.disconnect()
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      if (program) gl.deleteProgram(program)
    },
  }
}
