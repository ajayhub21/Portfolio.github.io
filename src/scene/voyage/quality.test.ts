import { describe, expect, it } from 'vitest'
import { Quality } from './quality'

/** Play `seconds` of frames, each taking what `cost` says at the current sharpness. */
function play(quality: Quality, seconds: number, cost: (scale: number) => number, from = 0) {
  let now = from
  while (now < from + seconds * 1000) {
    const ms = cost(quality.scale)
    now += ms
    quality.sample(ms, now)
  }
  return now
}

describe('sharpness', () => {
  it('stays full on a computer that keeps up', () => {
    const quality = new Quality()
    play(quality, 20, () => 16.7)
    expect(quality.scale).toBe(1)
  })

  it('ignores single hiccups', () => {
    const quality = new Quality()
    let frame = 0
    play(quality, 30, () => (++frame % 15 === 0 ? 90 : 16.7))
    expect(quality.scale).toBe(1)
  })

  it('gives up a little when the graphics card is too slow, never below the floor', () => {
    const quality = new Quality()
    play(quality, 30, (scale) => 40 * scale * scale)
    expect(quality.scale).toBeCloseTo(0.81)
    expect(quality.scale).toBeGreaterThanOrEqual(0.8)
  })

  it('comes back to full sharpness after a slow spell', () => {
    const quality = new Quality()
    const later = play(quality, 10, (scale) => 40 * scale * scale)
    expect(quality.scale).toBeLessThan(1)
    play(quality, 120, () => 16.7, later)
    expect(quality.scale).toBe(1)
  })

  it('does not blur the picture when that would not help', () => {
    const quality = new Quality()
    let blurred = 0
    let frames = 0
    play(quality, 55, () => {
      frames++
      if (quality.scale < 1) blurred++
      return 33.3
    })
    expect(quality.scale).toBe(1)
    // One short try, then it is left alone.
    expect(blurred / frames).toBeLessThan(0.1)
  })
})
