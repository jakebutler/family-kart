import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot } from '../packages/gp/ai'
import { rosemaryCourse, ROSEMARY } from '../packages/gp/courses/rosemary'
import { hazardPoseLap } from '../packages/gp/hazards'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import { put, REST, startAt } from './gp-drive'

const track = compileTrack(rosemaryCourse)

afterEach(() => setGpTrack(null))

/** Drives seat 0 from one station to another along a line of its own. */
function along(
  s0: number,
  s1: number,
  line: (s: number) => number,
  { speed = 21, hazards = false, high = (_: number) => NaN, stop = 0 } = {},
) {
  setGpTrack(track)
  const race = startAt(track, 600, { hazards })
  const k = race.gp!.karts[0]
  put(track, k, s0, line(s0), speed)
  const seen: { s: number; y: number; mode: string; wet: boolean }[] = []
  let ticks = 0
  while (k.wrapS < s1 && ticks < 60 * 40 && !(stop && ticks > stop)) {
    const ahead = k.wrapS + 9 + Math.hypot(k.vx, k.vz) * 0.25
    const p = at(track, ahead, line(ahead))
    let err = Math.atan2(p.x - k.x, -(p.z - k.z)) - k.yaw
    while (err > Math.PI) err -= Math.PI * 2
    while (err < -Math.PI) err += Math.PI * 2
    const want = high(k.wrapS + 8)
    const input: Input = {
      steer: Math.max(-1, Math.min(1, err * 2.4)),
      gas: true,
      brake: false,
      pitch: Number.isNaN(want)
        ? 0
        : Math.max(-1, Math.min(1, (want - k.y) / 2.5)),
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
    seen.push({ s: k.wrapS, y: k.y, mode: k.mode, wet: !!k.inWater })
  }
  expect(k.wrapS).toBeGreaterThanOrEqual(s1)
  expect(race.karts[0].resets).toBe(0)
  return { time: ticks / 60, seen }
}
const yAt = (seen: { s: number; y: number }[], s: number) =>
  seen.find((q) => q.s >= s)!.y

describe('Murrieta, Rosemary Row GP', () => {
  it('bats every kart in the lane out of the park, slow or quick', () => {
    for (const speed of [6, 14, 21, 27])
      for (const lat of [-10.5, -7.6, -4.4]) {
        const { seen } = along(598, 850, (s) => (s < 640 ? lat : -4), {
          speed,
          hazards: true,
        })
        // Up over the drain, on the wing, and down on the sand or in the creek.
        expect(yAt(seen, 676)).toBeGreaterThan(16)
        expect(seen.some((q) => q.mode === 'glide')).toBe(true)
      }
  })

  it('sends a kart that slides home through the drain, in about the time', () => {
    const fly = along(596, 836, (s) => (s < 640 ? -7.6 : -2), { hazards: true })
    const slide = along(596, 836, (s) => (s < 740 ? 5 : 0))
    expect(yAt(slide.seen, 700)).toBeLessThan(7)
    expect(slide.seen.every((q) => q.mode !== 'glide' || q.s > 756)).toBe(true)
    expect(Math.abs(fly.time - slide.time)).toBeLessThan(2.2)
  })

  it('pays about the same for the street and for the gardens', () => {
    const street = along(146, 262, (s) => (s < 236 ? -2 : 0))
    const gardens = along(146, 262, (s) => (s < 226 ? 15 : 3))
    expect(Math.abs(street.time - gardens.time)).toBeLessThan(1)
  })

  it('pays about the same for the creek and for the bike path', () => {
    const swim = along(822, 1030, (s) => (s < 1006 ? -3.4 : 0), {
      high: () => -3,
    })
    const path = along(822, 1030, (s) => (s < 1014 ? 10.4 : 4))
    expect(swim.seen.some((q) => q.wet)).toBe(true)
    expect(path.seen.some((q) => q.wet)).toBe(false)
    expect(Math.abs(swim.time - path.time)).toBeLessThan(1.4)
  })

  it('jumps the back fence, steep as the far side is, without a hard stop', () => {
    const { seen } = along(1080, 1190, () => 0)
    const road = at(track, 1126, 0).y
    expect(yAt(seen, 1126)).toBeGreaterThan(road + 0.8)
    // Down again before the living room.
    expect(yAt(seen, 1186)).toBeLessThan(at(track, 1186, 0).y + 0.5)
  })

  it('brings new trouble on every lap', () => {
    const looks = (lap: number) => {
      const out = new Set<string | undefined>()
      for (let tick = 0; tick < 2400; tick += 20)
        for (const p of hazardPoseLap(track, tick, true, lap, 'rally'))
          if (p.active || p.cue) out.add(p.look)
      return out
    }
    expect(looks(1).has('sprinkler')).toBe(true)
    expect(looks(1).has('train')).toBe(false)
    for (const look of ['train', 'ornament', 'bats', 'slider', 'pumpkin'])
      expect(looks(2).has(look)).toBe(true)
    expect(looks(3).has('sprinkler')).toBe(false)
  })

  it('names nobody by more than a first name', () => {
    const words = JSON.stringify(rosemaryCourse)
    expect(words).not.toMatch(/school|ranch|@/i)
    expect(ROSEMARY.bat).toBeGreaterThan(ROSEMARY.box[0])
  })

  it('takes four computer drivers round without a rescue', () => {
    setGpTrack(track)
    const race = createRace([0, 1, 2, 3], 5)
    race.cpu = [0, 1, 2, 3]
    initGp(race, track, {
      klass: 'rally',
      laps: 2,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const inputs = new Map<number, Input>()
    let t = 0
    for (; t < 60 * 150 && !race.done; t++) {
      for (const seat of race.cpu) inputs.set(seat, gpBot(race, seat, 'normal'))
      stepGp(race, inputs)
    }
    expect(race.done).toBe(true)
    for (const k of race.karts) expect(k.resets).toBe(0)
  })
})
