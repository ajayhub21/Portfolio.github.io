import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import { greeting, suggestedQuestions, type AssistantTopic, type TopicAction } from '../../data/assistant'
import { assistantProfile } from '../../data/assistantPersona'
import { lifePhotos } from '../../data/life'
import { answer } from '../../lib/assistant'
import type { Mood } from '../../lib/expressions'
import { Icon, type IconName } from '../ui/Icon'
import styles from './Assistant.module.css'
import { LivePortrait } from './LivePortrait'

interface Message {
  id: number
  from: 'user' | 'assistant'
  text: string
  topic?: AssistantTopic
}

interface AssistantPanelProps {
  open: boolean
  onClose: () => void
  /** A question to ask on the visitor's behalf, e.g. from the speech bubble. New id = ask again. */
  request: { id: number; question: string } | null
}

const THINKING_MS = 750
const WORD_MS = 60
const SLEEP_AFTER_MS = 40_000

/** What he does when you tap him, in turn. */
const pokes: { mood: Mood; line: string }[] = [
  { mood: 'surprised', line: 'Oh! Hello.' },
  { mood: 'laugh', line: 'Hey, that tickles!' },
  { mood: 'okay', line: 'Okay, okay…' },
  { mood: 'agree', line: 'Yep, that’s me.' },
  { mood: 'smile', line: 'Thanks for visiting.' },
]

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length

/**
 * Render `**bold**` and line breaks as React nodes, so there is no innerHTML to sanitize.
 * Each word carries its position (`--i`), which lets a new answer appear as if spoken.
 */
function renderText(text: string): ReactNode {
  let index = 0
  const words = (part: string, key: string) =>
    part.split(/(\s+)/).map((word, i) =>
      word.trim() ? (
        <span key={`${key}-${i}`} className={styles.word} style={{ '--i': index++ } as CSSProperties}>
          {word}
        </span>
      ) : (
        word
      ),
    )
  return text.split('\n').map((line, lineIndex, lines) => (
    <Fragment key={lineIndex}>
      {line
        .split(/(\*\*[^*]+\*\*)/g)
        .map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={i}>{words(part.slice(2, -2), `${lineIndex}-${i}`)}</strong>
          ) : (
            words(part, `${lineIndex}-${i}`)
          ),
        )}
      {lineIndex < lines.length - 1 && <br />}
    </Fragment>
  ))
}

const actionIcon = (action: TopicAction): IconName => {
  if (action.kind === 'download') return 'download'
  if (action.kind === 'external') return 'arrowUpRight'
  if (action.kind === 'section') return 'arrowRight'
  return action.href.startsWith('tel:') ? 'phone' : 'mail'
}

let nextId = 1
const greet = (): Message => ({ id: nextId++, from: 'assistant', text: greeting })

export default function AssistantPanel({ open, onClose, request }: AssistantPanelProps) {
  const [messages, setMessages] = useState<Message[]>(() => [greet()])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  /** The message currently being "spoken". */
  const [speaking, setSpeaking] = useState<number | null>(null)
  const [mood, setMood] = useState<Mood>('greet')
  const [line, setLine] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const pokeCount = useRef(0)
  const timers = useRef<{ think?: number; speak?: number; settle?: number }>({})

  /** Strike a pose, then relax. */
  const react = useCallback((next: Mood, forMs: number, say: string | null = null) => {
    window.clearTimeout(timers.current.settle)
    setMood(next)
    setLine(say)
    timers.current.settle = window.setTimeout(() => {
      setMood('idle')
      setLine(null)
    }, forMs)
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => Object.values(pending).forEach((timer) => window.clearTimeout(timer))
  }, [])

  // On touch screens, focusing the field would pop the keyboard up over the conversation.
  useEffect(() => {
    if (!open) return
    const target = window.matchMedia('(hover: hover)').matches ? inputRef.current : panelRef.current
    target?.focus({ preventScroll: true })
    const settle = window.setTimeout(() => setMood((current) => (current === 'greet' ? 'idle' : current)), 2600)
    return () => window.clearTimeout(settle)
  }, [open])

  // Keep the newest message in view, starting from its first line when it is long.
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const last = list.lastElementChild as HTMLElement | null
    if (last) list.scrollTop = Math.min(list.scrollHeight, last.offsetTop - list.offsetTop - 12)
  }, [messages, thinking])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // He dozes off if nothing happens for a while, and wakes when the pointer comes back.
  useEffect(() => {
    if (!open || thinking || input || mood !== 'idle') return
    const doze = window.setTimeout(() => setMood('sleep'), SLEEP_AFTER_MS)
    return () => window.clearTimeout(doze)
  }, [open, thinking, input, mood, messages])

  const ask = useCallback(
    (question: string) => {
      const text = question.trim()
      if (!text) return
      window.clearTimeout(timers.current.think)
      window.clearTimeout(timers.current.speak)
      window.clearTimeout(timers.current.settle)
      setMessages((list) => [...list, { id: nextId++, from: 'user', text }])
      setInput('')
      setLine(null)
      setSpeaking(null)
      setThinking(true)
      // A brief pause reads more naturally than an instant reply; answers are computed locally.
      timers.current.think = window.setTimeout(() => {
        const topic = answer(text)
        const id = nextId++
        const talkFor = countWords(topic.response) * WORD_MS + 300
        setMessages((list) => [...list, { id, from: 'assistant', text: topic.response, topic }])
        setThinking(false)
        setSpeaking(id)
        react(topic.mood, talkFor + 5000)
        timers.current.speak = window.setTimeout(() => setSpeaking(null), talkFor)
      }, THINKING_MS)
    },
    [react],
  )

  // A question handed over by the launcher: let the panel open first, then ask it.
  useEffect(() => {
    if (!request) return
    const handover = window.setTimeout(() => ask(request.question), 450)
    return () => window.clearTimeout(handover)
  }, [request, ask])

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!thinking) ask(input)
  }

  const poke = () => {
    const next = pokes[pokeCount.current++ % pokes.length]
    react(next.mood, 2600, next.line)
  }

  const clear = () => {
    Object.values(timers.current).forEach((timer) => window.clearTimeout(timer))
    setThinking(false)
    setSpeaking(null)
    setMessages([greet()])
    react('greet', 2600, 'Fresh start!')
  }

  const followAction = (action: TopicAction) => {
    if (action.kind === 'download') react('agree', 2600, 'Enjoy the read!')
    // On a phone the chat covers the page, so step aside for the section being shown.
    if (action.kind === 'section' && window.matchMedia('(max-width: 767px)').matches) onClose()
  }

  const shownMood: Mood = thinking ? 'think' : input && speaking === null ? 'listen' : mood
  const caption =
    (shownMood === 'listen' ? null : line) ??
    (thinking
      ? 'Let me think…'
      : shownMood === 'listen'
        ? 'I’m listening…'
        : shownMood === 'sleep'
          ? 'Zzz…'
          : 'Ask me anything')

  const asked = new Set(messages.filter((m) => m.from === 'user').map((m) => m.text))
  // Stay on the last answer's follow-ups while he thinks, so the buttons don't shuffle twice.
  const latest = messages.filter((m) => m.topic).at(-1)?.topic
  const suggestions = [...new Set([...(latest?.next ?? []), ...suggestedQuestions])].filter((q) => !asked.has(q)).slice(0, 3)

  return (
    <section
      ref={panelRef}
      id="assistant-panel"
      className={styles.panel}
      data-open={open || undefined}
      data-lenis-prevent
      hidden={!open}
      tabIndex={-1}
      aria-labelledby="assistant-title"
      role="dialog"
      aria-modal="false"
      onPointerMove={() => mood === 'sleep' && react('surprised', 2800, 'I’m awake!')}
    >
      <header className={styles.stage}>
        <span className={styles.sea} aria-hidden="true" />
        <button type="button" className={styles.actor} onClick={poke} aria-label="Say hi to the animated Ajay">
          <LivePortrait mood={shownMood} talking={speaking !== null} active={open} width={248} />
        </button>
        <div className={styles.stageText}>
          <h2 id="assistant-title" className={styles.name}>
            {assistantProfile.name}
          </h2>
          <p className={styles.caption} key={caption}>
            {caption}
          </p>
          <p className={styles.role}>{assistantProfile.role}</p>
        </div>
        <div className={styles.headerButtons}>
          <button
            type="button"
            className={styles.headerButton}
            onClick={clear}
            aria-label="Clear conversation"
            title="Clear conversation"
          >
            <Icon name="trash" size={16} />
          </button>
          <button type="button" className={styles.headerButton} onClick={onClose} aria-label="Close assistant">
            <Icon name="close" size={18} />
          </button>
        </div>
      </header>

      <div ref={listRef} className={styles.messages} role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((message) => (
          <div key={message.id} className={message.from === 'user' ? styles.turnUser : styles.turnBot}>
            <div
              className={`${styles.message} ${message.from === 'user' ? styles.user : styles.bot}`}
              data-speaking={message.id === speaking || undefined}
            >
              <span className="visually-hidden">{message.from === 'user' ? 'You: ' : `${assistantProfile.name}: `}</span>
              {renderText(message.text)}
            </div>
            {message.topic?.photos && (
              <div className={styles.photos}>
                {lifePhotos
                  .filter((photo) => message.topic?.photos?.includes(photo.id))
                  .map((photo) => (
                    <img key={photo.id} src={photo.src} alt={photo.alt} width={480} height={600} />
                  ))}
              </div>
            )}
            {message.topic?.actions && (
              <div className={styles.actions}>
                {message.topic.actions.map((action) => (
                  <a
                    key={action.label}
                    href={action.href}
                    className={styles.action}
                    onClick={() => followAction(action)}
                    {...(action.kind === 'external' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    {...(action.kind === 'download' ? { download: '' } : {})}
                  >
                    {action.label}
                    <Icon name={actionIcon(action)} size={14} />
                    {action.kind === 'external' && <span className="visually-hidden"> (opens in a new tab)</span>}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {thinking && (
          <div className={`${styles.message} ${styles.bot} ${styles.typing}`} aria-label={`${assistantProfile.name} is typing`}>
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className={styles.suggestions} role="group" aria-label="Suggested questions">
          {suggestions.map((q) => (
            <button key={q} type="button" className={styles.suggestion} onClick={() => ask(q)} disabled={thinking}>
              {q}
            </button>
          ))}
        </div>
      )}

      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor="assistant-input" className="visually-hidden">
          Ask Ajay a question
        </label>
        <input
          ref={inputRef}
          id="assistant-input"
          name="question"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about work, hobbies, goals…"
          autoComplete="off"
          className={styles.input}
        />
        <button type="submit" className={styles.send} aria-label="Send question" disabled={!input.trim() || thinking}>
          <Icon name="send" size={16} />
        </button>
      </form>
    </section>
  )
}
