import type { ReactNode } from 'react'
import styles from './SectionHeader.module.css'

interface SectionHeaderProps {
  label: string
  title: ReactNode
  lead?: ReactNode
  id: string
}

/** Section opener: italic label with a small wave mark, serif h2 and optional lead. */
export function SectionHeader({ label, title, lead, id }: SectionHeaderProps) {
  return (
    <header className={styles.header} data-reveal data-parallax="0.06">
      <p className={styles.eyebrow}>
        <svg className={styles.wave} viewBox="0 0 28 8" aria-hidden="true">
          <path d="M1 5.5c3 0 3-3 6-3s3 3 6 3 3-3 6-3 3 3 6 3" />
        </svg>
        {label}
      </p>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {lead && <p className={styles.lead}>{lead}</p>}
    </header>
  )
}
