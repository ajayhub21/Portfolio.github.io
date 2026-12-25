import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { lifePhotos } from '../../data/life'
import { socials } from '../../data/profile'
import { Icon } from '../ui/Icon'
import { SplitText } from '../ui/SplitText'
import styles from './OffTheClock.module.css'

const instagram = socials.find((s) => s.id === 'instagram')

/** A native scroll-snap strip of personal photos. */
export function OffTheClock() {
  const sectionRef = useRef<HTMLElement>(null)
  // Browser lazy-loading is unreliable for images hidden sideways in a scroll strip (iOS Safari can
  // leave them unloaded, showing only alt text). Load every photo once the section comes near instead.
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el || near) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: '800px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [near])

  return (
    <section ref={sectionRef} id="life" className={`section ${styles.section}`} aria-labelledby="life-title">
      <div className={`container ${styles.header}`}>
        <div data-split style={{ '--words': 3 } as CSSProperties}>
          <h2 id="life-title" className={styles.title}>
            <SplitText>Off the clock</SplitText>
          </h2>
          <p className={styles.lead} data-split-after>
            Cricket, badminton, road trips and the occasional trophy.
          </p>
        </div>
        {instagram && (
          <a href={instagram.href} target="_blank" rel="noopener noreferrer" className={styles.more}>
            <Icon name="instagram" size={16} />
            {instagram.handle}
            <span className="visually-hidden"> on Instagram (opens in a new tab)</span>
          </a>
        )}
      </div>

      <ul className={styles.strip} aria-label="Personal photos" tabIndex={0} data-parallax="-0.05">
        {lifePhotos.map((photo) => (
          <li key={photo.src} className={styles.item}>
            <img
              src={photo.src}
              alt={photo.alt}
              width={480}
              height={600}
              loading={near ? 'eager' : 'lazy'}
              decoding="async"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
