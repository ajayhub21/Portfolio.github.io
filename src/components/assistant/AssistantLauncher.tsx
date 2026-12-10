import { lazy, Suspense, useEffect, useState } from 'react'
import { assistantProfile } from '../../data/assistant'
import { Icon } from '../ui/Icon'
import styles from './Assistant.module.css'

// The chat panel (and its knowledge base) is only downloaded the first time someone opens it.
const AssistantPanel = lazy(() => import('./AssistantPanel'))

export function AssistantLauncher() {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // On small screens the button waits until the hero CTAs are scrolled past (see CSS).
  const [pastHero, setPastHero] = useState(false)

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toggle = () => {
    setLoaded(true)
    setOpen((value) => !value)
  }

  return (
    <>
      {loaded && (
        <Suspense fallback={null}>
          <AssistantPanel open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
      <button
        type="button"
        className={styles.launcher}
        data-past-hero={pastHero || open || undefined}
        onClick={toggle}
        onPointerEnter={() => import('./AssistantPanel')}
        aria-expanded={open}
        aria-controls={loaded ? 'assistant-panel' : undefined}
        aria-label={open ? `Close ${assistantProfile.name}` : `Ask ${assistantProfile.name}, the portfolio assistant`}
      >
        {open ? (
          <Icon name="close" size={20} />
        ) : (
          <>
            <img src={assistantProfile.avatar} alt="" width={40} height={40} className={styles.launcherAvatar} />
            <span className={styles.launcherText}>Ask {assistantProfile.name}</span>
          </>
        )}
      </button>
    </>
  )
}
