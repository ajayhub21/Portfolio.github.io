import { useEffect, useRef, useState } from 'react'
import { asset } from '../../lib/asset'
import { expressionFor, gesture, nextSyllable, pictures, script, type Expression, type Mood, type Say } from '../../lib/expressions'
import { graphicsReady, linkProgram } from '../../lib/graphics'
import { fragmentShader, PORTRAIT_ASPECT, vertexShader } from '../../lib/portraitShader'
import styles from './Assistant.module.css'

const PHOTO = asset('images/ajay-live.webp')
const LIDS = asset('images/ajay-lids.webp')
const FACES = asset('images/ajay-expressions.webp')
const MAPS = asset('images/ajay-expression-maps.webp')
const FRAME_MS = 1000 / 40

interface LivePortraitProps {
  mood: Mood
  /** Moves the mouth while an answer is appearing. */
  talking?: boolean
  /** Rendering stops while this is false (e.g. the chat is closed). */
  active?: boolean
  /** Displayed width in CSS pixels. */
  width: number
  className?: string
}

/**
 * One step of a critically damped spring: eases to `goal` without overshoot, at any frame rate.
 * Returns the new value and speed.
 */
function spring(value: number, speed: number, goal: number, stiffness: number, seconds: number): [number, number] {
  const offset = value - goal
  const pull = (speed + stiffness * offset) * seconds
  const decay = Math.exp(-stiffness * seconds)
  return [goal + (offset + pull) * decay, (speed - stiffness * pull) * decay]
}

/** Seconds until the next blink: people blink every few seconds, sometimes twice in a row. */
const nextBlink = () => (Math.random() < 0.15 ? 0.28 : 2.2 + Math.random() * 3.6)

/** How closed the eyes are `t` seconds into a blink: quick down, slower up. */
const blinkAt = (t: number) => (t < 0 || t > 0.26 ? 0 : t < 0.08 ? t / 0.08 : t < 0.11 ? 1 : 1 - (t - 0.11) / 0.15)

/**
 * Ajay's own photo, gently brought to life: he breathes, blinks, turns towards the pointer and
 * changes expression with `mood`. Without WebGL the still photo shows instead, and for visitors who
 * prefer reduced motion he only changes expression, without any movement in between.
 * Decorative: the chat text always carries the meaning.
 */
export function LivePortrait({ mood, talking = false, active = true, width, className }: LivePortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const input = useRef({ mood, talking, since: 0 })
  const redraw = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (input.current.mood !== mood) input.current.since = performance.now()
    input.current.mood = mood
    input.current.talking = talking
    redraw.current?.()
  }, [mood, talking])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return
    let stop: (() => void) | undefined
    let unmounted = false
    void (async () => {
      await graphicsReady
      if (unmounted) return
      const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
      const program = gl && (await linkProgram(gl, vertexShader, fragmentShader))
      if (gl && program && !unmounted) stop = bringToLife(canvas, gl, program)
    })()
    return () => {
      unmounted = true
      stop?.()
    }

    function bringToLife(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, program: WebGLProgram) {

      // Render at least at 2x: the photo is larger than the canvas, so this keeps his features crisp.
      const scale = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round((width / PORTRAIT_ASPECT) * scale)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const corner = gl.getAttribLocation(program, 'a')
      gl.enableVertexAttribArray(corner)
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
      const uniform = {
        head: gl.getUniformLocation(program, 'head'),
        face: gl.getUniformLocation(program, 'face'),
        eyes: gl.getUniformLocation(program, 'eyes'),
        breath: gl.getUniformLocation(program, 'breath'),
        cell: gl.getUniformLocation(program, 'cell'),
        say: gl.getUniformLocation(program, 'say'),
      }

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const follows = !still && window.matchMedia('(hover: hover)').matches
      const now: Expression = expressionFor(input.current.mood)
      const speed = Object.fromEntries(Object.keys(now).map((key) => [key, 0])) as unknown as Expression
      const pointer = { x: 0, y: 0 }
      const glance = { x: 0, y: 0, until: 0 }
      let blinkStart = performance.now() + 1200
      // The expression picture showing, how far he is into it, and the head's emphasis on it.
      const said = { shape: 0, mouth: 0, eyes: 0, mouthSpeed: 0, eyesSpeed: 0, beat: 0 }
      let syllable = { ...nextSyllable(1), until: 0 }
      let speaks = false
      let step = 0
      let loaded = false
      let visible = true
      let frame = 0
      let last = 0

      const draw = (time: number, seconds: number) => {
        const { mood: current, talking: speaking, since } = input.current
        const target = expressionFor(current)
        const extra = still ? {} : gesture(current, (time - since) / 1000)
        const attentive = current === 'think' || current === 'sleep' || current === 'shy' ? 0.15 : 1

        for (const key of Object.keys(now) as (keyof Expression)[]) {
          let goal = target[key]
          if (key === 'yaw') goal += pointer.x * 0.55 * attentive
          if (key === 'pitch') goal += pointer.y * 0.35 * attentive
          if (key === 'gazeX') goal += (pointer.x * 0.7 + glance.x) * attentive
          if (key === 'gazeY') goal += (pointer.y * 0.6 + glance.y) * attentive
          if (still) {
            now[key] = goal
            continue
          }
          // Eyes and brows are quicker than the head.
          const stiffness = key === 'gazeX' || key === 'gazeY' ? 22 : key === 'brows' || key === 'lids' ? 13 : key === 'smile' ? 9 : 7.5
          ;[now[key], speed[key]] = spring(now[key], speed[key], goal, stiffness, seconds)
        }

        const t = time / 1000
        let blink = 0
        let sway = 0
        let breath = 0
        if (!still) {
          blink = blinkAt((time - blinkStart) / 1000)
          if (time - blinkStart > 260) blinkStart = time + nextBlink() * 1000
          // Eyes are never perfectly still: small glances away and back.
          if (time > glance.until) {
            const away = Math.random() < 0.35
            glance.x = away ? (Math.random() - 0.5) * 0.9 : 0
            glance.y = away ? (Math.random() - 0.5) * 0.4 : 0
            glance.until = time + (away ? 350 + Math.random() * 500 : 1400 + Math.random() * 2600)
          }
          sway = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 1.13 + 2) * 0.4
          breath = Math.sin(t * 1.55)
          let wanted: Say | null
          if (speaking) {
            if (time > syllable.until) {
              const next = nextSyllable(step++)
              syllable = { ...next, until: time + next.hold * 1000 }
            }
            wanted = syllable
          } else {
            step = 0
            wanted = script(current, (time - since) / 1000)
          }
          // One picture at a time: he returns to rest before moving into another, as lips do in speech.
          const next = wanted && wanted.mouth > 0 ? pictures.indexOf(wanted.shape) : said.shape
          if (next !== said.shape && said.mouth < 0.08 && said.eyes < 0.08) said.shape = next
          const reached = speaks && next === said.shape ? wanted : null
          // Lips are light and quick, so they follow on a stiffer spring than the head. When the whole
          // face takes part, lips and brows ease in and out together.
          const whole = pictures[said.shape] === 'oh' && (said.eyes > 0.02 || (reached?.eyes ?? 0) > 0)
          ;[said.mouth, said.mouthSpeed] = spring(said.mouth, said.mouthSpeed, reached?.mouth ?? 0, speaking ? 34 : whole ? 15 : 22, seconds)
          ;[said.eyes, said.eyesSpeed] = spring(said.eyes, said.eyesSpeed, reached?.eyes ?? 0, whole ? 15 : 20, seconds)
          const stressed = speaking && syllable.stress ? 1 : 0
          said.beat += (stressed - said.beat) * Math.min(1, seconds * 9)
        }

        const pose = { ...now }
        for (const key of Object.keys(extra) as (keyof Expression)[]) pose[key] += extra[key] ?? 0
        // Nobody blinks in the middle of an "oh!".
        if (said.eyes > 0.2) blinkStart = Math.max(blinkStart, time + 500)
        const lids = blink > 0 ? Math.max(0, pose.lids) + (1 - Math.max(0, pose.lids)) * blink : Math.min(1, pose.lids)
        gl.uniform4f(
          uniform.head,
          pose.yaw + sway * 0.1,
          pose.pitch + breath * 0.03 + said.beat * 0.16,
          ((pose.roll + sway * 0.55) * Math.PI) / 180,
          pose.lean,
        )
        // The pictures bring their own smile and brows.
        gl.uniform3f(uniform.face, pose.smile * (1 - 0.9 * said.mouth), (pose.brows + said.beat * 0.14) * (1 - said.eyes), pose.quizzical)
        gl.uniform2f(uniform.cell, said.shape % 2, Math.floor(said.shape / 2))
        gl.uniform2f(uniform.say, Math.max(0, said.mouth), Math.max(0, said.eyes))
        gl.uniform4f(uniform.eyes, pose.gazeX, pose.gazeY, lids, lids)
        gl.uniform1f(uniform.breath, breath)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }

      const loop = (time: number) => {
        frame = requestAnimationFrame(loop)
        if (time - last < FRAME_MS - 2) return
        const seconds = Math.min(0.1, (time - last) / 1000)
        last = time
        draw(time, seconds)
      }
      const run = () => {
        cancelAnimationFrame(frame)
        if (!loaded) return
        if (still) draw(performance.now(), 0)
        else if (visible) frame = requestAnimationFrame(loop)
      }
      redraw.current = still ? run : null

      // First the portrait, and his closed eyelids for blinking.
      let cancelled = false
      const load = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image()
          image.onload = () => resolve(image)
          image.onerror = reject
          image.src = src
        })
      const upload = (image: HTMLImageElement, unit: number, name: string, premultiply: boolean) => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply)
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
        for (const [key, value] of [
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        ])
          gl.texParameteri(gl.TEXTURE_2D, key, value)
        gl.uniform1i(gl.getUniformLocation(program, name), unit)
      }
      Promise.all([load(PHOTO), load(LIDS)])
        .then(([photo, lids]) => {
          if (cancelled) return
          upload(photo, 0, 'photo', true)
          upload(lids, 1, 'lidPhoto', false)
          loaded = true
          draw(performance.now(), 0)
          setReady(true)
          run()
          // He can already look around and blink; the expressions follow.
          return Promise.all([load(FACES), load(MAPS)]).then(([faces, maps]) => {
            if (cancelled) return
            upload(faces, 2, 'faces', false)
            upload(maps, 3, 'maps', false)
            speaks = true
          })
        })
        // Without the pictures the still photo simply stays.
        .catch(() => undefined)

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        run()
      })
      observer.observe(canvas)

      const onMove = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect()
        const dx = event.clientX - (box.left + box.width / 2)
        const dy = event.clientY - (box.top + box.height * 0.35)
        const distance = Math.hypot(dx, dy) || 1
        const strength = Math.min(1, distance / 260)
        pointer.x = (dx / distance) * strength
        pointer.y = (dy / distance) * strength
      }
      if (follows) window.addEventListener('pointermove', onMove, { passive: true })
      const onLost = () => {
        cancelAnimationFrame(frame)
        loaded = false
        setReady(false)
      }
      canvas.addEventListener('webglcontextlost', onLost)

      return () => {
        cancelAnimationFrame(frame)
        redraw.current = null
        cancelled = true
        observer.disconnect()
        window.removeEventListener('pointermove', onMove)
        canvas.removeEventListener('webglcontextlost', onLost)
      }
    }
  }, [active, width])

  return (
    <span
      className={`${styles.portrait} ${className ?? ''}`}
      style={{ width, height: width / PORTRAIT_ASPECT }}
      data-mood={mood}
      data-talking={talking || undefined}
      aria-hidden="true"
    >
      {!ready && <img src={PHOTO} alt="" width={804} height={636} />}
      <canvas ref={canvasRef} data-ready={ready || undefined} />
    </span>
  )
}
