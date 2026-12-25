import { describe, expect, it } from 'vitest'
import { projects } from '../../data/projects'
import { stops } from '../../data/voyage'
import { framing } from './islands'
import { layOut, routeThrough, voyageAt } from './route'

const steps = [
  { start: 0, end: 400 },
  { start: 1400, end: 1800 },
  { start: 2800, end: 3200 },
]

describe('voyageAt', () => {
  it('moves forward all the way without jumping', () => {
    let before = voyageAt(-50, steps)
    expect(before).toBe(0)
    for (let y = 0; y <= 3400; y += 10) {
      const now = voyageAt(y, steps)
      expect(now).toBeGreaterThanOrEqual(before - 1e-9)
      expect(now - before).toBeLessThan(0.05)
      before = now
    }
    expect(before).toBe(2)
  })

  it('is at a stop while its words are pinned', () => {
    expect(voyageAt(1600, steps)).toBeCloseTo(1)
  })
})

describe('the route', () => {
  const places = layOut(stops)
  const route = routeThrough(places)

  it('passes every stop and never runs aground', () => {
    places.forEach((place, i) => {
      expect(route.getPoint(i / (places.length - 1)).distanceTo(place.boat)).toBeLessThan(0.01)
    })
    for (let t = 0; t <= 1; t += 0.002) {
      const point = route.getPoint(t)
      // The beach reaches 12% beyond the island's radius, and the hull is about 2 wide.
      places.forEach((place, i) => {
        const shore = framing[stops[i].island].radius * 1.12
        expect(point.distanceTo(place.island), stops[i].id).toBeGreaterThan(shore + 2)
      })
    }
  })

  it('has an island for every project', () => {
    const ids = stops.map((stop) => stop.id)
    for (const project of projects) expect(ids).toContain(project.id)
  })
})
