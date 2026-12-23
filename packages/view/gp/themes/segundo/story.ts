// The last lap has a rocket. This file knows when it leaves.
import type { GpKart } from '../../../../gp/types'
import { clamp, ease } from '../../mesh'

/**
 * The launch pad: a platform in the shallows beyond the bluff, where drivers
 * have it before them from the last breaker to the last bend.
 */
export const PAD = { x: 32, y: 3.4, z: 148 } as const

/** Seconds from the start of the count to the moment that it leaves. */
const COUNT = 4
/** The count starts when somebody on the last lap comes up for air. */
const START = 985

/** Seconds after it left that the next one rises out of the platform. */
const NEXT = 15
/** How long that takes. */
const RISE = 2.4

let began = -1
let last = -1
let ready = -1
let flown = false

/**
 * Looks at the race once a frame. Nothing here goes back into it. Every kart
 * that comes ashore on the last lap finds a rocket, not only the first.
 */
export function watch(karts: readonly GpKart[], tick: number, lap: number) {
  // A new race, or a jump backwards in one.
  if (tick < last || lap < 3) {
    began = ready = -1
    flown = false
  }
  last = tick
  if (lap < 3 || !karts.length) return
  if (began >= 0) {
    const t = (tick - began) / 60 - COUNT
    if (t > 5.5) flown = true
    if (t < NEXT) return
    began = -1
    ready = tick
  }
  if (rising(tick) < 1) return
  const from = Math.min(3, Math.max(...karts.map((k) => k.lap)))
  // The first may come from anywhere on the beach, the others from the sea.
  const to = flown ? START + 60 : 1290
  if (karts.some((k) => k.lap >= from && k.wrapS > START && k.wrapS < to))
    began = tick
}

/** Seconds since it left: negative while it counts, null before that. */
export function flight(tick: number) {
  if (began < 0) return null
  return (tick - began) / 60 - COUNT
}

/** How far the next one has come up through the platform, 0 to 1. */
export function rising(tick: number) {
  return ready < 0 ? 1 : ease(0, RISE, (tick - ready) / 60)
}

/** Once one has flown there are fireworks until the race is over. */
export function party() {
  return flown
}

/** Where it is, `t` seconds after it left. It leans over the course. */
export function climb(t: number) {
  const u = Math.max(0, t)
  const up = 3.2 * u * u + 0.24 * u * u * u
  const lean = clamp((u - 2.4) / 6, 0, 1)
  return {
    x: PAD.x + 5 * lean * lean * u,
    y: PAD.y + up,
    z: PAD.z - 16 * lean * lean * u,
    lean: lean * 0.62,
  }
}

const EVERY = 13

/**
 * The heavy jet that follows the runway out to sea. It clears the parked
 * jumbo, sinks over the runway and climbs away. Null while it is far off.
 */
export function heavyAt(t: number) {
  const x = 190 - 58 * ((t + 3) % EVERY)
  if (x < -420) return null
  const low = ease(70, -90, x) * (1 - ease(-190, -400, x))
  return {
    x,
    y: 80 - 27 * low + 26 * ease(-250, -420, x),
    z: -128,
    pitch: 0.07 + 0.12 * ease(-170, -260, x),
  }
}

/** Pods of three dolphins that race the karts across the bay. */
export const PODS = 3

/** Where dolphin `i` is at `t`, for its model and for the splash. */
export function dolphin(i: number, t: number) {
  const pod = Math.floor(i / 3)
  const nth = i % 3
  const run = 186
  // As fast as a kart, so that whoever has one beside him keeps it.
  const far = (((t * 22 + (pod * run) / PODS - nth * 4.6) % run) + run) % run
  const s = 812 + far
  const side = pod % 2 ? 1 : -1
  const w = far / 15 + nth * 0.35
  const u = w - Math.floor(w)
  // They leap for more than half of the time and swim the rest just below.
  const air = Math.sin(Math.PI * Math.min(1, u / 0.62))
  const up = u < 0.62
  const edge = Math.min(1, far / 8, (run - far) / 8)
  return {
    s,
    lat: side * (9.4 + nth * 2.3),
    y:
      (up
        ? air * 3.3 - 0.8
        : -0.8 - Math.sin((Math.PI * (u - 0.62)) / 0.38) * 0.7) -
      (1 - edge) * 5,
    pitch: up
      ? Math.cos(Math.PI * (u / 0.62)) * 0.8
      : -0.8 + (1.6 * (u - 0.62)) / 0.38,
    /** Which leap this is: it changes as it dives in and as it comes out. */
    leap: Math.floor(w) * 2 + (up ? 0 : 1),
  }
}
