import { describe, expect, it } from 'vitest'
import { ageOn, assistantTopics, fallbackTopic, suggestedQuestions } from '../data/assistant'
import { teasers } from '../data/assistantPersona'
import { answer, matchTopic } from './assistant'

describe('assistant matching', () => {
  it('matches whole keywords, not substrings', () => {
    // "this" contains "hi" but must not trigger the greeting.
    expect(matchTopic('what is this')?.id).not.toBe('greeting')
  })

  it.each([
    ['Tell me about the form builder', 'form'],
    ['How does he handle micro frontend architecture?', 'architecture'],
    ['What does Ajay do at TCS?', 'role'],
    ['How can I contact Ajay?', 'contact'],
    ['What testing experience does he have?', 'testing'],
    ['Is he certified?', 'certification'],
    ['Why should I hire you?', 'why-hire'],
    ['Are you open to new roles?', 'availability'],
    ['whats your email', 'email'],
    ['what is your notice period', 'terms'],
    ['Can I see your resume?', 'resume'],
  ])('answers the recruiter question %j', (question, id) => {
    expect(matchTopic(question)?.id).toBe(id)
  })

  it.each([
    ['hi', 'greeting'],
    ['How are you?', 'how-are-you'],
    ['How old are you?', 'age'],
    ['What do you do for fun?', 'hobbies'],
    ['Do you play cricket?', 'cricket'],
    ['What languages do you speak?', 'spoken-languages'],
    ['Do you have a girlfriend?', 'private'],
    ['are you married', 'private'],
    ['What is your favourite food?', 'favourites'],
    ['Where are you from?', 'location'],
    ['What are your goals?', 'goals'],
    ['Tell me a joke', 'joke'],
    ['Are you a bot?', 'identity'],
    ['bye', 'bye'],
  ])('answers the personal question %j', (question, id) => {
    expect(matchTopic(question)?.id).toBe(id)
  })

  it('forgives small typos', () => {
    expect(matchTopic('your experiance')?.id).toBe('experience')
    expect(matchTopic('certifcation?')?.id).toBe('certification')
    expect(matchTopic('hobbeis')?.id).toBe('hobbies')
  })

  it('falls back gracefully', () => {
    expect(answer('qwerty zxcv')).toBe(fallbackTopic)
    expect(answer('   ')).toBe(fallbackTopic)
  })

  it('can answer every question it offers', () => {
    const offered = [
      ...suggestedQuestions,
      ...[...assistantTopics, fallbackTopic].flatMap((topic) => topic.next ?? []),
      ...Object.values(teasers).flatMap((teaser) => teaser.question ?? []),
    ]
    const unanswered = offered.filter((question) => !matchTopic(question))
    expect(unanswered).toEqual([])
    // A follow-up must lead somewhere new, not repeat the answer it sits under.
    const loops = assistantTopics.flatMap((t) => (t.next ?? []).filter((q) => matchTopic(q) === t).map((q) => `${t.id}: ${q}`))
    expect(loops).toEqual([])
  })

  it('works out the age around the birthday', () => {
    expect(ageOn(new Date(2026, 5, 20))).toBe(24)
    expect(ageOn(new Date(2026, 5, 21))).toBe(25)
  })
})
