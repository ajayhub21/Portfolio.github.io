import type { ReactNode } from 'react'
import { stopIndex, stops } from '../../data/voyage'
import styles from './Step.module.css'

interface StepProps {
  /** Which stop of the voyage this is (see data/voyage.ts). */
  stop: string
  id?: string
  labelledBy: string
  /** A section of its own, or one of several inside a section. */
  as?: 'section' | 'article'
  children: ReactNode
}

/** One stop: a few words that hold still beside their island while the boat is there. */
export function Step({ stop, id, labelledBy, as: Tag = 'section', children }: StepProps) {
  return (
    <Tag id={id} className={styles.step} data-stop={stop} data-words={stops[stopIndex(stop)].words} aria-labelledby={labelledBy}>
      <div className={styles.hold}>
        <div className={styles.words} data-fade>
          {children}
        </div>
      </div>
    </Tag>
  )
}
