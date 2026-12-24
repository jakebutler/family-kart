// The rules of a Grand Prix time trial, shared by the host and by the worker
// that drives the staff ghost.
import type { GpClass, GpTrack } from '../gp/types'
import { createRace, type Race } from './index'
import { type GhostRun, RunRecorder } from './ghost'
import type { Skill } from './skill'

type Gp = typeof import('../gp')

/** The same road without item boxes. Coins and hazards stay. */
export const trialTrack = (track: GpTrack): GpTrack => ({ ...track, boxes: [] })

/** One mushroom for every lap, and nothing else. */
export function dealTrial(race: Race) {
  const { gp } = race
  if (!gp) return
  if (gp.flow === 'countdown') for (const k of gp.karts) k.item = 'mushroom'
  for (const e of gp.events) {
    if (e.kind !== 'lap') continue
    const k = gp.karts.find((k) => k.seat === e.seat)
    if (k) k.item = 'mushroom'
  }
}

/**
 * How close to the staff driver earns gold, silver and bronze. On the family
 * level a first try with a late thumb and no items still wins bronze.
 */
const MARGIN: Record<Skill, [number, number, number]> = {
  easy: [1.04, 1.15, 1.4],
  normal: [1.02, 1.08, 1.22],
  hard: [1, 1.04, 1.12],
}
export const MEDALS = ['gold', 'silver', 'bronze'] as const
export type Medal = (typeof MEDALS)[number]
export const medalTimes = (staff: number, skill: Skill) =>
  MARGIN[skill].map((m) => Math.round(staff * m))
export function medalFor(ms: number, staff: number, skill: Skill) {
  const i = medalTimes(staff, skill).findIndex((limit) => ms <= limit)
  return i < 0 ? null : MEDALS[i]
}

export const CORNERING = { easy: 0, normal: 1, hard: 2 } as const

/**
 * Every level is a class of its own. Family is slower, warns longer, forgives
 * more and steers along; Expert is the fastest.
 */
export const CLASS = {
  easy: 'picnic',
  normal: 'rally',
  hard: 'gp',
} as const satisfies Record<Skill, GpClass>

/** Lets the computer drive three laps on its own, as fast as it can think. */
export function staffRun(
  gp: Gp,
  key: string,
  skill: Skill,
  klass: GpClass = CLASS[skill],
): GhostRun | null {
  const track = trialTrack(gp.compileTrack(gp.COURSES[key]))
  // The same help as whoever races this ghost.
  const help = klass === 'picnic'
  let best: GhostRun | null = null
  // A log or a rock can spoil a run. The best of three stands.
  for (const seat of [0, 1, 3]) {
    const race = createRace([seat], 1)
    race.difficulty = skill
    gp.initGp(race, track, {
      klass,
      laps: 3,
      hazards: true,
      tune: gp.defaultTune(),
      liveTune: false,
      assists: [help, help, help, help],
      autoGas: [false, false, false, false],
      cornering: CORNERING[skill],
    })
    const recorder = new RunRecorder(seat)
    const inputs = new Map()
    for (let i = 0; i < 60 * 420 && !race.done; i++) {
      dealTrial(race)
      inputs.set(seat, gp.gpBot(race, seat, skill))
      gp.stepGp(race, inputs)
      recorder.update(race)
    }
    const run = recorder.run(track.hash)
    if (run && (!best || run.ms < best.ms)) best = run
  }
  return best
}
