// The recording of a Grand Prix run. A ghost is drawn and nothing more: it
// never enters the physics, the ranking or the scoring.
import type { Race } from './index'

/** Where a ghost is right now. The view draws it. */
export type GhostPose = {
  seat: number
  /** Who drives, and in what. Older runs only know the seat. */
  look?: number
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  /** Speed along the ground, for the wheels. */
  v: number
  mode: 'ground' | 'glide' | 'swim' | 'rescue'
  label: string
}

/** Ten samples a second. The view fills in the rest. */
export const STRIDE = 6
const FIELDS = 7
// Five centimetres, and half a degree.
const SCALE = [20, 20, 20, 115, 115, 115, 1]
const MODES: GhostPose['mode'][] = ['ground', 'glide', 'swim', 'rescue']

/** Steps since the lights went green. Negative during the countdown. */
export class Stopwatch {
  private from = -1
  ticks = -1
  update(race: Race) {
    if (race.gp?.flow === 'countdown') return
    if (this.from < 0) this.from = race.tick
    this.ticks = race.tick - this.from
  }
  get ms() {
    return Math.max(0, Math.round((this.ticks * 1000) / 60))
  }
}

export class GhostTape {
  private last: number[] = Array(FIELDS).fill(0)
  private bytes: number[] = []
  private turns = 0
  private yaw = 0
  count = 0

  /** Call once a step. It keeps one step in six. */
  record(race: Race, seat: number, ticks: number) {
    if (ticks < 0 || ticks !== this.count * STRIDE) return
    const k = race.gp?.karts.find((k) => k.seat === seat)
    if (!k) return
    // Keep turning the same way through a full circle, so that no two samples
    // are ever a whole turn apart.
    if (this.count) {
      const step = k.yaw - this.yaw
      this.turns += Math.atan2(Math.sin(step), Math.cos(step))
    } else this.turns = k.yaw
    this.yaw = k.yaw
    const mode =
      k.mode === 'glide' ? 1 : k.mode === 'rescue' ? 3 : k.inWater ? 2 : 0
    const row = [k.x, k.y, k.z, this.turns, k.pitch, k.roll, mode]
    row.forEach((v, i) => {
      const q = Math.round(v * SCALE[i])
      let d = q - this.last[i]
      this.last[i] = q
      // Small steps of either sign fit in one byte.
      d = d < 0 ? -d * 2 - 1 : d * 2
      while (d > 127) {
        this.bytes.push((d & 127) | 128)
        d = Math.floor(d / 128)
      }
      this.bytes.push(d)
    })
    this.count++
  }

  text() {
    let out = ''
    for (let i = 0; i < this.bytes.length; i += 4096)
      out += String.fromCharCode(...this.bytes.slice(i, i + 4096))
    return btoa(out)
  }
}

/** Reads a tape. Null if it is damaged. */
export function readTape(text: string): Float32Array | null {
  let raw: string
  try {
    raw = atob(text)
  } catch {
    return null
  }
  const out: number[] = []
  const last: number[] = Array(FIELDS).fill(0)
  let at = 0
  while (at < raw.length) {
    for (let i = 0; i < FIELDS; i++) {
      let d = 0
      let place = 1
      let byte = 128
      while (byte > 127) {
        if (at >= raw.length || place > 2 ** 35) return null
        byte = raw.charCodeAt(at++)
        d += (byte & 127) * place
        place *= 128
      }
      last[i] += d % 2 ? -(d + 1) / 2 : d / 2
      out.push(last[i] / SCALE[i])
    }
  }
  return out.length >= FIELDS * 2 ? Float32Array.from(out) : null
}

export const tapeLength = (tape: Float32Array) => tape.length / FIELDS

/** The ghost `ticks` steps after the start, or null once it is home. */
export function ghostAt(
  tape: Float32Array,
  ticks: number,
  seat: number,
  label: string,
): GhostPose | null {
  const at = Math.max(0, ticks) / STRIDE
  const i = Math.floor(at)
  if (i + 1 >= tapeLength(tape)) return null
  const u = at - i
  const a = i * FIELDS
  const b = a + FIELDS
  // An eagle's lift is a jump, not a slide.
  const far =
    Math.abs(tape[b] - tape[a]) + Math.abs(tape[b + 2] - tape[a + 2]) > 12
  const mix = (f: number) =>
    far ? tape[a + f] : tape[a + f] + (tape[b + f] - tape[a + f]) * u
  return {
    seat,
    x: mix(0),
    y: mix(1),
    z: mix(2),
    yaw: mix(3),
    pitch: mix(4),
    roll: mix(5),
    v: (Math.hypot(tape[b] - tape[a], tape[b + 2] - tape[a + 2]) * 60) / STRIDE,
    mode: MODES[Math.round(tape[a + 6])] ?? 'ground',
    label,
  }
}

/** One finished run. All times count from the green light. */
export type GhostRun = {
  hash: string
  seat: number
  look?: number
  ms: number
  /** Time at each of the four marks of every lap. */
  marks: number[]
  tape: string
}

/** Watches a solo run and turns it into a ghost. */
export class RunRecorder {
  readonly clock = new Stopwatch()
  readonly marks: number[] = []
  private tape = new GhostTape()
  ms: number | null = null
  private look?: number

  constructor(readonly seat: number) {}

  /** Call once after every step. Returns the mark just passed, or -1. */
  update(race: Race) {
    if (this.ms !== null) return -1
    this.clock.update(race)
    this.look = race.looks?.[this.seat]
    const { ticks } = this.clock
    if (ticks < 0) return -1
    this.tape.record(race, this.seat, ticks)
    const kart = race.karts.find((k) => k.seat === this.seat)
    if (!kart || kart.next <= this.marks.length) return -1
    // The race itself times the finish. Use that, so that nobody ever sees two
    // times for one run.
    this.marks.push(kart.finish ?? this.clock.ms)
    this.ms = kart.finish
    return this.marks.length - 1
  }

  /** Lap times so far. */
  get laps() {
    const ends = this.marks.filter((_, i) => i % 4 === 3)
    return ends.map((ms, i) => ms - (ends[i - 1] ?? 0))
  }

  run(hash: string): GhostRun | null {
    return this.ms === null
      ? null
      : {
          hash,
          seat: this.seat,
          ...(this.look === undefined ? {} : { look: this.look }),
          ms: this.ms,
          marks: [...this.marks],
          tape: this.tape.text(),
        }
  }
}
