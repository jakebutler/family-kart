import type { GpQuality } from './quality'

/**
 * Keeps a Grand Prix smooth. It is fed with the time between frames and walks
 * a ladder of ever lighter pictures: down at once when frames are late, up
 * only after a long calm, and more rarely each time that this went wrong.
 *
 * Nothing in here touches the browser, so that all of it can be tested.
 */

/**
 * How much of the finish is left out without building the course again: 0 is
 * nothing, 1 is what few would miss, 2 is all that can go.
 */
export type Trim = 0 | 1 | 2

export type Rung = {
  tier: GpQuality
  /**
   * Pixels along an edge, against the most that this screen gets. The canvas
   * keeps its size where there is a film.
   */
  scale: number
  trim: Trim
  /** Rough work for the graphics chip, against the first rung. */
  cost: number
}

const rungs = (
  tier: GpQuality,
  list: [scale: number, trim: Trim, cost: number][],
): Rung[] => list.map(([scale, trim, cost]) => ({ tier, scale, trim, cost }))

// Pixels go first: the finish brings the picture back to the size of the canvas
// and sharpens it, and at full speed nobody sees the rest. Then the finish
// itself, and only then the shapes and surfaces of another tier.
const HIGH = rungs('high', [
  [1, 0, 1],
  [0.86, 0, 0.77],
  [0.74, 0, 0.6],
  [0.64, 0, 0.47],
  [0.6, 1, 0.34],
  [0.5, 2, 0.21],
])

/** What each forced tier may still do, and what a phone's own view does. */
const TIERS: Record<GpQuality, Rung[]> = {
  high: HIGH,
  medium: rungs('medium', [
    [1, 0, 0.55],
    [0.86, 0, 0.42],
    [0.74, 0, 0.32],
    [0.64, 1, 0.22],
    [0.52, 2, 0.14],
  ]),
  low: rungs('low', [
    [1, 0, 0.2],
    [0.79, 0, 0.13],
    [0.65, 0, 0.09],
    [0.52, 0, 0.06],
  ]),
}

/**
 * Share of a frame in split screen that does not depend on its pixels: each view
 * has its own shapes and shadows. On an M1 the last rung of the best tier took
 * half as long as its first.
 */
const SHAPES = 0.35
/** Work for the chip against the first rung, with one or two views or more. */
export const loadOf = ({ cost }: Rung, split: boolean) =>
  split ? SHAPES + (1 - SHAPES) * cost : cost

/** For chips that are known to be quick: there is always a film. */
const QUICK = [...HIGH, ...TIERS.medium.slice(-1)]
const FULL = [
  ...QUICK,
  ...rungs('low', [
    [0.8, 0, 0.11],
    [0.6, 0, 0.07],
  ]),
]

/** `pinned` is a tier that somebody asked for. A phone has only the lowest. */
export function ladderOf(
  phone: boolean,
  pinned?: GpQuality | null,
  /** What the browser calls the graphics chip. */
  chip = '',
) {
  if (phone) return TIERS.low
  if (pinned) return TIERS[pinned]
  return /apple/i.test(chip) ? QUICK : FULL
}

/** Most pixels in a whole frame, by the number of panes in it. */
const MOST = [3.7e6, 3.7e6, 3e6, 3e6]

/**
 * Canvas pixels for each CSS pixel at the top of the ladder: as sharp as the
 * screen is, as long as that is sensible.
 */
export function sharpest(w: number, h: number, ratio: number, panes: number) {
  const most = MOST[Math.min(4, Math.max(1, panes)) - 1]
  return Math.min(ratio || 1, Math.sqrt(most / Math.max(1, w * h)))
}

const SIXTY = 1000 / 60
/** The time between frames that a screen allows, from some idle ones. */
export function beatOf(gaps: readonly number[]) {
  const list = gaps.filter((ms) => ms > 2 && ms < 200).sort((a, b) => a - b)
  if (list.length < 8) return SIXTY
  // Sixty a second is enough, and some screens and savings modes give thirty.
  return Math.min(34, Math.max(SIXTY, list[Math.floor(list.length * 0.3)]))
}

/** Frames that are judged together, and at most how many milliseconds. */
const WINDOW = 45
const SPAN = 1200
/** A new size costs a few frames of its own. */
const REST = 15
/** Longer than this is a pause, a hidden tab or loading. */
const PAUSE = 250
/** How far past the beat a frame counts as late. */
const LATE = 1.35
/** Milliseconds of calm before the first step up, and before the rarest. */
const CALM = 12_000
const RAREST = 600_000

/** What is kept from one race to the next. */
export type Memo = { level: number; wait: number }

export class Governor {
  /** Milliseconds between frames that count as smooth. */
  beat = SIXTY
  /** What the screen allows. */
  private base = SIXTY
  level: number
  /** Calm needed before the next step up. */
  private wait: number
  private calm = 0
  /** Time since the last step up, if it has not yet proved right. */
  private climb = Infinity
  private rest = REST
  private n = 0
  private sum = 0
  private slow = 0
  private busy = 0
  private strike = false
  /** Pauses without a proper frame between them. */
  private long = 0
  /** Where a run of steps down began, and how long frames took there. */
  private origin: { level: number; mean: number } | null = null
  /** A rung of another tier, to be taken between races. */
  private wish: number | null = null

  constructor(
    readonly ladder: readonly Rung[],
    memo: Partial<Memo> = {},
  ) {
    const { level = 0, wait = CALM } = memo
    this.level = Math.min(ladder.length - 1, Math.max(0, level | 0))
    this.wait = Math.min(RAREST, Math.max(CALM, wait || CALM))
  }

  get rung() {
    return this.ladder[this.level]
  }

  get memo(): Memo {
    return { level: this.wish ?? this.level, wait: this.wait }
  }

  /** First and last rung of the tier that is built now. */
  private get reach(): [number, number] {
    const { ladder, rung } = this
    const first = ladder.findIndex((r) => r.tier === rung.tier)
    const many = ladder.filter((r) => r.tier === rung.tier).length
    return [first, first + many - 1]
  }

  private clear() {
    this.n = this.sum = this.slow = this.busy = 0
  }

  /** Learns the pace of the screen from the time between idle frames. */
  listen(gaps: readonly number[]) {
    this.base = beatOf(gaps)
    this.beat = Math.max(this.beat, this.base)
  }

  /** Forgets what is not about racing, such as a pause. */
  skip() {
    this.clear()
    this.strike = false
    this.rest = REST
  }

  /** Moves to the nearest rung of the tier that is built. */
  stay(tier: GpQuality) {
    if (this.rung.tier === tier) return
    const mine = this.ladder.flatMap((r, i) => (r.tier === tier ? [i] : []))
    if (!mine.length) return
    this.go(this.level > mine[0] ? mine[mine.length - 1] : mine[0])
  }

  private go(level: number) {
    const moved = level !== this.level
    this.level = level
    this.calm = 0
    this.skip()
    return moved
  }

  /**
   * Call with the time since the frame before. `held` says that a frame was
   * left out because the graphics chip had not finished the last one. True
   * means that there is a new `rung`.
   */
  frame(ms: number, held = false): boolean {
    if (!(ms > 0) || ms > PAUSE) {
      this.skip()
      // One is a pause. Several on end are a very slow machine.
      this.long = ms < 4000 ? this.long + 1 : 0
      if (this.long < 5) return false
      this.long = 0
      return this.down(ms, held)
    }
    this.long = 0
    if (this.rest > 0) {
      this.rest--
      return false
    }
    this.n++
    this.sum += ms
    if (ms > this.beat * LATE) this.slow++
    if (held) this.busy++
    if (this.n < WINDOW && this.sum < SPAN) return false
    const mean = this.sum / this.n
    const late = this.slow / this.n
    const ours = this.busy / this.n > 0.25
    this.climb += this.sum
    if (late < 0.07) {
      this.calm += this.sum
      this.beat = Math.max(this.base, Math.min(this.beat, mean))
    }
    const poor = late > 0.3
    // One bad second may be a passing thing. Two, or a really bad one, are not.
    const act = late > 0.7 || (poor && this.strike)
    this.clear()
    this.strike = poor
    if (act) return this.down(mean, ours)
    if (this.climb > 30_000 && this.climb < Infinity) {
      this.climb = Infinity
      this.wait = CALM
    }
    if (this.calm > CALM / 2) this.origin = null
    return this.calm >= this.wait && this.up()
  }

  private down(mean: number, ours: boolean) {
    const { level, beat } = this
    if (this.climb < 30_000) this.wait = Math.min(RAREST, this.wait * 4)
    this.climb = Infinity
    this.origin ??= { level, mean }
    const [, last] = this.reach
    if (level < last)
      return this.go(Math.min(last, level + (mean > beat * 2.6 ? 2 : 1)))
    const { origin } = this
    if (!ours && origin.level < level && mean > origin.mean * 0.9) {
      // A third of the work took just as long, so the work is not what limits
      // us. Take this pace as given and have the better picture back.
      this.beat = mean
      this.origin = null
      return this.go(origin.level)
    }
    // Only a lighter course can help now, and that has to wait.
    const goal = (this.rung.cost * beat) / mean
    const from = this.ladder.findIndex((r, i) => i > last && r.cost <= goal)
    const next = from < 0 ? this.ladder.length - 1 : from
    if (next > last) this.wish = next
    this.calm = 0
    return false
  }

  private up() {
    const [first] = this.reach
    this.calm = 0
    if (this.level > first) {
      this.climb = 0
      this.wish = null
      return this.go(this.level - 1)
    }
    // Back to the end of the best tier, once there is time to build it.
    if (first > 0) {
      const { tier } = this.ladder[0]
      this.wish = this.ladder.filter((r) => r.tier === tier).length - 1
    }
    return false
  }

  /** Between races: takes a rung of another tier if the last race wants it. */
  settle() {
    const { wish } = this
    this.wish = null
    this.origin = null
    this.climb = Infinity
    if (wish === null) {
      this.skip()
      return false
    }
    if (wish > this.level)
      this.wait = Math.min(RAREST, Math.max(60_000, this.wait * 4))
    return this.go(wish)
  }

  /**
   * Chooses where to begin, given how long the graphics chip takes for a whole
   * frame on the first rung. In `split` screen smooth comes first. `free` lets
   * it begin at the best tier, whatever is built.
   */
  guess(whole: number, split = false, free = false) {
    // Some places cost more than the grid does.
    const room = this.beat * (split ? 0.65 : 0.72)
    const cost = (k: number) => whole * loadOf(this.ladder[k], split)
    if (free) this.level = 0
    const [first, last] = this.reach
    let k = first
    while (k < last && cost(k) > room) k++
    // Leave the tier only if it is hopeless.
    if (cost(last) > (split ? room : this.beat * 1.5))
      while (k < this.ladder.length - 1 && (k <= last || cost(k) > room)) k++
    return this.go(k)
  }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>
/** Named anew whenever the tiers change: old rungs mean nothing then. */
const KEY = 'family-kart:gp-pace-3'
/** Hours after which a lighter tier gets another chance. */
const FORGIVE = 5

type Saved = Memo & {
  /** Pixels at the top of the ladder, in millions. */
  mega: number
  /** When, in hours. */
  at: number
}

const keyOf = (ladder: readonly Rung[], panes: number) =>
  [panes, ladder[0].tier, ladder.length].join()

/** The settled rung for each number of panes, kept from day to day. */
export class Ledger {
  constructor(
    private store: Store | null,
    private now: () => number = Date.now,
  ) {}

  private all(): Record<string, Saved | undefined> {
    try {
      const all = JSON.parse(this.store?.getItem(KEY) ?? '{}') as unknown
      return all && typeof all === 'object'
        ? (all as Record<string, Saved | undefined>)
        : {}
    } catch {
      return {}
    }
  }

  private get hour() {
    return this.now() / 3_600_000
  }

  /** Null if this many panes were never raced at about this size. */
  read(ladder: readonly Rung[], panes: number, mega: number): Memo | null {
    const s = this.all()[keyOf(ladder, panes)]
    if (!s || !(s.level >= 0) || !(s.level < ladder.length)) return null
    if (!(Math.abs(s.mega - mega) <= mega * 0.2)) return null
    if (ladder[s.level].tier !== ladder[0].tier)
      if (!(this.hour - s.at < FORGIVE)) return null
    return { level: s.level | 0, wait: +s.wait || 0 }
  }

  /** The rung that was saved last, for whatever number of panes. */
  latest(ladder: readonly Rung[]): number | null {
    const all = this.all()
    let best: Saved | undefined
    let level: number | null = null
    for (const panes of [1, 2, 3, 4]) {
      const s = all[keyOf(ladder, panes)]
      const memo = s && this.read(ladder, panes, s.mega)
      if (!memo || (best && best.at > s.at)) continue
      best = s
      level = memo.level
    }
    return level
  }

  write(ladder: readonly Rung[], panes: number, mega: number, memo: Memo) {
    const all = this.all()
    const at = +this.hour.toFixed(3)
    all[keyOf(ladder, panes)] = { ...memo, mega: +mega.toFixed(2), at }
    try {
      this.store?.setItem(KEY, JSON.stringify(all))
    } catch {}
  }
}
