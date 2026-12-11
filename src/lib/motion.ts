import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

/**
 * Smooth (inertial) wheel scrolling plus scroll-linked parallax.
 * Both are skipped entirely when the visitor prefers reduced motion; touch scrolling stays native.
 */

let lenis: Lenis | null = null

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function navOffset(): number {
  const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 64
  return -(nav + 16)
}

/** Scroll to a section (or to the top with `0`) using the active scroll engine. */
export function scrollToTarget(target: HTMLElement | 0): void {
  if (lenis) {
    lenis.scrollTo(target, { offset: target === 0 ? 0 : navOffset() })
    return
  }
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'
  if (target === 0) window.scrollTo({ top: 0, behavior })
  else target.scrollIntoView({ behavior, block: 'start' })
}

interface ParallaxItem {
  el: HTMLElement
  speed: number
  fade: boolean
  top: number
  height: number
  offset: number
}

/**
 * Elements with `data-parallax="0.2"` drift against the scroll by that fraction of their distance
 * from the viewport centre. `data-parallax-fade` also fades the element out as it leaves the top.
 * Uses the individual `translate` property, so it composes with reveal transforms.
 */
function createParallax(getScroll: () => number) {
  let items: ParallaxItem[] = []

  const update = () => {
    const y = getScroll()
    const vh = window.innerHeight
    for (const item of items) {
      // Scroll position at which the element rests (centred, or at the top for the first screen).
      const rest = Math.max(0, item.top + item.height / 2 - vh / 2)
      const distance = y - rest
      if (Math.abs(distance) > vh * 1.6) continue
      item.offset = distance * item.speed
      item.el.style.translate = `0 ${item.offset.toFixed(1)}px`
      if (item.fade) {
        const progress = Math.min(1, Math.max(0, (y + vh * 0.1 - item.top) / (item.height * 0.85)))
        item.el.style.opacity = String(1 - progress)
      }
    }
  }

  const measure = () => {
    const y = window.scrollY
    const previous = new Map(items.map((item) => [item.el, item.offset]))
    items = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]')).map((el) => {
      const rect = el.getBoundingClientRect()
      const offset = previous.get(el) ?? 0
      return {
        el,
        speed: Number.parseFloat(el.dataset.parallax ?? '0') || 0,
        fade: el.hasAttribute('data-parallax-fade'),
        top: rect.top + y - offset,
        height: rect.height,
        offset,
      }
    })
    update()
  }

  const observer = new ResizeObserver(measure)
  observer.observe(document.body)
  window.addEventListener('resize', measure)

  return {
    update,
    destroy() {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      for (const item of items) {
        item.el.style.translate = ''
        item.el.style.opacity = ''
      }
    },
  }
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

  const parallax = createParallax(() => instance.animatedScroll)
  instance.on('scroll', parallax.update)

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
    parallax.destroy()
    instance.destroy()
    lenis = null
  }
}
