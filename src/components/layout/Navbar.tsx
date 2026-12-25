import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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

/** The voyage's boat, small enough to sail along the menu. */
const Sailboat = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M11 2.2v13.1H4.1C5.2 10 7.6 5.6 11 2.2Z" />
    <path d="M12.7 5.4c2.9 2.5 4.9 5.9 5.8 9.9h-5.8Z" opacity="0.6" />
    <path d="M2.6 17h18.8c-.7 2.6-2.5 4.2-4.9 4.2h-9C5.1 21.2 3.3 19.6 2.6 17Z" />
  </svg>
)

export function Navbar({ onOpenPalette }: NavbarProps) {
  const active = useActiveSection(sectionIds)
  const menuRef = useRef<HTMLDialogElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const linksRef = useRef<HTMLUListElement>(null)
  // How far along the menu the boat has sailed, in pixels from the first link.
  const [sailed, setSailed] = useState(0)

  useLayoutEffect(() => {
    const list = linksRef.current
    if (!list) return
    const place = () => {
      const link = list.querySelector<HTMLElement>('[aria-current="true"]')
      const box = list.getBoundingClientRect()
      const at = link?.getBoundingClientRect()
      setSailed(at ? at.left + at.width / 2 - box.left : 0)
    }
    place()
    // Link widths change once the web font arrives and when the window is resized.
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [active])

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
    <header className={styles.nav}>
      <div className={styles.bar}>
        <a href="#top" className={styles.brand}>
          <Sailboat className={styles.mark} />
          <span className={styles.brandName}>{profile.fullName}</span>
          <span className="visually-hidden">, back to top</span>
        </a>

        <nav aria-label="Primary" className={styles.primary}>
          <span className={styles.route} aria-hidden="true">
            <span className={styles.wake} style={{ width: sailed }} />
            <span className={styles.boat} style={{ transform: `translateX(${sailed}px)` }}>
              <Sailboat />
            </span>
          </span>
          <ul ref={linksRef} className={styles.links}>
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
            className={`${styles.iconButton} ${styles.search}`}
            onClick={onOpenPalette}
            aria-haspopup="dialog"
            aria-keyshortcuts={modKeyLabel === '⌘' ? 'Meta+K' : 'Control+K'}
            aria-label="Search commands"
            title={`Search (${modKeyLabel} K)`}
          >
            <Icon name="search" />
          </button>
          <ThemeToggle />
          <a
            href={profile.resumeUrl}
            download={profile.resumeFileName}
            className={styles.resume}
          >
            Resume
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
            <span className={styles.brand}>
              <Sailboat className={styles.mark} />
              <span className={styles.brandName}>{profile.fullName}</span>
            </span>
            <button type="button" className={styles.iconButton} onClick={closeMenu} aria-label="Close menu">
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Mobile">
            <ul className={styles.sheetLinks}>
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={styles.sheetLink}
                    aria-current={active === item.id ? 'true' : undefined}
                    onClick={closeMenu}
                  >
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
