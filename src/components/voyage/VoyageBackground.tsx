import { useEffect, useRef, useState } from 'react'
import { stops } from '../../data/voyage'
import { getTheme, useTheme } from '../../lib/theme'
import type { VoyageHandle } from '../../scene/voyage/voyage'
import styles from './VoyageBackground.module.css'

/**
 * Fixed, decorative 3D sea behind the whole page. A CSS painting shows first; the scene is a separate
 * download that starts once the page itself is up, and fades in over it.
 */
export function VoyageBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const voyageRef = useRef<VoyageHandle | null>(null)
  const [ready, setReady] = useState(false)
  const theme = useTheme()

  useEffect(() => {
    voyageRef.current?.setDay(theme === 'light')
  }, [theme])

  useEffect(() => {
    let cancelled = false
    const begin = window.setTimeout(() => {
      import('../../scene/voyage/voyage')
        .then(({ createVoyage }) => {
          const canvas = canvasRef.current
          if (cancelled || !canvas) return null
          return createVoyage(canvas, {
            stops,
            steps: stops.flatMap(({ id }) => document.querySelector<HTMLElement>(`[data-stop="${id}"]`) ?? []),
            day: getTheme() === 'light',
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onReady: () => setReady(true),
          })
        })
        .then((voyage) => {
          if (!voyage) return
          if (cancelled) return voyage.destroy()
          voyageRef.current = voyage
          // The theme may have changed while the scene was loading.
          voyage.setDay(getTheme() === 'light')
        })
        // The download failed: the painted sea stays.
        .catch(() => undefined)
    }, 60)

    return () => {
      cancelled = true
      window.clearTimeout(begin)
      voyageRef.current?.destroy()
      voyageRef.current = null
    }
  }, [])

  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.fallback} />
      <canvas ref={canvasRef} className={styles.canvas} data-ready={ready || undefined} />
    </div>
  )
}
