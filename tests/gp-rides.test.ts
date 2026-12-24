import { describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import {
  compileTrack,
  defaultTune,
  gpBot,
  initGp,
  stepGp,
  type GpCourse,
  type GpEvent,
  type GpKart,
} from '../packages/gp'
import { LABS } from '../packages/gp/courses/labs'
import { place } from '../packages/gp/rides/mag'
import type { GpRail } from '../packages/gp/rides/types'
import { createRace } from '../packages/sim'

type Drive = (k: GpKart, tick: number) => Partial<Input> | null

/** One kart, put down at a station, driven by a function or by the computer. */
function ride(
  course: GpCourse,
  from: number,
  drive: Drive,
  o: {
    ticks?: number
    lap?: number
    speed?: number
    lateral?: number
    help?: boolean
    klass?: 'picnic' | 'rally'
    look?: (k: GpKart, events: GpEvent[], tick: number) => boolean | void
  } = {},
) {
  const track = compileTrack(course)
  const race = createRace([0], 5)
  race.cpu = [0]
  initGp(race, track, {
    klass: o.klass ?? 'rally',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [!!o.help, false, false, false],
    autoGas: [false, false, false, false],
  })
  const gp = race.gp!
  const k = gp.karts[0]
  const inputs = new Map<number, Input>()
  while (gp.flow === 'countdown') stepGp(race, inputs)
  const f = place(track, from, o.lateral ?? 0)
  k.x = f.x
  k.y = f.y
  k.z = f.z
  k.yaw = Math.atan2(f.fx, -f.fz)
  k.vx = f.fx * (o.speed ?? 22)
  k.vz = f.fz * (o.speed ?? 22)
  k.vy = 0
  k.wrapS = from
  k.projI = Math.round(from / 2)
  for (let t = 0; t < (o.ticks ?? 600); t++) {
    if (o.lap) gp.leaderLap = o.lap
    // It has not passed the start line, so the race takes it for lost.
    k.lostTicks = 0
    const own = drive(k, t)
    const input = own
      ? ({ steer: 0, gas: true, brake: false, ...own } as Input)
      : gpBot(race, 0, 'normal')
    inputs.set(0, input)
    stepGp(race, inputs)
    if (o.look?.(k, [...gp.events], t)) break
  }
  return { k, race, gp, track }
}

/** Lab 1 with other cables. */
const cables = (change: (r: GpRail) => Partial<GpRail>): GpCourse => ({
  ...LABS.lab1,
  key: 'cables',
  rides: LABS.lab1.rides!.map((r) =>
    r.kind === 'rail' ? { ...r, snags: [], ...change(r) } : r,
  ),
})

const straight = (lat: number, extra = {}) => ({
  at: [
    [1536, lat, 0.4],
    [1566, lat, 2],
    [1756, lat, 3],
  ] as [number, number, number][],
  ...extra,
})

describe('cables', () => {
  it('opens a line and clears a lamp with the laps', () => {
    const course = cables(() => ({
      lines: [straight(-2), straight(2, { lap0: 3 })],
      snags: [{ s: 1640, line: 0, lap1: 2 }],
    }))
    const over = (lap: number, steer: number) => {
      let crash = 0
      let line = -1
      ride(course, 1520, (k) => ({ steer: k.wrapS > 1580 ? steer : 0 }), {
        lap,
        lateral: -2,
        look(k, events) {
          crash += events.filter((e) => e.kind === 'crash').length
          if (k.ride !== undefined) line = k.rideN!
          return k.wrapS > 1700
        },
      })
      return { crash, line }
    }
    expect(over(1, 0)).toEqual({ crash: 1, line: 0 })
    expect(over(3, 0)).toEqual({ crash: 0, line: 0 })
    expect(over(1, 1).line).toBe(0)
    expect(over(3, 1).line).toBe(1)
  })

  it('leaps onto the cables along one arc, however fast', () => {
    const fly = 38
    const line = (lat: number) => ({
      at: [
        [1536, lat / 2, 0],
        [1555, lat, 5],
        [1574, lat, 1.5],
        [1756, lat, 3],
      ] as [number, number, number][],
    })
    const course = cables(() => ({
      fly,
      lines: [line(-6), line(-2), line(2), line(6)],
    }))
    const leap = (speed: number, steer: number) => {
      let top = 0
      let air = 0
      let spins = 0
      let hard = 0
      const kinds: string[] = []
      const { k } = ride(
        course,
        1524,
        (k) => ({ steer: k.ride === undefined ? 0 : steer }),
        {
          speed,
          lateral: -1,
          look(k, events) {
            for (const e of events) kinds.push(e.kind)
            for (const e of events)
              if (e.kind === 'clank') hard = Math.max(hard, e.a)
            if (k.ride !== undefined && k.wrapS < 1536 + fly) {
              expect(k.mode).toBe('air')
              air++
              if (k.trickPending) spins++
              top = Math.max(top, k.y)
            }
            return k.wrapS > 1536 + fly + 3
          },
        },
      )
      expect(k.mode).toBe('rail')
      expect(k.boostTicks).toBeGreaterThan(20)
      expect(hard).toBeGreaterThan(30)
      expect(spins).toBe(air)
      expect(kinds.filter((e) => e === 'clank')).toHaveLength(1)
      return { top, line: k.rideN }
    }
    const slow = leap(13, 0)
    const fast = leap(27, 0)
    expect(Math.abs(slow.top - fast.top)).toBeLessThan(0.4)
    expect(slow.line).toBe(1)
    expect(leap(22, 1).line).toBe(3)
    expect(leap(22, -1).line).toBe(0)
  })
})
