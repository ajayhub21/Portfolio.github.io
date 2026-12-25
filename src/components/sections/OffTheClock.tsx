import { useEffect, useRef, useState } from 'react'
import { lifePhotos } from '../../data/life'
import { socials } from '../../data/profile'
import { Icon } from '../ui/Icon'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

const instagram = socials.find((s) => s.id === 'instagram')

export function OffTheClock() {
  const stripRef = useRef<HTMLUListElement>(null)
  // Browser lazy-loading is unreliable for images hidden sideways in a scroll strip (iOS Safari can
  // leave them unloaded, showing only alt text). Load every photo once the strip comes near instead.
  const [near, setNear] = useState(false)

  useEffect(() => {
    const strip = stripRef.current
    if (!strip || near) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '800px 0px' })
    observer.observe(strip)
    return () => observer.disconnect()
  }, [near])

  return (
    <Step stop="life" id="life" labelledBy="life-title">
      <h2 id="life-title" className={styles.title}>
        Off the clock.
      </h2>
      <p className={styles.line}>Cricket, badminton and road trips.</p>
      <ul ref={stripRef} className={styles.photos} aria-label="Personal photos" tabIndex={0}>
        {lifePhotos.map((photo) => (
          <li key={photo.id}>
            <img src={photo.src} alt={photo.alt} width={480} height={600} loading={near ? 'eager' : 'lazy'} decoding="async" />
          </li>
        ))}
      </ul>
      {instagram && (
        <a href={instagram.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
          <Icon name="instagram" size={18} />
          {instagram.handle}
          <span className="visually-hidden"> on Instagram (opens in a new tab)</span>
        </a>
      )}
    </Step>
  )
}
