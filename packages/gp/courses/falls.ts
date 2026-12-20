import { at, compileTrack } from '../track'
import {
  GP_ZONE,
  type GpBoxRow,
  type GpCheckpoint,
  type GpCoin,
  type GpCourse,
  type GpHazardDef,
  type GpIntroShot,
  type GpPin,
  type GpRespawn,
  type GpSurface,
  type GpWall,
} from '../types'

const LAP = 1150
const PIN_STEP = 8
const DEG = Math.PI / 180

type Attr = {
  leftW: number
  rightW: number
  leftShoulder: number
  rightShoulder: number
  bank: number
  surface: GpSurface
  wallL: GpWall
  wallR: GpWall
  zones: number
  level: number
  line: number
}

type Pose = { x: number; z: number; yaw: number; s: number }
type Mark = { x: number; z: number; s: number }

const marks: Mark[] = []

function wrapLap(s: number) {
  return ((s % LAP) + LAP) % LAP
}

function attrAt(s: number): Attr {
  const d = wrapLap(s)
  if (d < 120)
    return {
      leftW: 11,
      rightW: 11,
      leftShoulder: 1.6,
      rightShoulder: 1.6,
      bank: 0,
      surface: 'road',
      wallL: 'rail',
      wallR: 'rail',
      zones: 0,
      level: 0,
      line: 0,
    }
  if (d < 220) {
    const cut = d >= 148 && d <= 196
    return {
      leftW: 10,
      rightW: 10,
      leftShoulder: cut ? 5.5 : 2,
      rightShoulder: 1.2,
      bank: -8 * DEG,
      surface: 'road',
      wallL: 'none',
      wallR: 'rail',
      zones: cut ? GP_ZONE.shortcut : 0,
      level: 0,
      line: 2,
    }
  }
  if (d < 400) {
    const bank =
      d < 240 ? 0 : d < 290 ? 7 * DEG : d < 310 ? 0 : d < 360 ? -7 * DEG : 0
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 1.4,
      rightShoulder: 1.4,
      bank,
      surface: 'road',
      wallL: 'cliff',
      wallR: 'cliff',
      zones: 0,
      level: 0,
      line: d >= 300 && d <= 340 ? -1.5 : 0,
    }
  }
  if (d < 440) {
    const ramp = d >= 408 && d <= 422
    const gap = d >= 418 && d <= 432
    return {
      leftW: 7,
      rightW: 7,
      leftShoulder: 1.2,
      rightShoulder: 1.2,
      bank: 0,
      surface: 'road',
      wallL: 'rail',
      wallR: 'rail',
      zones: (ramp ? GP_ZONE.ramp : 0) | (gap ? GP_ZONE.fall : 0),
      level: 0,
      line: 0,
    }
  }
  if (d < 500)
    return {
      leftW: 4.5,
      rightW: 4.5,
      leftShoulder: 0.4,
      rightShoulder: 0.4,
      bank: 0,
      surface: 'road',
      wallL: 'rail',
      wallR: 'rail',
      zones: 0,
      level: 1,
      line: 0,
    }
  if (d < 640) {
    const bank = d < 545 ? 10 * DEG : d < 575 ? 0 : d < 620 ? -10 * DEG : 0
    const lip = d >= 612
    const ledge = d >= 612 && d <= 636
    return {
      leftW: 9,
      rightW: 9,
      leftShoulder: 1.8,
      rightShoulder: ledge ? 3.2 : 1.8,
      bank,
      surface: 'road',
      wallL: 'cliff',
      wallR: lip ? 'fall' : 'rail',
      zones:
        (lip ? GP_ZONE.fall : 0) |
        (ledge ? GP_ZONE.shortcut : 0) |
        (d >= 628 && d <= 636 ? GP_ZONE.pad : 0),
      level: 0,
      line: 0,
    }
  }
  if (d < 668)
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 1.2,
      rightShoulder: 1.2,
      bank: 0,
      surface: 'road',
      wallL: d >= 652 ? 'fall' : 'rail',
      wallR: d >= 652 ? 'fall' : 'rail',
      zones: GP_ZONE.glide | GP_ZONE.ramp,
      level: 1,
      line: 0,
    }
  if (d < 760)
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 0.4,
      rightShoulder: 0.4,
      bank: 0,
      surface: 'road',
      wallL: 'fall',
      wallR: 'fall',
      zones: GP_ZONE.glide | GP_ZONE.updraft | GP_ZONE.ring | GP_ZONE.fall,
      level: 1,
      line: 0,
    }
  if (d < 780)
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 1.2,
      rightShoulder: 1.2,
      bank: 0,
      surface: 'road',
      wallL: 'rail',
      wallR: 'rail',
      zones: GP_ZONE.glide,
      level: 0,
      line: 0,
    }
  if (d < 800)
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 1.4,
      rightShoulder: 1.4,
      bank: 0,
      surface: 'road',
      wallL: 'cliff',
      wallR: 'cliff',
      zones: 0,
      level: 0,
      line: 0,
    }
  if (d < 904) {
    const culvert = d >= 836 && d <= 868
    return {
      leftW: 8,
      rightW: culvert ? 12 : 8,
      leftShoulder: 1.2,
      rightShoulder: culvert ? 4 : 1.2,
      bank: 0,
      surface: 'water',
      wallL: 'cliff',
      wallR: 'cliff',
      zones: GP_ZONE.water | (culvert ? GP_ZONE.shortcut : 0),
      level: -1,
      line: 0,
    }
  }
  if (d < 920)
    return {
      leftW: 8,
      rightW: 8,
      leftShoulder: 1.2,
      rightShoulder: 1.2,
      bank: 0,
      surface: d < 904 ? 'water' : 'road',
      wallL: 'cliff',
      wallR: 'rail',
      zones: d < 904 ? GP_ZONE.water : GP_ZONE.ramp,
      level: d < 900 ? -1 : 0,
      line: 0,
    }
  if (d < 1020) {
    const ramp = d >= 920 && d <= 938
    const flume = d >= 948 && d <= 1010
    return {
      leftW: 7,
      rightW: 7,
      leftShoulder: flume ? 4.4 : 1.4,
      rightShoulder: 1.4,
      bank: 0,
      surface: 'road',
      wallL: 'rail',
      wallR: 'rail',
      zones:
        (ramp ? GP_ZONE.ramp : 0) |
        (flume ? GP_ZONE.shortcut | GP_ZONE.water : 0),
      level: 0,
      line: 0,
    }
  }
  return {
    leftW: 10,
    rightW: 10,
    leftShoulder: 1.6,
    rightShoulder: 1.6,
    bank: d >= 1080 && d <= 1120 ? 4 * DEG : 0,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones:
      (d >= 1032 && d <= 1040) || (d >= 1068 && d <= 1076) ? GP_ZONE.pad : 0,
    level: 0,
    line: 0,
  }
}

function yAt(s: number) {
  const d = wrapLap(s)
  if (d <= 60) return 0.1 * (d / 60)
  if (d <= 120) return 0.1 + 0.1 * ((d - 60) / 60)
  if (d <= 220) return 0.2 + 0.2 * ((d - 120) / 100)
  if (d <= 310) return 0.4 + (-0.6 - 0.4) * ((d - 220) / 90)
  if (d <= 400) return -0.6 + (-1.4 + 0.6) * ((d - 310) / 90)
  if (d <= 418) return -1.4 + 1.2 * ((d - 400) / 18)
  if (d <= 440) return -0.2 + 1.8 * ((d - 418) / 22)
  if (d <= 500) return 1.6 + 0.4 * ((d - 440) / 60)
  if (d <= 560) return 2 + 8 * ((d - 500) / 60)
  if (d <= 644) return 10 + 14 * ((d - 560) / 84)
  if (d <= 668) return 24
  if (d <= 760) return 24 + (2.4 - 24) * ((d - 668) / 92)
  if (d <= 780) return 2.4 + (1.2 - 2.4) * ((d - 760) / 20)
  if (d <= 800) return 1.2 + (-0.4 - 1.2) * ((d - 780) / 20)
  if (d <= 820) return -0.4 + (-3.6 + 0.4) * ((d - 800) / 20)
  if (d <= 900) return -3.6
  if (d <= 928) return -3.6 + 4 * ((d - 900) / 28)
  if (d <= 938) return 0.4 + 1.4 * ((d - 928) / 10)
  if (d <= 1020) return 1.8 + (1.2 - 1.8) * ((d - 938) / 82)
  return 1.2 * (1 - (d - 1020) / 130)
}

function yawDeg(pose: Pose) {
  return ((((pose.yaw * 180) / Math.PI) % 360) + 360) % 360
}

function emit(pose: Pose) {
  const last = marks[marks.length - 1]
  if (last && Math.hypot(pose.x - last.x, pose.z - last.z) < 0.35) {
    last.s = pose.s
    return
  }
  marks.push({ x: pose.x, z: pose.z, s: pose.s })
}

function straight(pose: Pose, len: number) {
  if (len <= 1e-6) return
  const steps = Math.max(1, Math.ceil(len / PIN_STEP))
  const ds = len / steps
  for (let i = 0; i < steps; i++) {
    pose.x += Math.sin(pose.yaw) * ds
    pose.z += -Math.cos(pose.yaw) * ds
    pose.s += ds
    emit(pose)
  }
}

function arc(pose: Pose, radius: number, angle: number) {
  if (Math.abs(angle) < 1e-6) return
  const len = Math.abs(radius * angle)
  const steps = Math.max(2, Math.ceil(len / PIN_STEP))
  const da = angle / steps
  const ds = len / steps
  const side = angle >= 0 ? 1 : -1
  for (let i = 0; i < steps; i++) {
    const rx = Math.cos(pose.yaw) * side
    const rz = Math.sin(pose.yaw) * side
    const cx = pose.x + rx * radius
    const cz = pose.z + rz * radius
    const dx = pose.x - cx
    const dz = pose.z - cz
    const c = Math.cos(da)
    const sn = Math.sin(da)
    pose.x = cx + dx * c - dz * sn
    pose.z = cz + dx * sn + dz * c
    pose.yaw += da
    pose.s += ds
    emit(pose)
  }
}

function turnTo(pose: Pose, targetDeg: number, radius: number) {
  let d = targetDeg - yawDeg(pose)
  while (d > 180) d -= 360
  while (d < -180) d += 360
  if (Math.abs(d) > 0.05) arc(pose, radius, d * DEG)
}

function until(pose: Pose, station: number) {
  straight(pose, Math.max(0, station - pose.s))
}

function buildPath(
  scale: number,
  outYaw: number,
  glideYaw: number,
  retYaw: number,
) {
  marks.length = 0
  const pose: Pose = { x: 0, z: 0, yaw: 0, s: 0 }
  const S = (n: number) => n * scale
  emit(pose)
  straight(pose, S(120))
  straight(pose, S(10))
  arc(pose, 20, 180 * DEG)
  until(pose, S(220))
  until(pose, S(240))
  turnTo(pose, outYaw - 28, 30)
  until(pose, S(290))
  straight(pose, S(20))
  turnTo(pose, outYaw + 24, 30)
  until(pose, S(360))
  turnTo(pose, outYaw, 30)
  until(pose, S(400))
  until(pose, S(440))
  until(pose, S(500))
  turnTo(pose, outYaw + 18, 24)
  until(pose, S(545))
  turnTo(pose, outYaw - 16, 24)
  until(pose, S(575))
  turnTo(pose, glideYaw, 26)
  until(pose, S(640))
  until(pose, S(668))
  until(pose, S(760))
  until(pose, S(780))
  straight(pose, S(12))
  turnTo(pose, retYaw, 32)
  until(pose, S(920))
  turnTo(pose, retYaw + 6, 36)
  until(pose, S(1020))
  until(pose, S(1080))
  turnTo(pose, retYaw - 8, 50)
  until(pose, S(1120))
  turnTo(pose, 360, 36)
  until(pose, S(1150))
  return pose
}

function solveHeadings(scale: number) {
  let out = 166.2
  let glide = 255.8
  let ret = 28
  for (let k = 0; k < 48; k++) {
    const base = buildPath(scale, out, glide, ret)
    const e0 = Math.hypot(base.x, base.z)
    if (e0 < 0.05) break
    let best = e0
    let bo = out
    let bg = glide
    let br = ret
    for (const d of [0.4, 0.15, 0.05])
      for (const so of [-d, 0, d])
        for (const sg of [-d, 0, d])
          for (const sr of [-d, 0, d]) {
            if (so === 0 && sg === 0 && sr === 0) continue
            const q = buildPath(scale, out + so, glide + sg, ret + sr)
            const e = Math.hypot(q.x, q.z)
            if (e < best) {
              best = e
              bo = out + so
              bg = glide + sg
              br = ret + sr
            }
          }
    out = bo
    glide = bg
    ret = br
    if (best >= e0 - 1e-6 && best < 0.2) break
  }
  return { out, glide, ret, pose: buildPath(scale, out, glide, ret) }
}

function pinsFromMarks(): GpPin[] {
  const pts = marks.map((m) => ({
    x: m.x,
    y: 0,
    z: m.z,
    s: m.s,
  }))
  let len = 0
  const dist = [0]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    b.y = 0
    len += Math.hypot(b.x - a.x, b.z - a.z)
    dist.push(len)
  }
  const first = pts[0]
  const last = pts[pts.length - 1]
  len += Math.hypot(first.x - last.x, first.z - last.z)
  for (let i = 0; i < pts.length; i++) {
    const s = (dist[i] / len) * LAP
    pts[i].y = yAt(s)
    pts[i].s = s
  }
  let len3 = 0
  const dist3 = [0]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    len3 += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    dist3.push(len3)
  }
  len3 += Math.hypot(
    pts[0].x - pts[pts.length - 1].x,
    pts[0].y - pts[pts.length - 1].y,
    pts[0].z - pts[pts.length - 1].z,
  )
  const pins: GpPin[] = []
  for (let i = 0; i < pts.length; i++) {
    const s = (dist3[i] / len3) * LAP
    const a = attrAt(s)
    pins.push({
      x: pts[i].x,
      y: yAt(s),
      z: pts[i].z,
      leftW: a.leftW,
      rightW: a.rightW,
      leftShoulder: a.leftShoulder,
      rightShoulder: a.rightShoulder,
      bank: a.bank,
      surface: a.surface,
      wallL: a.wallL,
      wallR: a.wallR,
      zones: a.zones,
      level: a.level,
      line: a.line,
    })
  }
  if (
    pins.length > 2 &&
    Math.hypot(
      pins[0].x - pins[pins.length - 1].x,
      pins[0].z - pins[pins.length - 1].z,
    ) < 1.5
  )
    pins.pop()
  return pins
}

function measureLoop(pins: GpPin[]) {
  const track = compileTrack(blankCourse(pins))
  const n = track.samples.length
  let len = 0
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]
    const b = track.samples[(i + 1) % n]
    len += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
  }
  return len
}

function coins(): GpCoin[] {
  const out: GpCoin[] = []
  let id = 0
  const add = (s: number, lateral: number) => {
    out.push({ id: id++, s, lateral })
  }
  for (let i = 0; i < 6; i++) add(40 + i * 4.8, 0)
  for (let i = 0; i < 4; i++) add(150 + i * 13.3, 6)
  for (let i = 0; i < 7; i++) add(300 + i * 6.6, i % 2 === 0 ? -2 : 2)
  add(414, 0)
  add(422, 0)
  add(430, 0)
  for (let i = 0; i < 4; i++) add(455 + i * 10, 0)
  for (let i = 0; i < 6; i++) add(575 + i * 7, -4)
  add(684, 0)
  add(710, -2.2)
  add(736, 2)
  add(758, 0)
  add(748, 0)
  for (let i = 0; i < 6; i++) add(820 + i * 6, Math.sin(i * 0.9) * 1.6)
  for (let i = 0; i < 4; i++) add(940 + i * 6.6, 0)
  for (let i = 0; i < 5; i++) add(1110 + i * 6.5, 0)
  for (let i = 0; i < 6; i++) add(956 + i * 8, -8.2)
  return out
}

function boxes(): GpBoxRow[] {
  return [
    { id: 0, s: 100, lanes: [-6, -2, 2, 6] },
    { id: 1, s: 248, lanes: [-5, -1.6, 1.6, 5] },
    { id: 2, s: 528, lanes: [-6, -2, 2, 6] },
    { id: 3, s: 868, lanes: [-5, -1.6, 1.6, 5] },
    { id: 4, s: 990, lanes: [-4.5, -1.5, 1.5, 4.5] },
    { id: 5, s: 1048, lanes: [-6, -2, 2, 6] },
    { id: 6, s: 1104, lanes: [-6, -2, 2, 6] },
  ]
}

function checkpoints(): GpCheckpoint[] {
  return [
    { s: 0, kind: 'arm' },
    { s: 280, kind: 'split' },
    { s: 560, kind: 'split' },
    { s: 860, kind: 'split' },
    { s: 0, kind: 'lap' },
  ]
}

function hazards(): GpHazardDef[] {
  return [
    { id: 0, kind: 'train', s: 78, periodTicks: 2400, a: 3, b: 4, c: 8 },
    { id: 1, kind: 'ranger', s: 74, periodTicks: 2400, a: 12, b: -12.2, c: 0 },
    { id: 2, kind: 'log', s: 300, periodTicks: 660, a: 2, b: 9, c: 1.1 },
    { id: 3, kind: 'pinecone', s: 250, periodTicks: 420, a: 3, b: 0.6, c: 360 },
    { id: 4, kind: 'curtain', s: 268, periodTicks: 150, a: 2, b: 2.5, c: 1 },
    { id: 5, kind: 'elk', s: 548, periodTicks: 1080, a: 3, b: 4.5, c: 3.5 },
    { id: 6, kind: 'curtain', s: 590, periodTicks: 150, a: 2, b: 2.5, c: 1 },
    { id: 7, kind: 'eagle', s: 720, periodTicks: 840, a: 8, b: 1.4, c: 0.6 },
    { id: 8, kind: 'curtain', s: 792, periodTicks: 1, a: 10, b: 0.8, c: 0 },
    { id: 9, kind: 'salmon', s: 820, periodTicks: 180, a: 6, b: 820, c: 900 },
    { id: 10, kind: 'bigfoot', s: 968, periodTicks: 960, a: 2.4, b: 2, c: 3 },
    { id: 11, kind: 'flume', s: 1004, periodTicks: 540, a: 2, b: 1, c: 0 },
    { id: 12, kind: 'drone', s: 0, periodTicks: 1, a: 8, b: 0, c: 0 },
  ]
}

function blankCourse(pins: GpPin[]): GpCourse {
  return {
    key: 'falls',
    name: 'Snoqualmie Falls Grand Prix',
    lapLength: LAP,
    laps: 3,
    pins,
    ramps: [
      { s: 408, length: 14, vy: 7.4 },
      { s: 640, length: 28, vy: 9.2 },
      { s: 920, length: 18, vy: 6.8 },
    ],
    glide: [{ s: 652, vy: 9.2 }],
    updrafts: [
      { s: 690, lateral: -3, radius: 4.5, lift: 3.5 },
      { s: 718, lateral: 2.5, radius: 5, lift: 3.5 },
      { s: 742, lateral: 0, radius: 4, lift: 3.5 },
    ],
    rings: [
      { s: 684, lateral: 0, y: 21.7, radius: 2.1 },
      { s: 710, lateral: -2.2, y: 15.6, radius: 2.1 },
      { s: 736, lateral: 2, y: 9.5, radius: 2.1 },
      { s: 758, lateral: 0, y: 4.4, radius: 2.1 },
    ],
    pads: [
      { s: 632, lateral: 0, halfW: 2.2, halfL: 2.4 },
      { s: 1036, lateral: -3.5, halfW: 1.6, halfL: 2.2 },
      { s: 1036, lateral: 3.5, halfW: 1.6, halfL: 2.2 },
      { s: 1072, lateral: -3.5, halfW: 1.6, halfL: 2.2 },
      { s: 1072, lateral: 3.5, halfW: 1.6, halfL: 2.2 },
    ],
    water: [{ s0: 800, s1: 904, yMin: -5.2, yMax: 0.2 }],
    falls: [
      { s0: 418, s1: 432, drop: 6 },
      { s0: 620, s1: 640, drop: 6 },
      { s0: 668, s1: 760, drop: 6 },
    ],
    boxes: boxes(),
    coins: coins(),
    checkpoints: checkpoints(),
    respawns: [],
    hazards: hazards(),
    introShots: [],
  }
}

function respawnsFor(course: GpCourse): GpRespawn[] {
  const track = compileTrack(course)
  const out: GpRespawn[] = []
  for (let s = 0; s < LAP; s += 40) {
    const p = at(track, s, 0)
    out.push({ s, lateral: 0, yaw: p.yaw })
  }
  return out
}

function shotsFor(course: GpCourse): GpIntroShot[] {
  const track = compileTrack(course)
  const spec = [
    { s: 20, back: 18, side: -16, up: 8 },
    { s: 170, back: 14, side: 18, up: 10 },
    { s: 310, back: 12, side: -10, up: 5 },
    { s: 450, back: 16, side: 12, up: 6 },
    { s: 600, back: 20, side: 14, up: 9 },
    { s: 720, back: 10, side: -22, up: 4 },
    { s: 850, back: 8, side: 10, up: -2 },
    { s: 970, back: 16, side: 18, up: 8 },
    { s: 1140, back: 14, side: -12, up: 7 },
  ]
  return spec.map((q) => {
    const p = at(track, q.s, 0)
    const rx = Math.cos(p.yaw)
    const rz = Math.sin(p.yaw)
    return {
      s: q.s,
      camX: p.x - p.tx * q.back + rx * q.side,
      camY: p.y + q.up,
      camZ: p.z - p.tz * q.back + rz * q.side,
      lookX: p.x,
      lookY: p.y + 1.2,
      lookZ: p.z,
    }
  })
}

function buildCourse(): GpCourse {
  let scale = 0.985
  let pins: GpPin[] = []
  for (let i = 0; i < 8; i++) {
    const solved = solveHeadings(scale)
    if (Math.hypot(solved.pose.x, solved.pose.z) > 1.5)
      throw Error('Falls layout failed to close.')
    pins = pinsFromMarks()
    const len = measureLoop(pins)
    if (Math.abs(len - LAP) <= 0.03) break
    scale *= LAP / len
  }
  const course = blankCourse(pins)
  course.respawns = respawnsFor(course)
  course.introShots = shotsFor(course)
  return course
}

export const fallsCourse: GpCourse = buildCourse()
