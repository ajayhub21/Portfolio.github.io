import { useEffect, useState } from 'react'

/**
 * Tracks which section is currently in the middle band of the viewport.
 * Returns an empty string while the hero (no nav item) is in view.
 */
export function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState('')
  const key = ids.join('|')

  useEffect(() => {
    const sectionIds = key.split('|')
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0 || !('IntersectionObserver' in window)) return

    const visible = new Map<string, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting)
        const current = sectionIds.find((id) => visible.get(id))
        setActive(current ?? '')
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [key])

  return active
}
