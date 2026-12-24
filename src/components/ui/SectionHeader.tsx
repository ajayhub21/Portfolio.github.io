import type { ReactNode } from 'react'
import styles from './SectionHeader.module.css'

interface SectionHeaderProps {
  title: ReactNode
  lead?: ReactNode
  id: string
}

/** Section opener: h2 (second clause in the muted colour) and an optional lead. */
export function SectionHeader({ title, lead, id }: SectionHeaderProps) {
  return (
    <header className={styles.header} data-reveal data-parallax="0.06">
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {lead && <p className={styles.lead}>{lead}</p>}
    </header>
  )
}
