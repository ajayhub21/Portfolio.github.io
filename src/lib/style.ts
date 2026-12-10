import type { CSSProperties } from 'react'

/** Stagger index for `[data-reveal]` elements (each step adds 80ms, see base.css). */
export const revealDelay = (step: number): CSSProperties => ({ '--reveal-delay': step }) as CSSProperties
