import type { GpSurface } from '../gp/types'

/**
 * Balloon battles. An arena is plain data: rooms with a rim, blocks to drive
 * round, over and on top of, and a few things that do something. Engine, bots,
 * radar and scenery all read the same data, so what blocks a kart is what is
 * seen.
 *
 * Units are metres, seconds and radians. `yaw` 0 looks towards -z, and turns
 * clockwise from above: ahead is (sin yaw, -cos yaw), right is (cos yaw,
 * sin yaw). `y` is up and the ground of a room is at `room.y`.
 */

export const ARENA_KEYS = ['park', 'fort', 'mantel'] as const
export type ArenaKey = (typeof ARENA_KEYS)[number]

/** A disc if it has `r`, or else a box `2 hx` wide and `2 hz` long. */
export type Shape = {
  x: number
  z: number
  hx: number
  hz: number
  yaw: number
  r: number
}

/** Height of the ground: a round hill, or a dip where `h` is negative. */
export type Mound = {
  x: number
  z: number
  /** Where it meets the ground, across and along. */
  rx: number
  rz: number
  yaw?: number
  h: number
  /** Part of the way out that is level on top, 0 to 0.9. */
  flat?: number
}

/** A floor with a rim that nobody can leave, except through a portal. */
export type Room = {
  id: string
  name: string
  x: number
  z: number
  y: number
  /** A disc if it has `r`, or else a rectangle with rounded corners. */
  hx: number
  hz: number
  corner: number
  r: number
  mounds: Mound[]
  surface: GpSurface
  /** Nobody flies higher than this above the ground. */
  ceil: number
  look: string
}

/**
 * Something solid. Whoever is less than a step below its top drives up on it,
 * others are held off its sides. Between `y0` and the ground there is room to
 * pass below if a kart fits.
 */
export type Block = Shape & {
  id: string
  y0: number
  /** The top. On a ramp, the height of the end at the back. */
  y1: number
  /** Height of the end ahead (along yaw), which makes it a ramp. */
  y2?: number
  /** Part of the way to drive. Other tops shed whoever lands on them. */
  drive: boolean
  surface?: GpSurface
  /** Which model the arena's view draws. */
  look: string
  /** Any number for the view: a variant, a seed, an index into names. */
  style?: number
  /** Throws a kart back with this many metres a second. */
  bumper?: number
  /** Throws whoever lands on top up again. */
  springy?: number
  /** Turns of the top in radians a second, clockwise from above. */
  spin?: number
  /** Leaving its upper end at speed launches a kart this fast upward. */
  kick?: number
  /** Can be seen through. */
  clear?: boolean
  /** Moves by (dx, dz) in the patterns listed in `on`. */
  slide?: { dx: number; dz: number; on: number[] }
}

/** A door that swings when a kart goes through, or a curtain. Nobody sees through. */
export type Flap = {
  id: string
  x: number
  z: number
  y: number
  yaw: number
  w: number
  h: number
  look: 'flap' | 'veil'
}

/** Ground that does something, below `y + 1`. */
export type Patch = Shape & {
  y: number
  look: string
  surface?: GpSurface
  /** Carries karts along, in metres a second. */
  flow?: [vx: number, vz: number]
}

export type Pad = {
  x: number
  z: number
  y: number
  yaw: number
  hw: number
  hl: number
}

/** Throws karts up, and towards `to` if it is given. */
export type Spring = {
  x: number
  z: number
  y: number
  r: number
  vy: number
  to?: [x: number, z: number]
  look: string
}

/** The opening faces along `yaw`, into its room. Portals come in pairs. */
export type Portal = {
  id: string
  /** Index of the portal at the other end. */
  to: number
  room: number
  x: number
  z: number
  y: number
  yaw: number
  w: number
  h: number
  color: string
}

/** Where the great paw can strike, and the hole that it comes through. */
export type Swat = {
  x: number
  z: number
  r: number
  holeX: number
  holeZ: number
}

export type Spot = { x: number; z: number; y: number }
export type Spawn = Spot & { yaw: number }

/** How the end of a long battle drives everyone together. */
export type Sudden =
  /** The rim closes in on (x, z) until `to` metres are left around it. */
  | { kind: 'close'; x: number; z: number; from: number; to: number }
  /** Rooms go dark one after the other, the last one stays. */
  | { kind: 'dark' }

export type ArenaDef = {
  key: ArenaKey
  name: string
  /** One line for the setup screen. */
  tag: string
  /** Part of a Grand Prix's speed that fits in here. */
  pace: number
  rooms: Room[]
  blocks: Block[]
  flaps: Flap[]
  patches: Patch[]
  pads: Pad[]
  springs: Spring[]
  portals: Portal[]
  boxes: Spot[]
  spawns: Spawn[]
  swats: Swat[]
  /** The sleeping cat, if she is here. */
  cat?: { x: number; z: number; r: number }
  /** How many patterns the sliding walls have. */
  patterns: number
  /** Are globes shaken now and then? */
  shakes: boolean
  sudden: Sudden
}

/** What cost somebody a balloon, as `b` of a 'balloon' event. */
export const CAUSES = [
  'bouncer',
  'seeker',
  'peel',
  'horn',
  'star',
  'ram',
  'stomp',
  'paw',
  'dark',
  'left',
] as const
export type Cause = (typeof CAUSES)[number]

export type BattleDriver = {
  seat: number
  balloons: number
  pops: number
  steals: number
  /** Tick on which the last balloon went, or -1. */
  out: number
  /** Left the game. */
  gone: boolean
  room: number
  /** Trips through portals. */
  trips: number
  /** Ticks until a portal lets this kart in again. */
  portalCool: number
  /** Who was hit last by this one, or hit it last. */
  lastFoe: number
  /** Who has popped a balloon of this one and not been paid back yet, or -1. */
  grudge: number
  /** Without balloons: ticks until the next peel can be dropped. */
  prank: number
  safeX: number
  safeY: number
  safeZ: number
  safeYaw: number
  /** Ticks in the dark, until it costs a balloon. */
  dread: number
  /** Ticks without getting anywhere, and from where that is measured. */
  stuck: number
  fromX: number
  fromZ: number
  /** Tick of the last knock against something, to sound it only once. */
  thud: number
  /** Block that it stands on, or -1. */
  on: number
  /** Whom it has in its sights, or -1, and for how many ticks. */
  aim: number
  aimT: number
  /** Does it hold something to throw at whom it aims at? */
  locked: boolean
  /** Shells that are left of what it holds, or 0. */
  shots: number
  /** Which way a wall turns it that it ran into, and for how many ticks. */
  glance: number
  glanceT: number
}

/**
 * The state of a battle beyond the karts, items and events in `race.gp`.
 *
 * Events in `race.gp.events`, besides those of a Grand Prix:
 * - balloon: `seat` lost one. a: who popped it or -1, b: index in CAUSES
 * - out: `seat` lost its last. a: who did it or -1, b: how many are left
 * - steal: `seat` took a balloon. a: from whom, b: 1 with its last one
 * - lastOne: `seat` has one left. a: who popped the other or -1
 * - revenge: `seat` paid somebody back. a: whom
 * - spare: a: 0 a spare balloon hangs over box b, 1 `seat` got it, 2 it is gone
 * - phew: `seat` keeps the last balloon, because it is still early. a: who hit
 * - prank: `seat`, who is out, dropped a peel. a: in front of whom
 * - portal: `seat` went through. a: index of the portal in, b: portal out
 * - flap: `seat` went through a cat flap. a: index of the flap
 * - slide: walls. seat -1. a: 0 warning, 1 they move, 2 they stop
 * - paw: a: 0 warning, 1 strikes, 2 hit `seat`. b: index in `swats`
 * - jojo: seat -1 or who woke her. a: 0 sleeps, 1 stirs, 2 awake
 * - shake: seat -1. a: 0 rattle, 1 floats, 2 comes down. b: room
 * - sudden: seat -1, the last part begins
 * - dark: seat -1. a: 0 warning, 1 dark. b: room
 * - dread: `seat` is outside the ring or in the dark. a: for how many seconds
 * - ricochet: a bouncer hit a wall. seat: its owner. a: its id, b: bounces
 * - lock: `seat` got somebody into its sights. a: whom
 * - spring: `seat` was thrown up. a: index of the spring, or -1 for the cat
 */
export type BattleState = {
  arena: ArenaKey
  /** One for each seat 0 to 3. Seats that nobody took are `gone`. */
  drivers: BattleDriver[]
  /** Ticks since GO, -1 before it. */
  clock: number
  /** Which pattern the sliding walls have or are taking up. */
  pattern: number
  /** Ticks since the walls began to move, or -1 while they stand. */
  slide: number
  /** How far each block with `slide` is out, 0 to 1. By index in blocks. */
  out: Record<number, number>
  /** Tick on which each flap was last pushed, and which way (-1 or 1). */
  flapTick: number[]
  flapDir: number[]
  /** The cat: how close she is to waking (1 is awake) and what her paw does. */
  cat: {
    mood: 'sleep' | 'stir' | 'awake'
    stir: number
    /** Index in `swats`, or -1. */
    swat: number
    /** Ticks since the warning began. */
    t: number
    /** Next time that she wakes by herself, on the clock. */
    next: number
  }
  /** The globe that is shaken, or -1, and ticks since the rattle began. */
  shake: { room: number; t: number; next: number }
  /**
   * The spare balloon that everybody wants: over which item box it hangs, or
   * -1, and on what time of the clock the next one comes.
   */
  spare: { at: number; next: number }
  /** Tick on the clock when the last part began, or -1. */
  sudden: number
  /** For each room: 0 is light, above it is ticks since it began to go. */
  dark: number[]
  /** The rim that is left when it closes in, or 0. */
  ring: number
  winners: number[]
  /** Pops, for replays and awards. */
  hits: { tick: number; seat: number; by: number; cause: Cause }[]
  /** Settings. */
  level: 'easy' | 'normal' | 'hard'
}

export const START_BALLOONS = 5
/** Seconds between the peels of somebody who is out. */
export const PRANK_EVERY = 9
/** The most that anybody can hold, with stolen ones. */
export const MOST_BALLOONS = 6
