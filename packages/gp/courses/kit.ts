import type { Shape } from '../rides/shapes'
import type { GpRide } from '../rides/types'
import { at, compileTrack, keyed } from '../track'
import {
  GP_ZONE,
  type GpCourse,
  type GpIntroShot,
  type GpPin,
  type GpRespawn,
  type GpSurface,
  type GpWall,
} from '../types'

const PIN_STEP = 5
const DEG = Math.PI / 180

/** Values by station, joined by straight lines. */
export type Keys = readonly [s: number, value: number][]

/**
 * One piece of road: `len` metres of straight, or a corner of `r` metres
 * through `deg` degrees. Right turns are positive.
 */
export type Leg = {
  len?: number
  r?: number
  deg?: number
  /** Exactly two straights flex, so that the lap closes on the start line. */
  flex?: true
  /**
   * Road that leaves the ground, from rides/shapes.ts. It is laid at its own
   * size, on top of the height that the plan gives there. Its ride adds itself.
   */
  shape?: Shape
}

/** What the road is like at one station. */
export type Attr = {
  leftShoulder: number
  rightShoulder: number
  surface: GpSurface
  wall: GpWall
  /** Overrides `wall` on one side. */
  wallL?: GpWall
  wallR?: GpWall
  zones: number
  /** 1 on bridges and upper floors, -1 under water, 0 on the ground. */
  level: number
  /** Where the best line runs, in metres from the middle. */
  line: number
}

export const PLAIN: Attr = {
  leftShoulder: 1.4,
  rightShoulder: 1.4,
  surface: 'road',
  wall: 'rail',
  zones: 0,
  level: 0,
  line: 0,
}

/** A camera for the course tour: metres behind, beside and above the road. */
export type TourShot = { s: number; back: number; side: number; up: number }

/** Everything about a course apart from its road. */
export type Fittings = Omit<
  GpCourse,
  'key' | 'name' | 'lapLength' | 'laps' | 'pins' | 'respawns' | 'introShots'
>

export type Plan = {
  key: string
  name: string
  /** Metres in a lap, measured along the climbing road. */
  lap: number
  laps?: number
  /** From the start line, facing north. */
  legs: readonly Leg[]
  /** Height of the road. */
  y: Keys
  /** Smoothing half-width in metres. Keep ramps and lips at 1 to 2. */
  soft: Keys
  /** Metres from the middle to the edge. */
  left: Keys
  right: Keys
  attr(s: number): Attr
  /** Steepest lean in degrees. Tight bends reach it. */
  lean?: number
  /** Places where the road stays level, besides ramps, water and flights. */
  flat?(s: number): boolean
  /** Replaces the automatic lean. In radians; positive drops the right side. */
  bank?(s: number, auto: number): number
  /**
   * Degrees by which the road rolls over, right side down, on top of its lean.
   * For wall rides: 80 in a bend to the right. Lay a `mag` ride over it.
   */
  twist?: Keys
  fittings: Fittings
  tour: readonly TourShot[]
  /** Metres between places to come back after a fall. */
  respawnStep?: number
  /** Stations where nobody may come back, such as over a drop. */
  noRespawn?(s: number): boolean
}

/** Height of the road at a station, smoothed. */
export function heightAt(plan: Pick<Plan, 'lap' | 'y' | 'soft'>, s: number) {
  const { lap } = plan
  const w = keyed(plan.soft, s)
  let sum = 0
  for (let k = -3; k <= 3; k++)
    sum += keyed(plan.y, (s + (k * w) / 3 + lap) % lap)
  return sum / 7
}

type Mark = {
  x: number
  z: number
  turn: number
  /** On a shape: height over the plan, way up, and metres since the last mark. */
  y?: number
  up?: [number, number, number]
  step?: number
  /** Which shape begins or ends here. */
  begin?: Shape
  end?: Shape
}

/** Lays the legs end to end and closes the loop by flexing two straights. */
function layOut(plan: Plan, scale: number): Mark[] {
  const LEGS = plan.legs
  let yaw = 0
  let x = 0
  let z = 0
  const flex: { len: number; yaw: number }[] = []
  for (const leg of LEGS) {
    if (leg.shape) {
      const end = leg.shape.pins[leg.shape.pins.length - 1]
      x += Math.sin(yaw) * end.z + Math.cos(yaw) * end.x
      z += Math.sin(yaw) * end.x - Math.cos(yaw) * end.z
      yaw += (leg.shape.turn ?? 0) * DEG
      continue
    }
    if (leg.len !== undefined) {
      if (leg.flex) flex.push({ len: leg.len * scale, yaw })
      x += Math.sin(yaw) * leg.len * scale
      z -= Math.cos(yaw) * leg.len * scale
      continue
    }
    const turn = leg.deg! * DEG
    const chord = 2 * leg.r! * scale * Math.sin(Math.abs(turn) / 2)
    x += Math.sin(yaw + turn / 2) * chord
    z -= Math.cos(yaw + turn / 2) * chord
    yaw += turn
  }
  if (flex.length !== 2) throw Error('Mark exactly two straights as flex.')
  const [a, b] = flex
  const ax = Math.sin(a.yaw)
  const az = -Math.cos(a.yaw)
  const bx = Math.sin(b.yaw)
  const bz = -Math.cos(b.yaw)
  const det = ax * bz - bx * az
  if (Math.abs(det) < 0.1)
    throw Error('The two flex straights must point in different directions.')
  a.len += (-x * bz + bx * z) / det
  b.len += (-ax * z + az * x) / det
  if (a.len < 1 || b.len < 1)
    throw Error(
      `${plan.name}: flex straights came out as ${a.len.toFixed(1)} and ${b.len.toFixed(1)} m.`,
    )

  const marks: Mark[] = [{ x: 0, z: 0, turn: 0 }]
  let next = 0
  x = z = yaw = 0
  for (const leg of LEGS) {
    if (leg.shape) {
      const sin = Math.sin(yaw)
      const cos = Math.cos(yaw)
      const [x0, z0] = [x, z]
      marks[marks.length - 1].begin = leg.shape
      let d = 0
      for (const p of leg.shape.pins.slice(1)) {
        x = x0 + sin * p.z + cos * p.x
        z = z0 + sin * p.x - cos * p.z
        const [a, b, c] = p.up
        const up: Mark['up'] = [cos * a + sin * c, b, sin * a - cos * c]
        marks.push({ x, z, turn: 0, y: p.y, up, step: p.d - d })
        d = p.d
      }
      marks[marks.length - 1].end = leg.shape
      yaw += (leg.shape.turn ?? 0) * DEG
      continue
    }
    const turn = (leg.deg ?? 0) * DEG
    const len = leg.flex
      ? flex[next++].len
      : (leg.len ?? leg.r! * Math.abs(turn)) * scale
    const steps = Math.max(1, Math.round(len / PIN_STEP))
    const da = turn / steps
    const chord = turn
      ? 2 * leg.r! * scale * Math.sin(Math.abs(da) / 2)
      : len / steps
    for (let i = 0; i < steps; i++) {
      x += Math.sin(yaw + da / 2) * chord
      z -= Math.cos(yaw + da / 2) * chord
      yaw += da
      marks.push({ x, z, turn: turn ? Math.sign(turn) / (leg.r! * scale) : 0 })
    }
  }
  if (Math.hypot(x, z) > 0.05) throw Error(plan.name + ' failed to close.')
  marks.pop()
  return marks
}

function pinsFrom(
  plan: Plan,
  marks: Mark[],
): { pins: GpPin[]; length: number; rides: GpRide[] } {
  const n = marks.length
  const LAP = plan.lap
  const most = (plan.lean ?? 9) * DEG
  const yAt = (s: number) => heightAt(plan, s)
  const s = new Float64Array(n)
  for (let i = 1; i < n; i++)
    s[i] =
      s[i - 1] +
      (marks[i].step ??
        Math.hypot(marks[i].x - marks[i - 1].x, marks[i].z - marks[i - 1].z))
  // Height depends on station and station on climbed distance: settle both.
  let length = 0
  for (let pass = 0; pass < 24; pass++) {
    let run = 0
    let y0 = yAt(0)
    const first = y0
    for (let i = 1; i < n; i++) {
      const y = yAt(Math.min(LAP, s[i]))
      run +=
        marks[i].step ??
        Math.hypot(
          marks[i].x - marks[i - 1].x,
          y - y0,
          marks[i].z - marks[i - 1].z,
        )
      s[i] = run
      y0 = y
    }
    length = run + Math.hypot(marks[n - 1].x, y0 - first, marks[n - 1].z)
  }
  const pins = marks.map((m, i) => {
    const d = Math.min(LAP, s[i])
    const a = plan.attr(d)
    // Bank with the corner: tight bends lean about 9 degrees.
    let lean = 0
    for (let k = -1; k <= 1; k++) lean += marks[(i + k + n) % n].turn / 3
    const flat =
      m.up || a.zones & (GP_ZONE.glide | GP_ZONE.water | GP_ZONE.ramp)
    const auto =
      flat || plan.flat?.(d)
        ? 0
        : Math.sign(lean) * Math.min(most, Math.abs(lean) * 4.6)
    const bank = plan.bank ? plan.bank(d, auto) : auto
    const twist = plan.twist ? keyed(plan.twist, d) * DEG : 0
    return {
      x: m.x,
      y: yAt(d) + (m.y ?? 0),
      z: m.z,
      leftW: keyed(plan.left, d),
      rightW: keyed(plan.right, d),
      leftShoulder: a.leftShoulder,
      rightShoulder: a.rightShoulder,
      bank,
      surface: a.surface,
      wallL: a.wallL ?? a.wall,
      wallR: a.wallR ?? a.wall,
      zones: a.zones,
      level: a.level,
      line: a.line,
      up: m.up ?? (twist ? rolled(marks, i, bank + twist) : undefined),
    }
  })
  const rides: GpRide[] = []
  marks.forEach((m, i) => {
    if (!m.begin) return
    const j = marks.findIndex((q, j) => j > i && q.end)
    // Rides begin and end on samples, which are two metres apart.
    const s0 = Math.ceil(s[i] / 2) * 2
    const s1 = Math.floor(s[j] / 2) * 2
    rides.push({ kind: 'mag', s0, s1, ...m.begin.ride })
  })
  return { pins, length, rides }
}

/** Up over a road that is rolled about itself, right side down. */
function rolled(marks: Mark[], i: number, roll: number): Mark['up'] {
  const n = marks.length
  const a = marks[(i - 1 + n) % n]
  const b = marks[(i + 1) % n]
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const right = [-(b.z - a.z) / d, (b.x - a.x) / d]
  return [right[0] * Math.sin(roll), Math.cos(roll), right[1] * Math.sin(roll)]
}

function respawnsFor(plan: Plan, course: GpCourse): GpRespawn[] {
  const track = compileTrack(course)
  const out: GpRespawn[] = []
  for (let s = 0; s < plan.lap; s += plan.respawnStep ?? 40)
    if (!plan.noRespawn?.(s))
      out.push({ s, lateral: 0, yaw: at(track, s, 0).yaw })
  return out
}

function tourFor(plan: Plan, course: GpCourse): GpIntroShot[] {
  const track = compileTrack(course)
  return plan.tour.map((q) => {
    const p = at(track, q.s, 0)
    const rx = Math.cos(p.yaw)
    const rz = Math.sin(p.yaw)
    return {
      s: q.s,
      camX: p.x - Math.sin(p.yaw) * q.back + rx * q.side,
      camY: p.y + q.up,
      camZ: p.z + Math.cos(p.yaw) * q.back + rz * q.side,
      lookX: p.x,
      lookY: p.y + 1.2,
      lookZ: p.z,
    }
  })
}

/** Turns a plan into a course, scaled so that a lap is as long as it says. */
export function buildPlan(plan: Plan): GpCourse {
  let scale = 1
  let pins: GpPin[] = []
  let own: GpRide[] = []
  for (let i = 0; i < 24; i++) {
    const laid = pinsFrom(plan, layOut(plan, scale))
    pins = laid.pins
    own = laid.rides
    if (Math.abs(laid.length - plan.lap) < 0.02) break
    scale *= plan.lap / laid.length
  }
  const course: GpCourse = {
    key: plan.key,
    name: plan.name,
    lapLength: plan.lap,
    laps: plan.laps ?? 3,
    pins,
    ...plan.fittings,
    respawns: [],
    introShots: [],
  }
  const rides = [...own, ...(plan.fittings.rides ?? [])]
  if (rides.length) course.rides = rides.sort((a, b) => a.s0 - b.s0)
  course.respawns = respawnsFor(plan, course)
  course.introShots = tourFor(plan, course)
  return course
}

/** Numbers coins as they are laid, in rows. */
export function coinRows() {
  const coins: GpCourse['coins'] = []
  const add = (s: number, lateral: number, y?: number) =>
    coins.push({ id: coins.length, s, lateral, y })
  return {
    coins,
    add,
    /** `n` coins from `s`, `step` metres apart. */
    row(
      n: number,
      s: number,
      step: number,
      lat: (i: number) => number,
      y?: (i: number) => number,
    ) {
      for (let i = 0; i < n; i++) add(s + i * step, lat(i), y?.(i))
    },
  }
}

export const ring = (s: number, lateral: number, y: number, radius = 2.7) => ({
  s,
  lateral,
  y,
  radius,
})

export const pad = (s: number, lateral: number, halfW = 1.7) => ({
  s,
  lateral,
  halfW,
  halfL: 2.3,
})
