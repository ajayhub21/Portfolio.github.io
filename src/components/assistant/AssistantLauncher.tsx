import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { teasers } from '../../data/assistantPersona'
import { useActiveSection } from '../../hooks/useActiveSection'
import type { Mood } from '../../lib/expressions'
import { Icon } from '../ui/Icon'
import styles from './Assistant.module.css'
import { LivePortrait } from './LivePortrait'

// The chat panel (and its knowledge base) is only downloaded the first time someone opens it.
const AssistantPanel = lazy(() => import('./AssistantPanel'))

const teaserSections = Object.keys(teasers).filter(Boolean)
const QUIET_KEY = 'assistant-quiet'

/** Private browsing modes can refuse storage; the bubble then simply isn't remembered. */
function readQuiet(): boolean {
  try {
    return sessionStorage.getItem(QUIET_KEY) === '1'
  } catch {
    return false
  }
}

/** Ajay in the corner: he looks around, smiles, and offers one question per section. */
export function AssistantLauncher() {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [request, setRequest] = useState<{ id: number; question: string } | null>(null)
  // On small screens the button waits until the hero CTAs are scrolled past (see CSS).
  const [pastHero, setPastHero] = useState(false)
  // Which section's bubble is up, and whether the visitor has already used or dismissed them.
  const [bubble, setBubble] = useState<string | null>(null)
  const [quiet, setQuiet] = useState(readQuiet)
  const [reaction, setReaction] = useState<Mood | null>(null)
  const seen = useRef(new Set<string>())
  const buttonRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  const section = useActiveSection(teaserSections)

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.3)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Offer each section's question once, shortly after the visitor settles there.
  useEffect(() => {
    if (open || quiet || seen.current.has(section)) return
    if (!pastHero && window.matchMedia('(max-width: 767px)').matches) return
    const show = window.setTimeout(() => {
      seen.current.add(section)
      setBubble(section)
    }, section ? 1100 : 2600)
    return () => window.clearTimeout(show)
  }, [section, open, quiet, pastHero])

  useEffect(() => {
    if (bubble === null) return
    const hide = window.setTimeout(() => setBubble(null), 9000)
    return () => window.clearTimeout(hide)
  }, [bubble])

  useEffect(() => {
    if (!reaction) return
    const settle = window.setTimeout(() => setReaction(null), 2200)
    return () => window.clearTimeout(settle)
  }, [reaction])

  const hush = () => {
    setQuiet(true)
    setBubble(null)
    try {
      sessionStorage.setItem(QUIET_KEY, '1')
    } catch {
      // Not remembered, which only means the bubbles may return after a reload.
    }
  }

  const openChat = (question?: string) => {
    setLoaded(true)
    setOpen(true)
    if (question) setRequest((previous) => ({ id: (previous?.id ?? 0) + 1, question }))
    hush()
  }

  const closeChat = useCallback(() => {
    setOpen(false)
    setReaction('smile')
    returnFocus.current = true
  }, [])

  // On phones the button is hidden while the chat is open, so focus it once it is back.
  useEffect(() => {
    if (open || !returnFocus.current) return
    returnFocus.current = false
    buttonRef.current?.focus({ preventScroll: true })
  }, [open])

  const teaser = !open && bubble !== null && bubble === section ? teasers[bubble] : null

  return (
    <>
      {loaded && (
        <Suspense fallback={null}>
          <AssistantPanel open={open} onClose={closeChat} request={request} />
        </Suspense>
      )}

      <div className={styles.dock} data-past-hero={pastHero || open || undefined} data-open={open || undefined}>
        {teaser && (
          <div className={styles.bubble} key={bubble}>
            <button type="button" className={styles.bubbleText} onClick={() => openChat(teaser.question)}>
              {teaser.text}
            </button>
            <button type="button" className={styles.bubbleClose} onClick={hush} aria-label="Dismiss chat suggestions">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        <button
          ref={buttonRef}
          type="button"
          className={styles.launcher}
          onClick={() => (open ? closeChat() : openChat())}
          onPointerEnter={(event) => {
            void import('./AssistantPanel')
            if (event.pointerType === 'mouse') setReaction('greet')
          }}
          aria-expanded={open}
          aria-controls={loaded ? 'assistant-panel' : undefined}
          aria-label={open ? 'Close chat' : 'Ask me: open a chat with the animated Ajay'}
        >
          {teaser && <span className={styles.ripple} key={bubble} aria-hidden="true" />}
          <span className={styles.porthole} aria-hidden="true">
            {open && <Icon name="close" size={24} />}
          </span>
          {!open && (
            <>
              <span className={styles.popout} aria-hidden="true">
                <LivePortrait mood={reaction ?? teaser?.mood ?? 'idle'} width={138} />
              </span>
              <span className={styles.launcherTag} aria-hidden="true">
                Ask me
              </span>
            </>
          )}
        </button>
      </div>
    </>
  )
}
