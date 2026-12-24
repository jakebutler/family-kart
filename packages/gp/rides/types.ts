import type { GpGravity } from './gravity'
import type { GpTrough } from './trough'

export type { GpGravity, GpTrough }

/**
 * New ways to move. A course lists the stretches where they apply in `rides`.
 * A course without any replays exactly as it always did.
 *
 * Stations are metres along the lap. Laterals are positive to the right.
 */

/**
 * Road that holds karts whatever way it points: a loop, a corkscrew, a pipe
 * that one can drive all the way round, the outside of a ring. The pins of the
 * stretch say which way is up; the helpers in shapes.ts lay them.
 *
 * Its physics run on a flat copy of the road, so steering, engine, grip,
 * jumps, items and hazards are those of any other road.
 */
export type GpMag = {
  kind: 'mag'
  s0: number
  s1: number
  /**
   * Radius of a round cross-section. Karts drive on the inside, all the way
   * round: there is no edge.
   */
  pipe?: number
  /** Degrees of the pipe that are missing at the top: 180 leaves half a pipe. */
  open?: number
  /** Metres in which a flat road curls up into the pipe. 24 as it comes. */
  ease?: number
  /** Karts drive on the outside of the pipe instead. */
  out?: boolean
  /** How much the bends of the road steer for the driver: 0 none, 1 wholly. */
  guide?: number
  /** Share of its weight that a kart feels going up and down. 0.24 as it comes. */
  weight?: number
  /** Nobody drives slower than this, in m/s. 12 as it comes. */
  least?: number
  /** What it is, for the camera, sounds and scenery. */
  look?: string
}

/** One cable. It may dip, climb, cross others, end and start again. */
export type GpLine = {
  /** Station, metres to the right, and metres above the road. Rising `s`. */
  at: readonly (readonly [s: number, lateral: number, up: number])[]
  /** Pieces that are missing, from station to station. A hop carries over. */
  gaps?: readonly (readonly [s0: number, s1: number])[]
  /** Only there on these laps of the leader, the first and the last of them. */
  lap0?: number
  lap1?: number
}

/** Something on a line that asks for a hop. */
export type GpSnag = {
  s: number
  line: number
  /** Metres that it takes up along the line. 1.2 as it comes. */
  len?: number
  look?: string
  /** Only there on these laps of the leader. */
  lap0?: number
  lap1?: number
}

/** Karts grind along parallel cables. Steering hops to the next one. */
export type GpRail = {
  kind: 'rail'
  s0: number
  s1: number
  lines: GpLine[]
  snags?: GpSnag[]
  /**
   * Where karts are caught. `all` catches whoever comes along; `air` only those
   * who jump on, and the road beside it stays a road. `all` as it comes.
   */
  board?: 'all' | 'air'
  /** Speed upwards at the end, in m/s. 7 as it comes, 0 to roll off. */
  leap?: number
  /**
   * The first metres are a leap through the air onto the cables. Karts follow
   * their line's `at` there too, spin as off a ramp, and land with a boost.
   */
  fly?: number
  /** Grinding speed against that on the road. 1.06 as it comes. */
  pace?: number
  look?: string
}

/**
 * A kart packed inside a big see-through ball. It rolls: slopes pull it,
 * steering leans it, and it bounces off walls, posts and other balls.
 */
export type GpBall = {
  kind: 'ball'
  s0: number
  s1: number
  /** Share of its usual rolling speed, 1 as it comes. */
  pace?: number
  /** Seconds of boost when it is squeezed out. 1.3 as it comes. */
  boost?: number
  /** What it looks like: `orange`, `glass`. */
  look?: string
}

/**
 * Throws karts through the air from `s0` to `s1` in a fixed time. Nobody can
 * miss, but everybody chooses a lane to land on.
 */
export type GpCannon = {
  kind: 'cannon'
  s0: number
  s1: number
  /** Time in the air. */
  seconds: number
  /** Metres that the middle of its arc stands above a straight line. */
  up: number
  /** Seconds that a kart waits in it before it goes off. */
  hold?: number
  /**
   * How the flight climbs from one end to the other, before the arc is added:
   * along a straight `line`, level at both ends (`ease`), as high as the
   * `road` below, or through points of its own, as shares of the way and of the
   * height. `line` as it comes.
   */
  climb?: 'line' | 'ease' | 'road' | readonly (readonly [number, number])[]
  /**
   * `hit` leaves fast and slows down, `rocket` starts slowly, `fall` gathers
   * speed and brakes hard over the last quarter.
   */
  pace?: 'hit' | 'rocket' | 'fall'
  /** Tumbles over and over, flies nose first, or sits as on a road. */
  style?: 'tumble' | 'nose' | 'sit'
  /** Degrees that the nose stands up: 25 shows the belly to the wind. */
  tilt?: number
  /** Metres that the lens rises after a third of the way, to look down. */
  lens?: number
  /** Metres that the flight shakes a kart. 0.05 is a rattle. */
  shake?: number
  /** Metres either side of the middle that karts may choose. The road's width. */
  spread?: number
  /**
   * Rings to fly through: share of the way, metres to the right, radius (3.4)
   * and worth (1). Each is a surge on and a longer boost after the landing, so
   * put a small one that is worth 3 far out beside a wide one in the middle.
   */
  rings?: readonly (readonly [
    u: number,
    lateral: number,
    r?: number,
    worth?: number,
  ])[]
  /** Things that hang or sway in the way. */
  debris?: readonly GpDebris[]
  /** Seconds of boost after the landing, without rings. 0.9 as it comes. */
  boost?: number
  look?: string
}

/**
 * Something to fly round. Who hits it spins, falls back and loses a ring; who
 * just misses it is paid as for a ring.
 */
export type GpDebris = {
  /** Share of the way, metres to the right, radius. */
  u: number
  lat: number
  r: number
  /** Metres that it sways to each side, once in `every` seconds (3). */
  sway?: number
  every?: number
  delay?: number
  lap0?: number
  lap1?: number
  look: string
  /** What a driver reads after a near miss, and after a hit. */
  cheer?: string
  ouch?: string
}

export type GpRide = GpMag | GpRail | GpGravity | GpTrough | GpBall | GpCannon

export type GpRideKind = GpRide['kind']

/** Only ever add to the end: events and phones count by these. */
export const RIDE_KINDS = [
  'mag',
  'rail',
  'gravity',
  'trough',
  'ball',
  'cannon',
] as const

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never
true as Same<GpRideKind, (typeof RIDE_KINDS)[number]>

/** A ride of one kind. */
export type RideOf<K extends GpRideKind> = Extract<GpRide, { kind: K }>

/**
 * Where a kart or a shell is on the flat copy of a mag road. Between steps the
 * engine keeps true places in the world in the usual fields and these here.
 */
export type GpFlat = {
  /** Which flat copy: 1 for the first mag stretch of the course. */
  c: number
  /** True between steps, while the usual fields hold the world. */
  out: boolean
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  pitch: number
  roll: number
}
