import { useId, useRef, type ReactNode } from 'react'
import { Icon } from '../ui/Icon'
import styles from './Details.module.css'

interface DetailsProps {
  /** Words on the button. */
  label: string
  /** What the button is about, for screen readers when the label alone isn't clear. */
  about?: string
  title: string
  children: ReactNode
}

/** The full story, one click away: a button and the panel it opens. */
export function Details({ label, about, title, children }: DetailsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  return (
    <>
      <button type="button" className={styles.open} onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label={about && `${label}: ${about}`}>
        {label}
        <Icon name="arrowUpRight" size={16} />
      </button>
      <dialog
        ref={dialog}
        className={styles.panel}
        aria-labelledby={titleId}
        data-lenis-prevent
        // Only the backdrop itself is the dialog; everything inside is a child.
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className={styles.inner}>
          <header className={styles.header}>
            <h2 id={titleId}>{title}</h2>
            <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          </header>
          {children}
        </div>
      </dialog>
    </>
  )
}
