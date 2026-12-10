import { describe, expect, it } from 'vitest'
import { fallbackResponse } from '../data/assistant'
import { answer, matchTopic } from './assistant'

describe('assistant matching', () => {
  it('matches whole keywords, not substrings', () => {
    // "this" contains "hi" but must not trigger the greeting.
    expect(matchTopic('what is this')?.id).not.toBe('greeting')
  })

  it('prefers the most specific keyword', () => {
    expect(matchTopic('Tell me about the form builder')?.id).toBe('form')
    expect(matchTopic('How does he handle micro frontend architecture?')?.id).toBe('architecture')
  })

  it('answers common recruiter questions', () => {
    expect(matchTopic('What does Ajay do at TCS?')?.id).toBe('role')
    expect(matchTopic('How can I contact Ajay?')?.id).toBe('contact')
    expect(matchTopic('What testing experience does he have?')?.id).toBe('testing')
    expect(matchTopic('Is he certified?')?.id).toBe('certification')
  })

  it('falls back gracefully', () => {
    expect(answer('qwerty zxcv')).toBe(fallbackResponse)
    expect(answer('   ')).toBe(fallbackResponse)
  })
})
