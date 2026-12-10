import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { CommandPalette } from './CommandPalette'

beforeAll(() => {
  // jsdom does not implement <dialog> modal methods or scrollIntoView.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
})

afterEach(cleanup)

describe('CommandPalette', () => {
  it('filters commands as you type', () => {
    render(<CommandPalette open onClose={() => {}} />)
    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: 'resume' } })
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0].textContent).toContain('Download resume')
  })

  it('shows an empty state with suggestions', () => {
    render(<CommandPalette open onClose={() => {}} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zzz' } })
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByText(/No matches/)).toBeTruthy()
  })

  it('moves the active option with arrow keys', () => {
    render(<CommandPalette open onClose={() => {}} />)
    const input = screen.getByRole('combobox')
    const first = screen.getAllByRole('option')[0]
    expect(first.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true')
    expect(input.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[1].id)
  })

  it('runs navigation commands and closes', () => {
    const onClose = vi.fn()
    document.body.insertAdjacentHTML('beforeend', '<section id="projects"></section>')
    render(<CommandPalette open onClose={onClose} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'projects' } })
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(onClose).toHaveBeenCalled()
    expect(window.location.hash).toBe('#projects')
  })
})
