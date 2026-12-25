import { CatmullRomCurve3, Vector3 } from 'three'
import type { Stop } from '../../data/voyage'

/** Distance between stops along the route, in scene units. */
const LEG = 74

export interface Place {
  /** Where the boat rests at this stop. */
  boat: Vector3
  island: Vector3
  /** 1 when the island is on the right of the screen, -1 when it is on the left. */
  side: 1 | -1
}

/** Lay the stops out ahead of the boat, islands alternating with the side their words leave free. */
export function layOut(stops: Pick<Stop, 'words'>[]): Place[] {
  return stops.map(({ words }, i) => {
    const side = words === 'left' ? 1 : -1
    const boat = new Vector3(-side * 6, 0, -i * LEG)
    // Words on the right start nearer the middle of the screen, so there the boat keeps closer in.
    const reach = side === 1 ? 19 : 16.5
    return { boat, side, island: new Vector3(boat.x + side * reach, 0, boat.z - 15) }
  })
}

/** The path the boat follows: one smooth curve through every resting place. */
export const routeThrough = (places: Place[]) =>
  new CatmullRomCurve3(
    places.map((place) => place.boat),
    false,
    'catmullrom',
    0.6,
  )

export interface Pinned {
  /** Scroll position where this step's words come to rest, and where they start to leave. */
  start: number
  end: number
}

/** How far the boat drifts either side of a stop while its words are being read. */
const DRIFT = 0.07

/**
 * Where on the voyage a scroll position is: 0 at the first stop, 1 at the second, and so on. The boat
 * drifts slowly while a stop is being read and sails, easing in and out, on the way to the next.
 */
export function voyageAt(scroll: number, steps: Pinned[]): number {
  const last = steps.length - 1
  if (last < 0) return 0
  for (let i = 0; i <= last; i++) {
    const { start, end } = steps[i]
    if (scroll <= end || i === last) {
      const length = Math.max(1, end - start)
      const read = Math.min(1, Math.max(0, (scroll - start) / length))
      // The first and last stops are the ends of the line: the boat rests there.
      const from = i === 0 || i === last ? 0 : -DRIFT
      const to = i === last ? 0 : DRIFT
      return i + from + (to - from) * read
    }
    const next = steps[i + 1].start
    if (scroll < next) {
      const t = (scroll - end) / Math.max(1, next - end)
      const eased = t * t * (3 - 2 * t)
      const from = i + DRIFT
      const to = i + 1 === last ? last : i + 1 - DRIFT
      return from + (to - from) * eased
    }
  }
  return last
}
