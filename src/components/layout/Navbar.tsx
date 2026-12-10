import { useEffect, useRef, useState } from 'react'
import { navItems } from '../../data/navigation'
import { profile, professionalSocials } from '../../data/profile'
import { useActiveSection } from '../../hooks/useActiveSection'
import { modKeyLabel } from '../../lib/platform'
import { Icon } from '../ui/Icon'
import { ThemeToggle } from './ThemeToggle'
import styles from './Navbar.module.css'

interface NavbarProps {
  onOpenPalette: () => void
}

const sectionIds = navItems.map((item) => item.id)

export function Navbar({ onOpenPalette }: NavbarProps) {
  const active = useActiveSection(sectionIds)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDialogElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const openMenu = () => menuRef.current?.showModal()
  const closeMenu = () => menuRef.current?.close()

  // Close the sheet when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const onChange = () => mq.matches && menuRef.current?.open && menuRef.current.close()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <header className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
      <div className={`container ${styles.inner}`}>
        <a href="#top" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            A
          </span>
          <span className={styles.brandName}>{profile.fullName}</span>
          <span className="visually-hidden">, back to top</span>
        </a>

        <nav aria-label="Primary" className={styles.primary}>
          <ul className={styles.links}>
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={styles.link}
                  aria-current={active === item.id ? 'true' : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.paletteButton}
            onClick={onOpenPalette}
            aria-haspopup="dialog"
            aria-keyshortcuts={modKeyLabel === '⌘' ? 'Meta+K' : 'Control+K'}
          >
            <Icon name="search" size={16} />
            <span className={styles.paletteText}>
              Search<span className="visually-hidden"> commands</span>
            </span>
            <kbd aria-hidden="true">
              {modKeyLabel}&nbsp;K
            </kbd>
          </button>
          <ThemeToggle />
          <a
            href={profile.resumeUrl}
            download={profile.resumeFileName}
            className={styles.resume}
          >
            Resume
            <Icon name="download" size={15} />
          </a>
          <button
            ref={menuButtonRef}
            type="button"
            className={`${styles.iconButton} ${styles.menuButton}`}
            onClick={openMenu}
            aria-label="Open menu"
            aria-haspopup="dialog"
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>

      <dialog
        ref={menuRef}
        className={styles.sheet}
        aria-label="Site menu"
        onClick={(event) => event.target === menuRef.current && closeMenu()}
        onClose={() => menuButtonRef.current?.focus()}
      >
        <div className={styles.sheetInner}>
          <div className={styles.sheetTop}>
            <span className={styles.brandName}>{profile.fullName}</span>
            <button type="button" className={styles.iconButton} onClick={closeMenu} aria-label="Close menu">
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Mobile">
            <ul className={styles.sheetLinks}>
              {navItems.map((item, i) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={styles.sheetLink}
                    aria-current={active === item.id ? 'true' : undefined}
                    onClick={closeMenu}
                  >
                    <span className={styles.sheetIndex}>{String(i + 1).padStart(2, '0')}</span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className={styles.sheetFooter}>
            <a href={profile.resumeUrl} download={profile.resumeFileName} className={styles.sheetResume}>
              <Icon name="download" size={16} />
              Download resume
            </a>
            <div className={styles.sheetSocials}>
              {professionalSocials.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.iconButton}
                  aria-label={`${s.label} (opens in a new tab)`}
                >
                  <Icon name={s.id} />
                </a>
              ))}
              <ThemeToggle />
            </div>
          </div>
        </div>
      </dialog>
    </header>
  )
}
