import { afterEach, describe, expect, it } from 'vitest'
import { gpBot } from '../packages/gp/ai'
import { crateRow, crates } from '../packages/gp/crates'
import { hashGp } from '../packages/gp/hash'
import { goalsOf, looseBalls } from '../packages/gp/loose'
import { stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import type { GpEvent, GpTrack } from '../packages/gp/types'
import { applyGpView, compactGpView } from '../packages/gp/view-codec'
import type { Input } from '../packages/contracts'
import { drive, flat, put, startAt } from './gp-drive'

afterEach(() => {
  setGpTrack(null)
})

/** One ball at 100 m and a goal at 130 m. */
const pitch = (more: { keeper?: string; lateral?: number } = {}) =>
  flat([], {
    balls: looseBalls([
      { s: 100, lateral: more.lateral ?? 0, s0: 60, s1: 170 },
    ]),
    goals: goalsOf([{ s: 130, lateral: 0, wide: 7, keeper: more.keeper }]),
  })

/** Drives seat 0 at the ball and says what all seats were told. */
function shot(track: GpTrack, lat = 0, speed = 21, ticks = 420) {
  const race = startAt(track)
  const gp = race.gp!
  put(track, gp.karts[0], 80, lat, speed)
  const events: GpEvent[] = []
  const inputs = new Map<number, Input>([
    [0, { steer: 0, gas: true, brake: false }],
  ])
  for (let i = 0; i < ticks; i++) {
    stepGp(race, inputs)
    for (const e of gp.events) events.push({ ...e })
  }
  return { race, gp, events }
}

describe('loose balls', () => {
  it('lies still until somebody comes', () => {
    const track = pitch()
    const race = startAt(track)
    const { x, y, z } = race.gp!.balls![0]
    drive(race, 600)
    const b = race.gp!.balls![0]
    expect([b.x, b.y, b.z]).toEqual([x, y, z])
  })

  it('flies off a kart into the goal, and the driver is paid for it', () => {
    const { gp, events } = shot(pitch())
    expect(events.find((e) => e.kind === 'kick')?.seat).toBe(0)
    const goal = events.find((e) => e.kind === 'goal')
    expect(goal).toMatchObject({ seat: 0, a: 0, b: 0 })
    expect(gp.goals![0].n).toBe(1)
    expect(gp.karts[0].coins).toBe(3)
  })

  it('hardly slows the kart that hits it', () => {
    const track = pitch()
    const race = startAt(track)
    const k = race.gp!.karts[0]
    put(track, k, 80, 0.5, 21)
    let least = Infinity
    drive(race, 150, { gas: true }, () => {
      least = Math.min(least, Math.hypot(k.vx, k.vz))
    })
    expect(least).toBeGreaterThan(18.5)
  })

  it('goes back to its spot after a goal', () => {
    const track = pitch()
    const { gp } = shot(track, 0, 21, 900)
    const b = gp.balls![0]
    expect(track.samples[b.i].s).toBeGreaterThan(95)
    expect(track.samples[b.i].s).toBeLessThan(105)
    expect(b.net).toBe(0)
  })

  it('stays on the road inside its pen, whatever happens to it', () => {
    const track = flat([], {
      balls: looseBalls(
        [-5, -2, 1, 4].map((lateral, i) => ({
          s: 100 + i * 3,
          lateral,
          s0: 60,
          s1: 170,
        })),
      ),
    })
    const race = startAt(track)
    const gp = race.gp!
    const inputs = new Map<number, Input>()
    for (let round = 0; round < 8; round++) {
      gp.karts.forEach((k, i) => put(track, k, 70 - i * 5, i * 3 - 4.5, 24))
      for (let t = 0; t < 240; t++) {
        for (const k of gp.karts)
          inputs.set(k.seat, {
            steer: Math.sin(t / 9 + k.seat + round),
            gas: true,
            brake: false,
          })
        stepGp(race, inputs)
        for (const b of gp.balls!) {
          const sm = track.samples[b.i]
          expect(sm.s).toBeGreaterThan(57)
          expect(sm.s).toBeLessThan(173)
          const lat = -((b.x - sm.x) * sm.nx + (b.z - sm.z) * sm.nz)
          expect(Math.abs(lat)).toBeLessThan(sm.leftW + sm.leftShoulder)
          expect(b.y - sm.y).toBeGreaterThan(1)
          expect(b.y - sm.y).toBeLessThan(16)
        }
      }
    }
  })

  it('has a keeper who stops some and not others', () => {
    let saves = 0
    let goals = 0
    for (let i = 0; i < 24; i++) {
      const track = pitch({ keeper: 'keeper', lateral: (i % 7) - 3 })
      const { events } = shot(track, (i % 7) - 3 + ((i % 5) - 2) * 0.35, 18)
      if (events.some((e) => e.kind === 'save')) saves++
      if (events.some((e) => e.kind === 'goal')) goals++
    }
    expect(saves).toBeGreaterThan(4)
    expect(goals).toBeGreaterThan(4)
  })

  it('looks the same on phones', () => {
    const track = pitch({ keeper: 'keeper' })
    const { race, gp } = shot(track, 0, 21, 40)
    const view = JSON.parse(JSON.stringify(compactGpView(race)))
    const seen = applyGpView(race, view, track).gp!
    expect(seen.balls![0].x).toBeCloseTo(gp.balls![0].x, 1)
    expect(seen.balls![0].live).toBe(true)
    expect(seen.goals![0].lat).toBeCloseTo(gp.goals![0].lat, 1)
  })

  it('runs the same twice, and leaves other courses alone', () => {
    const run = () => {
      const track = pitch({ keeper: 'keeper' })
      const race = startAt(track)
      race.gp!.karts.forEach((k, i) => put(track, k, 70 - i * 5, i * 2 - 3, 20))
      const inputs = new Map<number, Input>()
      for (let t = 0; t < 900; t++) {
        for (const k of race.gp!.karts)
          inputs.set(k.seat, gpBot(race, k.seat, 'normal'))
        stepGp(race, inputs)
      }
      return hashGp(race)
    }
    expect(run()).toBe(run())
    expect(startAt(flat([])).gp!.balls).toBeUndefined()
  })
})

describe('crates', () => {
  const track = () =>
    flat([], {
      crates: crates([...crateRow(100, 0, 3), ...crateRow(140, -3, 1)]),
    })

  it('burst, cost little, and come back later', () => {
    const t = track()
    const race = startAt(t)
    const k = race.gp!.karts[0]
    put(t, k, 80, 0, 22)
    const events = drive(race, 70, { gas: true })
    const smashed = events.filter((e) => e.kind === 'smash')
    expect(smashed.length).toBeGreaterThan(0)
    expect(k.coins).toBeGreaterThan(0)
    expect(Math.hypot(k.vx, k.vz)).toBeGreaterThan(18)
    expect(race.gp!.crates![1].cool).toBeGreaterThan(0)
    put(t, k, 500, 0, 0)
    drive(race, 600)
    expect(race.gp!.crates![1].cool).toBe(0)
  })

  it('are seen on phones', () => {
    const t = track()
    const race = startAt(t)
    put(t, race.gp!.karts[0], 80, 0, 22)
    drive(race, 70, { gas: true })
    const seen = applyGpView(race, compactGpView(race), t).gp!
    expect(seen.crates!.map((c) => c.cool > 0)).toEqual(
      race.gp!.crates!.map((c) => c.cool > 0),
    )
  })
})

describe('pinball', () => {
  const speeds = (plan: Parameters<typeof flat>[0][number], lat: number) => {
    const track = flat([plan])
    const out: { vf: number; lat: number; kinds: string[] }[] = []
    for (let i = 0; i < 24; i++) {
      const race = startAt(track, 600 + i * 11)
      const k = race.gp!.karts[0]
      put(track, k, 80, lat, 21)
      let least = Infinity
      const events = drive(race, 130, { gas: true }, (kart) => {
        // The straight runs along -z.
        least = Math.min(least, -kart.vz)
      })
      out.push({ vf: least, lat: k.x, kinds: events.map((e) => e.kind) })
    }
    return out
  }

  it('flippers throw karts on and never back', () => {
    const runs = speeds(
      { kind: 'flipper', s: 100, lat: -8, every: 1.6, side: -1 },
      -5,
    )
    expect(runs.some((r) => r.kinds.includes('flipper'))).toBe(true)
    for (const r of runs) expect(r.vf).toBeGreaterThan(8)
  })

  it('flippers without a clock strike whoever touches them', () => {
    for (const lat of [-7, -5, -4]) {
      const runs = speeds({ kind: 'flipper', s: 100, lat: -8, side: -1 }, lat)
      expect(runs.every((r) => r.kinds.includes('flipper'))).toBe(true)
      for (const r of runs) expect(r.vf).toBeGreaterThan(8)
    }
  })

  it('bumpers kick karts aside and never back', () => {
    for (const lat of [-1.5, 0, 0.8, 2]) {
      const runs = speeds({ kind: 'bumper', s: 100 }, lat)
      expect(runs.every((r) => r.kinds.includes('bumper'))).toBe(true)
      for (const r of runs) expect(r.vf).toBeGreaterThan(8)
    }
  })
})
