import { lifePhotos } from '../../data/life'
import { socials } from '../../data/profile'
import { Icon } from '../ui/Icon'
import styles from './OffTheClock.module.css'

const instagram = socials.find((s) => s.id === 'instagram')

/** Lightweight replacement for the old 3D dome gallery: a native scroll-snap strip with lazy images. */
export function OffTheClock() {
  return (
    <section className={`section ${styles.section}`} aria-labelledby="life-title">
      <div className={`container ${styles.header}`}>
        <div>
          <h2 id="life-title" className={styles.title}>
            Off the clock
          </h2>
          <p className={styles.lead}>Cricket, badminton, road trips and the occasional trophy.</p>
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
            <img src={photo.src} alt={photo.alt} width={480} height={600} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>
    </section>
  )
}
