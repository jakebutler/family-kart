import { z } from 'zod'
import type { HintKind } from '../gp/hints'
import type { GpItemId } from '../gp/types'
export const symbols = ['●', '▲', '■', '★']
export const colors = ['#ff4e44', '#2986ff', '#ffba17', '#15c99a']
export { names } from './crew'
export const phases = [
  'lobby',
  'countdown',
  'race',
  'pause',
  'results',
] as const
export type Phase = (typeof phases)[number]
export type Input = {
  steer: number
  brake: boolean
  use?: boolean
  gas?: boolean
  pitch?: number
  itemHold?: boolean
  tilt?: boolean
  climb?: boolean
  autoGas?: boolean
  /** Steering help for this driver. */
  help?: boolean
}
export const neutral = (): Input => ({ steer: 0, brake: false })
const id = z.string().regex(/^[a-f0-9]{32}$/)
const num = z.number().int().nonnegative()
export const message = z.discriminatedUnion('t', [
  z.object({
    t: z.literal('hello'),
    v: z.literal(1),
    token: id,
    look: num.max(999).optional(),
  }),
  /** Somebody chose a driver and an outfit. See crew.ts for the number. */
  z.object({ t: z.literal('look'), gen: id, look: num.max(999) }),
  /** This phone is about to build a course, and may be silent for a while. */
  z.object({ t: z.literal('busy'), gen: id }),
  z.object({
    t: z.literal('controls'),
    gen: id,
    epoch: num,
    seq: num,
    use: num.optional(),
    steer: z.number().min(-1).max(1),
    brake: z.boolean(),
    ready: z.boolean(),
    gas: z.boolean().optional(),
    pitch: z.number().min(-1).max(1).optional(),
    itemHold: z.boolean().optional(),
    tilt: z.boolean().optional(),
    climb: z.boolean().optional(),
    autoGas: z.boolean().optional(),
    help: z.boolean().optional(),
  }),
  /** The phone's answer to the TV's call for a direct line. */
  z.object({
    t: z.literal('direct'),
    gen: id,
    id: num,
    sdp: z.string().max(6000),
  }),
  z.object({ t: z.literal('bye'), gen: id }),
])
export type Status = {
  t: 'status'
  mode?: 'solo' | 'race' | 'cup' | 'battle' | 'trial'
  driver?: string
  /** The look in each seat, and the seats that belong to people. */
  looks?: number[]
  people?: number[]
  /** Christmas decorations are on. */
  holiday?: boolean
  course?: string
  /** The TV shows the course before the race. Any button goes on. */
  fly?: boolean
  /** What the button on the phone says that moves the results along. */
  next?: string
  driving?: {
    charge: number
    burst: number
    position: number
    percent: number
    ms: number
  }
  countdown?: number
  /** A balloon battle, with its items in `gp`. */
  battle?: {
    balloons: number
    place: number
    /** Drivers who are still in it. */
    left: number
    /** Until the last part begins, or until it ends. */
    seconds: number
    sudden: boolean
    /** Outside the ring, or in the dark. */
    lost?: boolean
    /** Whom somebody without balloons watches on the TV. */
    watching?: string
    /** Seconds until this one can drop a peel in front of the others. */
    prank?: number
    /** Somebody is in the sights, and there is something to throw. */
    fire?: boolean
    /** Shells that are left. */
    shots?: number
  }
  heat?: number
  /** How this driver stands in a Grand Prix Cup. */
  cup?: {
    name: string
    race: number
    races: number
    /** Missing until the first race is over. */
    place?: number
    points: number
    gained: number
    /** Places won or lost in the last race. */
    moved: number
    done: boolean
  }
  result?: string
  remote?: boolean
  /** The TV shows one picture for everybody, not a pane for each driver. */
  shared?: boolean
  party?: boolean
  held?: 'Dash' | 'Swap' | 'Catch-up' | null
  engine?: 'road' | 'gp'
  courseKey?: string
  gp?: {
    lap: number
    laps: number
    coins: number
    item: GpItemId | null
    roulette: number
    wrongWay: boolean
    gliding?: boolean
    swimming?: boolean
    leaderLap?: number
    weather?: 0 | 1 | 2
    coach?: number
    assist?: number
    layout?: 0 | 1 | 2 | 3
  }
  /** A new way to move, the first time that it comes up. */
  hint?: { kind: HintKind; words: string }
  /** The item has to wait, as in the air of a cannon. */
  locked?: boolean
  phase: Phase
  seat: number
  ready: boolean
  gen: string
  epoch: number
  finished: boolean
  text: string
}
export function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
}
export function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}
