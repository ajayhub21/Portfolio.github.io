import { useEffect } from 'react'

/**
 * Scroll reveals, as progressive enhancement:
 * - `[data-reveal]` blocks fade up once, the first time they enter the viewport.
 * - `[data-split]` text and `[data-fade]` blocks toggle `data-inview` both ways: split words fade in
 *   one by one on the way in, blocks fade up, and both fade out again on the way out.
 * Elements stay fully visible if JS or IntersectionObserver is unavailable, and the CSS only hides
 * them when the user has not asked for reduced motion.
 */
export function useReveal(): void {
  useEffect(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window)) return

    const once = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', '')
            once.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )

    const both = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute('data-inview', entry.isIntersecting)
      },
      { rootMargin: '-8% 0px -8% 0px', threshold: 0.25 },
    )

    document.querySelectorAll('[data-reveal]').forEach((el) => once.observe(el))
    document.querySelectorAll('[data-split], [data-fade]').forEach((el) => both.observe(el))
    root.classList.add('reveal-ready')

    return () => {
      once.disconnect()
      both.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [])
}
