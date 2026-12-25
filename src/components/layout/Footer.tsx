import { navItems } from '../../data/navigation'
import { profile } from '../../data/profile'
import { Sailboat } from '../ui/Sailboat'
import styles from './Footer.module.css'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <a href="#top" className={styles.brand}>
          <Sailboat className={styles.mark} />
          {profile.fullName}
          <span className="visually-hidden">, back to top</span>
        </a>

        <nav aria-label="Footer" className={styles.nav}>
          <ul>
            {navItems.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>
          © {year} {profile.fullName}. Built with React &amp; TypeScript.
        </p>
      </div>
    </footer>
  )
}
