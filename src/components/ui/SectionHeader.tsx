import type { CSSProperties, ReactNode } from 'react'
import { splitWords } from '../../lib/splitWords'
import styles from './SectionHeader.module.css'

interface SectionHeaderProps {
  title: ReactNode
  lead?: ReactNode
  id: string
}

/**
 * Section opener: h2 (second clause in the muted colour) and an optional lead. The heading's words
 * fade in one by one as it scrolls into view (and out as it leaves); the lead follows the last word.
 */
export function SectionHeader({ title, lead, id }: SectionHeaderProps) {
  const { nodes, count } = splitWords(title)
  return (
    <header
      className={styles.header}
      data-split
      data-parallax="0.06"
      style={{ '--words': count } as CSSProperties}
    >
      <h2 id={id} className={styles.title}>
        {nodes}
      </h2>
      {lead && (
        <p className={styles.lead} data-split-after>
          {lead}
        </p>
      )}
    </header>
  )
}
