import type { Mood } from '../lib/expressions'

/**
 * The parts of the chat that load with the page. The answers themselves live in assistant.ts,
 * which is only downloaded once someone opens the chat.
 */

export const assistantProfile = {
  name: 'Ajay',
  role: 'Pre-written answers',
}

export interface Teaser {
  /** How he reacts on the button while the bubble shows. */
  mood: Mood
  /** What the speech bubble next to the button says. */
  text: string
  /** Asked straight away when the bubble is clicked; without it the chat just opens. */
  question?: string
}

/** One invitation per section, keyed by section id. `''` is the top of the page. */
export const teasers: Record<string, Teaser> = {
  '': { mood: 'greet', text: 'Hey! Ask me anything, work or personal.' },
  about: { mood: 'smile', text: 'Want the short version of my story?', question: 'Tell me about yourself' },
  experience: { mood: 'explain', text: 'Curious what I do at TCS?', question: 'What do you do at TCS?' },
  projects: { mood: 'explain', text: 'Ask me how the form builder works.', question: 'Tell me about the form builder' },
  skills: { mood: 'explain', text: 'Want to know my main stack?', question: 'What is your tech stack?' },
  life: { mood: 'smile', text: 'Work’s only half of it. Ask what I do for fun.', question: 'What do you do for fun?' },
  contact: { mood: 'greet', text: 'Need my email or resume? I’ve got both.', question: 'How can I contact you?' },
}
