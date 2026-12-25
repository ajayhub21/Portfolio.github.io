import { assistantTopics, fallbackTopic, type AssistantTopic } from '../data/assistant'

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const normalize = (value: string) => value.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim()

/** Edit distance where swapping two neighbouring letters counts as one slip. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
      }
    }
  }
  return rows[a.length][b.length]
}

type Matcher = (keyword: string) => boolean

function bestTopic(topics: AssistantTopic[], matches: Matcher): AssistantTopic | null {
  let best: { topic: AssistantTopic; score: number } | null = null
  for (const topic of topics) {
    for (const keyword of topic.keywords) {
      const score = keyword.length * (topic.weight ?? 1)
      if ((!best || score > best.score) && matches(normalize(keyword))) best = { topic, score }
    }
  }
  return best?.topic ?? null
}

/**
 * Find the best matching topic for a question.
 * Longer (more specific) keyword matches win; broad topics carry a lower weight.
 * If nothing matches exactly, a second pass forgives small typos in longer words ("experiance").
 */
export function matchTopic(question: string, topics: AssistantTopic[] = assistantTopics): AssistantTopic | null {
  const text = normalize(question)
  if (!text) return null

  const exact = bestTopic(topics, (keyword) =>
    new RegExp(`(^|[^a-z0-9])${escapeRegExp(keyword)}($|[^a-z0-9])`).test(text),
  )
  if (exact) return exact

  const words = text.split(/[^a-z0-9]+/).filter((word) => word.length >= 5)
  return bestTopic(topics, (keyword) => {
    if (keyword.length < 6 || keyword.includes(' ')) return false
    const slips = keyword.length >= 9 ? 2 : 1
    return words.some((word) => Math.abs(word.length - keyword.length) <= slips && editDistance(word, keyword) <= slips)
  })
}

export function answer(question: string): AssistantTopic {
  return matchTopic(question) ?? fallbackTopic
}
