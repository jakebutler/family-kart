import * as T from 'three'
import { clamp, ease, hash2, ink, KIND } from './kinds'
import type { Bag } from './mesh'

/**
 * How the pen draws round and bevelled shapes. A shape gets as many sides as
 * the eye can tell apart from where a driver comes closest to it. It also has
 * a middle version for the distance, from the same corners where it can.
 *
 * With `bag.fine` 0 every shape has just the sides that were asked for.
 */

type P2 = readonly [number, number]
type P3 = readonly [number, number, number]
type Hue = string | T.Color
/** One colour, or one for each cell of the shape as it was asked for. */
export type Hues = Hue | ((ring: number, side: number) => string)

/** Metres that the eye forgives for each metre of distance: about a pixel. */
const EYE = 0.0015
/** Nobody's lens comes closer than this. */
const NEAREST = 2.5
/** Metres from which the middle version is shown. */
export const MIDDLE = 42
/** The pen's crease in degrees when it has none of its own. */
const CREASE = 48

/** Sides of a circle of radius `r` seen from `d` metres. */
function sidesAt(b: Bag, r: number, d: number) {
  const real = Math.abs(r) * b.size
  const gap = (EYE / b.fine) * Math.max(NEAREST, d)
  if (real <= gap * 2) return 4
  return clamp(Math.ceil(Math.PI / Math.acos(1 - gap / real)), 5, 64)
}

/** Sides for the near version, and how many of them the middle one skips. */
export function sidesOf(b: Bag, r: number, asked: number): [number, number] {
  if (!b.fine || b.crisp) return [asked, 1]
  const few = Math.max(5, sidesAt(b, r, Math.max(MIDDLE, b.away)))
  const many = Math.max(few, sidesAt(b, r, b.away))
  const step = Math.max(1, Math.round(many / few))
  return [few * step, step]
}

/** Width of the bevel for something `least` metres thick, or 0. */
export function bevelOf(b: Bag, least: number) {
  if (!b.fine || b.crisp || b.bevel === 0) return 0
  const real = least * b.size
  const wide = b.bevel ?? Math.min(real * 0.2, 0.012 + 0.03 * Math.sqrt(real))
  if (wide < ((EYE * 0.8) / b.fine) * Math.max(NEAREST, b.away)) return 0
  return Math.min(wide, real * 0.45) / b.size
}

// ---- Boxes ------------------------------------------------------------------

const m4 = new T.Matrix4()
const q4 = new T.Quaternion()
const e3 = new T.Euler()
const p3 = new T.Vector3()
const one = new T.Vector3(1, 1, 1)
/** Rows: the box's own x, y and z in the frame of the bag. */
const side = new Float64Array(9)
const at24 = new Int32Array(24)
const full24 = new Int32Array(24)
const o3 = [0, 0, 0]

const corner = (a: number, s: number, u: number, v: number) =>
  a * 8 + s * 4 + u * 2 + v

export function box(
  b: Bag,
  color: Hue,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn?: { x?: number; y?: number; z?: number },
) {
  const c = ink(color)
  side.fill(0)
  side[0] = side[4] = side[8] = 1
  if (turn) {
    m4.compose(
      p3.set(0, 0, 0),
      q4.setFromEuler(e3.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0, 'XYZ')),
      one,
    )
    const m = m4.elements
    for (let a = 0; a < 3; a++)
      for (let k = 0; k < 3; k++) side[a * 3 + k] = m[a * 4 + k]
  }
  // Nobody sees under something that stands on the ground.
  const under = h <= 1.2
  const low = h > 0.8 ? b.foot : 1
  const half = [Math.abs(w) / 2, Math.abs(h) / 2, Math.abs(d) / 2]
  const bevel = bevelOf(b, Math.min(half[0], half[1], half[2]) * 2)

  const corners = (into: Int32Array, inset: number) => {
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3
      const v = (a + 2) % 3
      const long = half[u] >= half[v] ? u : v
      const even = half[long] < half[long === u ? v : u] * 1.3
      const ox = side[a * 3]
      const oy = side[a * 3 + 1]
      const oz = side[a * 3 + 2]
      const l = long * 3
      const grain = even
        ? 1
        : b.grain(ox, oy, oz, side[l], side[l + 1], side[l + 2])
      for (let s = 0; s < 2; s++) {
        if (a === 1 && !s && !under) continue
        const g = s ? 1 : -1
        for (let su = 0; su < 2; su++)
          for (let sv = 0; sv < 2; sv++) {
            o3[a] = g * half[a]
            // The foot of what stands on the ground has no bevel.
            const iu = u === 1 && !su && !under ? 0 : inset
            const iv = v === 1 && !sv && !under ? 0 : inset
            o3[u] = (su ? 1 : -1) * (half[u] - iu)
            o3[v] = (sv ? 1 : -1) * (half[v] - iv)
            const high = a === 1 ? s : u === 1 ? su : sv
            into[corner(a, s, su, sv)] = b.put(
              x + o3[0] * side[0] + o3[1] * side[3] + o3[2] * side[6],
              y + o3[0] * side[1] + o3[1] * side[4] + o3[2] * side[7],
              z + o3[0] * side[2] + o3[1] * side[5] + o3[2] * side[8],
              ox * g,
              oy * g,
              oz * g,
              // The grain of the face that looks the other way is mirrored.
              s || grain === 1 ? grain : 128 - grain,
              c,
              high ? 1 : low,
            )
          }
      }
    }
  }
  const faces = (v: Int32Array, face: Face) => {
    for (let a = 0; a < 3; a++)
      for (let s = 0; s < 2; s++) {
        if (a === 1 && !s && !under) continue
        const p = v[corner(a, s, 0, 0)]
        const q = v[corner(a, s, 1, 0)]
        const r = v[corner(a, s, 1, 1)]
        const t = v[corner(a, s, 0, 1)]
        if (s) {
          face(p, q, r)
          face(p, r, t)
        } else {
          face(p, r, q)
          face(p, t, r)
        }
      }
  }
  corners(at24, bevel)
  if (!bevel) {
    faces(at24, b.both)
    return
  }
  faces(at24, b.near)
  // Twelve edges.
  for (let a = 0; a < 3; a++) {
    const e = (a + 1) % 3
    for (let sa = 0; sa < 2; sa++)
      for (let se = 0; se < 2; se++) {
        if (!under && ((a === 1 && !sa) || (e === 1 && !se))) continue
        const p = at24[corner(a, sa, se, 0)]
        const q = at24[corner(e, se, 0, sa)]
        const r = at24[corner(e, se, 1, sa)]
        const t = at24[corner(a, sa, se, 1)]
        if (sa === se) {
          b.near(p, q, r)
          b.near(p, r, t)
        } else {
          b.near(p, r, q)
          b.near(p, t, r)
        }
      }
  }
  // Eight corners.
  for (let i = 0; i < 8; i++) {
    const sx = i & 1
    const sy = (i >> 1) & 1
    const sz = (i >> 2) & 1
    if (!sy && !under) continue
    const p = at24[corner(0, sx, sy, sz)]
    const q = at24[corner(1, sy, sz, sx)]
    const r = at24[corner(2, sz, sx, sy)]
    if ((sx + sy + sz) % 2) b.near(p, q, r)
    else b.near(p, r, q)
  }
  corners(full24, 0)
  faces(full24, b.rest)
}

// ---- Turned shapes ----------------------------------------------------------

type Face = (a: number, b: number, c: number) => void

type Row = {
  /** Distance from the axis, and place along it. */
  r: number
  h: number
  /** The normal, in the same two directions. */
  nr: number
  nh: number
  /** Which segment of the outline follows, and how far along it this row is. */
  seg: number
  along: number
  /** Part of the middle version too. */
  main: boolean
  /** Nothing is drawn between this row and the next. */
  stop: boolean
}

/** Turns a place on the outline into one in space. */
type Spin = (
  cos: number,
  sin: number,
  r: number,
  h: number,
  o: number[],
) => void

const spot = [0, 0, 0]
const lean = [0, 0, 0]

const codes = new Map<string, number>()
function codeOf(c: string) {
  let hit = codes.get(c)
  if (hit === undefined) codes.set(c, (hit = ink(c).getHex()))
  return hit
}
function apart(a: string, b: string) {
  const p = codeOf(a)
  const q = codeOf(b)
  return Math.max(
    Math.abs((p >> 16) - (q >> 16)),
    Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)),
    Math.abs((p & 255) - (q & 255)),
  )
}

/** Tones as close as this run into each other. */
const TONE = 60

/** Colours of a cell's corners: low left, low right, high left, high right. */
function blended(
  hues: (ring: number, side: number) => string,
  j: number,
  k: number,
  rings: number,
  sides: number,
) {
  const own = hues(j, k)
  return [0, 1, 2, 3].map((n) => {
    const dj = n > 1 ? 1 : -1
    const dk = n % 2 ? 1 : -1
    const out = new T.Color(0, 0, 0)
    let sum = 0
    for (let i = 0; i < 4; i++) {
      const jj = j + (i & 1 ? dj : 0)
      if (jj < 0 || jj >= rings) continue
      const c = hues(jj, (k + (i & 2 ? dk : 0) + sides) % sides)
      if (apart(own, c) > TONE) continue
      const { r, g, b } = ink(c)
      out.r += r
      out.g += g
      out.b += b
      sum++
    }
    return out.multiplyScalar(1 / sum)
  })
}

const mixed = new T.Color()

type Turn = {
  sides: number
  /** Every how many sides the middle version has one. */
  step: number
  /** Sides that were asked for, when cells have colours of their own. */
  cells: number
  /** Where the first side begins, in radians. */
  turn: number
  /** How dark the low end is. */
  foot: number
  /** Each side is a flat face with an edge of its own. */
  flat: boolean
}

function turned(
  b: Bag,
  color: Hues,
  rows: readonly Row[],
  spin: Spin,
  { sides, step, cells, turn, foot, flat }: Turn,
) {
  let low = Infinity
  let top = -Infinity
  let rings = 0
  for (const { h, seg } of rows) {
    low = Math.min(low, h)
    top = Math.max(top, h)
    rings = Math.max(rings, seg + 1)
  }
  const tall = top - low || 1
  const place = (row: Row, k: number, c: T.Color) => {
    const a = turn + (k / sides) * Math.PI * 2
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    spin(cos, sin, row.r, row.h, spot)
    spin(cos, sin, row.nr, row.nh, lean)
    const shade = foot + ((1 - foot) * (row.h - low)) / tall
    if (flat) return b.vert(spot[0], spot[1], spot[2], c, shade)
    return b.put(
      spot[0],
      spot[1],
      spot[2],
      lean[0],
      lean[1],
      lean[2],
      0,
      c,
      shade,
    )
  }
  const strip = (
    p: Row,
    from: number,
    q: Row,
    to: number,
    many: number,
    by: number,
    face: Face,
    closed: boolean,
  ) => {
    for (let k = 0; k < many; k += by) {
      const m = closed ? (k + by) % many : k + by
      if (q.r > 1e-4) face(from + k, to + k, to + m)
      if (p.r > 1e-4) face(from + k, to + m, from + m)
    }
  }
  /** Draws both versions of a run of rows whose corners are known. */
  const run = (
    list: readonly Row[],
    at: number[],
    many: number,
    closed: boolean,
  ) => {
    let kept = -1
    for (let i = 0; i < list.length; i++) {
      const p = list[i]
      if (i && !list[i - 1].stop) {
        const old = list[i - 1]
        const same = step === 1 && p.main && old.main
        strip(old, at[i - 1], p, at[i], many, 1, same ? b.both : b.near, closed)
      }
      if (i && list[i - 1].stop) kept = -1
      if (!p.main) continue
      if (kept >= 0 && !(step === 1 && kept === i - 1))
        strip(list[kept], at[kept], p, at[i], many, step, b.rest, closed)
      kept = i
    }
  }
  if (typeof color !== 'function') {
    const c = ink(color)
    const at = rows.map((row) => {
      const from = b.corners
      for (let k = 0; k < sides; k++) place(row, k, c)
      return from
    })
    run(rows, at, sides, true)
    return
  }
  // Each cell has corners of its own.
  const wide = sides / cells
  for (let i = 0; i < rows.length;) {
    const { seg } = rows[i]
    let end = i
    while (end < rows.length && rows[end].seg === seg && !rows[end].stop) end++
    const list = rows.slice(i, end + 1)
    i = Math.max(end, i + 1)
    if (rows[end]?.stop) i = end + 1
    if (list.length < 2) continue
    for (let k = 0; k < cells; k++) {
      const four = blended(color, seg, k, rings, cells)
      const at = list.map((row) => {
        const from = b.corners
        const v = row.seg === seg ? row.along : 1
        for (let n = 0; n <= wide; n++) {
          const u = n / wide
          for (const key of ['r', 'g', 'b'] as const)
            mixed[key] =
              (four[0][key] * (1 - u) + four[1][key] * u) * (1 - v) +
              (four[2][key] * (1 - u) + four[3][key] * u) * v
          place(row, k * wide + n, mixed)
        }
        return from
      })
      run(list, at, wide, false)
    }
  }
}

/** Sides and steps for a turned shape, given what was asked for. */
function turnOf(
  b: Bag,
  r: number,
  asked: number,
  color: Hues,
  turn: number,
  foot = 0.82,
): Turn {
  // Three or four sides are a pyramid or a square post, and meant to be.
  if (asked < 5)
    return { sides: asked, step: 1, cells: asked, turn, foot, flat: true }
  const [sides, step] = sidesOf(b, r, asked)
  const flat = b.crisp || b.crease === 0
  if (typeof color !== 'function')
    return { sides, step, cells: asked, turn, foot, flat }
  // As many for each cell of colour.
  const few = Math.max(1, Math.round(sides / step / asked))
  const wide = Math.max(1, Math.ceil(sides / asked / few))
  return {
    sides: asked * few * wide,
    step: wide,
    cells: asked,
    turn,
    foot,
    flat,
  }
}

/**
 * Rows of a turned shape from its outline. Bends of less than the crease are
 * curves: they get rows of their own. Sharper ones get a bevel.
 */
function rowsOf(b: Bag, line: readonly P2[], { sides, step }: Turn): Row[] {
  const n = line.length - 1
  const crease = b.crisp ? 0 : (b.crease ?? CREASE)
  const least = Math.cos((Math.min(crease, 179) * Math.PI) / 180)
  const len: number[] = []
  const nr: number[] = []
  const nh: number[] = []
  for (let j = 0; j < n; j++) {
    const dr = line[j + 1][0] - line[j][0]
    const dh = line[j + 1][1] - line[j][1]
    const l = Math.hypot(dr, dh)
    len.push(l)
    nr.push(l ? dh / l : 0)
    nh.push(l ? -dr / l : 0)
  }
  const rows: Row[] = []
  const curved = b.fine > 0 && !b.crisp
  let old = -1
  /** Bevel or smooth normal at the start of a segment. */
  let begin: { cut: number; r: number; h: number } | null = null
  const list = len.flatMap((l, j) => (l > 1e-6 ? [j] : []))
  const joint = (i: number, j: number) => {
    if (i < 0 || j < 0) {
      // A blunt tip is round, and a sharp one is not.
      const k = i < 0 ? j : i
      const [r] = i < 0 ? line[k] : line[k + 1]
      const blunt = Math.abs(nr[k]) < Math.sin((crease * Math.PI) / 360)
      return r < 1e-4 && blunt ? { r: 0, h: Math.sign(nh[k]), cut: 0 } : null
    }
    if (nr[i] * nr[j] + nh[i] * nh[j] > least) {
      // The longer side bends less.
      const r = nr[i] * len[i] + nr[j] * len[j]
      const h = nh[i] * len[i] + nh[j] * len[j]
      const l = Math.hypot(r, h) || 1
      return { r: r / l, h: h / l, cut: 0 }
    }
    if (!curved || line[j][0] < 1e-4) return null
    const cut = Math.min(
      bevelOf(b, Math.min(len[i], len[j], line[j][0])),
      Math.min(len[i], len[j]) * 0.3,
    )
    return cut > 0 ? { r: 0, h: 0, cut } : null
  }
  list.forEach((j, q) => {
    const i = q ? list[q - 1] : -1
    const next = list[q + 1] ?? -1
    if (old < 0) begin = joint(-1, j)
    const from = begin
    const to = joint(j, next)
    const tr = -nh[j]
    const th = nr[j]
    const a = from?.cut ?? 0
    const z = to?.cut ?? 0
    const p0 = [line[j][0] + tr * a, line[j][1] + th * a]
    const p1 = [line[j + 1][0] - tr * z, line[j + 1][1] - th * z]
    const m0 = from && !from.cut ? from : { r: nr[j], h: nh[j] }
    const m1 = to && !to.cut ? to : { r: nr[j], h: nh[j] }
    const turn = (m: { r: number; h: number }) =>
      Math.acos(clamp(m.r * nr[j] + m.h * nh[j], -1, 1))
    const bend = turn(m0) + turn(m1)
    let many = 1
    let by = 1
    if (curved && bend > 0.04) {
      const each = (Math.PI * 2) / sides
      const some = Math.max(1, Math.round(bend / (each * step * 1.4)))
      by = Math.max(1, Math.ceil(bend / (each * some)))
      many = some * by
    }
    const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    // A row starts anew unless it shares the last one's corners.
    const shared = i >= 0 && from && !from.cut
    for (let k = shared ? 1 : 0; k <= many; k++) {
      const u = k / many
      const w = 1 - u
      let r = p0[0] + (p1[0] - p0[0]) * u
      let h = p0[1] + (p1[1] - p0[1]) * u
      let er = m0.r * w + m1.r * u
      let eh = m0.h * w + m1.h * u
      if (many > 1 && k && k < many) {
        const h1 = u * w * w * chord
        const h2 = -u * u * w * chord
        const s = u * u * (3 - 2 * u)
        r = p0[0] + (p1[0] - p0[0]) * s - m0.h * h1 - m1.h * h2
        h = p0[1] + (p1[1] - p0[1]) * s + m0.r * h1 + m1.r * h2
        const ds = 6 * u * w
        const g1 = w * w - 2 * u * w
        const g2 = u * u - 2 * u * w
        const dr = ((p1[0] - p0[0]) * ds) / chord - m0.h * g1 - m1.h * g2
        const dh = ((p1[1] - p0[1]) * ds) / chord + m0.r * g1 + m1.r * g2
        const l = Math.hypot(dr, dh) || 1
        er = dh / l
        eh = -dr / l
      }
      rows.push({
        r: Math.max(0, r),
        h,
        nr: er,
        nh: eh,
        seg: j,
        along: u,
        main: k % by === 0,
        stop: k === many && !to,
      })
    }
    // The last row of a smooth bend also begins what follows.
    if (to && !to.cut && next >= 0) {
      const last = rows[rows.length - 1]
      last.seg = next
      last.along = 0
    }
    begin = to
    old = j
  })
  const last = rows[rows.length - 1]
  if (last) last.stop = false
  return rows
}

/** A shape turned on an upright axis. `profile` is [radius, height], going up. */
export function lathe(
  b: Bag,
  color: Hues,
  x: number,
  y: number,
  z: number,
  profile: readonly P2[],
  sides = 10,
  turn = 0,
) {
  let wide = 0
  for (const [r] of profile) wide = Math.max(wide, r)
  const how = turnOf(b, wide, sides, color, turn)
  const rows = rowsOf(b, profile, how)
  turned(b, color, rows, upright(x, y, z), how)
}

const upright =
  (x: number, y: number, z: number): Spin =>
  (cos, sin, r, h, o) => {
    // A normal has no place, only a direction.
    const at = o === spot ? 1 : 0
    o[0] = x * at + cos * r
    o[1] = y * at + h
    o[2] = z * at + sin * r
  }

/** A ball, egg or disc. */
export function ball(
  b: Bag,
  color: Hues,
  x: number,
  y: number,
  z: number,
  r: number,
  ry = r,
  sides = 10,
  rings = 6,
) {
  const how = turnOf(b, Math.max(r, ry), Math.max(5, sides), color, 0)
  const cells = typeof color === 'function' ? rings : 1
  let many = rings
  let by = 1
  if (b.fine && !b.crisp) {
    const few = Math.max(3, Math.ceil(how.sides / how.step / 2))
    const some = Math.max(1, Math.ceil(few / cells))
    by = Math.max(1, Math.ceil(how.sides / 2 / (some * cells)))
    many = some * by * cells
  }
  const rows: Row[] = []
  const each = many / cells
  for (let i = 0; i <= many; i++) {
    const a = (i / many - 0.5) * Math.PI
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const [nr, nh] = [c * Math.abs(ry), s * Math.abs(r)]
    const l = Math.hypot(nr, nh) || 1
    const seg = Math.min(cells - 1, Math.floor(i / each))
    rows.push({
      r: i % many ? c * r : 0,
      h: s * ry,
      nr: nr / l,
      nh: nh / l,
      seg,
      along: i / each - seg,
      main: i % by === 0,
      stop: false,
    })
  }
  turned(b, color, rows, upright(x, y, z), how)
}

const up = new T.Vector3(0, 1, 0)
const axis = new T.Vector3()

/** A tapered post between two points. */
export function tube(
  b: Bag,
  color: Hue,
  x0: number,
  y0: number,
  z0: number,
  r0: number,
  x1: number,
  y1: number,
  z1: number,
  r1: number,
  sides = 5,
  cap = true,
) {
  axis.set(x1 - x0, y1 - y0, z1 - z0)
  const len = axis.length() || 1
  q4.setFromUnitVectors(up, axis.divideScalar(len))
  const m = m4.makeRotationFromQuaternion(q4).elements
  const spin: Spin = (cos, sin, r, h, o) => {
    const at = o === spot ? 1 : 0
    const x = cos * r
    const z = sin * r
    o[0] = x0 * at + m[0] * x + m[4] * h + m[8] * z
    o[1] = y0 * at + m[1] * x + m[5] * h + m[9] * z
    o[2] = z0 * at + m[2] * x + m[6] * h + m[10] * z
  }
  const [many, step] = sidesOf(b, Math.max(r0, r1), sides)
  const flat = b.crisp || b.crease === 0
  const how: Turn = {
    sides: many,
    step,
    cells: sides,
    turn: 0,
    foot: 0.86,
    flat,
  }
  const line: P2[] = [
    [r0, 0],
    [r1, len],
  ]
  if (cap && r1 > 0) line.push([0, len])
  turned(b, color, rowsOf(b, line, how), spin, how)
}

/** An upright cone whose foot is darker than its tip. */
export function cone(
  b: Bag,
  color: Hue,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  asked: number,
  turn = 0,
  low = 0.62,
) {
  const c = ink(color)
  const [sides, step] = asked < 5 ? [asked, 1] : sidesOf(b, r, asked)
  const { sway } = b
  const round = asked > 4
  const base = b.corners
  // Three or four sides are a pyramid: each keeps a face of its own.
  for (let i = 0; i < sides; i++)
    for (let e = 0; e < (round ? 1 : 2); e++) {
      const at = (k: number) => turn + (k / sides) * Math.PI * 2
      const a = at(i + e)
      const n = round ? a : at(i + 0.5)
      const flat = round ? h : h / Math.cos(Math.PI / sides)
      const [nx, nz] = [Math.cos(n) * flat, Math.sin(n) * flat]
      b.sway = sway
      const tip = round ? n + Math.PI / sides : n
      b.put(
        x,
        y + h,
        z,
        Math.cos(tip) * flat,
        r,
        Math.sin(tip) * flat,
        0,
        c,
        1.12,
      )
      b.sway = sway * 0.55
      b.put(x + Math.cos(a) * r, y, z + Math.sin(a) * r, nx, r, nz, 0, c, low)
    }
  b.sway = sway
  if (!round) {
    for (let i = 0; i < sides; i++)
      b.both(base + i * 4, base + i * 4 + 3, base + i * 4 + 1)
    return
  }
  const ring = (by: number, face: Face) => {
    for (let i = 0; i < sides; i += by)
      face(base + i * 2, base + ((i + by) % sides) * 2 + 1, base + i * 2 + 1)
  }
  if (step === 1) ring(1, b.both)
  else {
    ring(1, b.near)
    ring(step, b.rest)
  }
}

// ---- Lumps ------------------------------------------------------------------

type Globe = {
  /** Directions of the corners of the simple lump. */
  base: Float32Array
  /** For each corner: its direction, three simple corners and their weights. */
  dir: Float32Array
  from: Uint16Array
  part: Float32Array
  idx: number[]
  /** The simple lump, made of the same corners. */
  few: number[]
}
const globes = new Map<number, Globe>()

/** A ball of triangles: `detail` as asked, each cut `fine` times. */
function globe(detail: number, fine: number): Globe {
  const key = detail * 64 + fine
  const old = globes.get(key)
  if (old) return old
  const g = new T.IcosahedronGeometry(1, detail)
  const p = g.getAttribute('position')
  const name = (x: number, y: number, z: number) =>
    `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`
  const roots = new Map<string, number>()
  const base: number[] = []
  const spots = new Map<string, number>()
  const [dir, from, part, idx, few]: number[][] = [[], [], [], [], []]
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    const three = [0, 1, 2].map((k) => {
      v.fromBufferAttribute(p, i + k)
      const id = name(v.x, v.y, v.z)
      let at = roots.get(id)
      if (at === undefined) {
        roots.set(id, (at = base.length / 3))
        base.push(v.x, v.y, v.z)
      }
      return at
    })
    const at = (a: number, b: number) => {
      const w = [1 - (a + b) / fine, a / fine, b / fine]
      v.set(0, 0, 0)
      three.forEach((r, k) => {
        v.x += base[r * 3] * w[k]
        v.y += base[r * 3 + 1] * w[k]
        v.z += base[r * 3 + 2] * w[k]
      })
      v.normalize()
      const id = name(v.x, v.y, v.z)
      let hit = spots.get(id)
      if (hit === undefined) {
        spots.set(id, (hit = dir.length / 3))
        dir.push(v.x, v.y, v.z)
        from.push(...three)
        part.push(...w)
      }
      return hit
    }
    for (let a = 0; a < fine; a++)
      for (let b = 0; a + b < fine; b++) {
        idx.push(at(a, b), at(a + 1, b), at(a, b + 1))
        if (a + b + 1 < fine)
          idx.push(at(a + 1, b), at(a + 1, b + 1), at(a, b + 1))
      }
    few.push(at(0, 0), at(fine, 0), at(0, fine))
  }
  g.dispose()
  const made = {
    base: Float32Array.from(base),
    dir: Float32Array.from(dir),
    from: Uint16Array.from(from),
    part: Float32Array.from(part),
    idx,
    few,
  }
  globes.set(key, made)
  return made
}

/** Noise in space, 0 to 1. */
function noise3(x: number, y: number, z: number) {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const u = ease(0, 1, x - ix)
  const v = ease(0, 1, y - iy)
  const w = ease(0, 1, z - iz)
  const at = (i: number, j: number, k: number) =>
    hash2(ix + i + (iy + j) * 57, iz + k + (iy + j) * 113)
  const row = (j: number, k: number) => {
    const a = at(0, j, k)
    return a + (at(1, j, k) - a) * u
  }
  const layer = (k: number) => {
    const a = row(0, k)
    return a + (row(1, k) - a) * v
  }
  const a = layer(0)
  return a + (layer(1) - a) * w
}

/** A rough lump: rocks, cushions and bushes. */
const cutters = new Map<number, Float32Array>()
/** Planes that cut a rock out of a ball: a direction and a distance each. */
function cutter(seed: number, many: number) {
  const key = seed * 64 + many
  let planes = cutters.get(key)
  if (planes) return planes
  planes = new Float32Array(many * 4)
  const turn = hash2(seed, 5) * 6.28
  for (let i = 0; i < many; i++) {
    // Spread evenly over the ball, then pushed about.
    const y = 1 - (2 * i + 1) / many + 0.24 * (hash2(seed + i, 11) - 0.5)
    const a = turn + i * 2.4 + 0.9 * (hash2(seed + i, 23) - 0.5)
    const r = Math.sqrt(Math.max(0.02, 1 - y * y))
    const long = Math.hypot(r, y)
    planes.set(
      [
        (Math.cos(a) * r) / long,
        y / long,
        (Math.sin(a) * r) / long,
        0.76 + (many > 15 ? 0.2 : 0.26) * hash2(seed + i, 37),
      ],
      i * 4,
    )
  }
  if (cutters.size > 400) cutters.clear()
  cutters.set(key, planes)
  return planes
}

/** How wide the worn edges of a rock are, against its radius. */
const WORN = 0.085
/**
 * Of the last `cut`: 0 on a face to 1 on an edge, and the face's own tone and
 * how far it looks up.
 */
let worn = 0
let cast = 0
let skyward = 0
/** Where the rock's surface is in one direction. */
function cut(planes: Float32Array, x: number, y: number, z: number) {
  let [least, next, face] = [9, 9, 0]
  for (let i = 0; i < planes.length; i += 4) {
    const dot = planes[i] * x + planes[i + 1] * y + planes[i + 2] * z
    if (dot < 0.2) continue
    const far = planes[i + 3] / dot
    if (far < least) {
      next = least
      least = far
      face = i
    } else if (far < next) next = far
  }
  worn = Math.max(0, 1 - (next - least) / WORN)
  cast = hash2(face, Math.round(planes[face] * 1000))
  skyward = planes[face + 1]
  return Math.min(1.22, least - worn * worn * WORN * 0.3)
}

export function lump(
  b: Bag,
  color: Hue,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  detail = 0,
  top?: string,
) {
  const c = ink(color)
  const cap = top ? ink(top) : c
  const big = Math.max(rx, ry, rz)
  const rock = b.kind === KIND.rock
  let cuts = 1
  if (b.fine && !b.crisp) {
    const [sides] = sidesOf(b, big, 5)
    // Each cut of a simple lump makes this many sides.
    cuts = clamp(Math.ceil(sides / (5.7 * (detail + 1))), 1, 6)
    // A second scale of detail for rock needs a few more.
    if (rock && big * b.size > 0.25)
      cuts = Math.min(big * b.size > 2 ? 8 : 6, cuts + 1)
  }
  const g = globe(Math.min(3, detail), cuts)
  const bumps = new Float32Array(g.base.length / 3)
  for (let i = 0; i < bumps.length; i++) {
    const [vx, vy, vz] = [g.base[i * 3], g.base[i * 3 + 1], g.base[i * 3 + 2]]
    bumps[i] =
      0.82 +
      0.36 * hash2(Math.round(vx * 50) + seed, Math.round(vz * 50 + vy * 9))
  }
  const from = b.corners
  const { dir, part } = g
  const many = dir.length / 3
  const own = b.crease
  if (!b.crisp) b.crease = own ?? 100
  const planes = rock ? cutter(seed, big * b.size > 2 ? 27 : 15) : null
  for (let i = 0; i < many; i++) {
    const [p, q, r] = [g.from[i * 3], g.from[i * 3 + 1], g.from[i * 3 + 2]]
    let [u, v, w] = [part[i * 3], part[i * 3 + 1], part[i * 3 + 2]]
    let [dx, dy, dz] = [dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]]
    const high = dy
    let light = 1
    let moss = high
    if (planes) {
      // Flat faces with worn edges, chipped here and there.
      const size = cut(planes, dx, dy, dz)
      light = 0.93 + 0.12 * cast + 0.13 * worn * (high > -0.2 ? 1 : 0)
      const chip =
        size *
        (1 +
          0.07 * (noise3(dx * 2.3 + seed, dy * 2.6, dz * 2.3) - 0.5) +
          (0.03 + 0.09 * worn) *
            (noise3(dx * 6 + seed, dy * 7.5 + 9, dz * 6) - 0.5))
      // What grows on it lies on the faces that look up.
      if (top)
        moss =
          high * 0.55 +
          skyward * 0.45 +
          0.5 * (noise3(dx * 4 + seed, dy * 4 + 3, dz * 4) - 0.5)
      dx *= chip
      dy *= chip
      dz *= chip
    } else {
      // Weights that level out at the corners, so that nothing creases there.
      if (cuts > 1) {
        u = u * u * (3 - 2 * u)
        v = v * v * (3 - 2 * v)
        w = w * w * (3 - 2 * w)
      }
      const s = (bumps[p] * u + bumps[q] * v + bumps[r] * w) / (u + v + w)
      dx *= s
      dy *= s
      dz *= s
    }
    const tone = top
      ? mixed
          .copy(c)
          .lerp(cap, planes ? ease(0.4, 0.54, moss) : ease(0.28, 0.62, high))
      : c
    b.vert(
      x + dx * rx,
      y + dy * ry,
      z + dz * rz,
      tone,
      (0.78 + 0.3 * clamp(high * 0.5 + 0.5, 0, 1)) * light,
    )
  }
  b.crease = own
  const all = (list: number[], face: Face) => {
    for (let i = 0; i < list.length; i += 3)
      face(from + list[i], from + list[i + 1], from + list[i + 2])
  }
  if (cuts === 1) all(g.idx, b.both)
  else {
    all(g.idx, b.near)
    all(g.few, b.rest)
  }
}

// ---- Flat outlines ----------------------------------------------------------

/** Bends of an outline below this are part of a curve. */
const CURVE = (40 * Math.PI) / 180

/** Rounds the gentle bends of a closed outline that runs anticlockwise. */
function curvedLine(b: Bag, pts: readonly T.Vector2[]) {
  const n = pts.length
  const dir = pts.map((p, i) => pts[(i + 1) % n].clone().sub(p))
  const len = dir.map((d) => d.length() || 1e-6)
  const way = dir.map((d) => Math.atan2(d.y, d.x))
  const bend = way.map((a, i) => {
    const t = a - way[(i + n - 1) % n]
    return Math.atan2(Math.sin(t), Math.cos(t))
  })
  const soft = bend.map((t) => Math.abs(t) < CURVE && Math.abs(t) > 0.01)
  const slope = pts.map((_, i) =>
    dir[(i + n - 1) % n].clone().add(dir[i]).normalize(),
  )
  const out: T.Vector2[] = []
  pts.forEach((p, i) => {
    const j = (i + 1) % n
    out.push(p)
    if (!soft[i] && !soft[j]) return
    const turn =
      (soft[i] ? Math.abs(bend[i]) : 0) + (soft[j] ? Math.abs(bend[j]) : 0)
    const [sides] = sidesOf(b, len[i] / Math.max(0.05, turn), 8)
    const many = clamp(Math.ceil((turn * sides) / (Math.PI * 2)), 1, 8)
    const t0 = soft[i] ? slope[i] : dir[i].clone().divideScalar(len[i])
    const t1 = soft[j] ? slope[j] : dir[i].clone().divideScalar(len[i])
    for (let k = 1; k < many; k++) {
      const u = k / many
      const w = 1 - u
      const s = u * u * (3 - 2 * u)
      out.push(
        p
          .clone()
          .addScaledVector(dir[i], s)
          .addScaledVector(t0, u * w * w * len[i])
          .addScaledVector(t1, -u * u * w * len[i]),
      )
    }
  })
  return out
}

/** The same outline, `by` metres further in. */
function insetLine(pts: readonly T.Vector2[], by: number) {
  const n = pts.length
  return pts.map((p, i) => {
    const a = p
      .clone()
      .sub(pts[(i + n - 1) % n])
      .normalize()
    const c = pts[(i + 1) % n].clone().sub(p).normalize()
    const m = new T.Vector2(-a.y - c.y, a.x + c.x)
    const l = m.length()
    if (l < 1e-6) return p.clone()
    m.divideScalar(l)
    const cos = Math.max(0.45, m.x * -a.y + m.y * a.x)
    return p.clone().addScaledVector(m, by / cos)
  })
}

/** A flat outline in x and y, given thickness from `z0` to `z1`. */
export function plate(
  b: Bag,
  color: string,
  outline: readonly P2[],
  z0: number,
  z1: number,
  edge = color,
) {
  const near = Math.max(z0, z1)
  const far = Math.min(z0, z1)
  const c = ink(color)
  const e = ink(edge)
  let pts = outline.map(([x, y]) => new T.Vector2(x, y))
  if (T.ShapeUtils.area(pts) <= 0) pts.reverse()
  const simple = pts
  const cover = (line: readonly T.Vector2[], face: Face) => {
    const faces = T.ShapeUtils.triangulateShape(line as T.Vector2[], [])
    for (const [z, front] of [
      [near, true],
      [far, false],
    ] as const) {
      const g = front ? 1 : -1
      const v = line.map((p) =>
        b.put(p.x, p.y, z, 0, 0, g, 1, c, front ? 1 : 0.9),
      )
      for (const [i, j, k] of faces)
        if (front) face(v[i], v[j], v[k])
        else face(v[i], v[k], v[j])
    }
  }
  /** The band round the outline, `cut` metres short of both ends. */
  const band = (line: readonly T.Vector2[], cut: number, face: Face) => {
    const n = line.length
    const out = line.map((p, i) => {
      const q = line[(i + 1) % n]
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1
      return [(q.y - p.y) / l, -(q.x - p.x) / l]
    })
    const inner = cut ? insetLine(line, cut) : line
    /** Two corners on the band, then the two where it meets the faces. */
    const post = (i: number, k: number) => {
      const p = line[i]
      const [ax, ay] = out[k]
      const other = k === i ? (i + n - 1) % n : i
      const [bx, by] = out[other]
      const soft = ax * bx + ay * by > Math.cos(CURVE)
      const [nx, ny] = soft ? [ax + bx, ay + by] : [ax, ay]
      return [near - cut, far + cut].map((z) =>
        b.put(p.x, p.y, z, nx, ny, 0, soft ? 0 : 1, e, 0.92),
      )
    }
    const rims = cut
      ? inner.map((p) => [
          b.put(p.x, p.y, near, 0, 0, 1, 0, c, 1),
          b.put(p.x, p.y, far, 0, 0, -1, 0, c, 0.9),
        ])
      : []
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const [p, r] = post(i, i)
      const [q, s] = post(j, i)
      face(p, r, s)
      face(p, s, q)
      if (!cut) continue
      const [[a, d], [m, o]] = [rims[i], rims[j]]
      face(a, p, q)
      face(a, q, m)
      face(r, d, o)
      face(r, o, s)
    }
  }
  let cut = 0
  if (b.fine && !b.crisp) {
    pts = curvedLine(b, pts)
    const n = pts.length
    let least = near - far
    pts.forEach((p, i) => {
      const o = pts[(i + n - 1) % n]
      const q = pts[(i + 1) % n]
      const u = Math.atan2(p.y - o.y, p.x - o.x)
      const v = Math.atan2(q.y - p.y, q.x - p.x)
      const turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)))
      if (turn > 0.5)
        least = Math.min(least, p.distanceTo(o) * 1.2, p.distanceTo(q) * 1.2)
    })
    cut = bevelOf(b, least)
  }
  if (!cut && pts.length === simple.length) {
    band(simple, 0, b.both)
    cover(simple, b.both)
    return
  }
  band(pts, cut, b.near)
  cover(cut ? insetLine(pts, cut) : pts, b.near)
  band(simple, 0, b.rest)
  cover(simple, b.rest)
}

// ---- Pipes ------------------------------------------------------------------

/** Rounds a path: gentle bends become curves, sharp ones small arcs. */
function smoothPath(b: Bag, path: readonly P3[], r: (u: number) => number) {
  const n = path.length - 1
  const pts = path.map((p) => new T.Vector3(...p))
  const dir = Array.from({ length: n }, (_, i) =>
    pts[i + 1].clone().sub(pts[i]),
  )
  const len = dir.map((d) => d.length() || 1e-6)
  dir.forEach((d, i) => d.divideScalar(len[i]))
  const out: { p: T.Vector3; r: number; main: boolean }[] = []
  const add = (p: T.Vector3, u: number, main: boolean) =>
    out.push({ p, r: r(u / n), main })
  const bend = (i: number) =>
    i > 0 && i < n ? Math.acos(clamp(dir[i - 1].dot(dir[i]), -1, 1)) : 0
  const soft = (i: number) => bend(i) < 0.84
  const slope = (i: number) =>
    dir[i - 1]
      .clone()
      .multiplyScalar(len[i - 1])
      .addScaledVector(dir[i], len[i])
      .normalize()
  for (let i = 0; i < n; i++) {
    // Room for the arcs at sharp corners.
    const own = Math.max(r(i / n), r((i + 1) / n))
    const cut = (k: number, other: number) =>
      k > 0 && k < n && !soft(k)
        ? Math.min(own * 2.4, len[i] * 0.45, len[other] * 0.45)
        : 0
    const a = cut(i, i - 1)
    const z = cut(i + 1, i + 1)
    const p0 = pts[i].clone().addScaledVector(dir[i], a)
    const p1 = pts[i + 1].clone().addScaledVector(dir[i], -z)
    const chord = len[i] - a - z
    const t0 = i > 0 && soft(i) ? slope(i) : dir[i]
    const t1 = i + 1 < n && soft(i + 1) ? slope(i + 1) : dir[i]
    const turn =
      Math.acos(clamp(t0.dot(dir[i]), -1, 1)) +
      Math.acos(clamp(t1.dot(dir[i]), -1, 1))
    const reach = chord / Math.max(0.05, turn)
    const [sides] = sidesOf(b, reach, 8)
    const many = clamp(Math.ceil((turn * sides) / (Math.PI * 2)), 1, 8)
    if (i === 0 || a) add(p0, i + a / len[i], true)
    for (let k = 1; k <= many; k++) {
      const u = k / many
      const w = 1 - u
      const s = u * u * (3 - 2 * u)
      const p =
        k === many
          ? p1.clone()
          : p0
              .clone()
              .addScaledVector(dir[i], chord * s)
              .addScaledVector(t0, u * w * w * chord)
              .addScaledVector(t1, -u * u * w * chord)
      add(p, i + (a + chord * u) / len[i], k === many)
    }
    if (!z) continue
    // From here to where the next piece begins.
    const c = pts[i + 1]
    const end = c.clone().addScaledVector(dir[i + 1], z)
    const steps = clamp(Math.ceil(bend(i + 1) / 0.4), 2, 6)
    for (let k = 1; k < steps; k++) {
      const u = k / steps
      add(
        p1
          .clone()
          .multiplyScalar((1 - u) * (1 - u))
          .addScaledVector(c, 2 * u * (1 - u))
          .addScaledVector(end, u * u),
        i + 1,
        k * 2 === steps,
      )
    }
  }
  return out
}

/** A pipe, cable or branch along a bent path. */
export function pipe(
  b: Bag,
  color: Hue,
  path: readonly P3[],
  r: number | ((u: number) => number),
  sides = 5,
) {
  const width = typeof r === 'number' ? () => r : r
  const c = ink(color)
  if (path.length < 2) return
  const fine = b.fine > 0 && !b.crisp
  const line = fine
    ? smoothPath(b, path, width)
    : path.map((p, i) => ({
        p: new T.Vector3(...p),
        r: width(i / (path.length - 1)),
        main: true,
      }))
  let widest = 0
  for (const { r } of line) widest = Math.max(widest, r)
  const [many, step] = sidesOf(b, widest, sides)
  const t = new T.Vector3()
  const u = new T.Vector3()
  const v = new T.Vector3()
  const old = new T.Vector3()
  const turn = new T.Quaternion()
  const ways = line.map(({ p }, i) => {
    const d = new T.Vector3()
    if (i)
      d.add(
        t
          .copy(p)
          .sub(line[i - 1].p)
          .normalize(),
      )
    if (i + 1 < line.length)
      d.add(
        t
          .copy(line[i + 1].p)
          .sub(p)
          .normalize(),
      )
    return d.normalize()
  })
  u.set(1, 0, 0)
  if (Math.abs(ways[0].x) > 0.8) u.set(0, 0, 1)
  u.addScaledVector(ways[0], -u.dot(ways[0])).normalize()
  old.copy(ways[0])
  let from = -1
  let kept = -1
  let same = true
  const ring = (a: number, z: number, by: number, face: Face) => {
    for (let k = 0; k < many; k += by) {
      const m = (k + by) % many
      face(a + k, z + k, z + m)
      face(a + k, z + m, a + m)
    }
  }
  line.forEach(({ p, r, main }, i) => {
    // The frame turns with the path and never twists.
    turn.setFromUnitVectors(old, ways[i])
    u.applyQuaternion(turn)
    old.copy(ways[i])
    v.crossVectors(u, ways[i])
    // A mitre is wider than the pipe.
    let wide = 1
    if (i && i + 1 < line.length) {
      t.copy(p)
        .sub(line[i - 1].p)
        .normalize()
      wide = 1 / Math.max(0.6, Math.abs(t.dot(ways[i])))
    }
    const at = b.corners
    const shade = 0.88 + (0.12 * i) / (line.length - 1)
    for (let k = 0; k < many; k++) {
      const a = (k / many) * Math.PI * 2
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      const x = u.x * cos + v.x * sin
      const y = u.y * cos + v.y * sin
      const z = u.z * cos + v.z * sin
      const q = r * wide
      b.put(p.x + x * q, p.y + y * q, p.z + z * q, x, y, z, 0, c, shade)
    }
    if (from >= 0) {
      const plain = step === 1 && main && same
      ring(from, at, 1, plain ? b.both : b.near)
      if (main && !plain) ring(kept, at, step, b.rest)
    }
    from = at
    same = main
    if (main) kept = at
  })
  // The far end is closed.
  const end = line[line.length - 1]
  if (end.r <= 1e-4) return
  const at = b.corners
  const w = ways[ways.length - 1]
  for (let k = 0; k < many; k++) {
    const a = (k / many) * Math.PI * 2
    const [cos, sin] = [Math.cos(a) * end.r, Math.sin(a) * end.r]
    b.put(
      end.p.x + u.x * cos + v.x * sin,
      end.p.y + u.y * cos + v.y * sin,
      end.p.z + u.z * cos + v.z * sin,
      w.x,
      w.y,
      w.z,
      0,
      c,
    )
  }
  const lid = (by: number, face: Face) => {
    for (let k = by; k + by < many; k += by) face(at, at + k + by, at + k)
  }
  if (step === 1) lid(1, b.both)
  else {
    lid(1, b.near)
    lid(step, b.rest)
  }
}

/** A wheel or hoop standing upright, its axle along x. */
export function hoop(
  b: Bag,
  color: Hue,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  wide: number,
  sides = 12,
) {
  const how = turnOf(b, r, Math.max(5, sides), color, 0, 1)
  const h = wide / 2
  const spin: Spin = (cos, sin, r, h, o) => {
    const at = o === spot ? 1 : 0
    o[0] = x * at + h
    o[1] = y * at + sin * r
    o[2] = z * at + cos * r
  }
  const inner = Math.max(0, r - thick)
  // Starts in the middle of the tread, so that all four edges are bends.
  const rows = rowsOf(
    b,
    [
      [r, 0],
      [r, h],
      [inner, h],
      [inner, -h],
      [r, -h],
      [r, 0],
    ],
    how,
  )
  turned(b, color, rows, spin, how)
}

/** The same shape with as many sides as can be seen, if it has a round one. */
export function finer(b: Bag, g: T.BufferGeometry, m?: T.Matrix4) {
  type Known = Record<string, number | boolean | undefined>
  const { parameters: p, type } = g as T.BufferGeometry & { parameters?: Known }
  if (!p) return null
  const grow = m ? m.getMaxScaleOnAxis() : 1
  const of = (r: unknown, asked: unknown) =>
    sidesOf(b, Number(r) * grow, Number(asked))[0]
  const num = (key: string) => p[key] as number
  switch (type) {
    case 'SphereGeometry': {
      const sides = of(p.radius, p.widthSegments)
      const down = Math.ceil((sides * num('thetaLength')) / Math.PI / 2)
      return new T.SphereGeometry(
        num('radius'),
        sides,
        Math.max(3, down),
        num('phiStart'),
        num('phiLength'),
        num('thetaStart'),
        num('thetaLength'),
      )
    }
    case 'IcosahedronGeometry':
    case 'OctahedronGeometry':
    case 'DodecahedronGeometry': {
      // Without detail it is a gem, and meant to have faces.
      if (!p.detail) return null
      const sides = of(p.radius, 8)
      return new T.SphereGeometry(num('radius'), sides, Math.ceil(sides / 2))
    }
    case 'CylinderGeometry':
    case 'ConeGeometry': {
      if (num('radialSegments') < 5) return null
      const top = num('radiusTop') ?? 0
      const low = num('radiusBottom') ?? num('radius')
      return new T.CylinderGeometry(
        top,
        low,
        num('height'),
        of(Math.max(top, low), p.radialSegments),
        num('heightSegments'),
        !!p.openEnded,
        num('thetaStart'),
        num('thetaLength'),
      )
    }
    case 'CapsuleGeometry': {
      const sides = of(p.radius, p.radialSegments)
      return new T.CapsuleGeometry(
        num('radius'),
        num('height') ?? num('length'),
        Math.ceil(sides / 4),
        sides,
      )
    }
    case 'TorusGeometry':
      if (num('radialSegments') < 5) return null
      return new T.TorusGeometry(
        num('radius'),
        num('tube'),
        of(p.tube, p.radialSegments),
        of(num('radius') + num('tube'), p.tubularSegments),
        num('arc'),
      )
    default:
      return null
  }
}
