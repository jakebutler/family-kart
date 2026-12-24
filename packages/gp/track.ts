import { hashStr } from './hash'
import { cutTroughs, riseOf } from './rides/trough'
import { GP_ZONE } from './types'
import type { GpMag } from './rides/types'
import type {
  GpCourse,
  GpHazardDef,
  GpHazardFields,
  GpHit,
  GpPin,
  GpSample,
  GpSurface,
  GpTrack,
  GpWall,
} from './types'

export type GpAtPose = {
  x: number
  y: number
  z: number
  tx: number
  ty: number
  tz: number
  yaw: number
  pitch: number
  bank: number
  leftW: number
  rightW: number
  i: number
  level: number
  /** On a mag road: how a thing there leans, with `yaw`, in the order YXZ. */
  roll?: number
}

export type GpCorridor = {
  left: number
  right: number
  leftShoulder: number
  rightShoulder: number
  wallL: GpWall
  wallR: GpWall
}

const SPACING = 2
const DENSE = 12
const Y_WEIGHT = 2.4
const LOST2 = 34 * 34
/** Farther than this below a deck's planks counts as beside it. */
const DECK_REACH = 0.9
const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619

const SURFACES: readonly GpSurface[] = [
  'road',
  'dirt',
  'grass',
  'ice',
  'water',
  'boost',
]
const WALLS: readonly GpWall[] = ['none', 'rail', 'cliff', 'fall']

type Vec = { x: number; y: number; z: number }

const scratchSample: GpSample = {
  i: 0,
  s: 0,
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  nx: -1,
  ny: 0,
  nz: 0,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  leftShoulder: 1,
  rightShoulder: 1,
  surface: 'road',
  wallL: 'rail',
  wallR: 'rail',
  zones: 0,
  level: 0,
  line: 0,
}

const scratchHit: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: scratchSample,
}

let hashBuf = new Int32Array(512)
let hashN = 0

function wrapS(s: number, lap: number) {
  const L = lap || 1
  return ((s % L) + L) % L
}

function wrapI(i: number, n: number) {
  return ((i % n) + n) % n
}

function finitePin(p: GpPin) {
  return (
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    Number.isFinite(p.z) &&
    Number.isFinite(p.leftW) &&
    Number.isFinite(p.rightW) &&
    Number.isFinite(p.leftShoulder) &&
    Number.isFinite(p.rightShoulder) &&
    Number.isFinite(p.bank) &&
    Number.isFinite(p.zones) &&
    Number.isFinite(p.level)
  )
}

function knot(a: GpPin, b: GpPin, t: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z
  return t + Math.pow(dx * dx + dy * dy + dz * dz, 0.25)
}

function barry(
  p0: GpPin,
  p1: GpPin,
  p2: GpPin,
  p3: GpPin,
  u: number,
  out: Vec,
) {
  const t0 = 0
  const t1 = knot(p0, p1, t0)
  const t2 = knot(p1, p2, t1)
  const t3 = knot(p2, p3, t2)
  const t = t1 + (t2 - t1) * u
  const d10 = t1 - t0 || 1e-9
  const d21 = t2 - t1 || 1e-9
  const d32 = t3 - t2 || 1e-9
  const d20 = t2 - t0 || 1e-9
  const d31 = t3 - t1 || 1e-9
  const a1x = ((t1 - t) / d10) * p0.x + ((t - t0) / d10) * p1.x
  const a1y = ((t1 - t) / d10) * p0.y + ((t - t0) / d10) * p1.y
  const a1z = ((t1 - t) / d10) * p0.z + ((t - t0) / d10) * p1.z
  const a2x = ((t2 - t) / d21) * p1.x + ((t - t1) / d21) * p2.x
  const a2y = ((t2 - t) / d21) * p1.y + ((t - t1) / d21) * p2.y
  const a2z = ((t2 - t) / d21) * p1.z + ((t - t1) / d21) * p2.z
  const a3x = ((t3 - t) / d32) * p2.x + ((t - t2) / d32) * p3.x
  const a3y = ((t3 - t) / d32) * p2.y + ((t - t2) / d32) * p3.y
  const a3z = ((t3 - t) / d32) * p2.z + ((t - t2) / d32) * p3.z
  const b1x = ((t2 - t) / d20) * a1x + ((t - t0) / d20) * a2x
  const b1y = ((t2 - t) / d20) * a1y + ((t - t0) / d20) * a2y
  const b1z = ((t2 - t) / d20) * a1z + ((t - t0) / d20) * a2z
  const b2x = ((t3 - t) / d31) * a2x + ((t - t1) / d31) * a3x
  const b2y = ((t3 - t) / d31) * a2y + ((t - t1) / d31) * a3y
  const b2z = ((t3 - t) / d31) * a2z + ((t - t1) / d31) * a3z
  out.x = ((t2 - t) / d21) * b1x + ((t - t1) / d21) * b2x
  out.y = ((t2 - t) / d21) * b1y + ((t - t1) / d21) * b2y
  out.z = ((t2 - t) / d21) * b1z + ((t - t1) / d21) * b2z
}

function pinAt(pins: GpPin[], i: number) {
  const n = pins.length
  return pins[((i % n) + n) % n]
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function holdPin(pins: GpPin[], span: number, u: number) {
  return u < 1 ? pinAt(pins, span) : pinAt(pins, span + 1)
}

function frame(
  tx: number,
  ty: number,
  tz: number,
  bank: number,
  sample: GpSample,
) {
  const xz = Math.hypot(tx, tz) || 1
  let lx = tz,
    ly = 0,
    lz = -tx
  const llen = Math.hypot(lx, lz) || 1
  lx /= llen
  lz /= llen
  const ux = ty * lz - tz * ly
  const uy = tz * lx - tx * lz
  const uz = tx * ly - ty * lx
  const ul = Math.hypot(ux, uy, uz) || 1
  const cb = Math.cos(bank),
    sb = Math.sin(bank)
  lx = lx * cb + (ux / ul) * sb
  ly = ly * cb + (uy / ul) * sb
  lz = lz * cb + (uz / ul) * sb
  const nl = Math.hypot(lx, ly, lz) || 1
  sample.tx = tx
  sample.ty = ty
  sample.tz = tz
  sample.nx = lx / nl
  sample.ny = ly / nl
  sample.nz = lz / nl
  sample.yaw = Math.atan2(tx, -tz)
  sample.pitch = Math.atan2(ty, xz)
  sample.bank = bank
}

function wrapYaw(a: number) {
  return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a
}

function mixSample(track: GpTrack, s: number, out: GpSample) {
  const n = track.samples.length
  const d = wrapS(s, track.lapLength)
  const span = track.lapLength / n
  let i = Math.floor(d / span)
  if (i >= n) i = n - 1
  blend(track, i, (d - track.samples[i].s) / span, d, out)
}

/** Writes the road frame between samples `i` and `i + 1`. */
function blend(track: GpTrack, i: number, u: number, d: number, out: GpSample) {
  const n = track.samples.length
  const a = track.samples[i]
  const b = track.samples[i + 1 === n ? 0 : i + 1]
  out.i = i
  out.s = d
  out.x = lerp(a.x, b.x, u)
  out.y = lerp(a.y, b.y, u)
  out.z = lerp(a.z, b.z, u)
  let tx = lerp(a.tx, b.tx, u)
  let ty = lerp(a.ty, b.ty, u)
  let tz = lerp(a.tz, b.tz, u)
  const tl = Math.hypot(tx, ty, tz) || 1
  out.tx = tx / tl
  out.ty = ty / tl
  out.tz = tz / tl
  let nx = lerp(a.nx, b.nx, u)
  let ny = lerp(a.ny, b.ny, u)
  let nz = lerp(a.nz, b.nz, u)
  const nl = Math.hypot(nx, ny, nz) || 1
  out.nx = nx / nl
  out.ny = ny / nl
  out.nz = nz / nl
  let turn = b.yaw - a.yaw
  if (turn > Math.PI) turn -= Math.PI * 2
  else if (turn < -Math.PI) turn += Math.PI * 2
  out.yaw = wrapYaw(a.yaw + turn * u)
  out.pitch = lerp(a.pitch, b.pitch, u)
  out.bank = lerp(a.bank, b.bank, u)
  out.leftW = lerp(a.leftW, b.leftW, u)
  out.rightW = lerp(a.rightW, b.rightW, u)
  out.leftShoulder = lerp(a.leftShoulder, b.leftShoulder, u)
  out.rightShoulder = lerp(a.rightShoulder, b.rightShoulder, u)
  out.line = lerp(a.line, b.line, u)
  if (a.lipL !== undefined || b.lipL !== undefined) {
    out.lipL = lerp(a.lipL ?? 0, b.lipL ?? 0, u)
    out.lipR = lerp(a.lipR ?? 0, b.lipR ?? 0, u)
    out.flat = lerp(a.flat ?? b.flat ?? 0, b.flat ?? a.flat ?? 0, u)
  } else if (out.lipL !== undefined) out.lipL = out.lipR = 0
  const hold = u < 0.5 ? a : b
  out.surface = hold.surface
  out.wallL = hold.wallL
  out.wallR = hold.wallR
  out.zones = hold.zones
  out.level = hold.level
  out.mag = hold.mag
  if (a.pipe || b.pipe) {
    // A flat road curls up into a pipe, so its curve is what blends.
    const curl = lerp(a.pipe ? 1 / a.pipe : 0, b.pipe ? 1 / b.pipe : 0, u)
    out.pipe = curl ? 1 / curl : undefined
  } else out.pipe = undefined
}

/** Writes the road at any station into `out`. */
export function sampleAt(track: GpTrack, s: number, out: GpSample) {
  mixSample(track, s, out)
  return out
}

/** Height of a raised lane above the road, or 0 beside it. */
export function deckRise(track: GpTrack, s: number, lateral: number) {
  const decks = track.decks
  for (let i = 0; i < decks.length; i++) {
    const d = decks[i]
    if (s < d.s0 || s > d.s1 || lateral < d.lat0 || lateral > d.lat1) continue
    return keyed(d.rise, s)
  }
  return 0
}

/** Straight-line value between [station, value] keys, held at the ends. */
export function keyed(keys: readonly [number, number][], s: number) {
  const n = keys.length
  if (s <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < n; i++) {
    const b = keys[i]
    if (s > b[0]) continue
    const a = keys[i - 1]
    return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0] || 1)
  }
  return keys[n - 1][1]
}

/** Highest a kart may fly at this station; Infinity outside the airspace. */
export function ceilingAt(track: GpTrack, s: number) {
  for (let i = 0; i < track.air.length; i++) {
    const a = track.air[i]
    if (s >= a.s0 && s <= a.s1) return keyed(a.ceil, s)
  }
  return Infinity
}

type Lap = { lapLength: number }

/** Metres along the lap between two stations, the shorter way round. */
export function stationGap(lap: Lap, a: number, b: number) {
  const d = Math.abs(a - b) % lap.lapLength
  return Math.min(d, lap.lapLength - d)
}

/**
 * Are two heights at two stations on different floors of a road that passes
 * over itself? Everything that looks for neighbours in the plan view asks this.
 * `near` is how far apart they look there.
 */
export function otherFloor(
  lap: Lap,
  sa: number,
  ya: number,
  sb: number,
  yb: number,
  near: number,
) {
  return Math.abs(ya - yb) > 2.6 && stationGap(lap, sa, sb) > 45 + near
}

/** Is a pad, ring or hazard on the road in this lap of the leader's? */
export function onLap(p: { lap0?: number; lap1?: number }, lap: number) {
  return lap >= (p.lap0 ?? 0) && lap <= (p.lap1 ?? Infinity)
}

const HUG = 1.3

/** Middle of the nearest gap wide enough for a kart between rows of solids. */
function gapNear(
  track: GpTrack,
  s0: number,
  s1: number,
  lane: number,
  y: number,
  margin: number,
) {
  const n = track.samples.length
  const sm = track.samples[segmentIndex(track, (s0 + s1) / 2) % n]
  let best = lane
  let cost = Infinity
  // Each gap starts at the road's edge or at the right side of a solid.
  for (let i = -1; i < track.blocks.length; i++) {
    const from = i < 0 ? -sm.leftW - 0.5 : track.blocks[i].lat1
    if (i >= 0) {
      const b = track.blocks[i]
      if (s1 < b.s0 || s0 > b.s1 || y > (b.top ?? Infinity)) continue
    }
    let to = sm.rightW + 0.5
    for (let j = 0; j < track.blocks.length; j++) {
      const b = track.blocks[j]
      if (s1 < b.s0 || s0 > b.s1 || y > (b.top ?? Infinity)) continue
      if (b.lat1 > from && b.lat0 < to) to = Math.max(from, b.lat0)
    }
    if (to - from < HUG * 2) continue
    const pad = Math.min(margin, (to - from) / 2)
    const at = Math.max(from + pad, Math.min(to - pad, lane))
    if (Math.abs(at - lane) >= cost) continue
    cost = Math.abs(at - lane)
    best = at
  }
  return best
}

/**
 * Moves a planned lane clear of anything that splits the road between two
 * stations. `side` is the lateral the traveller is on now.
 */
export function clearLane(
  track: GpTrack,
  s0: number,
  s1: number,
  lane: number,
  side: number,
  y: number,
  margin: number,
) {
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (s1 < b.s0 || s0 > b.s1 || y > (b.top ?? Infinity)) continue
    if (lane < b.lat0 - margin || lane > b.lat1 + margin) continue
    lane = side < (b.lat0 + b.lat1) / 2 ? b.lat0 - margin : b.lat1 + margin
  }
  // Rows of solids, such as seats: stepping round one can end up in the next.
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (s1 < b.s0 || s0 > b.s1 || y > (b.top ?? Infinity)) continue
    if (lane > b.lat0 - HUG && lane < b.lat1 + HUG)
      return gapNear(track, s0, s1, side, y, margin)
  }
  return lane
}

/**
 * Keeps a planned lane on that side of a splitter where the traveller is by
 * now. Whoever is beside one cannot cross it, however good the other side is.
 */
export function ownSide(
  track: GpTrack,
  s: number,
  lane: number,
  lateral: number,
  y: number,
  margin: number,
) {
  for (let i = 0; i < track.blocks.length; i++) {
    const b = track.blocks[i]
    if (s < b.s0 - 3 || s > b.s1 || y > (b.top ?? Infinity)) continue
    if (lateral > (b.lat0 + b.lat1) / 2) lane = Math.max(lane, b.lat1 + margin)
    else lane = Math.min(lane, b.lat0 - margin)
  }
  return lane
}

export function sectionOf(track: GpTrack, s: number) {
  const d = wrapS(s, track.lapLength)
  for (let i = 0; i < track.sections.length; i++) {
    const c = track.sections[i]
    if (d >= c.s0 && d < c.s1) return c
  }
  return track.sections[0]
}

export function spanOf(track: GpTrack, key: string) {
  for (let i = 0; i < track.sections.length; i++)
    if (track.sections[i].key === key) return track.sections[i]
  throw Error(`Track has no "${key}" section.`)
}

export function segmentIndex(track: GpTrack, s: number) {
  const n = track.samples.length
  const d = wrapS(s, track.lapLength)
  let i = Math.floor(d / (track.lapLength / n))
  if (i >= n) i = n - 1
  return i
}

function hashReset() {
  hashN = 0
}

function hashPush(v: number) {
  if (hashN >= hashBuf.length) {
    const next = new Int32Array(hashBuf.length * 2)
    next.set(hashBuf)
    hashBuf = next
  }
  hashBuf[hashN++] = v | 0
}

function qM(v: number) {
  return Math.round(v * 1000)
}

function qA(v: number) {
  return Math.round(v * 10000)
}

function hashDigest() {
  let h = FNV_OFFSET
  for (let i = 0; i < hashN; i++) {
    const w = hashBuf[i] >>> 0
    h = Math.imul(h ^ (w & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 8) & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 16) & 255), FNV_PRIME) >>> 0
    h = Math.imul(h ^ ((w >>> 24) & 255), FNV_PRIME) >>> 0
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

function idx(list: readonly string[], v: string) {
  return list.indexOf(v)
}

const PARTS = ['lat0', 'lat1', 'lap0', 'lap1'] as const

/** Optional parts count only where a course has them. */
function hashParts(p: { [K in (typeof PARTS)[number]]?: number }) {
  for (let i = 0; i < PARTS.length; i++) {
    const v = p[PARTS[i]]
    if (v === undefined) continue
    hashPush(i + 1)
    hashPush(qM(v))
  }
}

const HAZARD_FIELDS: readonly (keyof GpHazardFields)[] = [
  'look',
  'lap0',
  'lap1',
  'fx',
  'power',
  'warn',
  'run',
  'delay',
  'speed',
  's1',
  'lat',
  'side',
  'wide',
  'lanes',
  'weave',
  'r',
  'len',
  'tall',
  'y',
  'up',
  'path',
  'sway',
  'bounce',
  'draft',
  'across',
  'along',
  'grip',
  'pace',
]

function hashHazard(h: GpHazardDef) {
  for (let i = 0; i < HAZARD_FIELDS.length; i++) {
    const v = h[HAZARD_FIELDS[i]]
    if (v === undefined) continue
    hashPush(i + 1)
    if (typeof v === 'number') hashPush(qM(v))
    else if (typeof v === 'string') hashPush(hashStr(v))
    else for (const x of v.flat()) hashPush(qM(x))
  }
}

/** Everything in a value: numbers, words and lists, with the names of fields. */
function hashAll(v: unknown) {
  if (typeof v === 'number') hashPush(qM(v))
  else if (typeof v === 'string') hashPush(hashStr(v))
  else if (typeof v === 'boolean') hashPush(v ? 1 : 0)
  else if (Array.isArray(v)) {
    hashPush(v.length)
    for (const x of v) hashAll(x)
  } else if (v && typeof v === 'object')
    for (const key of Object.keys(v).sort()) {
      const x = (v as Record<string, unknown>)[key]
      if (x === undefined) continue
      hashPush(hashStr(key))
      hashAll(x)
    }
}

function hashTrack(track: GpTrack) {
  hashReset()
  hashPush(hashStr(track.key))
  hashPush(qM(track.lapLength))
  hashPush(track.laps)
  hashPush(track.samples.length)
  for (let i = 0; i < track.samples.length; i++) {
    const p = track.samples[i]
    hashPush(p.i)
    hashPush(qM(p.s))
    hashPush(qM(p.x))
    hashPush(qM(p.y))
    hashPush(qM(p.z))
    hashPush(qA(p.tx))
    hashPush(qA(p.ty))
    hashPush(qA(p.tz))
    hashPush(qA(p.nx))
    hashPush(qA(p.ny))
    hashPush(qA(p.nz))
    hashPush(qA(p.yaw))
    hashPush(qA(p.pitch))
    hashPush(qA(p.bank))
    hashPush(qM(p.leftW))
    hashPush(qM(p.rightW))
    hashPush(qM(p.leftShoulder))
    hashPush(qM(p.rightShoulder))
    hashPush(idx(SURFACES, p.surface))
    hashPush(idx(WALLS, p.wallL))
    hashPush(idx(WALLS, p.wallR))
    hashPush(p.zones)
    hashPush(p.level)
    hashPush(qM(p.line))
    if (p.lipL === undefined) continue
    hashPush(qM(p.lipL))
    hashPush(qM(p.lipR ?? 0))
    hashPush(qM(p.flat ?? 0))
  }
  for (const r of track.ramps) {
    hashPush(qM(r.s))
    hashPush(qM(r.length))
    hashPush(qM(r.vy))
  }
  for (const g of track.glide) {
    hashPush(qM(g.s))
    hashPush(qM(g.vy))
    hashParts(g)
  }
  for (const u of track.updrafts) {
    hashPush(qM(u.s))
    hashPush(qM(u.lateral))
    hashPush(qM(u.radius))
    hashPush(qM(u.lift))
  }
  for (const r of track.rings) {
    hashPush(qM(r.s))
    hashPush(qM(r.lateral))
    hashPush(qM(r.y))
    hashPush(qM(r.radius))
    hashParts(r)
  }
  for (const p of track.pads) {
    hashPush(qM(p.s))
    hashPush(qM(p.lateral))
    hashPush(qM(p.halfW))
    hashPush(qM(p.halfL))
    hashParts(p)
  }
  for (const w of track.water) {
    hashPush(qM(w.s0))
    hashPush(qM(w.s1))
    hashPush(qM(w.yMin))
    hashPush(qM(w.yMax))
  }
  for (const f of track.falls) {
    hashPush(qM(f.s0))
    hashPush(qM(f.s1))
    hashPush(qM(f.drop))
  }
  for (const b of track.boxes) {
    hashPush(b.id)
    hashPush(qM(b.s))
    hashPush(b.lanes.length)
    for (const lane of b.lanes) hashPush(qM(lane))
    hashPush(qM(b.y ?? 0))
  }
  for (const c of track.coins) {
    hashPush(c.id)
    hashPush(qM(c.s))
    hashPush(qM(c.lateral))
    hashPush(qM(c.y ?? 0))
  }
  for (const c of track.checkpoints) {
    hashPush(qM(c.s))
    hashPush(c.kind === 'arm' ? 0 : c.kind === 'split' ? 1 : 2)
  }
  for (const r of track.respawns) {
    hashPush(qM(r.s))
    hashPush(qM(r.lateral))
    hashPush(qA(r.yaw))
  }
  for (const h of track.hazards) {
    hashPush(h.id)
    hashPush(hashStr(h.kind))
    hashPush(qM(h.s))
    hashPush(h.periodTicks)
    hashPush(qM(h.a))
    hashPush(qM(h.b))
    hashPush(qM(h.c))
    hashHazard(h)
  }
  for (const d of track.decks) {
    for (const v of [d.s0, d.s1, d.lat0, d.lat1]) hashPush(qM(v))
    for (const [s, h] of d.rise) hashPush(qM(s * 7 + h))
    hashPush(d.rail ? 1 : 0)
  }
  for (const b of track.blocks)
    for (const v of [b.s0, b.s1, b.lat0, b.lat1, b.top ?? 999]) hashPush(qM(v))
  for (const c of track.currents)
    for (const v of [c.s0, c.s1, c.lateral, c.y, c.radius]) hashPush(qM(v))
  for (const a of track.air)
    for (const [s, h] of a.ceil) hashPush(qM(s * 7 + h))
  for (const s of track.introShots) {
    hashPush(qM(s.s))
    hashPush(qM(s.camX))
    hashPush(qM(s.camY))
    hashPush(qM(s.camZ))
    hashPush(qM(s.lookX))
    hashPush(qM(s.lookY))
    hashPush(qM(s.lookZ))
  }
  if (track.rides?.length) hashAll(track.rides)
  if (track.crates?.length) hashAll(track.crates)
  if (track.balls?.length) hashAll(track.balls)
  if (track.goals?.length) hashAll(track.goals)
  if (track.small?.length) hashAll(track.small)
  return hashDigest()
}

function repairLevels(samples: GpSample[]) {
  const n = samples.length
  for (let i = 0; i < n; i++) {
    const a = samples[(i - 1 + n) % n]
    const b = samples[i]
    const c = samples[(i + 1) % n]
    if (b.level === 0 && a.level === 1 && c.level === 1) b.level = 1
    if (b.level === 0 && a.level === -1 && c.level === -1) b.level = -1
  }
}

const UP = [0, 1, 0] as const

/** Which way is up between two pins. Ordinary road has the sky above it. */
function mixUp(a: GpPin, b: GpPin, u: number): Vec {
  const p = a.up ?? UP
  const q = b.up ?? UP
  return {
    x: lerp(p[0], q[0], u),
    y: lerp(p[1], q[1], u),
    z: lerp(p[2], q[2], u),
  }
}

const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}

/** Bends a flat road round into a pipe, and back at the end. */
function curl(r: GpMag, p: GpSample) {
  const ease = Math.min(r.ease ?? 24, (r.s1 - r.s0) / 3)
  const near = Math.min(p.s - r.s0, r.s1 - p.s) / ease
  const bend = smooth(near)
  if (bend > 0) p.pipe = (r.out ? -r.pipe! : r.pipe!) / bend
  const whole = Math.PI * r.pipe!
  const half = whole - ((r.open ?? 0) * Math.PI * r.pipe!) / 360
  // The edges climb once there is a wall to climb.
  const grown = smooth((near - 0.35) / 0.65)
  p.leftW += (half - p.leftW) * grown
  p.rightW += (half - p.rightW) * grown
  if (grown < 1 || half < whole) return
  // They meet on the far side: there is no edge any more.
  p.leftW = p.rightW = whole
  p.leftShoulder = p.rightShoulder = 0
}

/** Turns the road of each mag stretch to face the way that its pins say. */
function raiseMags(
  course: GpCourse,
  samples: GpSample[],
  ups: readonly (Vec | null)[],
) {
  const n = samples.length
  for (const r of course.rides!) {
    if (r.kind !== 'mag') continue
    for (let i = Math.round(r.s0 / SPACING); i * SPACING <= r.s1; i++) {
      const p = samples[i % n]
      const u = ups[i % n]
      p.mag = true
      if (r.pipe) curl(r, p)
      if (!u) continue
      // Right is forward times up. `n` points left.
      let rx = p.ty * u.z - p.tz * u.y
      let ry = p.tz * u.x - p.tx * u.z
      let rz = p.tx * u.y - p.ty * u.x
      const d = Math.hypot(rx, ry, rz)
      if (d < 0.2) throw Error('The up of a mag road runs along the road.')
      rx /= d
      ry /= d
      rz /= d
      p.nx = -rx
      p.ny = -ry
      p.nz = -rz
      // Of up, only its height is asked for: forward times left.
      const uy = p.tz * p.nx - p.tx * p.nz
      p.bank = Math.atan2(p.ny, uy)
    }
  }
}

export function compileTrack(course: GpCourse): GpTrack {
  const pins = course.pins
  if (pins.length < 8) throw Error('Track needs at least 8 pins.')
  for (let i = 0; i < pins.length; i++)
    if (!finitePin(pins[i])) throw Error('Track pin is not finite.')
  const pn = pins.length
  const denseN = pn * DENSE
  const dx = new Float64Array(denseN)
  const dy = new Float64Array(denseN)
  const dz = new Float64Array(denseN)
  const ds = new Float64Array(denseN)
  const dSpan = new Int32Array(denseN)
  const dU = new Float64Array(denseN)
  const tmp: Vec = { x: 0, y: 0, z: 0 }
  let k = 0
  for (let span = 0; span < pn; span++) {
    const p0 = pinAt(pins, span - 1)
    const p1 = pinAt(pins, span)
    const p2 = pinAt(pins, span + 1)
    const p3 = pinAt(pins, span + 2)
    for (let j = 0; j < DENSE; j++) {
      const u = j / DENSE
      barry(p0, p1, p2, p3, u, tmp)
      dx[k] = tmp.x
      dy[k] = tmp.y
      dz[k] = tmp.z
      dSpan[k] = span
      dU[k] = u
      k++
    }
  }
  ds[0] = 0
  for (let i = 1; i < denseN; i++)
    ds[i] =
      ds[i - 1] +
      Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1], dz[i] - dz[i - 1])
  const measured =
    ds[denseN - 1] +
    Math.hypot(
      dx[0] - dx[denseN - 1],
      dy[0] - dy[denseN - 1],
      dz[0] - dz[denseN - 1],
    )
  if (!(measured > 16)) throw Error('Track spline is too short.')
  const authored = course.lapLength
  const n = Math.max(8, Math.round(authored / SPACING))
  const lapLength = authored
  const spacing = measured / n
  const samples: GpSample[] = new Array(n)
  const ups: (Vec | null)[] = []
  let cursor = 0
  for (let i = 0; i < n; i++) {
    const target = i * spacing
    while (cursor < denseN - 1 && ds[cursor + 1] < target) cursor++
    const i0 = cursor
    const i1 = (cursor + 1) % denseN
    const s0 = ds[i0]
    const s1 = i1 === 0 ? measured : ds[i1]
    const u = s1 > s0 ? (target - s0) / (s1 - s0) : 0
    const x = lerp(dx[i0], dx[i1], u)
    const y = lerp(dy[i0], dy[i1], u)
    const z = lerp(dz[i0], dz[i1], u)
    const span = dSpan[i0]
    const pu = lerp(dU[i0], i1 === 0 ? 1 : dU[i1] || 1, u)
    const a = pinAt(pins, span)
    const b = pinAt(pins, span + 1)
    const held = holdPin(pins, span, pu)
    ups[i] = a.up || b.up ? mixUp(a, b, pu) : null
    samples[i] = {
      i,
      s: i * SPACING,
      x,
      y,
      z,
      tx: 0,
      ty: 0,
      tz: -1,
      nx: -1,
      ny: 0,
      nz: 0,
      yaw: 0,
      pitch: 0,
      bank: lerp(a.bank, b.bank, pu),
      leftW: lerp(a.leftW, b.leftW, pu),
      rightW: lerp(a.rightW, b.rightW, pu),
      leftShoulder: lerp(a.leftShoulder, b.leftShoulder, pu),
      rightShoulder: lerp(a.rightShoulder, b.rightShoulder, pu),
      surface: held.surface,
      wallL: held.wallL,
      wallR: held.wallR,
      zones: held.zones,
      level: held.level,
      line: lerp(a.line ?? 0, b.line ?? 0, pu),
    }
  }
  for (let i = 0; i < n; i++) {
    const prev = samples[(i - 1 + n) % n]
    const next = samples[(i + 1) % n]
    let tx = next.x - prev.x
    let ty = next.y - prev.y
    let tz = next.z - prev.z
    const tl = Math.hypot(tx, ty, tz)
    if (tl < 1e-6) throw Error('Track tangent is degenerate.')
    tx /= tl
    ty /= tl
    tz /= tl
    frame(tx, ty, tz, samples[i].bank, samples[i])
  }
  if (course.rides) raiseMags(course, samples, ups)
  repairLevels(samples)
  cutTroughs(samples, course.rides)
  const track: GpTrack = {
    key: course.key,
    name: course.name,
    lapLength,
    laps: course.laps,
    samples,
    ramps: course.ramps,
    glide: course.glide,
    updrafts: course.updrafts,
    rings: course.rings,
    pads: course.pads,
    water: course.water,
    falls: course.falls,
    boxes: course.boxes,
    coins: course.coins,
    checkpoints: course.checkpoints,
    respawns: course.respawns,
    hazards: course.hazards,
    decks: course.decks,
    blocks: course.blocks,
    currents: course.currents,
    air: course.air,
    sections: course.sections,
    introShots: course.introShots,
    hash: '',
  }
  if (course.rides?.length) track.rides = course.rides
  if (course.crates?.length) track.crates = course.crates
  if (course.balls?.length) track.balls = course.balls
  if (course.goals?.length) track.goals = course.goals
  if (course.small?.length) track.small = course.small
  track.hash = hashTrack(track)
  return track
}

function writeAt(track: GpTrack, out: GpAtPose, lateral: number) {
  const rx = -scratchSample.nx
  const ry = -scratchSample.ny
  const rz = -scratchSample.nz
  out.x = scratchSample.x + rx * lateral
  out.y =
    scratchSample.y +
    ry * lateral +
    deckRise(track, scratchSample.s, lateral) +
    riseOf(scratchSample, lateral)
  out.z = scratchSample.z + rz * lateral
  out.tx = scratchSample.tx
  out.ty = scratchSample.ty
  out.tz = scratchSample.tz
  out.yaw = scratchSample.yaw
  out.pitch = scratchSample.pitch
  out.bank = scratchSample.bank
  out.leftW = scratchSample.leftW
  out.rightW = scratchSample.rightW
  out.i = scratchSample.i
  out.level = scratchSample.level
  if (scratchSample.mag) lean(scratchSample, out, lateral)
  else if (out.roll) out.roll = 0
  return out
}

/** Bends a place on a mag road round its pipe, and says how things lie there. */
function lean(p: GpSample, out: GpAtPose, lateral: number) {
  const f = frameOf(p, lateral, 0, leaning)
  out.x = f.x
  out.y = f.y
  out.z = f.z
  eulerOf(f, out)
}

/** A place on a road, and which way is forward, right and up there. */
export type GpFrame = {
  x: number
  y: number
  z: number
  fx: number
  fy: number
  fz: number
  rx: number
  ry: number
  rz: number
  ux: number
  uy: number
  uz: number
}

export const blankFrame = (): GpFrame => ({
  x: 0,
  y: 0,
  z: 0,
  fx: 0,
  fy: 0,
  fz: -1,
  rx: 1,
  ry: 0,
  rz: 0,
  ux: 0,
  uy: 1,
  uz: 0,
})

const leaning = blankFrame()

/** The frame of a road at a lateral and a height above its surface. */
export function frameOf(
  p: GpSample,
  lateral: number,
  height: number,
  out: GpFrame,
) {
  let rx = -p.nx
  let ry = -p.ny
  let rz = -p.nz
  // Up is forward times left.
  let ux = p.ty * p.nz - p.tz * p.ny
  let uy = p.tz * p.nx - p.tx * p.nz
  let uz = p.tx * p.ny - p.ty * p.nx
  out.fx = p.tx
  out.fy = p.ty
  out.fz = p.tz
  out.x = p.x
  out.y = p.y
  out.z = p.z
  let across = lateral
  let above = height
  if (p.pipe) {
    // Inside, the walls rise on both sides. Outside, they fall away.
    const a = lateral / p.pipe
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    across = (p.pipe - height) * sin
    above = p.pipe - (p.pipe - height) * cos
    out.x += rx * across + ux * above
    out.y += ry * across + uy * above
    out.z += rz * across + uz * above
    const qx = rx * cos + ux * sin
    const qy = ry * cos + uy * sin
    const qz = rz * cos + uz * sin
    ux = ux * cos - rx * sin
    uy = uy * cos - ry * sin
    uz = uz * cos - rz * sin
    rx = qx
    ry = qy
    rz = qz
  } else {
    out.x += rx * across + ux * above
    out.y += ry * across + uy * above
    out.z += rz * across + uz * above
  }
  out.rx = rx
  out.ry = ry
  out.rz = rz
  out.ux = ux
  out.uy = uy
  out.uz = uz
  return out
}

/** The angles, applied in the order YXZ, that turn a thing to face this way. */
export function eulerOf<
  O extends { yaw: number; pitch: number; roll?: number },
>(f: GpFrame, out: O): O {
  const up = Math.max(-1, Math.min(1, f.fy))
  out.pitch = Math.asin(up)
  if (Math.abs(up) < 0.99999) {
    out.yaw = Math.atan2(f.fx, -f.fz)
    out.roll = Math.atan2(f.ry, f.uy)
  } else {
    // Straight up or down, turning and leaning are the same thing.
    out.yaw = Math.atan2(f.rz, f.rx)
    out.roll = 0
  }
  return out
}

/** Writes into `out` when provided; otherwise returns a new pose object. */
export function at(
  track: GpTrack,
  s: number,
  lateral = 0,
  out?: GpAtPose,
): GpAtPose {
  mixSample(track, s, scratchSample)
  if (out) return writeAt(track, out, lateral)
  return writeAt(
    track,
    {
      x: 0,
      y: 0,
      z: 0,
      tx: 0,
      ty: 0,
      tz: -1,
      yaw: 0,
      pitch: 0,
      bank: 0,
      leftW: 8,
      rightW: 8,
      i: 0,
      level: 0,
    },
    lateral,
  )
}

const found = { i: -1, d2: Infinity }

function planar2(track: GpTrack, i: number, x: number, z: number) {
  const p = track.samples[i]
  const dx = x - p.x
  const dz = z - p.z
  return dx * dx + dz * dz
}

/** Walk downhill from the last known sample. A kart moves < 1 m per tick. */
function walk(track: GpTrack, x: number, z: number, hintI: number) {
  const n = track.samples.length
  let i = wrapI(hintI, n)
  let d2 = planar2(track, i, x, z)
  for (let dir = -1; dir <= 1; dir += 2) {
    for (let k = 0; k < 40; k++) {
      const j = i + dir < 0 ? n - 1 : i + dir === n ? 0 : i + dir
      const e2 = planar2(track, j, x, z)
      if (e2 >= d2) break
      i = j
      d2 = e2
    }
  }
  found.i = i
  found.d2 = d2
}

/** Height counts only here: it tells stacked roads apart. */
function scanAll(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  hintLevel: number,
  useLevel: boolean,
) {
  const samples = track.samples
  let best = Infinity
  found.i = -1
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i]
    if (useLevel && Math.abs(p.level - hintLevel) > 1) continue
    const d2 = planar2(track, i, x, z)
    if (d2 >= best) continue
    let dy = y - p.y
    if (dy > 0 && (p.zones & GP_ZONE.glide) !== 0) dy = 0
    // Nothing hangs below its own road, so a floor overhead is the wrong one.
    const score = d2 + (dy < -1 ? 3 : 1) * Y_WEIGHT * dy * dy
    if (score >= best) continue
    best = score
    found.i = i
    found.d2 = d2
  }
}

/**
 * Solves for the station whose cross-section passes through the point. The
 * solve is flat: a kart high in the air keeps the station straight below it.
 */
function writeHit(track: GpTrack, x: number, y: number, z: number, out: GpHit) {
  const samples = track.samples
  const n = samples.length
  let i = found.i
  let u = 0
  for (let k = 0; k < 6; k++) {
    const a = samples[i]
    const b = samples[i + 1 === n ? 0 : i + 1]
    const ex = b.x - a.x
    const ez = b.z - a.z
    const mx = b.nx - a.nx
    const mz = b.nz - a.nz
    const px = x - (a.x + ex * u)
    const pz = z - (a.z + ez * u)
    const nx = a.nx + mx * u
    const nz = a.nz + mz * u
    // Right is -n, so forward is (-nz, nx).
    const f = -px * nz + pz * nx
    const df = ex * nz - ez * nx - px * mz + pz * mx
    const du = Math.abs(df) > 1e-6 ? -f / df : 0
    u += du
    if (u < 0 && k < 5) {
      i = i === 0 ? n - 1 : i - 1
      u = Math.max(0, 1 + u)
    } else if (u >= 1 && k < 5) {
      i = i + 1 === n ? 0 : i + 1
      u = Math.min(1, u - 1)
    } else if (Math.abs(du) < 1e-5) break
  }
  if (u < 0) u = 0
  else if (u > 0.999999) u = 0.999999
  const s = samples[i].s + (u * track.lapLength) / n
  const sm = out.sample
  blend(track, i, u, s, sm)
  const flat = sm.nx * sm.nx + sm.nz * sm.nz || 1
  const lat = -((x - sm.x) * sm.nx + (z - sm.z) * sm.nz) / flat
  out.i = i
  out.s = s
  out.lateral = lat
  out.level = sm.level
  out.y = roadY(track, sm, lat, y)
  out.dist = Math.hypot(
    x - (sm.x - lat * sm.nx),
    y - out.y,
    z - (sm.z - lat * sm.nz),
  )
  return out
}

function roadY(track: GpTrack, sm: GpSample, lateral: number, y: number) {
  const road = sm.y - lateral * sm.ny + riseOf(sm, lateral)
  const rise = deckRise(track, sm.s, lateral)
  return rise > 0 && y >= road + rise - DECK_REACH ? road + rise : road
}

/**
 * Nearest-road hit for a world pose. `hintI` is the last known sample;
 * `hintI < 0` forces a full scan. Writes into `out` when provided; otherwise
 * reuses a module scratch `GpHit` whose `sample` is a module scratch
 * `GpSample`, which the next `project()`, `at()` or `corridor()` overwrites.
 */
export function project(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  hintI: number,
  hintLevel: number,
  out: GpHit = scratchHit,
): GpHit {
  if (hintI >= 0) walk(track, x, z, hintI)
  if (hintI < 0 || found.d2 > LOST2) {
    scanAll(track, x, y, z, hintLevel, true)
    if (found.i < 0) scanAll(track, x, y, z, hintLevel, false)
  }
  return writeHit(track, x, y, z, out)
}

/** Fills a hit from a place on the lap, without looking for the nearest road. */
export function hitAt(
  track: GpTrack,
  s: number,
  lateral: number,
  out: GpHit = scratchHit,
): GpHit {
  const sm = sampleAt(track, s, out.sample)
  out.i = sm.i
  out.s = sm.s
  out.lateral = lateral
  out.level = sm.level
  out.y = roadY(track, sm, lateral, Infinity)
  out.dist = 0
  return out
}

/** Ground under a hit whose lateral may have been moved since projection. */
export function groundHeight(track: GpTrack, hit: GpHit, y = hit.y) {
  return roadY(track, hit.sample, hit.lateral, y)
}

function writeCorridor(out: GpCorridor) {
  out.left = -(scratchSample.leftW + scratchSample.leftShoulder)
  out.right = scratchSample.rightW + scratchSample.rightShoulder
  out.leftShoulder = scratchSample.leftShoulder
  out.rightShoulder = scratchSample.rightShoulder
  out.wallL = scratchSample.wallL
  out.wallR = scratchSample.wallR
  return out
}

/** Writes into `out` when provided; otherwise returns a new corridor object. */
export function corridor(
  track: GpTrack,
  s: number,
  out?: GpCorridor,
): GpCorridor {
  mixSample(track, s, scratchSample)
  if (out) return writeCorridor(out)
  return writeCorridor({
    left: 0,
    right: 0,
    leftShoulder: 0,
    rightShoulder: 0,
    wallL: 'rail',
    wallR: 'rail',
  })
}

export function copyHit(hit: GpHit): GpHit {
  const sample = { ...hit.sample }
  return {
    i: hit.i,
    s: hit.s,
    lateral: hit.lateral,
    y: hit.y,
    dist: hit.dist,
    level: hit.level,
    sample,
  }
}
