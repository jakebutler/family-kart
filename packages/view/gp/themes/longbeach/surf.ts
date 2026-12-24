import { PIPE0, PIPE1 } from '../../../../gp/courses/longbeach'
import { keyed, sampleAt } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { reach } from '../../land'
import { clamp, ease, noise2 } from '../../mesh'
import type { P3 } from './kit'

/**
 * The outside of the Big One, one cross section at a time. It begins as a
 * swell beside the ship, rises, leans over and throws its lip across the road,
 * so its mouth is as slanted as that of every wave that peels.
 */

/** Where the swell begins, and where the last of it lies on the sand. */
export const RISE = PIPE0 - 64
export const FALL = PIPE1 + 9
/** Between these the lip has landed, and the hollow is a closed pipe. */
export const SHUT = PIPE0 + 26
export const OPEN = PIPE1 - 22
/** The hollow is this wide where it is closed. */
const R = 9

/** A place on the surface: how white it is, and how far round the wave. */
export type Spot = { p: P3; k: number; v: number }

/** Without corners where the numbers of a list change. */
const soft = (keys: [number, number][], s: number) => {
  let sum = 0
  for (let d = -6; d <= 6; d += 3) sum += keyed(keys, s + d)
  return sum / 5
}

/** How far the wave has turned over at its lip: half a turn is its crest. */
const TURN: [number, number][] = [
  [RISE, 0.1],
  [PIPE0 - 42, 0.36],
  [PIPE0 - 24, 0.74],
  [PIPE0 - 11, 1],
  [PIPE0, 1.2],
  [PIPE0 + 12, 1.5],
  [SHUT, 1.77],
  [OPEN, 1.77],
  [PIPE1 - 10, 1.46],
  [PIPE1, 1.02],
  [FALL, 0.4],
]
/** Height of its crest over the sea. */
const TALL: [number, number][] = [
  [RISE, -0.3],
  [PIPE0 - 52, 1.4],
  [PIPE0 - 36, 6.4],
  [PIPE0 - 20, 13.6],
  [PIPE0 - 6, 19],
  [PIPE0 + 10, 20.8],
  [PIPE1 - 14, 20],
  [PIPE1 - 2, 13],
  [FALL, 1],
]

/** The road, and the straight on from its two ends. */
function base(track: GpTrack, s: number) {
  const at = clamp(s, PIPE0, PIPE1)
  const p = sampleAt(track, at, {} as GpSample)
  const h = Math.hypot(p.nx, p.nz) || 1
  const t = Math.hypot(p.tx, p.tz) || 1
  const on = s - at
  return {
    p,
    at,
    on,
    x: p.x + (p.tx / t) * on,
    z: p.z + (p.tz / t) * on,
    // To the right of the road.
    rx: -p.nx / h,
    rz: -p.nz / h,
  }
}

/**
 * The surface at a station. `face` runs from the trough up the hollow side to
 * the lip, `back` from the lip over the crest and down into the open sea.
 * `deep` moves the back inward, for the sheet that hides what is behind it.
 */
export function crossing(track: GpTrack, s: number, deep = 0) {
  const { p, at, on, x, z, rx, rz } = base(track, s)
  const shut = s >= SHUT && s <= OPEN
  // Its edge is never straight, but where it lands it lands on a line.
  const loose = 1 - ease(-8, 0, s - SHUT) * (1 - ease(0, 8, s - OPEN))
  const sway = (noise2(s * 0.31, 7) - 0.5) * 0.13 * loose
  const wish = soft(TURN, s)
  const end = (wish + sway * ease(0.8, 1.1, wish)) * Math.PI
  // The road curls up toward the closed pipe. The wave goes on from its edge.
  let [x1, y1, a1] = [0, 0, 0]
  if (on === 0) {
    const wide = reach(p, 1)
    a1 = p.pipe ? Math.min(Math.PI, wide / p.pipe) : 0
    x1 = p.pipe ? p.pipe * Math.sin(a1) : wide
    y1 = p.y + (p.pipe ? p.pipe * (1 - Math.cos(a1)) : 0)
  } else {
    const q = Math.abs(on)
    x1 = reach(p, 1) + q * 0.33
    y1 = p.y + (-0.5 - p.y) * ease(0, 14, q)
  }
  const top = Math.min(end, Math.PI)
  a1 = Math.min(a1, top)
  // Far from the pipe its height says how round it is. Near the pipe the road
  // does: it is as round as that, and as high as it then comes out.
  const inner = on === 0 ? Math.min(at - PIPE0, PIPE1 - at) : 0
  const near = ease(5, 14, inner)
  const gain = Math.cos(a1) - Math.cos(top)
  const wild = soft(TALL, s) + noise2(s * 0.09, 2) * 0.5
  const free = gain < 0.3 ? R : clamp((wild - y1) / gain, 1, 14)
  const r = free + (R + 0.5 * (1 - ease(14, 26, inner)) - free) * near
  const tall = y1 + r * gain
  const big = clamp(tall / 20, 0, 1)
  const throwR = shut ? R : clamp(r, 5, R)
  /** On the hollow side, by the way that the water runs there. */
  const on2 = (a: number): [number, number] => {
    const up = Math.min(a, top)
    let u = x1 + r * (Math.sin(up) - Math.sin(a1))
    let y = y1 + r * (Math.cos(a1) - Math.cos(up))
    if (a > Math.PI) {
      u += throwR * Math.sin(a)
      y -= throwR * (1 + Math.cos(a))
    }
    return [u, y]
  }
  const over = clamp((end / Math.PI - 1) / 0.4, 0, 1)
  /** Thin at the lip, thick at the crest. */
  const thick = (a: number) => {
    const tip = 3.3 + (0.3 - 3.3) * over
    const u = end > Math.PI ? clamp((end - a) / (end - Math.PI), 0, 1) : 0
    return Math.max(0.05, big) * (tip + (3.3 - tip) * u ** 1.15)
  }
  const spot = ([u, y]: [number, number], k: number, v: number): Spot => ({
    p: [x + rx * u, y, z + rz * u],
    k: clamp(k, 0, 1),
    v,
  })
  const out = (a: number, by: number): [number, number] => {
    const [u, y] = on2(a)
    return [u + Math.sin(a) * by, y - Math.cos(a) * by]
  }
  /** Water breaks where it is thrown, and nowhere before. */
  const breaks = ease(0.62, 1.05, end / Math.PI)
  const torn = (a: number, k: number) =>
    k * (0.4 + 1.2 * noise2(s * 0.13 + a, a * 1.7 + 3))

  const face: Spot[] = []
  const NF = 16
  // It begins a little under the edge of the road, or the sky shows between.
  const a0 = p.pipe && on === 0 ? Math.max(0, a1 - 0.6 / p.pipe) : a1
  for (let i = 0; i <= NF; i++) {
    const a = a0 + ((top - a0) * i) / NF
    face.push(spot(on2(a), torn(a, 0.3 * breaks * ease(0.7, 1, a / end)), a))
  }
  const roof: Spot[] = []
  const NR = 14
  const last = Math.max(end, Math.PI)
  for (let i = 0; i <= NR; i++) {
    const a = Math.PI + ((last - Math.PI) * i) / NR
    roof.push(
      spot(
        on2(Math.min(a, end)),
        torn(a, 0.42 * breaks * ease(0.8, 1, a / end)),
        a - Math.PI * 2,
      ),
    )
  }

  const back: Spot[] = []
  // Round the lip.
  const t = thick(end)
  const [cu, cy] = out(end, t / 2)
  const swing = Math.min(end, Math.PI)
  const NL = LIP
  for (let i = 0; i <= NL; i++) {
    const a = end - (swing * i) / NL
    const q = Math.max(0.02, t / 2 - deep)
    back.push(
      spot(
        [cu - Math.sin(a) * q, cy + Math.cos(a) * q],
        breaks * (0.04 + 0.22 * noise2(s * 0.3, i * 0.6)),
        // By the metre, up to where the outside goes on.
        10 + (1 - i / NL) * swing * (t / 2),
      ),
    )
  }
  // Up the outside of what it throws, to the crest.
  const NO = 12
  for (let i = 1; i <= NO; i++) {
    const a = end > Math.PI ? end + ((Math.PI - end) * i) / NO : end
    const u = i / NO
    const white =
      0.26 - 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.2)) + u * 0.24
    const [pu, py] =
      end > Math.PI ? out(a, thick(a) - deep) : back[NL] && on3(back[NL])
    back.push(spot([pu, py], torn(a, white * breaks), 10 - u * 9))
  }
  function on3(b: Spot): [number, number] {
    return [(b.p[0] - x) * rx + (b.p[2] - z) * rz, b.p[1]]
  }
  // Down its back, which is long and round.
  const [bu, by] = on3(back[back.length - 1])
  const wide = 3 + 2 * Math.max(0, by)
  const NB = 13
  for (let i = 1; i <= NB; i++) {
    const u = (i / NB) ** 1.25
    const fall = (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 1.12
    const swell =
      (noise2(s * 0.05 + 9, u * 5) - 0.5) * 1.6 * Math.sin(Math.PI * u)
    back.push(
      spot(
        [bu + wide * u, (by + 0.9) * fall - 0.9 + swell * big],
        torn(u * 3, 0.55 * breaks * (1 - ease(0, 0.3, u))),
        1 - wide * u,
      ),
    )
  }
  /** Water that falls from the lip, until it is torn to drops. */
  const rain: Spot[] = []
  if (!shut && end > Math.PI * 1.03) {
    const [tu, ty] = on2(end)
    const fast = 5 + 2.5 * noise2(s * 0.7, 4)
    const long = (0.55 + 0.4 * noise2(s * 0.45, 11)) * over
    // It ends where it meets the road, which comes up to it by the pipe.
    const NW = 9
    // Toward the place where the lip has landed there is less and less of it.
    const wet = 1 - ease(-9, -1, s - SHUT) * (1 - ease(1, 9, s - OPEN))
    for (let i = 0; i <= NW; i++) {
      const time = (i / NW) * long
      const u = tu + Math.cos(end) * fast * time
      const y = ty + Math.sin(end) * fast * time - 6 * time * time
      rain.push(spot([u, Math.max(y, 0.2)], (0.8 - 0.66 * (i / NW)) * wet, i))
    }
  }
  return { face, roof, back, rain }
}

/** The part of `back` that goes round the lip. Where that has landed, none. */
export const LIP = 8

/**
 * White water along the foot of the falling lip: a low wall that rolls and
 * boils on the side of the harbor. Runs from the lip out into the sea.
 */
export function roller(track: GpTrack, s: number): Spot[] {
  const { p, x, z, rx, rz } = base(track, s)
  const up = ease(SHUT - 20, SHUT - 2, s) * (1 - ease(OPEN + 1, OPEN + 13, s))
  /** It stays under the hollow, which is a road. */
  const lid = (far: number) =>
    p.pipe && Math.abs(far) < p.pipe
      ? p.y + p.pipe - Math.sqrt(p.pipe ** 2 - far ** 2) - 0.45
      : 99
  // Where the hollow is closed it begins outside of that, or its near side
  // would show through the wall.
  const start = 5.6 + 3 * (p.pipe ? 1 - ease(9.6, 14, p.pipe) : 0)
  const N = 11
  return Array.from({ length: N + 1 }, (_, i): Spot => {
    const u = i / N
    const lump =
      noise2(s * 0.42, u * 4.2) * 0.6 + noise2(s * 1.1, u * 9 + 5) * 0.4
    const far = -start - u * (10 + 3.5 * noise2(s * 0.11, 8))
    const round = Math.sqrt(Math.max(0, 1 - u ** 1.7))
    const y = (4.6 * round + (lump - 0.42) * 3 * (0.35 + round * 0.65)) * up
    return {
      p: [
        x + rx * far,
        u > 0.98
          ? -1.8
          : Math.min(lid(far), Math.max(-0.4, y - 0.35)) -
            1.4 * (1 - ease(0, 0.4, up)),
        z + rz * far,
      ],
      k:
        clamp(1.05 - 0.55 * ease(0.6, 1, u) * (0.5 + lump), 0, 1) *
        ease(0, 0.45, up),
      v: -u * 14,
    }
  })
}

/** How much foam lies on the harbor at a place: near the wave, or none. */
export function lather(track: GpTrack) {
  const line = Array.from({ length: 70 }, (_, i) => {
    const s = PIPE0 + 6 + i * 3.6
    const { x, z, rx, rz } = base(track, s)
    return [x + rx * -15, z + rz * -15, rx, rz] as const
  })
  return (x: number, z: number) => {
    let best = Infinity
    let side = 0
    for (const [px, pz, rx, rz] of line) {
      const d = Math.hypot(x - px, z - pz)
      if (d >= best) continue
      best = d
      side = (x - px) * rx + (z - pz) * rz
    }
    if (side > 0) best *= 0.25
    const patch =
      noise2(x * 0.07, z * 0.07) * 0.6 + noise2(x * 0.19, z * 0.19) * 0.4
    return clamp((1 - best / 26) * (0.45 + patch * 0.9), 0, 0.85)
  }
}
