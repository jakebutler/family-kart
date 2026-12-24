import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import {
  AISLE,
  lindsayCourse,
  RAILWAY,
  RUN,
} from '../packages/gp/courses/lindsay'
import { hazardPoseLap } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { inBall } from '../packages/gp/rides/ball'
import { setGpTrack } from '../packages/gp/session'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import { put, REST, startAt } from './gp-drive'

const track = compileTrack(lindsayCourse)

afterEach(() => setGpTrack(null))

/** Drives seat 0 from one station to another along a line of its own. */
function along(
  s0: number,
  s1: number,
  line: (s: number) => number,
  start?: number,
) {
  setGpTrack(track)
  const race = startAt(track, start ?? 600, { hazards: start !== undefined })
  const k = race.gp!.karts[0]
  put(track, k, s0, line(s0), 21)
  const seen: { s: number; y: number }[] = []
  let ticks = 0
  while (k.wrapS < s1 && ticks < 60 * 40) {
    const ahead = k.wrapS + 9 + Math.hypot(k.vx, k.vz) * 0.25
    const p = at(track, ahead, line(ahead))
    let err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
    while (err > Math.PI) err -= Math.PI * 2
    while (err < -Math.PI) err += Math.PI * 2
    const input: Input = {
      steer: Math.max(-1, Math.min(1, err * 2.4)),
      gas: true,
      brake: false,
    }
    stepGp(
      race,
      new Map([
        [0, input],
        [1, REST],
        [2, REST],
        [3, REST],
      ]),
    )
    ticks++
    seen.push({ s: k.wrapS, y: k.y })
  }
  expect(k.wrapS).toBeGreaterThanOrEqual(s1)
  expect(race.karts[0].resets).toBe(0)
  return { time: ticks / 60, yAt: (s: number) => seen.find((q) => q.s >= s)!.y }
}

/** Neither way may be the only one worth taking. */
const fair = (a: number, b: number, most: number) =>
  expect(Math.abs(a - b)).toBeLessThan(most)

/** Straight lines from one place to the next. */
const via =
  (...keys: [number, number][]) =>
  (s: number) => {
    let i = 0
    while (i < keys.length - 1 && keys[i + 1][0] < s) i++
    const [a, x] = keys[i]
    const [b, y] = keys[Math.min(i + 1, keys.length - 1)]
    return a === b
      ? x
      : x + (y - x) * Math.max(0, Math.min(1, (s - a) / (b - a)))
  }

describe('Lindsay, Citrus Crossing GP', () => {
  it('packs a kart into an orange, and squeezes it out again', () => {
    setGpTrack(track)
    const race = startAt(track, 600, { hazards: false })
    const k = race.gp!.karts[0]
    put(track, k, RUN.s0 - 12, 0, 20)
    const seen: string[] = []
    let rolling = 0
    for (let i = 0; i < 60 * 40 && k.wrapS < RUN.s1 + 20; i++) {
      stepGp(
        race,
        new Map([
          [0, gpBot(race, 0, 'normal')],
          [1, REST],
          [2, REST],
          [3, REST],
        ]),
      )
      if (inBall(track, k)) rolling++
      for (const e of race.gp!.events) if (e.seat === 0) seen.push(e.kind)
    }
    expect(seen).toContain('enter')
    expect(seen).toContain('squeeze')
    expect(rolling / 60).toBeGreaterThan(12)
    expect(inBall(track, k)).toBe(false)
    expect(race.karts[0].resets).toBe(0)
  })

  it('has a fair choice of belts in the packing house', () => {
    // With the belts running, the stamps falling and the brush turning.
    const belt = (lat: number) => {
      const line = via([194, 0], [222, lat], [310, lat], [338, 0])
      const starts = [600, 731, 862, 993, 1124, 1255]
      return (
        starts.reduce((sum, t) => sum + along(150, 346, line, t).time, 0) /
        starts.length
      )
    }
    // The best way on each side of the guard: past the brush, past the stamps.
    fair(belt(-4), belt(5.8), 1)
  })

  it('has a line through every aisle of the grove', () => {
    const aisle = (n: number) =>
      along(
        806,
        1116,
        via(
          [812, 0],
          [838, n * AISLE],
          [946, n * AISLE],
          [990, n * 9.4 - 5.5],
          [1080, n * 9.4 + 14.9],
          [1108, 0],
        ),
      )
    fair(aisle(0).time, aisle(1).time, 1.8)
  })

  it('throws a kart from the canvas over the railway', () => {
    const { yAt } = along(1140, 1290, () => 0)
    expect(yAt((RAILWAY.s0 + RAILWAY.s1) / 2)).toBeGreaterThan(
      at(track, RAILWAY.s0 - 1, 0).y + 1,
    )
  })

  it('changes the grove from lap to lap, and keeps the giant for the last', () => {
    const looks = (lap: number) => {
      const out = new Set<string | undefined>()
      for (let tick = 0; tick < 1800; tick += 30)
        for (const p of hazardPoseLap(track, tick, true, lap, 'rally'))
          if (p.active || p.cue) out.add(p.look)
      return out
    }
    for (const lap of [1, 2]) {
      expect(looks(lap).has('band')).toBe(true)
      expect(looks(lap).has('mud')).toBe(true)
      expect(looks(lap).has('tower')).toBe(false)
      expect(looks(lap).has('ice')).toBe(false)
    }
    expect(looks(3).has('band')).toBe(false)
    for (const look of ['tower', 'ice', 'fan', 'olive'])
      expect(looks(3).has(look)).toBe(true)
  })

  it('takes four computer drivers round without a rescue', () => {
    setGpTrack(track)
    const race = createRace([0, 1, 2, 3], 5)
    race.cpu = [0, 1, 2, 3]
    initGp(race, track, {
      klass: 'rally',
      laps: 1,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const inputs = new Map<number, Input>()
    let t = 0
    for (; t < 60 * 90 && !race.done; t++) {
      for (const seat of race.cpu) inputs.set(seat, gpBot(race, seat, 'normal'))
      stepGp(race, inputs)
    }
    expect(race.done).toBe(true)
    expect(t / 60).toBeGreaterThan(45)
    for (const k of race.karts) expect(k.resets).toBe(0)
  })
})
