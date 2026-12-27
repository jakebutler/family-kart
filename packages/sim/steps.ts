import { HZ } from './index'

/** At most this many steps before one picture, or a slow one makes the next. */
const MOST = 5

/**
 * Turns the time between pictures into steps of the race. A screen that shows
 * sixty pictures a second never takes exactly one step's time for each, and
 * counting only whole steps would then show some of them twice and leave out
 * others, which looks like a stutter. So a steady screen gets the same number
 * every time, until the race is nearly a whole step off.
 */
export class Steps {
  /** Steps that are due. Below nothing when the race is a little ahead. */
  due = 0
  /** Was there more to catch up with than is sensible? */
  behind = false
  /** Steps in one picture on this screen, on average. */
  private mean = 0

  clear() {
    this.due = 0
    this.behind = false
  }

  /** How many steps to take now, `ms` after the last time. */
  take(ms: number, pace = 1) {
    const more = ((ms * HZ) / 1000) * pace
    this.due += more
    // One late picture says nothing about the screen.
    if (!this.mean) this.mean = more
    this.mean += Math.max(-0.1, Math.min(0.1, more - this.mean)) * 0.25
    const beat = Math.round(this.mean)
    const even = pace === 1 && beat >= 1 && Math.abs(this.mean - beat) < 0.12
    const many = !even
      ? Math.floor(this.due)
      : Math.abs(this.due - beat) < 0.9
        ? beat
        : Math.round(this.due)
    const now = Math.max(0, Math.min(MOST, many))
    this.due -= now
    this.behind = this.due >= 1
    if (this.behind) this.due %= 1
    return now
  }
}
