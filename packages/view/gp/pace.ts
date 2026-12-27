import { slowChip } from '../chip'
import {
  Governor,
  ladderOf,
  Ledger,
  loadOf,
  type Rung,
  sharpest,
} from './governor'
import type { GpQuality } from './quality'

/** What a frame is about to be. */
export type FrameKind = {
  panes: number
  /** CSS pixels of the canvas, and how many real ones the screen has in each. */
  w: number
  h: number
  ratio: number
  /** The tier that the course is built in. */
  built: GpQuality
  /** Is there time to build the course again before anyone drives? */
  idle: boolean
  /** Do the karts move? */
  racing: boolean
}

/** Widest canvas on a phone, and its pixels for each CSS pixel. */
const PHONE_WIDE = 780
const PHONE_SHARP = 0.94
/** Milliseconds between the frames of a phone's own view. */
const PHONE_BEAT = 100 / 3

const tiers = ['high', 'medium', 'low']

function shelf() {
  try {
    return localStorage
  } catch {
    return null
  }
}

/** Runs the governor in the browser: its clock, its memory and its start. */
export class Pace {
  private ladder: readonly Rung[]
  private ledger = new Ledger(shelf())
  private governor: Governor
  private panes = 0
  private mega = 0
  private sharp = 1
  private last = 0
  private held = false
  private listening = 0
  /** Must this governor make do with a tier that it would not choose? */
  private guest = false
  /** Milliseconds for a million pixels at full quality. 0 if not measured. */
  private toll = 0
  private pinned: GpQuality | null

  constructor(
    private phone: boolean,
    asked?: string | null,
  ) {
    this.pinned = tiers.includes(asked ?? '') ? (asked as GpQuality) : null
    this.ladder = ladderOf(phone, this.pinned)
    this.governor = new Governor(this.ladder)
  }

  /**
   * The tier to begin with, before anything is drawn. `chip` is the name of the
   * graphics chip: without a real one there is no need to try.
   */
  first(chip = ''): GpQuality {
    const ladder = (this.ladder = ladderOf(this.phone, this.pinned, chip))
    this.governor = new Governor(ladder)
    if (slowChip(chip)) this.toll = 1000
    if (this.toll) return ladder[ladder.length - 1].tier
    return ladder[this.ledger.latest(ladder) ?? 0].tier
  }

  /** Is it still unknown how fast this computer draws? */
  get curious() {
    return !this.phone && !this.toll
  }

  get rung() {
    return this.governor.rung
  }

  /** Canvas pixels for each CSS pixel. */
  get scale() {
    return this.sharp * this.rung.scale
  }

  /** The same before anything was given up. */
  get full() {
    return this.sharp
  }

  /** Call it before each frame, and then see `rung` and `scale`. */
  plan(f: FrameKind, now = performance.now()) {
    const { ladder, phone } = this
    const sharp = phone
      ? Math.min(PHONE_SHARP, PHONE_WIDE / f.w)
      : sharpest(f.w, f.h, f.ratio, f.panes)
    const mega = (sharp * sharp * f.w * f.h) / 1e6
    this.sharp = sharp
    const other =
      f.panes !== this.panes || Math.abs(mega - this.mega) > mega * 0.2
    if (other || (f.idle && this.guest)) {
      this.panes = f.panes
      this.mega = mega
      const memo = this.ledger.read(ladder, f.panes, mega)
      // A phone starts one step down and may climb.
      this.governor = new Governor(ladder, memo ?? { level: phone ? 1 : 0 })
      if (phone) this.governor.listen(Array(9).fill(PHONE_BEAT))
      const wanted = this.rung.tier
      if (!memo || !f.idle) this.governor.stay(f.built)
      this.guest = this.rung.tier !== wanted
      if (!memo && this.toll && !phone) {
        // While nobody drives, the course may be built again for it.
        if (f.idle) this.guest = false
        this.guess(f.idle)
      }
      this.last = 0
    } else if (f.idle && this.governor.settle()) this.save()
    if (f.idle && !phone) this.listen()
    if (!f.racing) {
      this.last = 0
      this.held = false
      return
    }
    this.listening = 0
    if (this.last && this.governor.frame(now - this.last, this.held))
      this.save()
    this.last = now
    this.held = false
  }

  /** A frame was left out: the graphics chip is still at work on the last. */
  hold() {
    this.held = true
  }

  /** `ms` is how long a whole frame took that was drawn by itself. */
  measured(ms: number) {
    const share = loadOf(this.rung, this.panes > 2)
    this.toll = ms / share / Math.max(0.1, this.mega)
    if (!this.ledger.read(this.ladder, this.panes, this.mega)) this.guess()
  }

  /** `free` says that every tier is open, and not only the one built now. */
  private guess(free = false) {
    if (!this.toll || this.phone) return
    this.governor.guess(this.toll * this.mega, this.panes > 2, free)
    // A tier that it must make do with is not its choice.
    if (!this.guest) this.save()
  }

  private save() {
    this.ledger.write(this.ladder, this.panes, this.mega, this.governor.memo)
  }

  /** Counts idle frames, to learn how often this screen shows a new one. */
  private listen() {
    const { governor } = this
    const run = (this.listening = performance.now())
    const gaps: number[] = []
    let last = 0
    let skip = 6
    const tick = (now: number) => {
      if (this.listening !== run || document.hidden) return
      if (last && skip-- <= 0) gaps.push(now - last)
      last = now
      if (gaps.length < 40) requestAnimationFrame(tick)
      else governor.listen(gaps)
    }
    requestAnimationFrame(tick)
  }

  stop() {
    this.listening = 0
  }
}
