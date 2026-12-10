import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { navItems } from '../../data/navigation'
import { profile, professionalSocials } from '../../data/profile'
import { toggleTheme, useTheme } from '../../lib/theme'
import { Icon, type IconName } from '../ui/Icon'
import styles from './CommandPalette.module.css'

interface Command {
  id: string
  label: string
  group: 'Navigate' | 'Actions' | 'Links'
  icon: IconName
  keywords?: string
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

const goTo = (id: string) => {
  const target = document.getElementById(id)
  if (!target) return
  history.pushState(null, '', `#${id}`)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

const openExternal = (href: string) => window.open(href, '_blank', 'noopener,noreferrer')

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [notice, setNotice] = useState('')
  const theme = useTheme()
  const listId = useId()

  const commands = useMemo<Command[]>(
    () => [
      ...navItems.map<Command>((item) => ({
        id: `nav-${item.id}`,
        label: `Go to ${item.label}`,
        group: 'Navigate',
        icon: 'arrowRight',
        run: () => goTo(item.id),
      })),
      {
        id: 'resume',
        label: 'Download resume',
        group: 'Actions',
        icon: 'download',
        keywords: 'cv pdf',
        run: () => {
          const link = document.createElement('a')
          link.href = profile.resumeUrl
          link.download = profile.resumeFileName
          link.click()
        },
      },
      {
        id: 'copy-email',
        label: 'Copy email address',
        group: 'Actions',
        icon: 'copy',
        keywords: 'mail contact',
        run: () => {
          navigator.clipboard
            ?.writeText(profile.email)
            .then(() => setNotice('Email address copied to clipboard.'))
            .catch(() => setNotice(''))
        },
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        group: 'Actions',
        icon: theme === 'dark' ? 'sun' : 'moon',
        keywords: 'dark light mode appearance',
        run: toggleTheme,
      },
      {
        id: 'email',
        label: 'Send an email',
        group: 'Links',
        icon: 'mail',
        keywords: 'contact',
        run: () => {
          window.location.href = `mailto:${profile.email}`
        },
      },
      ...professionalSocials.map<Command>((s) => ({
        id: s.id,
        label: `Open ${s.label}`,
        group: 'Links',
        icon: s.id,
        keywords: s.handle,
        run: () => openExternal(s.href),
      })),
    ],
    [theme],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((c) => `${c.label} ${c.group} ${c.keywords ?? ''}`.toLowerCase().includes(q))
  }, [commands, query])

  // Sync the native dialog with the `open` prop.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      setQuery('')
      setActiveIndex(0)
      setNotice('')
      dialog.showModal()
      inputRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, listId])

  const runCommand = (command: Command) => {
    // Theme and copy keep the palette open so the result is visible; everything else closes it.
    if (command.id !== 'theme' && command.id !== 'copy-email') onClose()
    command.run()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(Math.max(results.length - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const command = results[activeIndex]
      if (command) runCommand(command)
    }
  }

  let lastGroup = ''

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Command menu"
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
    >
      <div className={styles.panel}>
        <div className={styles.search}>
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search commands"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            aria-autocomplete="list"
            placeholder="Type a command or search…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={onKeyDown}
            className={styles.input}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>

        <ul id={listId} role="listbox" aria-label="Commands" className={styles.list}>
          {results.length === 0 && (
            <li className={styles.empty} role="presentation">
              No matches for “{query}”. Try “projects”, “resume” or “email”.
            </li>
          )}
          {results.map((command, index) => {
            const showGroup = command.group !== lastGroup
            lastGroup = command.group
            return (
              <li key={command.id} role="presentation">
                {showGroup && (
                  <p className={styles.group} aria-hidden="true">
                    {command.group}
                  </p>
                )}
                <div
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={styles.option}
                  onMouseMove={() => index !== activeIndex && setActiveIndex(index)}
                  onClick={() => runCommand(command)}
                >
                  <Icon name={command.icon} size={16} />
                  {command.label}
                </div>
              </li>
            )
          })}
        </ul>

        <div className={styles.footer}>
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> to navigate
          </span>
          <span>
            <kbd>Enter</kbd> to select
          </span>
          <span className={styles.notice} role="status" aria-live="polite">
            {notice}
          </span>
        </div>
      </div>
    </dialog>
  )
}
