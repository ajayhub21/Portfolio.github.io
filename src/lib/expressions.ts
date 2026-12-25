/**
 * How the live portrait of Ajay behaves in each mood. A mood is a target for the numbers below plus,
 * sometimes, a short gesture (a nod, a chuckle). LivePortrait eases between targets, so every change
 * is a movement rather than a swap.
 */

export type Mood =
  | 'idle'
  | 'greet'
  | 'listen'
  | 'think'
  | 'explain'
  | 'smile'
  | 'laugh'
  | 'agree'
  | 'okay'
  | 'proud'
  | 'unsure'
  | 'shy'
  | 'surprised'
  | 'sleep'

export interface Expression {
  /** Head turn, -1 (his right) to 1, and tilt up (-1) or down (1). */
  yaw: number
  pitch: number
  /** Head tilt in degrees, clockwise. */
  roll: number
  /** Leaning in towards the visitor, 0..1. */
  lean: number
  /** A closed-lip smile, the way he smiles in his photos. */
  smile: number
  /** Brows up (1) or down (-1), and extra lift on one side for a questioning look. */
  brows: number
  quizzical: number
  /** Where the eyes look, -1..1. */
  gazeX: number
  gazeY: number
  /** 0 open, 1 closed; negative opens them wider. */
  lids: number
}

const neutral: Expression = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  lean: 0,
  smile: 0.12,
  brows: 0,
  quizzical: 0,
  gazeX: 0,
  gazeY: 0,
  lids: 0,
}

const moods: Record<Mood, Partial<Expression>> = {
  idle: {},
  greet: { smile: 0.85, brows: 0.45, roll: -2.5, lean: 0.35 },
  listen: { roll: 4, lean: 0.7, brows: 0.3, smile: 0.25, yaw: 0.15 },
  think: { yaw: 0.5, pitch: -0.45, roll: -2.5, gazeX: 0.8, gazeY: -0.8, quizzical: 0.7, smile: -0.2 },
  explain: { smile: 0.3, brows: 0.2, lean: 0.25, yaw: -0.12 },
  smile: { smile: 0.8, roll: 1.5, lean: 0.15 },
  laugh: { smile: 0.9, lids: 0, pitch: -0.25, roll: 2.5, brows: 0.2 },
  agree: { smile: 0.6, brows: 0.15, lean: 0.3 },
  proud: { smile: 0.8, pitch: -0.4, yaw: -0.2, lids: 0.06 },
  unsure: { roll: -5, brows: 0.65, quizzical: 0.35, smile: -0.35, yaw: -0.3 },
  okay: { smile: 0.8, brows: 0.2, lean: 0.2, roll: 1 },
  shy: { yaw: 0.15, pitch: 0.1, roll: 3.5, lids: 0.06, smile: 0.85 },
  surprised: { brows: 0.15, smile: 0.7, lean: 0.15 },
  sleep: { lids: 1, pitch: 0.75, roll: 5, smile: 0, lean: -0.3 },
}

export const expressionFor = (mood: Mood): Expression => ({ ...neutral, ...moods[mood] })

/** 0 before `from`, 1 after `to`, smooth in between. */
const ramp = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

/** Up and back down over `length` seconds. */
const pulse = (t: number, start: number, length: number) => {
  const x = (t - start) / length
  return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) ** 1.4
}

/** The pictures of him mid-expression, in the order they are packed (see scripts/build-avatar.py). */
export const pictures = ['oh', 'ah', 'ee', 'laugh', 'kay', 'smile'] as const

/** How far he is into one of those pictures: his mouth, and separately his eyes and brows. */
export interface Say {
  shape: (typeof pictures)[number]
  mouth: number
  eyes: number
}

const spoken = (shape: Say['shape'], mouth: number): Say => ({ shape, mouth, eyes: 0 })

/** What a reaction says or shows, `t` seconds in: "Oh! Hello.", "Okay, okay…", a laugh. */
export function script(mood: Mood, t: number): Say | null {
  if (mood === 'surprised') {
    if (t < 0.95) return { shape: 'oh', mouth: 1, eyes: 1 }
    if (t < 1.35) return null
    if (t < 1.6) return spoken('kay', 0.8)
    if (t < 1.72) return null
    if (t < 1.98) return spoken('oh', 0.55)
    if (t < 2.15) return null
    return { shape: 'smile', mouth: 1, eyes: 1 }
  }
  if (mood === 'okay') {
    for (const start of [0.2, 1.15]) {
      if (t > start && t < start + 0.24) return spoken('oh', 0.55)
      if (t > start + 0.34 && t < start + 0.66) return spoken('kay', 0.85)
    }
  }
  if (mood === 'smile') return { shape: 'smile', mouth: 1, eyes: 1 }
  if (mood === 'laugh' && t < 2.3) return { shape: 'laugh', mouth: 1, eyes: 1 }
  return null
}

/** Small movements on top of the target, `t` seconds after the mood began. */
export function gesture(mood: Mood, t: number): Partial<Expression> {
  const fade = Math.exp(-t * 1.1)
  switch (mood) {
    case 'greet':
      // An upward nod, as you'd greet someone across a room.
      return { pitch: -0.6 * pulse(t, 0, 0.75), brows: 0.5 * ramp(t, 0, 0.15) * fade }
    case 'surprised': {
      // "Oh!" with the head back, then "Hello." with a small nod.
      const oh = ramp(t, 0, 0.3) * (1 - ramp(t, 0.9, 1.35))
      return { pitch: -0.4 * oh + 0.45 * pulse(t, 1.35, 0.65), lean: -0.6 * oh, smile: -0.5 * oh }
    }
    case 'okay': {
      // A nod with each word.
      const nods = pulse(t, 0.2, 0.8) + 0.8 * pulse(t, 1.15, 0.8)
      return { pitch: 0.7 * nods, lids: 0.1 * nods }
    }
    case 'agree':
      return { pitch: 0.6 * pulse(t, 0.1, 0.45) + 0.4 * pulse(t, 0.6, 0.45) }
    case 'smile':
      // A small, thankful nod.
      return { pitch: 0.5 * pulse(t, 0.25, 0.9) }
    case 'laugh': {
      const shake = Math.sin(t * 19) * ramp(t, 0.1, 0.3) * Math.exp(-t * 0.9)
      return { pitch: 0.16 * shake, lean: 0.12 * shake }
    }
    case 'shy': {
      // Looks down and away for a moment, then back with a smile.
      const away = ramp(t, 0, 0.35) * (1 - ramp(t, 1.1, 1.7))
      return { yaw: 0.45 * away, pitch: 0.5 * away, gazeX: 0.5 * away, gazeY: 0.7 * away, lids: 0.12 * away }
    }
    case 'unsure':
      return { yaw: 0.4 * Math.sin(t * 6) * ramp(t, 0, 0.2) * fade }
    case 'explain':
      return { yaw: 0.1 * Math.sin(t * 0.9) }
    case 'sleep':
      return { pitch: 0.1 * Math.sin(t * 1.3) }
    default:
      return {}
  }
}

/** One mouth shape while speaking. */
export interface Syllable extends Say {
  /** How long it is held, in seconds. */
  hold: number
  /** A stressed syllable: the head and brows mark it. */
  stress?: boolean
}

const vowels: [Say['shape'], number][] = [
  ['ah', 0.7],
  ['ah', 0.45],
  ['ee', 0.8],
  ['ee', 0.5],
  ['oh', 0.75],
  ['oh', 0.5],
]

/**
 * The next mouth shape in natural-looking speech: vowels alternate with consonants, when the lips
 * meet or nearly do, with a short pause after every few syllables.
 */
export function nextSyllable(step: number, random: () => number = Math.random): Syllable {
  if (step % 2 === 1) {
    const pause = step % 13 === 11
    return { ...spoken('ee', 0), hold: pause ? 0.24 + random() * 0.14 : 0.09 + random() * 0.03 }
  }
  const [shape, mouth] = vowels[Math.floor(random() * vowels.length)]
  return { ...spoken(shape, mouth * (0.8 + random() * 0.25)), hold: 0.12 + random() * 0.08, stress: random() < 0.3 }
}
