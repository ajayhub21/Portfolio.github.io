import { describe, expect, it } from 'vitest'
import { nextSyllable, script } from './expressions'

describe('speaking', () => {
  it('opens on vowels and brings the lips back together in between', () => {
    for (let step = 0; step < 40; step++) {
      const { mouth, hold } = nextSyllable(step)
      if (step % 2 === 0) expect(mouth).toBeGreaterThan(0.3)
      else expect(mouth).toBe(0)
      expect(mouth).toBeLessThanOrEqual(1)
      expect(hold).toBeGreaterThan(0)
    }
  })
})

describe('scripted reactions', () => {
  it('starts "Oh! Hello." with the whole face and ends with a smile', () => {
    expect(script('surprised', 0.1)).toEqual({ shape: 'oh', mouth: 1, eyes: 1 })
    expect(script('surprised', 5)?.shape).toBe('smile')
  })

  it('says "okay" twice', () => {
    const shapes: string[] = []
    for (let t = 0; t < 2.5; t += 0.01) {
      const shape = script('okay', t)?.shape ?? ''
      if (shape && shapes.at(-1) !== shape) shapes.push(shape)
    }
    expect(shapes).toEqual(['oh', 'kay', 'oh', 'kay'])
  })
})
