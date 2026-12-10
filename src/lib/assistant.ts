import { assistantTopics, fallbackResponse, type AssistantTopic } from '../data/assistant'

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const normalize = (value: string) => value.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim()

/**
 * Find the best matching topic for a question.
 * Longer (more specific) keyword matches win; broad topics carry a lower weight.
 */
export function matchTopic(question: string, topics: AssistantTopic[] = assistantTopics): AssistantTopic | null {
  const text = normalize(question)
  if (!text) return null

  let best: { topic: AssistantTopic; score: number } | null = null

  for (const topic of topics) {
    for (const keyword of topic.keywords) {
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalize(keyword))}($|[^a-z0-9])`, 'i')
      if (pattern.test(text)) {
        const score = keyword.length * (topic.weight ?? 1)
        if (!best || score > best.score) best = { topic, score }
      }
    }
  }

  return best?.topic ?? null
}

export function answer(question: string): string {
  return matchTopic(question)?.response ?? fallbackResponse
}
