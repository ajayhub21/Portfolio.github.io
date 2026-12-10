import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { assistantProfile, suggestedQuestions } from '../../data/assistant'
import { answer } from '../../lib/assistant'
import { Icon } from '../ui/Icon'
import styles from './Assistant.module.css'

interface Message {
  id: number
  from: 'user' | 'assistant'
  text: string
}

interface AssistantPanelProps {
  open: boolean
  onClose: () => void
}

/** Render `**bold**` and line breaks as React nodes — no innerHTML, so no sanitizer needed. */
function renderText(text: string): ReactNode {
  return text.split('\n').map((line, lineIndex, lines) => (
    <Fragment key={lineIndex}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
      )}
      {lineIndex < lines.length - 1 && <br />}
    </Fragment>
  ))
}

let nextId = 1

export default function AssistantPanel({ open, onClose }: AssistantPanelProps) {
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: nextId++, from: 'assistant', text: assistantProfile.greeting },
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, typing])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const ask = (question: string) => {
    const text = question.trim()
    if (!text || typing) return
    setMessages((list) => [...list, { id: nextId++, from: 'user', text }])
    setInput('')
    setTyping(true)
    // A brief pause reads more naturally than an instant reply; answers are computed locally.
    timer.current = window.setTimeout(() => {
      setMessages((list) => [...list, { id: nextId++, from: 'assistant', text: answer(text) }])
      setTyping(false)
    }, 420)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    ask(input)
  }

  const askedQuestions = new Set(messages.filter((m) => m.from === 'user').map((m) => m.text))
  const suggestions = suggestedQuestions.filter((q) => !askedQuestions.has(q)).slice(0, 3)

  return (
    <section
      id="assistant-panel"
      className={styles.panel}
      data-open={open || undefined}
      hidden={!open}
      aria-labelledby="assistant-title"
      role="dialog"
      aria-modal="false"
    >
      <header className={styles.header}>
        <img src={assistantProfile.avatar} alt="" width={36} height={36} className={styles.avatar} />
        <div>
          <h2 id="assistant-title" className={styles.name}>
            {assistantProfile.name}
          </h2>
          <p className={styles.role}>{assistantProfile.role} · answers from this site</p>
        </div>
        <button
          type="button"
          className={styles.headerButton}
          onClick={() => setMessages([{ id: nextId++, from: 'assistant', text: assistantProfile.greeting }])}
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <Icon name="trash" size={16} />
        </button>
        <button type="button" className={styles.headerButton} onClick={onClose} aria-label="Close assistant">
          <Icon name="close" size={18} />
        </button>
      </header>

      <div ref={listRef} className={styles.messages} role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((message) => (
          <div key={message.id} className={`${styles.message} ${message.from === 'user' ? styles.user : styles.bot}`}>
            <span className="visually-hidden">{message.from === 'user' ? 'You: ' : `${assistantProfile.name}: `}</span>
            {renderText(message.text)}
          </div>
        ))}
        {typing && (
          <div className={`${styles.message} ${styles.bot} ${styles.typing}`} aria-label={`${assistantProfile.name} is typing`}>
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className={styles.suggestions} aria-label="Suggested questions">
          {suggestions.map((q) => (
            <button key={q} type="button" className={styles.suggestion} onClick={() => ask(q)} disabled={typing}>
              {q}
            </button>
          ))}
        </div>
      )}

      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor="assistant-input" className="visually-hidden">
          Ask a question about Ajay
        </label>
        <input
          ref={inputRef}
          id="assistant-input"
          name="question"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about skills, projects, contact…"
          autoComplete="off"
          className={styles.input}
        />
        <button type="submit" className={styles.send} aria-label="Send question" disabled={!input.trim() || typing}>
          <Icon name="send" size={16} />
        </button>
      </form>
    </section>
  )
}
