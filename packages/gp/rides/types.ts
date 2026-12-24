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
}

/** Something on a line that asks for a hop. */
export type GpSnag = {
  s: number
  line: number
  /** Metres that it takes up along the line. 1.2 as it comes. */
  len?: number
  look?: string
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
  /** Grinding speed against that on the road. 1.06 as it comes. */
  pace?: number
  look?: string
}

/** Less weight, or more. 1 is normal. It may lie over any other ride. */
export type GpGravity = {
  kind: 'gravity'
  s0: number
  s1: number
  /** Share of the usual gravity. */
  g: number
}

export type GpRide = GpMag | GpRail | GpGravity

export type GpRideKind = GpRide['kind']

/** Only ever add to the end: events and phones count by these. */
export const RIDE_KINDS = ['mag', 'rail', 'gravity'] as const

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
