import type { ReactNode } from 'react'
import styles from './SectionHeader.module.css'

interface SectionHeaderProps {
  index: string
  label: string
  title: ReactNode
  lead?: ReactNode
  id: string
}

/** Consistent section opener: mono index label, h2 and optional lead paragraph. */
export function SectionHeader({ index, label, title, lead, id }: SectionHeaderProps) {
  return (
    <header className={styles.header} data-reveal data-parallax="0.06">
      <p className={styles.eyebrow}>
        <span className={styles.index}>{index}</span>
        <span aria-hidden="true" className={styles.rule} />
        {label}
      </p>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {lead && <p className={styles.lead}>{lead}</p>}
    </header>
  )
}
