const WINDOW = 40
/** Each step down or up; one step is about a fifth of the pixels. */
const STEP = 0.9
/** Milliseconds per frame: slower than 48 a second is worth acting on, 56 or more is smooth. */
const SLOW = 21
const SMOOTH = 18

/**
 * Decides how finely to draw. It starts at full sharpness, gives up a little only while the graphics
 * card really can't keep up, and always works its way back. It judges by the typical frame, so a
 * single hiccup never blurs the picture.
 */
export class Quality {
  scale = 1
  private frames: number[] = []
  private easy = 0
  private retryAt = 0
  private leaveUntil = 0
  private patience = 8000
  /** Speed at full sharpness, to see whether giving some up helped at all. */
  private before = 0

  constructor(private readonly floor = 0.8) {}

  /** Report one frame. Returns true when `scale` has changed. */
  sample(ms: number, now: number): boolean {
    this.frames.push(ms)
    if (this.frames.length < WINDOW) return false
    const typical = this.frames.sort((a, b) => a - b)[WINDOW / 2]
    this.frames = []

    if (typical > SLOW) {
      this.easy = 0
      if (now < this.leaveUntil) return false
      if (this.scale * STEP >= this.floor) {
        if (this.scale === 1) this.before = typical
        this.retryAt = now + this.patience
        this.patience = Math.min(64_000, this.patience * 2)
        return this.set(this.scale * STEP)
      }
      if (typical < this.before * 0.92) return false
      // Drawing less didn't help, so something else sets the pace, such as a battery saver.
      this.leaveUntil = now + 60_000
      return this.set(1)
    }
    this.easy = typical < SMOOTH ? this.easy + 1 : 0
    if (this.scale < 1 && this.easy >= 3 && now > this.retryAt) {
      this.easy = 0
      return this.set(Math.min(1, this.scale / STEP))
    }
    return false
  }

  private set(scale: number): boolean {
    // Steps down and up again must land on exactly 1.
    const next = scale > 0.99 ? 1 : scale
    if (next === this.scale) return false
    this.scale = next
    return true
  }
}
