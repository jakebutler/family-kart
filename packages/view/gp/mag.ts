// Mag roads: loops, corkscrews, pipes and rings. A theme paints them through
// `Theme.mag`, or draws one all by itself. See "New ways to move" in
// docs/plans/COURSE-KIT.md.
import { blankFrame, frameOf, sampleAt, type GpFrame } from '../../gp/track'
import type { GpMag } from '../../gp/rides/types'
import type { GpSample, GpTrack } from '../../gp/types'
import type { Beam, Theme } from './theme'
import { reach } from './land'
import { type Bag, ink, KIND } from './mesh'
import type { Stage } from './stage'
import type { Steps } from './steps'

/** Where a cell of the road lies. */
export type MagSpot = {
  p: GpSample
  /** From -1 at the left edge to 1. In a pipe 0 is the floor, and both ends meet at the top. */
  u: number
  /** Metres to the right, along the surface. */
  lat: number
  /** Metres from the beginning of the stretch. */
  d: number
  /** Which cell this is, along and across. */
  row: number
  col: number
  /** Metres from the nearer edge. In a closed pipe there is none. */
  edge: number
}

export type MagLook = {
  /** Texture of the road, one of KIND. */
  kind?: number
  paint: (at: MagSpot) => string
  /** Light of its own, 0 to 1. */
  glow?: (at: MagSpot) => number
  /** Metres that a cell takes across. 1.5 as it comes. */
  cell?: number
  /** Metres that a cell takes along. 2 as it comes; tight curves halve it. */
  row?: number
  /** Colour of its other side, and how thick it is. Null: nobody sees it. */
  back?: ((at: MagSpot) => string) | null
  backKind?: number
  thick?: number
  /** What runs along its open edges, which a closed pipe has at its mouths.
   * Heights are metres off the road. */
  rim?: (p: GpSample, side: number, d: number) => (Beam & { glow?: number })[]
  /** Hoops around it every so many metres. */
  ribs?: {
    every: number
    color: (n: number) => string
    glow?: number
    wide: number
    /** How far they stand off its back. */
    out: number
    /** They run round the front too, flat on the road. */
    front?: boolean
  }
}

const f0 = blankFrame()

/** The stretch of mag road at a station, if there is one. */
export const magAt = (track: GpTrack, s: number) =>
  track.rides?.find(
    (r): r is GpMag => r.kind === 'mag' && s >= r.s0 && s < r.s1,
  )

/** A place on, above or below a mag road, with its axes. For things on it. */
export function onMag(track: GpTrack, s: number, lat = 0, up = 0): GpFrame {
  const p = sampleAt(track, s, {} as GpSample)
  return { ...frameOf(p, lat, up, f0) }
}

/** How a road without a painter looks: a toy track with bright edges. */
function plainMag(ride: GpMag): MagLook {
  const ring = ride.look === 'ring'
  if (ride.pipe)
    return {
      kind: KIND.plain,
      cell: 1.6,
      paint: ({ p, u, row, col }) => {
        if (Math.abs(u) < 0.05) return row % 4 < 2 ? '#ffd24a' : '#4f74c9'
        // Bands that turn along the pipe show how fast it goes by. Where the
        // road still curls up they would come out as stairs.
        const round = (p.leftW + p.rightW) / (2 * Math.PI * ride.pipe!)
        if (round < (1 - (ride.open ?? 0) / 360) * 0.97)
          return Math.floor(row / 8) % 2 ? '#4a78d8' : '#5585e4'
        const turn = (row + Math.abs(col * 2 - 28)) % 16
        if (turn < 2) return '#8fd0ff'
        return Math.floor(row / 8) % 2 ? '#4a78d8' : '#5585e4'
      },
      // Little daylight comes in here.
      glow: () => 0.1,
      back: () => '#f2742b',
      thick: 0.3,
      rim: () => [{ y0: -0.4, y1: 0.35, thick: 0.6, color: '#ffd24a' }],
      ribs: {
        every: 16,
        color: (n) => (n % 2 ? '#ffd24a' : '#fff3dc'),
        glow: 0.5,
        wide: 0.4,
        out: 0.35,
        front: true,
      },
    }
  return {
    kind: KIND.plain,
    cell: 1.4,
    paint: ({ u, row, edge }) => {
      if (edge < 0.8) return row % 4 < 2 ? '#e5382f' : '#fff3dc'
      if (Math.abs(u) < 0.09) return row % 4 < 2 ? '#ffd24a' : '#4170d6'
      const band = Math.floor(row / 4) % 2
      if (ring) return band ? '#7f8aa8' : '#8b96b4'
      return band ? '#3f7bea' : '#4b88f5'
    },
    back: () => (ring ? '#a7b1ca' : '#f2742b'),
    thick: 0.45,
    rim: () => [
      { y0: 0, y1: 0.55, thick: 0.3, color: '#fff3dc' },
      { y0: 0.55, y1: 0.75, thick: 0.4, color: '#ffd24a', glow: 0.4 },
    ],
  }
}

type Row = { p: GpSample; l: number; r: number; d: number }

/** The road at one station. In a pipe each side ends where they meet. */
function rowAt(track: GpTrack, ride: GpMag, s: number): Row {
  const p = sampleAt(track, s, {} as GpSample)
  const half = p.pipe ? Math.PI * Math.abs(p.pipe) : Infinity
  const l = Math.min(half, reach(p, -1))
  return { p, l, r: Math.min(half, reach(p, 1)), d: s - ride.s0 }
}

/** How far round a pipe its edge is, in radians. */
const curled = ({ p, r }: Row) => (p.pipe ? r / Math.abs(p.pipe) : 0)
const shut = (r: Row) => curled(r) > Math.PI - 0.01

/** The road at even steps, closer together where it bends upward tightly. */
function* rowsOf(track: GpTrack, ride: GpMag, step: number, tight: boolean) {
  let s = ride.s0
  while (true) {
    const row = rowAt(track, ride, s)
    const { p } = row
    yield row
    if (s >= ride.s1 - 1e-6) return
    const next = rowAt(track, ride, Math.min(ride.s1, s + step))
    const q = next.p
    const turn = Math.hypot(q.tx - p.tx, q.ty - p.ty, q.tz - p.tz)
    const twist = Math.hypot(q.nx - p.nx, q.ny - p.ny, q.nz - p.nz)
    // The mouth of a pipe opens within a few metres.
    const opens = Math.abs(curled(next) - curled(row))
    if (opens > 0.12) s += step / (tight ? 4 : 2)
    else s += tight && Math.max(turn, twist) > 0.11 ? step / 2 : step
    if (s > ride.s1) s = ride.s1
  }
}

const A = blankFrame()

/** A strip between two rows, `h` metres off the road. `back` faces away. */
function band(
  bag: Bag,
  a: Row,
  b: Row,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  h: number,
  color: string,
  back = false,
  shade = 1,
  h1 = h,
) {
  const c = ink(color)
  const at = (r: Row, lat: number, up: number) => {
    frameOf(r.p, lat, up, A)
    return bag.vert(A.x, A.y, A.z, c, shade)
  }
  const v0 = at(a, a0, h)
  const v1 = at(a, a1, h1)
  const v2 = at(b, b0, h)
  const v3 = at(b, b1, h1)
  if (back) bag.quad(v1, v0, v3, v2)
  else bag.quad(v0, v1, v2, v3)
}

/** Draws one stretch: its road, its back, its edges and hoops. */
export function drawMag(stage: Stage, ride: GpMag, look: MagLook) {
  const { track, plot } = stage
  const closed = !!ride.pipe && !ride.open
  const step = look.row ?? 2
  const thick = look.thick ?? 0.4
  for (const level of [0, 1]) {
    const far = level === 1
    const rows = [
      ...rowsOf(track, ride, far ? step * 2 : step, !far || !ride.pipe),
    ]
    const widest = Math.max(...rows.map((r) => r.l + r.r))
    let cols = Math.max(4, Math.round(widest / (look.cell ?? 1.5)))
    if (far) cols = Math.max(ride.pipe ? 12 : 3, Math.round(cols / 2))
    // An odd number has a cell in the middle, where a line may run.
    if (cols % 2 === 0) cols++
    const lat = (r: Row, k: number) => -r.l + ((r.l + r.r) * k) / cols
    const run = (r: Row) => Math.round(r.d / step)
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i]
      const b = rows[i + 1]
      const bag = plot.at(a.p.s)[level]
      for (let k = 0; k < cols; k++) {
        const mid = (lat(a, k) + lat(a, k + 1)) / 2
        const u = ((k + 0.5) / cols) * 2 - 1
        const at: MagSpot = {
          p: a.p,
          u,
          lat: mid,
          d: a.d,
          row: run(a),
          col: k,
          edge: closed ? Infinity : Math.min(mid + a.l, a.r - mid),
        }
        bag.kind = look.kind ?? KIND.plain
        bag.glow = look.glow?.(at) ?? 0
        const color = look.paint(at)
        band(
          bag,
          a,
          b,
          lat(a, k),
          lat(a, k + 1),
          lat(b, k),
          lat(b, k + 1),
          0,
          color,
        )
        bag.glow = 0
        if (look.back === null || (k % 2 && !ride.pipe)) continue
        // Its other side needs only half the cells across, except in a pipe.
        const m = ride.pipe ? k + 1 : Math.min(cols, k + 2)
        bag.kind = look.backKind ?? KIND.plain
        const under = (look.back ?? look.paint)(at)
        band(
          bag,
          a,
          b,
          lat(a, k),
          lat(a, m),
          lat(b, k),
          lat(b, m),
          -thick,
          under,
          true,
          0.86,
        )
      }
      bag.kind = KIND.plain
      if (!closed || !shut(a))
        for (const side of [-1, 1]) {
          const la = side * (side < 0 ? a.l : a.r)
          const lb = side * (side < 0 ? b.l : b.r)
          // The cut face between the road and its back.
          const c = look.rim?.(a.p, side, a.d)[0]?.color ?? '#fff3dc'
          face(bag, a, b, la, lb, side, -thick, 0, c)
          for (const beam of look.rim?.(a.p, side, a.d) ?? []) {
            bag.glow = beam.glow ?? 0
            bar(bag, a, b, la, lb, beam, far)
            bag.glow = 0
          }
        }
    }
    hoops(stage, ride, look, level, cols)
  }
}

/** An upright strip at the edge of the road that faces outward. */
function face(
  bag: Bag,
  a: Row,
  b: Row,
  la: number,
  lb: number,
  side: number,
  y0: number,
  y1: number,
  color: string,
) {
  const c = ink(color)
  const at = (r: Row, lat: number, up: number) => {
    frameOf(r.p, lat, up, A)
    return bag.vert(A.x, A.y, A.z, c)
  }
  const v = [at(a, la, y0), at(a, la, y1), at(b, lb, y0), at(b, lb, y1)]
  if (side < 0) bag.quad(v[0], v[1], v[2], v[3])
  else bag.quad(v[1], v[0], v[3], v[2])
}

/** A square bar along the edge. */
function bar(
  bag: Bag,
  a: Row,
  b: Row,
  la: number,
  lb: number,
  { y0, y1, thick, color }: Beam,
  far: boolean,
) {
  const h = thick / 2
  const c = ink(color)
  const v: number[] = []
  for (const [r, lat] of [
    [a, la],
    [b, lb],
  ] as const)
    for (const [o, y] of [
      [-h, y0],
      [h, y0],
      [h, y1],
      [-h, y1],
    ] as const) {
      frameOf(r.p, lat + o, y, A)
      v.push(bag.vert(A.x, A.y, A.z, c))
    }
  for (let k = far ? 1 : 0; k < 4; k++) {
    const m = (k + 1) % 4
    bag.idx.push(v[k], v[k + 4], v[m + 4], v[k], v[m + 4], v[m])
  }
}

function hoops(
  { track, plot }: Stage,
  ride: GpMag,
  look: MagLook,
  level: number,
  cols: number,
) {
  const { ribs, thick = 0.4 } = look
  if (!ribs) return
  let n = 0
  for (let s = ride.s0 + ribs.every / 2; s < ride.s1; s += ribs.every, n++) {
    const a = rowAt(track, ride, s - ribs.wide / 2)
    const b = rowAt(track, ride, s + ribs.wide / 2)
    const bag = plot.at(s)[level]
    const color = ribs.color(n)
    const lat = (r: Row, k: number) => -r.l + ((r.l + r.r) * k) / cols
    bag.kind = KIND.plain
    bag.glow = ribs.glow ?? 0
    const far = -thick - ribs.out
    for (let k = 0; k < cols; k++) {
      const [a0, a1] = [lat(a, k), lat(a, k + 1)]
      const [b0, b1] = [lat(b, k), lat(b, k + 1)]
      if (ribs.front) band(bag, a, b, a0, a1, b0, b1, 0.03, color)
      band(bag, a, b, a0, a1, b0, b1, far, color, true)
      // Its two sides.
      for (const [r, x0, x1, back] of [
        [a, a0, a1, true],
        [b, b0, b1, false],
      ] as const) {
        const c = ink(color)
        const at = (lat: number, up: number) => {
          frameOf(r.p, lat, up, A)
          return bag.vert(A.x, A.y, A.z, c, 0.8)
        }
        const v = [at(x0, -thick), at(x1, -thick), at(x0, far), at(x1, far)]
        if (back) bag.quad(v[2], v[3], v[0], v[1])
        else bag.quad(v[0], v[1], v[2], v[3])
      }
    }
    bag.glow = 0
  }
}

/** Every mag stretch of the course, as its theme likes it. */
export function* buildMags(stage: Stage, theme: Theme): Steps<void> {
  for (const ride of stage.track.rides ?? []) {
    if (ride.kind !== 'mag') continue
    const own = theme.mag?.(ride, stage)
    if (own !== true) drawMag(stage, ride, own ?? plainMag(ride))
    yield 'mag road'
  }
}
