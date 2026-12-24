// Road that leaves the ground. Each helper gives a leg for a plan in kit.ts:
// it begins and ends on ordinary road that points straight ahead.
import type { GpMag } from './types'

export type ShapePin = {
  /** Metres to the right, up and ahead of where the leg begins. */
  x: number
  y: number
  z: number
  /** Metres along the road from its beginning. */
  d: number
  /** Away from the road's surface. */
  up: [x: number, y: number, z: number]
}

export type Shape = {
  length: number
  pins: ShapePin[]
  /** Degrees by which the road has turned when it ends. Right is positive. */
  turn?: number
  ride: Omit<GpMag, 'kind' | 's0' | 's1'>
}

type Spot = Omit<ShapePin, 'd'>

/** Metres between pins: a tight curve needs more of them. */
const STEP = 3

/** Measures a path and puts pins on it at even distances. */
function trace(path: (u: number) => Spot, ride: Shape['ride']): Shape {
  const N = 1200
  const run = new Float64Array(N + 1)
  let was = path(0)
  for (let i = 1; i <= N; i++) {
    const p = path(i / N)
    run[i] = run[i - 1] + Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)
    was = p
  }
  const length = run[N]
  const count = Math.max(4, Math.round(length / STEP))
  const pins: ShapePin[] = []
  let i = 0
  for (let k = 0; k <= count; k++) {
    const d = (length * k) / count
    while (i < N - 1 && run[i + 1] < d) i++
    const w = run[i + 1] - run[i]
    pins.push({ ...path((i + (w > 0 ? (d - run[i]) / w : 0)) / N), d })
  }
  return { length, pins, ride }
}

const smooth = (u: number) => u * u * (3 - 2 * u)
/** The sum of `smooth` from 0 to u. */
const under = (u: number) => u * u * u * (1 - u / 2)

/**
 * Goes from 0 to 1 with a soft start and a soft end: `ease` is the share of the
 * way that each of them takes.
 */
function glide(u: number, ease: number) {
  const all = 1 - ease
  if (u <= 0) return 0
  if (u >= 1) return 1
  if (u < ease) return (ease * under(u / ease)) / all
  if (u > 1 - ease) return 1 - (ease * under((1 - u) / ease)) / all
  return (ease / 2 + u - ease) / all
}

/** A curve in the upright plane that turns by `turn`, tightest at `radius`. */
function wheel(radius: number, turn: number, ease: number) {
  const N = 1200
  const length = (radius * Math.abs(turn)) / (1 - ease)
  const y = new Float64Array(N + 1)
  const z = new Float64Array(N + 1)
  for (let i = 1; i <= N; i++) {
    const a = turn * glide((i - 0.5) / N, ease)
    y[i] = y[i - 1] + (Math.sin(a) * length) / N
    z[i] = z[i - 1] + (Math.cos(a) * length) / N
  }
  return (u: number) => {
    const at = Math.min(N - 1e-6, u * N)
    const i = Math.floor(at)
    const f = at - i
    const a = turn * glide(u, ease)
    return {
      y: y[i] + (y[i + 1] - y[i]) * f,
      z: z[i] + (z[i + 1] - z[i]) * f,
      cos: Math.cos(a),
      sin: Math.sin(a),
    }
  }
}

/**
 * A loop. `radius` is that at the top: 11 to 15 is good, and it stands about
 * 2.6 times as high. `shift` moves it to the right (or left, below 0), so that
 * the way out does not meet the way in: at least the width of the road and 2 m.
 */
export function loop(o: {
  radius: number
  shift: number
  /** How softly it begins and ends, 0.1 to 0.4. */
  ease?: number
}): Shape {
  const curve = wheel(o.radius, Math.PI * 2, o.ease ?? 0.3)
  return trace(
    (u) => {
      const p = curve(u)
      return {
        x: o.shift * smooth(u),
        y: p.y,
        z: p.z,
        up: [0, p.cos, -p.sin],
      }
    },
    { look: 'loop' },
  )
}

/**
 * The outside of a great wheel, such as a space station. The road goes over its
 * rim, down, along below it with the wheel overhead, and up again.
 */
export function ring(o: {
  radius: number
  shift: number
  ease?: number
}): Shape {
  const curve = wheel(o.radius, -Math.PI * 2, o.ease ?? 0.15)
  return trace(
    (u) => {
      const p = curve(u)
      return {
        x: o.shift * smooth(u),
        y: p.y,
        z: p.z,
        up: [0, p.cos, -p.sin],
      }
    },
    { look: 'ring', least: 15 },
  )
}

/**
 * The road winds round an axis ahead, like the thread of a screw. `radius` is
 * how far the axis is above the road: 0 rolls the road where it lies. It takes
 * at least 80 m for a turn. Positive turns go up the right side first.
 */
export function corkscrew(o: {
  length: number
  turns: number
  radius: number
  ease?: number
}): Shape {
  if (o.turns !== Math.round(o.turns) || !o.turns)
    throw Error('A corkscrew must end the right way up: whole turns only.')
  const turn = Math.PI * 2 * o.turns
  return trace(
    (u) => {
      const a = turn * glide(u, o.ease ?? 0.3)
      return {
        x: o.radius * Math.sin(a),
        y: o.radius * (1 - Math.cos(a)),
        z: o.length * u,
        up: [-Math.sin(a), Math.cos(a), 0],
      }
    },
    { look: 'corkscrew' },
  )
}
