import { useCallback, useEffect, useRef, useState } from 'react'
import { teasers } from '../../data/assistantPersona'
import { useActiveSection } from '../../hooks/useActiveSection'
import type { Mood } from '../../lib/expressions'
import { hasNewVersion } from '../../lib/newVersion'
import { Icon } from '../ui/Icon'
import styles from './Assistant.module.css'
import { LivePortrait } from './LivePortrait'

// The chat panel (and its knowledge base) is only downloaded the first time someone opens it.
const fetchPanel = () => import('./AssistantPanel').then((module) => module.default)
type Panel = Awaited<ReturnType<typeof fetchPanel>>

const teaserSections = Object.keys(teasers).filter(Boolean)
const QUIET_KEY = 'assistant-quiet'
/** Set just before reloading into a new version of the site: open the chat again, with this question. */
const REOPEN_KEY = 'assistant-reopen'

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
  const [AssistantPanel, setPanel] = useState<Panel | null>(null)
  const [failed, setFailed] = useState(false)
  const [request, setRequest] = useState<{ id: number; question: string } | null>(null)
  // On small screens the button waits until the hero CTAs are scrolled past (see CSS).
  const [pastHero, setPastHero] = useState(false)
  // Down at the footer a phone has no room for the bubble.
  const [atEnd, setAtEnd] = useState(false)
  // Which section's bubble is up, and whether the visitor has already used or dismissed them.
  const [bubble, setBubble] = useState<string | null>(null)
  const [quiet, setQuiet] = useState(readQuiet)
  const [reaction, setReaction] = useState<Mood | null>(null)
  const seen = useRef(new Set<string>())
  const buttonRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  const section = useActiveSection(teaserSections)

  useEffect(() => {
    const onScroll = () => {
      setPastHero(window.scrollY > window.innerHeight * 0.3)
      setAtEnd(window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 180)
    }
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

  const loadPanel = async (question: string | undefined, mayReload: boolean) => {
    try {
      const panel = await fetchPanel()
      setPanel(() => panel)
    } catch {
      if (mayReload && (await hasNewVersion())) {
        try {
          sessionStorage.setItem(REOPEN_KEY, question ?? '')
        } catch {
          // The chat then has to be opened again by hand.
        }
        window.location.reload()
        return
      }
      setOpen(false)
      setFailed(true)
    }
  }

  const openChat = (question?: string, mayReload = true) => {
    setFailed(false)
    setOpen(true)
    if (!AssistantPanel) void loadPanel(question, mayReload)
    if (question) setRequest((previous) => ({ id: (previous?.id ?? 0) + 1, question }))
    hush()
  }

  const reopen = useRef(openChat)
  useEffect(() => {
    let question: string | null = null
    try {
      question = sessionStorage.getItem(REOPEN_KEY)
      sessionStorage.removeItem(REOPEN_KEY)
    } catch {
      // Nothing remembered.
    }
    if (question !== null) reopen.current(question || undefined, false)
  }, [])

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
      {AssistantPanel && <AssistantPanel open={open} onClose={closeChat} request={request} />}

      <div className={styles.dock} data-past-hero={pastHero || open || undefined} data-open={open || undefined} data-at-end={atEnd || undefined}>
        {failed && !open && (
          <p className={`${styles.bubble} ${styles.trouble}`} role="status">
            The chat didn&rsquo;t load. Check your connection, then tap me again.
          </p>
        )}
        {teaser && !failed && (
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
            // A head start; if it fails, opening the chat tries again and deals with it.
            fetchPanel().catch(() => undefined)
            if (event.pointerType === 'mouse') setReaction('greet')
          }}
          aria-expanded={open}
          aria-controls={AssistantPanel ? 'assistant-panel' : undefined}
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
