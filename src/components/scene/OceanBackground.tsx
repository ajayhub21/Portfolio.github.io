import { useEffect, useRef, useState } from 'react'
import type { OceanHandle } from '../../scene/ocean'
import { getTheme, useTheme } from '../../lib/theme'
import styles from './OceanBackground.module.css'

type IdleHandle = { cancel: () => void }

function whenIdle(callback: () => void): IdleHandle {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(callback, { timeout: 1500 })
    return { cancel: () => window.cancelIdleCallback(id) }
  }
  const id = setTimeout(callback, 300)
  return { cancel: () => clearTimeout(id) }
}

/**
 * Fixed, decorative sea behind the whole page. A CSS painting shows first; the WebGL scene is
 * code-split, starts once the browser is idle and fades in over it.
 */
export function OceanBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const oceanRef = useRef<OceanHandle | null>(null)
  const [ready, setReady] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const theme = useTheme()

  // The CSS fallback's sun/moon disc is fixed like the WebGL one; fade it once the page scrolls so it
  // never sits behind text (the WebGL scene does the same in its shader).
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setScrolled(window.scrollY > window.innerHeight * 0.15)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    oceanRef.current?.setDay(theme === 'light')
  }, [theme])

  useEffect(() => {
    let cancelled = false
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const idle = whenIdle(() => {
      import('../../scene/ocean')
        .then(({ createOcean }) => {
          const canvas = canvasRef.current
          if (cancelled || !canvas) return null
          return createOcean(canvas, {
            day: getTheme() === 'light',
            reducedMotion,
            onReady: () => setReady(true),
          })
        })
        .then((ocean) => {
          if (!ocean) return
          if (cancelled) ocean.destroy()
          else {
            oceanRef.current = ocean
            // The theme may have changed while the shader was compiling.
            ocean.setDay(getTheme() === 'light')
          }
        })
        .catch(() => {
          /* chunk failed to load — the CSS sea stays */
        })
    })

    return () => {
      cancelled = true
      idle.cancel()
      oceanRef.current?.destroy()
      oceanRef.current = null
    }
  }, [])

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.fallback} data-scrolled={scrolled || undefined} />
      <canvas ref={canvasRef} className={styles.canvas} data-ready={ready || undefined} />
    </div>
  )
}
