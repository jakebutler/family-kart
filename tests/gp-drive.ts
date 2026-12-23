import type { Input } from '../packages/contracts'
import { buildPlan, PLAIN } from '../packages/gp/courses/kit'
import { hazards, type GpHazardPlan } from '../packages/gp/mobs'
import { initGp, stepGp } from '../packages/gp/race'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type {
  GpCourse,
  GpEvent,
  GpInit,
  GpKart,
  GpTrack,
} from '../packages/gp/types'
import { createRace } from '../packages/sim'

/** A flat, empty loop with a straight from 0 to 300 m, for one hazard. */
export function flatCourse(
  plans: readonly GpHazardPlan[],
  more: Partial<GpCourse> = {},
): GpCourse {
  return buildPlan({
    key: 'flat',
    name: 'Flat',
    lap: 1000,
    legs: [
      { len: 320, flex: true },
      { r: 40, deg: 90 },
      { len: 60, flex: true },
      { r: 40, deg: 90 },
      { len: 320 },
      { r: 40, deg: 90 },
      { len: 60 },
      { r: 40, deg: 90 },
    ],
    y: [
      [0, 0],
      [1000, 0],
    ],
    soft: [[0, 4]],
    left: [[0, 8]],
    right: [[0, 8]],
    attr: () => ({ ...PLAIN }),
    fittings: {
      ramps: [],
      glide: [],
      updrafts: [],
      rings: [],
      pads: [],
      water: [],
      falls: [],
      boxes: [],
      coins: [],
      checkpoints: [
        { s: 0, kind: 'arm' },
        { s: 250, kind: 'split' },
        { s: 500, kind: 'split' },
        { s: 750, kind: 'split' },
        { s: 0, kind: 'lap' },
      ],
      hazards: hazards(plans),
      decks: [],
      blocks: [],
      currents: [],
      air: [],
      sections: [{ key: 'all', name: 'All', s0: 0, s1: 1000 }],
      ...more,
    },
    tour: [],
  })
}

export const REST: Input = { steer: 0, brake: false, gas: false, use: false }

/** A race after its start, with every kart parked out of the way. */
export function startAt(
  track: GpTrack,
  tick = 600,
  init: Partial<GpInit> = {},
) {
  const race = createRace([0, 1, 2, 3], 7)
  initGp(race, track, {
    klass: 'rally',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    ...init,
  })
  const gp = race.gp!
  for (let i = 0; i < 400 && gp.flow !== 'race'; i++) stepGp(race, new Map())
  race.tick = tick
  gp.karts.forEach((k, i) => put(track, k, track.lapLength - 60 - i * 6, 0, 0))
  return race
}

/** Sets a kart on the road, `up` metres above it. */
export function put(
  track: GpTrack,
  k: GpKart,
  s: number,
  lat: number,
  speed: number,
  up = 0,
) {
  const p = at(track, s, lat)
  k.x = p.x
  k.y = p.y + up
  k.z = p.z
  k.yaw = p.yaw
  k.vx = Math.sin(p.yaw) * speed
  k.vy = 0
  k.vz = -Math.cos(p.yaw) * speed
  k.mode = up > 0 ? 'air' : 'ground'
  k.wrapS = k.prevS = s
  k.projI = p.i
  k.hitLevel = p.level
  k.lap = Math.max(1, k.lap)
  k.armed = 1
  k.groundedTicks = 12
  k.airTicks = 0
}

/** Drives seat 0 and returns everything that happened to it. */
export function drive(
  race: ReturnType<typeof createRace>,
  ticks: number,
  input: Partial<Input> = {},
  each?: (k: GpKart, tick: number) => void,
) {
  const inputs = new Map<number, Input>([
    [0, { ...REST, ...input }],
    [1, REST],
    [2, REST],
    [3, REST],
  ])
  const events: GpEvent[] = []
  for (let i = 0; i < ticks; i++) {
    stepGp(race, inputs)
    // The engine uses the same event objects again on the next tick.
    for (const e of race.gp!.events) if (e.seat === 0) events.push({ ...e })
    each?.(race.gp!.karts[0], race.tick)
  }
  return events
}

export const flat = (
  plans: readonly GpHazardPlan[],
  more: Partial<GpCourse> = {},
) => compileTrack(flatCourse(plans, more))
