import type { ReactNode } from 'react'
import { splitWords } from '../../lib/splitWords'

/** Heading text whose words fade in one by one (see splitWords). Put `data-split` on an ancestor. */
export function SplitText({ children }: { children: ReactNode }) {
  return <>{splitWords(children).nodes}</>
}
