import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { franciscoCourse, JAPANTOWN } from '../packages/gp/courses/francisco'
import { hazardPoseLap } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import { put, REST, startAt } from './gp-drive'

const track = compileTrack(franciscoCourse)
const { crests, hall, lane, lip, roofs, spiral, water } = JAPANTOWN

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
  const seen: { s: number; y: number; air: number }[] = []
  let ticks = 0
  let most = 0
  while (k.wrapS < s1 && ticks < 60 * 40) {
    const ahead = k.wrapS + 7 + Math.hypot(k.vx, k.vz) * 0.22
    const p = at(track, ahead, line(ahead))
    let err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
    while (err > Math.PI) err -= Math.PI * 2
    while (err < -Math.PI) err += Math.PI * 2
    const input: Input = {
      steer: Math.max(-1, Math.min(1, err * 2.4)),
      gas: true,
      brake: false,
      pitch: high
        ? Math.max(-1, Math.min(1, (high(k.wrapS + 8) - k.y) / 2.5))
        : 0,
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
    most = Math.max(most, k.airTicks)
    seen.push({ s: k.wrapS, y: k.y, air: k.airTicks })
  }
  expect(k.wrapS).toBeGreaterThanOrEqual(s1)
  expect(race.karts[0].resets).toBe(0)
  const yAt = (s: number) => seen.find((q) => q.s >= s)!.y
  return { time: ticks / 60, yAt, air: most / 60, k }
}

/** Neither way may be the only one worth taking. */
const fair = (a: number, b: number, most: number) =>
  expect(Math.abs(a - b)).toBeLessThan(most)

describe('San Francisco, Japantown GP', () => {
  it('has a road over the shops of the mall and one between them', () => {
    const roof = along(roofs[0] - 10, roofs[1] + 14, (s) =>
      s < roofs[1] - 4 ? -7 : -2,
    )
    const alley = along(roofs[0] - 10, roofs[1] + 14, (s) =>
      s < roofs[1] - 4 ? 3 : -2,
    )
    expect(roof.yAt(150)).toBeGreaterThan(alley.yAt(150) + 3)
    fair(roof.time, alley.time, 1)
  })

  it('throws karts off the crests of the hills', () => {
    for (const s of crests)
      expect(along(s - 40, s + 44, () => 0).air).toBeGreaterThan(0.5)
  })

  it('has a crooked lane between the flowers, and straight stairs', () => {
    const [a, b] = lane
    const stairs = along(a - 14, b + 8, (s) => (s < b ? 5.4 : 2))
    // From one side to the other round the noses of the beds.
    const crooked = along(a - 14, b + 8, (s) =>
      s < a - 4 ? -2 : s < a + 21 ? -2.3 : s < a + 45 ? -8.6 : -4,
    )
    fair(stairs.time, crooked.time, 1.4)
  })

  it('lets a climber choose the hall or the balcony', () => {
    const [a, b] = hall
    const inside = along(a - 12, b + 12, (s) =>
      s > a - 8 && s < b + 3 ? -7.6 : -4,
    )
    const outside = along(a - 12, b + 12, (s) =>
      s > a - 8 && s < b + 3 ? 1.6 : -1,
    )
    fair(inside.time, outside.time, 1)
  })

  it('climbs one floor with every turn of the tower', () => {
    const y = (s: number) => track.samples[Math.round(s / 2)].y
    expect(y(spiral[1]) - y(spiral[0])).toBeGreaterThan(26)
    for (let s = spiral[0] + 209; s < spiral[1]; s += 6)
      // Room for a kart in the air under the floor above.
      expect(y(s) - y(s - 209)).toBeGreaterThan(12)
  })

  it('leaps from the roof over the bridge, high or low', () => {
    const land = 1156
    const high = along(
      spiral[1] - 10,
      land,
      () => 0,
      (s) => (s < 1070 ? 34 : -2),
    )
    const low = along(
      spiral[1] - 10,
      land,
      (s) => (s > 1000 && s < 1096 ? -5 : 0),
      (s) => (s < 1030 ? 27 : s < 1090 ? 14 : -2),
    )
    expect(high.yAt(lip + 80)).toBeGreaterThan(low.yAt(lip + 80) + 3)
    expect(high.air).toBeGreaterThan(2)
    fair(high.time, low.time, 2)
    // Both come down in the pond.
    expect(high.yAt(land)).toBeLessThan(1)
    expect(low.yAt(land)).toBeLessThan(1)
    expect(land).toBeGreaterThan(water[0])
  })

  it('brings something new on every lap', () => {
    const looks = (lap: number) => {
      const out = new Set<string | undefined>()
      for (let tick = 0; tick < 1800; tick += 20)
        for (const p of hazardPoseLap(track, tick, true, lap, 'rally'))
          if (p.active || p.cue) out.add(p.look)
      return out
    }
    const [one, two, three] = [1, 2, 3].map(looks)
    for (const look of ['sushi', 'paw', 'cablecar', 'dragon', 'koi'])
      expect(one.has(look)).toBe(true)
    expect(one.has('daruma')).toBe(false)
    expect(two.has('daruma')).toBe(true)
    expect(two.has('mikoshi')).toBe(false)
    expect(three.has('mikoshi')).toBe(true)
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
    expect(t / 60).toBeGreaterThan(50)
    for (const k of race.karts) expect(k.resets).toBe(0)
  })
})
