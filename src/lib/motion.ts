import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

/**
 * Smooth (inertial) wheel scrolling. Skipped entirely when the visitor prefers reduced motion; touch scrolling stays native.
 */

let lenis: Lenis | null = null

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Scroll to a section (or to the top with `0`) using the active scroll engine. */
export function scrollToTarget(target: HTMLElement | 0): void {
  if (lenis) {
    lenis.resize()
    // Long trips take a little longer, so the islands in between go by at a watchable speed.
    const trip = Math.abs(target === 0 ? window.scrollY : target.getBoundingClientRect().top) / window.innerHeight
    lenis.scrollTo(target, { duration: Math.min(3.2, 1.1 + trip * 0.14), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) })
    return
  }
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'
  if (target === 0) window.scrollTo({ top: 0, behavior })
  else target.scrollIntoView({ behavior, block: 'start' })
}

export function initMotion(): () => void {
  if (prefersReducedMotion()) return () => {}

  const instance = new Lenis({
    lerp: 0.09,
    smoothWheel: true,
    // Dialogs and marked panels keep native scrolling.
    prevent: (node) => node.closest?.('dialog, [data-lenis-prevent]') != null,
  })
  lenis = instance

  let raf = requestAnimationFrame(function loop(time) {
    instance.raf(time)
    raf = requestAnimationFrame(loop)
  })

  // Route in-page links through Lenis so they glide too. The skip link keeps native behaviour
  // so focus moves into <main>.
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    const link = (event.target as Element | null)?.closest?.('a[href^="#"]')
    if (!(link instanceof HTMLAnchorElement) || link.classList.contains('skip-link')) return
    const id = decodeURIComponent(link.hash.slice(1))
    const target = id ? document.getElementById(id) : null
    if (!target) return
    event.preventDefault()
    scrollToTarget(id === 'top' ? 0 : target)
    history.pushState(null, '', `#${id}`)
  }
  document.addEventListener('click', onClick)

  return () => {
    cancelAnimationFrame(raf)
    document.removeEventListener('click', onClick)
    instance.destroy()
    lenis = null
  }
}
