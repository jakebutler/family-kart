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
  it('jumps the mugs on the coffee table, or runs below it', () => {
    const over = along(100, 176, (s) => (s < 168 ? -6 : 0))
    expect(yAt(over.seen, 145)).toBeGreaterThan(9.4)
    const under = along(100, 176, () => 5)
    expect(yAt(under.seen, 145)).toBeLessThan(5)
    expect(Math.abs(over.time - under.time)).toBeLessThan(1)
  })

  it('hits everybody out of the park, slow or quick', () => {
    for (const speed of [6, 14, 24])
      for (const lat of [-6, 0, 6]) {
        const { seen } = along(588, 800, () => lat, { speed })
        const plate = at(track, ROSEMARY.plate, 0).y
        expect(yAt(seen, 690)).toBeGreaterThan(plate + 20)
        expect(yAt(seen, 790)).toBeLessThan(12)
      }
  })

  it('lets a kart drive right over the ceiling of the drain', () => {
    setGpTrack(track)
    const race = startAt(track, 600, { hazards: false })
    const k = race.gp!.karts[0]
    put(track, k, 812, 0, 24)
    let top = 0
    for (let t = 0; t < 60 * 7 && k.wrapS < 930; t++) {
      const input = { steer: 0.5, gas: true, brake: false }
      stepGp(
        race,
        new Map([0, 1, 2, 3].map((i) => [i, i ? REST : input] as const)),
      )
      top = Math.max(top, k.y - at(track, k.wrapS, 0).y)
    }
    expect(k.wrapS).toBeGreaterThanOrEqual(930)
    expect(top).toBeGreaterThan(10)
  })

  it('pays about the same for the branch and for the rapids', () => {
    const branch = along(948, 1050, (s) => (s < 1028 ? -8 : 0), {
      hazards: true,
    })
    const rapids = along(948, 1050, () => 4)
    expect(yAt(branch.seen, 1000)).toBeGreaterThan(yAt(rapids.seen, 1000) + 2.4)
    expect(Math.abs(branch.time - rapids.time)).toBeLessThan(1.6)
  })

  it('goes round the flower pot on either side', () => {
    for (const lat of [-9, 7]) along(1112, 1156, () => lat)
  })

  it('makes a cannonball, and comes home down the chimney', () => {
    const high = along(1216, 1300, () => 0)
    const low = along(1216, 1300, () => 7)
    expect(yAt(high.seen, 1240)).toBeGreaterThan(yAt(low.seen, 1240) + 0.8)
    along(1330, 1424, () => 0)
  })

  it('makes the karts small twice and big twice in a lap', () => {
    const small = rosemaryCourse.small ?? []
    expect(small.map((z) => [z.s0, z.s1])).toEqual([
      [...ROSEMARY.drain],
      [...ROSEMARY.toys],
    ])
  })

  it('scores a goal when a ball is pushed into the middle net', () => {
    setGpTrack(track)
    const race = startAt(track, 600, { hazards: false })
    const ball = race.gp!.balls![0]
    const near = at(track, 440, 0)
    const net = at(track, 452, 0)
    const far = Math.hypot(net.x - near.x, net.z - near.z)
    let told = false
    // The keeper stands on one side or the other: try both corners.
    for (const lat of [-3.6, 3.6, 0]) {
      const aim = at(track, 452, lat)
      Object.assign(ball, {
        x: near.x,
        y: near.y + 2,
        z: near.z,
        i: near.i,
        vy: 0,
        net: 0,
        last: 0,
      })
      ball.vx = ((aim.x - near.x) / far) * 30
      ball.vz = ((aim.z - near.z) / far) * 30
      for (let t = 0; t < 90 && !told; t++) {
        stepGp(race, new Map([0, 1, 2, 3].map((i) => [i, REST])))
        told = race.gp!.goals![0].n > 0
      }
    }
    expect(told).toBe(true)
  })

  it('brings new trouble on every lap', () => {
    const looks = (lap: number) => {
      const out = new Set<string | undefined>()
      for (let tick = 0; tick < 2400; tick += 20)
        for (const p of hazardPoseLap(track, tick, true, lap, 'rally'))
          if (p.active || p.cue) out.add(p.look)
      return out
    }
    for (const look of [
      'ornament',
      'bin',
      'popfly',
      'dragonfly',
      'beachball',
    ]) {
      expect(looks(1).has(look)).toBe(false)
      expect(looks(2).has(look)).toBe(true)
    }
    expect(looks(2).has('mower')).toBe(false)
    expect(looks(3).has('mower')).toBe(true)
  })

  it('names nobody by more than a first name', () => {
    expect(JSON.stringify(rosemaryCourse)).not.toMatch(/school|ranch|@/i)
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
  }, 180_000)
})
