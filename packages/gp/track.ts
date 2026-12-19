import { hashStr } from './hash'
import type {
  GpCourse,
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
const LOST2 = 18 * 18
const WIN_BACK = 12
const WIN_FWD = 18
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

function copySample(dst: GpSample, src: GpSample) {
  dst.i = src.i
  dst.s = src.s
  dst.x = src.x
  dst.y = src.y
  dst.z = src.z
  dst.tx = src.tx
  dst.ty = src.ty
  dst.tz = src.tz
  dst.nx = src.nx
  dst.ny = src.ny
  dst.nz = src.nz
  dst.yaw = src.yaw
  dst.pitch = src.pitch
  dst.bank = src.bank
  dst.leftW = src.leftW
  dst.rightW = src.rightW
  dst.leftShoulder = src.leftShoulder
  dst.rightShoulder = src.rightShoulder
  dst.surface = src.surface
  dst.wallL = src.wallL
  dst.wallR = src.wallR
  dst.zones = src.zones
  dst.level = src.level
  dst.line = src.line
}

function mixGeom(track: GpTrack, s: number, out: GpSample) {
  const n = track.samples.length
  const lap = track.lapLength
  const d = wrapS(s, lap)
  const span = lap / n
  let i = Math.floor(d / span)
  if (i >= n) i = n - 1
  const a = track.samples[i]
  const b = track.samples[(i + 1) % n]
  const u = (d - a.s) / span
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
  out.bank = lerp(a.bank, b.bank, u)
  out.leftW = lerp(a.leftW, b.leftW, u)
  out.rightW = lerp(a.rightW, b.rightW, u)
  out.leftShoulder = lerp(a.leftShoulder, b.leftShoulder, u)
  out.rightShoulder = lerp(a.rightShoulder, b.rightShoulder, u)
  out.line = lerp(a.line, b.line, u)
  const hold = u < 0.5 ? a : b
  out.surface = hold.surface
  out.wallL = hold.wallL
  out.wallR = hold.wallR
  out.zones = hold.zones
  out.level = hold.level
}

function mixSample(track: GpTrack, s: number, out: GpSample) {
  mixGeom(track, s, out)
  out.yaw = Math.atan2(out.tx, -out.tz)
  out.pitch = Math.atan2(out.ty, Math.hypot(out.tx, out.tz) || 1)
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
  }
  for (const r of track.ramps) {
    hashPush(qM(r.s))
    hashPush(qM(r.length))
    hashPush(qM(r.vy))
  }
  for (const g of track.glide) {
    hashPush(qM(g.s))
    hashPush(qM(g.vy))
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
  }
  for (const p of track.pads) {
    hashPush(qM(p.s))
    hashPush(qM(p.lateral))
    hashPush(qM(p.halfW))
    hashPush(qM(p.halfL))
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
  }
  for (const c of track.coins) {
    hashPush(c.id)
    hashPush(qM(c.s))
    hashPush(qM(c.lateral))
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
  }
  for (const s of track.introShots) {
    hashPush(qM(s.s))
    hashPush(qM(s.camX))
    hashPush(qM(s.camY))
    hashPush(qM(s.camZ))
    hashPush(qM(s.lookX))
    hashPush(qM(s.lookY))
    hashPush(qM(s.lookZ))
  }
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
  repairLevels(samples)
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
    introShots: course.introShots,
    hash: '',
  }
  track.hash = hashTrack(track)
  return track
}

function writeAt(out: GpAtPose, lateral: number) {
  const rx = -scratchSample.nx
  const ry = -scratchSample.ny
  const rz = -scratchSample.nz
  out.x = scratchSample.x + rx * lateral
  out.y = scratchSample.y + ry * lateral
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
  if (out) return writeAt(out, lateral)
  return writeAt(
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

function consider(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  i: number,
  hintLevel: number,
  useLevel: boolean,
  best: {
    score: number
    i: number
    t: number
    lat: number
    roadY: number
    dist: number
    level: number
  },
) {
  const samples = track.samples
  const n = samples.length
  const a = samples[i]
  const b = samples[(i + 1) % n]
  if (useLevel && Math.abs(a.level - hintLevel) > 1) return
  const sx = b.x - a.x
  const sy = b.y - a.y
  const sz = b.z - a.z
  const len2 = sx * sx + sy * sy + sz * sz || 1e-12
  let t = ((x - a.x) * sx + (y - a.y) * sy + (z - a.z) * sz) / len2
  if (t < 0) t = 0
  else if (t > 1) t = 1
  const cx = a.x + sx * t
  const cy = a.y + sy * t
  const cz = a.z + sz * t
  const nx = lerp(a.nx, b.nx, t)
  const ny = lerp(a.ny, b.ny, t)
  const nz = lerp(a.nz, b.nz, t)
  const lat = -((x - cx) * nx + (y - cy) * ny + (z - cz) * nz)
  const roadY = cy - lat * ny
  const ddx = x - cx
  const ddz = z - cz
  const ddy = y - roadY
  const score = ddx * ddx + ddz * ddz + Y_WEIGHT * ddy * ddy
  if (score >= best.score) return
  best.score = score
  best.i = i
  best.t = t
  best.lat = lat
  best.roadY = roadY
  best.level = a.level
}

const bestBuf = {
  score: Infinity,
  i: 0,
  t: 0,
  lat: 0,
  roadY: 0,
  dist: 0,
  level: 0,
}

function resetBest() {
  bestBuf.score = Infinity
  bestBuf.i = 0
  bestBuf.t = 0
  bestBuf.lat = 0
  bestBuf.roadY = 0
  bestBuf.dist = 0
  bestBuf.level = 0
}

function scanWindow(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  hintI: number,
  hintLevel: number,
  useLevel: boolean,
) {
  const n = track.samples.length
  const origin = wrapI(hintI, n)
  for (let k = -WIN_BACK; k <= WIN_FWD; k++)
    consider(track, x, y, z, wrapI(origin + k, n), hintLevel, useLevel, bestBuf)
}

function scanAll(
  track: GpTrack,
  x: number,
  y: number,
  z: number,
  hintLevel: number,
  useLevel: boolean,
) {
  const n = track.samples.length
  for (let i = 0; i < n; i++)
    consider(track, x, y, z, i, hintLevel, useLevel, bestBuf)
}

function writeHit(track: GpTrack, x: number, y: number, z: number, out: GpHit) {
  const n = track.samples.length
  const span = track.lapLength / n
  let s = wrapS(track.samples[bestBuf.i].s + bestBuf.t * span, track.lapLength)
  let lat = bestBuf.lat
  for (let k = 0; k < 2; k++) {
    mixGeom(track, s, scratchSample)
    const cx = scratchSample.x - lat * scratchSample.nx
    const cy = scratchSample.y - lat * scratchSample.ny
    const cz = scratchSample.z - lat * scratchSample.nz
    s = wrapS(
      s +
        (x - cx) * scratchSample.tx +
        (y - cy) * scratchSample.ty +
        (z - cz) * scratchSample.tz,
      track.lapLength,
    )
    mixGeom(track, s, scratchSample)
    lat = -(
      (x - scratchSample.x) * scratchSample.nx +
      (y - scratchSample.y) * scratchSample.ny +
      (z - scratchSample.z) * scratchSample.nz
    )
  }
  mixSample(track, s, scratchSample)
  const px = scratchSample.x - lat * scratchSample.nx
  const py = scratchSample.y - lat * scratchSample.ny
  const pz = scratchSample.z - lat * scratchSample.nz
  out.i = segmentIndex(track, s)
  out.s = s
  out.lateral = lat
  out.y = py
  out.dist = Math.hypot(x - px, y - py, z - pz)
  out.level = scratchSample.level
  copySample(out.sample, scratchSample)
  return out
}

/**
 * Nearest-road hit for a world pose. Windowed search uses `hintI`/`hintLevel`;
 * `hintI < 0` forces a full scan. Writes into `out` when provided; otherwise
 * reuses a module scratch `GpHit` whose `sample` is a module scratch `GpSample`.
 * The next `project()`, `at()`, `corridor()`, or `groundHeight()` overwrites
 * that memory. Callers that keep a hit must pass their own `out` or copy
 * immediately (`copyHit`).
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
  resetBest()
  if (hintI < 0) scanAll(track, x, y, z, hintLevel, true)
  else scanWindow(track, x, y, z, hintI, hintLevel, true)
  if (bestBuf.score === Infinity)
    if (hintI < 0) scanAll(track, x, y, z, hintLevel, false)
    else scanWindow(track, x, y, z, hintI, hintLevel, false)
  if (hintI >= 0 && (bestBuf.score === Infinity || bestBuf.score > LOST2)) {
    resetBest()
    scanAll(track, x, y, z, hintLevel, true)
    if (bestBuf.score === Infinity) scanAll(track, x, y, z, hintLevel, false)
  }
  if (bestBuf.score === Infinity) {
    resetBest()
    scanAll(track, x, y, z, hintLevel, false)
  }
  return writeHit(track, x, y, z, out)
}

export function groundHeight(track: GpTrack, hit: GpHit) {
  mixSample(track, hit.s, scratchSample)
  return scratchSample.y - hit.lateral * scratchSample.ny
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
