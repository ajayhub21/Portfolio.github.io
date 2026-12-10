import { useCallback, useEffect, useRef, useState } from 'react'

type CopyState = 'idle' | 'copied' | 'error'

/** Copy text to the clipboard and expose a short-lived status for UI feedback. */
export function useCopy(resetAfter = 2000) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text)
        setState('copied')
      } catch {
        setState('error')
      }
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setState('idle'), resetAfter)
    },
    [resetAfter],
  )

  return { state, copy }
}
