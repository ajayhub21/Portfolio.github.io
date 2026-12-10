import { useEffect } from 'react'

/**
 * One shared IntersectionObserver for every `[data-reveal]` element on the page.
 * Elements stay fully visible if JS or IntersectionObserver is unavailable, and the
 * CSS only hides them when the user has not asked for reduced motion.
 */
export function useReveal(): void {
  useEffect(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', '')
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )

    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
    root.classList.add('reveal-ready')

    return () => {
      observer.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [])
}
