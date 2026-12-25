import { useEffect, useRef } from 'react'
import { stops } from '../../data/voyage'
import { announceGraphics } from '../../lib/graphics'
import { getTheme, useTheme } from '../../lib/theme'
import { startVoyage, type Host } from '../../scene/voyage/host'
import styles from './VoyageBackground.module.css'

/**
 * Fixed, decorative 3D sea behind the whole page. A CSS painting shows first; the scene is a separate
 * download that starts once the page itself is up, and fades in over it.
 */
export function VoyageBackground() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const voyageRef = useRef<Host | null>(null)

  const theme = useTheme()

  useEffect(() => {
    voyageRef.current?.setDay(theme === 'light')
  }, [theme])

  useEffect(() => {
    // A canvas can be handed to the scene only once, so every start gets a new one.
    const canvas = document.createElement('canvas')
    canvas.className = styles.canvas
    canvas.dataset.engine = 'voyage'
    sceneRef.current?.append(canvas)
    const begin = window.setTimeout(() => {
      voyageRef.current = startVoyage(canvas, stops, getTheme() === 'light', () => {
        canvas.dataset.ready = 'true'
        announceGraphics()

      })
    }, 60)

    return () => {
      window.clearTimeout(begin)
      voyageRef.current?.destroy()
      voyageRef.current = null
      canvas.remove()
    }
  }, [])

  return (
    <div ref={sceneRef} className={styles.scene} aria-hidden="true">

      <div className={styles.fallback} />
    </div>
  )
}
