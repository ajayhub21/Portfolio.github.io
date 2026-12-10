import { navItems } from '../../data/navigation'
import { profile, socials } from '../../data/profile'
import { Icon } from '../ui/Icon'
import styles from './Footer.module.css'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            A
          </span>
          <div>
            <p className={styles.name}>{profile.fullName}</p>
            <p className={styles.tagline}>
              {profile.role} · {profile.location}
            </p>
          </div>
        </div>

        <nav aria-label="Footer" className={styles.nav}>
          <ul>
            {navItems.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <ul className={styles.socials} aria-label="Social profiles">
          {socials.map((s) => (
            <li key={s.id}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
                <Icon name={s.id} size={17} />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>
          © {year} {profile.fullName}. Built with React &amp; TypeScript.
        </p>
        <a href="#top" className={styles.top}>
          Back to top
          <Icon name="arrowUp" size={15} />
        </a>
      </div>
    </footer>
  )
}
