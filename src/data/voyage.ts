/**
 * The voyage: every part of the story is an island on one route, in page order. The page renders the
 * words; the 3D scene (src/scene/voyage) places an island and the boat for each stop.
 */
export type IslandKind =
  | 'home'
  | 'lighthouse'
  | 'airport'
  | 'bridges'
  | 'form'
  | 'beacon'
  | 'containers'
  | 'laptop'
  | 'balloons'
  | 'summit'
  | 'beach'
  | 'harbour'

export interface Stop {
  id: string
  island: IslandKind
  /** Side of the screen the words are on; the island takes the other side. */
  words: 'left' | 'right'
}

export const stops: Stop[] = [
  { id: 'top', island: 'home', words: 'left' },
  { id: 'about', island: 'lighthouse', words: 'right' },
  { id: 'experience', island: 'airport', words: 'left' },
  { id: 'ground-ops', island: 'bridges', words: 'right' },
  { id: 'form-builder', island: 'form', words: 'left' },
  { id: 'realtime', island: 'beacon', words: 'right' },
  { id: 'ocr-uld', island: 'containers', words: 'left' },
  { id: 'portfolio', island: 'laptop', words: 'right' },
  { id: 'skills', island: 'balloons', words: 'left' },
  { id: 'credentials', island: 'summit', words: 'right' },
  { id: 'life', island: 'beach', words: 'left' },
  { id: 'contact', island: 'harbour', words: 'right' },
]

export const stopIndex = (id: string) => stops.findIndex((stop) => stop.id === id)
