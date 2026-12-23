import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { lindsayCourse } from '../packages/gp/courses/lindsay'
import { hazardPoseLap } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import { put, REST, startAt } from './gp-drive'

const track = compileTrack(lindsayCourse)

afterEach(() => setGpTrack(null))

/**
 * Drives seat 0 from one station to another along a line of its own. `line`
 * and `high` are the lane and the height to aim for at a station.
 */
function along(
  s0: number,
  s1: number,
  line: (s: number) => number,
  high?: (s: number) => number,
) {
  setGpTrack(track)
  const race = startAt(track, 600, { hazards: false })
  const k = race.gp!.karts[0]
  put(track, k, s0, line(s0), 21)
  const seen: { s: number; y: number }[] = []
  let ticks = 0
  let deepest = 0
  while (k.wrapS < s1 && ticks < 60 * 40) {
    const ahead = k.wrapS + 9 + Math.hypot(k.vx, k.vz) * 0.25
    const p = at(track, ahead, line(ahead))
    let err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
    while (err > Math.PI) err -= Math.PI * 2
    while (err < -Math.PI) err += Math.PI * 2
    const pitch = high
      ? Math.max(-1, Math.min(1, (high(k.wrapS + 8) - k.y) / 2.5))
      : 0
    const input: Input = {
      steer: Math.max(-1, Math.min(1, err * 2.4)),
      gas: true,
      brake: false,
      pitch,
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
    deepest = Math.min(deepest, k.y)
  }
  expect(k.wrapS).toBeGreaterThanOrEqual(s1)
  expect(race.karts[0].resets).toBe(0)
  const yAt = (s: number) => seen.find((q) => q.s >= s)!.y
  return { time: ticks / 60, yAt, deepest, k }
}

/** Neither way may be the only one worth taking. */
const fair = (a: number, b: number, most: number) =>
  expect(Math.abs(a - b)).toBeLessThan(most)

describe('Lindsay, Citrus Crossing GP', () => {
  it('has a road through the packing house and one above it', () => {
    const floor = along(150, 292, (s) => (s < 262 ? -7.6 : -3))
    const above = along(150, 292, (s) => (s < 264 ? 7.4 : 2))
    expect(above.yAt(226)).toBeGreaterThan(floor.yAt(226) + 4)
    fair(floor.time, above.time, 1.2)
  })

  it('lets a glider fly high to the end, or dive between the trees', () => {
    const high = along(
      520,
      760,
      () => 0,
      (s) => (s < 700 ? 27 : 16),
    )
    const low = along(
      520,
      760,
      () => 0,
      (s) => (s < 600 ? 18 : s < 660 ? 13 : 11.5),
    )
    expect(high.yAt(660)).toBeGreaterThan(low.yAt(660) + 5)
    fair(high.time, low.time, 1.8)
  })

  it('lets a swimmer pass the gates or dive through the siphon', () => {
    const gates = along(
      790,
      930,
      (s) => (s < 910 ? -4 : 0),
      () => -1,
    )
    const siphon = along(
      790,
      930,
      (s) => (s > 822 && s < 896 ? 8.8 : 0),
      (s) => (s > 822 && s < 896 ? -4.8 : -1.5),
    )
    expect(siphon.deepest).toBeLessThan(-3.5)
    fair(gates.time, siphon.time, 1.5)
  })

  it('has room on both sides of the rows in the grove', () => {
    const left = along(934, 1044, (s) => (s < 984 ? -5 : -8))
    const right = along(934, 1044, (s) => (s < 984 ? 5 : 3))
    fair(left.time, right.time, 0.6)
  })

  it('jumps over the railway', () => {
    const { yAt } = along(1140, 1230, () => 0)
    expect(yAt(1190)).toBeGreaterThan(track.samples[0].y + 3)
  })

  it('keeps the runaway orange for the last lap', () => {
    const looks = (lap: number) => {
      const out = new Set<string | undefined>()
      for (let tick = 0; tick < 1800; tick += 30)
        for (const p of hazardPoseLap(track, tick, true, lap, 'rally'))
          if (p.active || p.cue) out.add(p.look)
      return out
    }
    for (const lap of [1, 2]) {
      expect(looks(lap).has('band')).toBe(true)
      expect(looks(lap).has('tower')).toBe(false)
      expect(looks(lap).has('ice')).toBe(false)
    }
    expect(looks(3).has('band')).toBe(false)
    for (const look of ['tower', 'ice', 'fan', 'olive'])
      expect(looks(3).has(look)).toBe(true)
  })

  it('bounces a glider off the drifting balloon without stopping it', () => {
    setGpTrack(track)
    let met = 0
    for (let tick = 900; tick < 900 + 14 * 60; tick += 60) {
      const race = startAt(track, tick)
      const k = race.gp!.karts[0]
      const lat = () => {
        const p = hazardPoseLap(track, race.tick, true, 1, 'rally').find(
          (p) => p.look === 'drifter',
        )!
        const [a, b] = [at(track, 628, 0), at(track, 628, 1)]
        return p.active
          ? (p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)
          : null
      }
      const aim = lat()
      if (aim === null) continue
      put(track, k, 612, aim, 24)
      k.y = 24
      k.mode = 'glide'
      let touched = false
      for (let i = 0; i < 150; i++) {
        stepGp(race, new Map([[0, { ...REST, gas: true }]]))
        touched ||= race.gp!.events.some((e) => e.kind === 'bump')
      }
      if (touched) met++
      expect(k.wrapS).toBeGreaterThan(660)
    }
    expect(met).toBeGreaterThan(2)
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
