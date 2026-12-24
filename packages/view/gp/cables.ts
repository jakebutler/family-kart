// Cables to grind along. A theme paints them through `Theme.cables`, or draws
// them all by itself. See "New ways to move" in docs/plans/COURSE-KIT.md.
import * as T from 'three'
import { lineAt } from '../../gp/rides/rail'
import type { GpLine, GpRail, GpSnag } from '../../gp/rides/types'
import { blankFrame, frameOf, sampleAt } from '../../gp/track'
import type { GpSample, GpTrack } from '../../gp/types'
import { type Bag, ink, KIND } from './mesh'
import type { Stage } from './stage'
import type { Steps } from './steps'
import type { Theme } from './theme'

export type CableLook = {
  /** Texture, one of KIND. Metal as it comes. */
  kind?: number
  /** Colour of a line. `row` counts pieces of two metres. */
  color: (line: number, row: number) => string
  /** Light of its own, 0 to 1. */
  glow?: number
  /** Metres. 0.16 as it comes. */
  radius?: number
  /** Metres between two thinner cables under the wheels, in place of one. */
  twin?: number
  /** Posts from the road up to each line. Null for none. */
  posts?: { every: number; color: string; wide?: number } | null
  /** Draws something in the way, standing on the cable. Local +z is its front. */
  snag?: (b: Bag, snag: GpSnag, far: boolean) => void
}

const STRIPES = ['#e5382f', '#fff3dc']

const USUAL: CableLook = {
  color: (line, row) =>
    row % 6 === 0
      ? '#fff3dc'
      : ['#ffb51f', '#33b7ff', '#ff5fa2', '#3fd873', '#9a5cff'][line % 5],
  glow: 0.25,
  posts: { every: 18, color: '#5b6270' },
}

/** A striped board with a lamp on it. */
function board(b: Bag, _: GpSnag, far: boolean) {
  b.kind = KIND.plain
  for (let i = 0; i < 5; i++)
    b.box(STRIPES[i % 2], (i - 2) * 0.36, 0.62, 0, 0.36, 0.7, 0.14)
  if (far) return
  b.box('#2a3350', 0, 0.12, 0, 0.5, 0.5, 0.4)
  b.glow = 1
  b.lump('#ffd24a', 0, 1.16, 0, 0.2, 0.2, 0.2, 3, 1)
  b.glow = 0
}

const F = blankFrame()
const blank = { on: false, lat: 0, up: 0, dlat: 0, dup: 0 }

/** A place on a line, `side` metres right of it and `up` metres above it. */
export function onLine(
  track: GpTrack,
  line: GpLine,
  s: number,
  side = 0,
  up = 0,
) {
  const l = lineAt(line, s, blank)
  const p = sampleAt(track, s, {} as GpSample)
  return { ...frameOf(p, l.lat + side, l.up + up, F) }
}

/** The pieces of a line between its gaps, from a station on. */
function pieces({ at, gaps }: GpLine, start: number) {
  const out: [number, number][] = []
  let from = Math.max(start, at[0][0])
  for (const [a, b] of [...(gaps ?? [])].sort((p, q) => p[0] - q[0])) {
    if (a > from) out.push([from, a])
    from = Math.max(from, b)
  }
  const end = at[at.length - 1][0]
  if (end > from) out.push([from, end])
  return out
}

const SIDES = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
].flatMap(([x, y], i, all) => {
  const [p, q] = all[(i + 1) % 4]
  return [
    [x, y],
    [(x + p) * Math.SQRT1_2, (y + q) * Math.SQRT1_2],
  ]
})

function cable(
  { track, plot }: Stage,
  line: GpLine,
  n: number,
  look: CableLook,
  side: number,
  thick: number,
  /** Metres from what karts stand on to its middle. */
  sink: number,
  start: number,
) {
  for (const level of [0, 1]) {
    const step = level ? 6 : 2
    const round = level ? SIDES.filter((_, i) => i % 2 === 0) : SIDES
    for (const [s0, s1] of pieces(line, start)) {
      const count = Math.max(1, Math.ceil((s1 - s0) / step))
      for (let i = 0; i < count; i++) {
        const a = s0 + ((s1 - s0) * i) / count
        const b = s0 + ((s1 - s0) * (i + 1)) / count
        const bag = plot.at(a)[level]
        bag.kind = look.kind ?? KIND.metal
        bag.glow = look.glow ?? 0
        const c = ink(look.color(n, Math.floor(a / 2)))
        const ring = (s: number) => {
          const f = onLine(track, line, s, side, sink)
          return round.map(([x, y]) =>
            bag.vert(
              f.x + (f.rx * x + f.ux * y) * thick,
              f.y + (f.ry * x + f.uy * y) * thick,
              f.z + (f.rz * x + f.uz * y) * thick,
              c,
              0.82 + 0.18 * y,
            ),
          )
        }
        const p = ring(a)
        const q = ring(b)
        round.forEach((_, k) => {
          const m = (k + 1) % round.length
          bag.quad(p[k], p[m], q[k], q[m])
        })
        bag.glow = 0
        bag.kind = KIND.plain
      }
    }
  }
}

function posts(
  { track, plot }: Stage,
  line: GpLine,
  { every, color, wide = 0.13 }: NonNullable<CableLook['posts']>,
  sink: number,
  start: number,
) {
  for (const [s0, s1] of pieces(line, start))
    for (let s = s0 + every / 2; s < s1; s += every) {
      const l = lineAt(line, s)
      if (l.up < 0.6) continue
      const top = onLine(track, line, s, 0, sink)
      const p = sampleAt(track, s, {} as GpSample)
      const foot = { ...frameOf(p, l.lat, -0.2, F) }
      plot.both(s, (b) => {
        b.kind = KIND.metal
        b.tube(
          color,
          foot.x,
          foot.y,
          foot.z,
          wide * 1.4,
          top.x,
          top.y,
          top.z,
          wide,
          6,
        )
        b.kind = KIND.plain
      })
    }
}

const STOP = '#ff3b30'
const GO = '#3fd873'
const STEEL = '#9aa3b2'

/**
 * Where a cable is broken: a steel sleeve with a band and a lamp in the colour
 * of the signal, and the strands of the cable, frayed. It lies along z, whole
 * towards +z and broken towards -z.
 */
function fray(b: Bag, hue: string, r: number, seed: number, far: boolean) {
  const sleeve = r * 1.32
  b.kind = KIND.metal
  b.tube(STEEL, 0, 0, 0.62, sleeve, 0, 0, 0, sleeve, 12)
  if (!far) {
    b.tube(STEEL, 0, 0, 0.7, r * 1.02, 0, 0, 0.62, sleeve, 12, false)
    b.tube(STEEL, 0, 0, 0, sleeve, 0, 0, -0.07, r * 0.86, 12)
    for (let i = 0; i < 8; i++) {
      // One goes on in the middle, seven curl out around it, no two alike.
      const odd = Math.sin(seed * 7.3 + i * 12.9)
      const turn = ((i + 0.25 * odd) / 7) * Math.PI * 2
      const out = i === 7 ? 0.12 : 1
      const long = 0.52 + 0.16 * odd
      const at = (t: number) => {
        const w = r * 0.5 * out + long * 0.5 * out * t * t
        const spin = turn + 0.55 * t
        return [
          Math.cos(spin) * w,
          Math.sin(spin) * w - 0.05 * t * t,
          -0.05 - long * (t - 0.42 * out * t * t * t),
        ] as const
      }
      const thin = (t: number) => r * (0.17 - 0.1 * t)
      for (let k = 0; k < 5; k++) {
        const p = at(k / 5)
        const q = at((k + 1) / 5)
        b.tube(STEEL, ...p, thin(k / 5), ...q, thin((k + 1) / 5), 5, k === 4)
      }
    }
  }
  b.kind = KIND.plain
  b.glow = 0.7
  b.tube(hue, 0, 0, 0.42, sleeve * 1.08, 0, 0, 0.2, sleeve * 1.08, 12)
  b.glow = 1
  b.geo(
    new T.SphereGeometry(far ? 0.13 : 0.085, 12, 8),
    hue,
    new T.Matrix4().makeTranslation(0, sleeve + 0.13, 0.31),
  )
  b.glow = 0
  if (far) return
  b.kind = KIND.metal
  b.tube(STEEL, 0, sleeve, 0.31, 0.06, 0, sleeve + 0.07, 0.31, 0.05, 8)
  b.kind = KIND.plain
}

/** The broken ends of a cable, and bands of paint before it stops. */
function ends(
  { track, plot }: Stage,
  ride: GpRail,
  line: GpLine,
  n: number,
  side: number,
  thick: number,
  sink: number,
) {
  const put = (
    s: number,
    /** 1 where the whole cable lies behind the kart, -1 where it is ahead. */
    dir: number,
    draw: (b: Bag, far: boolean) => void,
  ) => {
    const f = onLine(track, line, s, side, sink)
    const yaw = Math.atan2(f.fx * dir, -f.fz * dir)
    plot.at(s).forEach((b, level) => {
      b.place(f.x, f.y, f.z, yaw, 1, Math.asin(f.fy * dir))
      draw(b, level === 1)
      b.home()
    })
  }
  const start = ride.s0 + (ride.fly ?? 0)
  for (const [s0, s1] of pieces(line, start)) {
    if (s0 > start + 2)
      put(s0, -1, (b, far) => fray(b, GO, thick, n + s0 + side, far))
    if (s1 > ride.s1 - 2) continue
    put(s1, 1, (b, far) => fray(b, STOP, thick, n + s1 + side, far))
    for (let k = 1; k <= 3; k++)
      put(s1 - k * 1.8, 1, (b) => {
        b.kind = KIND.plain
        b.glow = 0.4
        const r = thick * 1.12
        b.tube(STRIPES[k % 2], 0, 0, 0.3, r, 0, 0, -0.3, r, 12)
        b.glow = 0
      })
  }
}

/** What comes or goes with the laps is for the theme to draw and to move. */
const bound = (o: { lap0?: number; lap1?: number }) =>
  o.lap0 !== undefined || o.lap1 !== undefined

export function drawCables(stage: Stage, ride: GpRail, look: CableLook) {
  const { track, plot } = stage
  const thick = look.radius ?? 0.16
  // One cable runs between the wheels, two run under them.
  const sink = look.twin ? -thick : 0.2 - thick
  // Karts fly the first metres, where there is nothing yet to grind on.
  const start = ride.s0 + (ride.fly ?? 0)
  ride.lines.forEach((line, n) => {
    if (bound(line)) return
    const { twin } = look
    for (const side of twin ? [-0.5 * twin, 0.5 * twin] : [0]) {
      cable(stage, line, n, look, side, thick, sink, start)
      ends(stage, ride, line, n, side, thick, sink)
    }
    if (look.posts !== null)
      posts(stage, line, look.posts ?? USUAL.posts!, sink, start)
  })
  for (const g of ride.snags ?? []) {
    if (bound(g) || bound(ride.lines[g.line])) continue
    const line = ride.lines[g.line]
    const f = onLine(track, line, g.s)
    const yaw = Math.atan2(f.fx, -f.fz)
    plot.at(g.s).forEach((b, level) => {
      b.place(f.x, f.y, f.z, yaw)
      ;(look.snag ?? board)(b, g, level === 1)
      b.home()
      b.kind = KIND.plain
    })
  }
}

/** Every stretch of cables of the course, as its theme likes them. */
export function* buildCables(stage: Stage, theme: Theme): Steps<void> {
  for (const ride of stage.track.rides ?? []) {
    if (ride.kind !== 'rail') continue
    const own = theme.cables?.(ride, stage)
    if (own !== true) drawCables(stage, ride, own ?? USUAL)
    yield 'cables'
  }
}
