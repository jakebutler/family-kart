// Christmas morning from the couch: small children who steer late, wave the
// stick about or put the phone down. On the Family level each of them must
// reach the finish, on every course, and nobody may hang anywhere for long.
import { describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { LABS } from '../packages/gp/courses/labs'
import { createRace, HZ } from '../packages/sim'

type Mind = { hold: number; steer: number; seen: number[] }
type Child = (want: number, mind: Mind, luck: () => number) => number

// The labs hold every new way to move, so nobody may get stuck there either.
const COURSES = { ...gp.COURSES, ...LABS }

const children: Record<string, Child> = {
  // Sees it a third of a second late, and mixes up left and right at times.
  late(want, mind, luck) {
    mind.seen.push(want)
    const then = mind.seen.length > 20 ? mind.seen.shift()! : 0
    if (mind.hold-- > 0) return mind.steer
    mind.hold = 6 + luck() * 10
    mind.steer = Math.abs(then) < 0.12 ? 0 : Math.sign(then)
    if (luck() < 0.06) {
      mind.steer = -mind.steer || 1
      mind.hold = 30
    }
    return mind.steer
  },
  wild(want, mind, luck) {
    if (mind.hold-- > 0) return mind.steer
    mind.hold = 10 + luck() * 30
    mind.steer = luck() < 0.45 ? Math.sign(want) : luck() * 2 - 1
    return mind.steer
  },
  away: () => 0,
}

const dice = (seed: number) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32

function drive(key: string, help: boolean, limit: number) {
  const race = createRace([0, 1, 2, 3], 7)
  race.cpu = [3]
  gp.initGp(race, gp.compileTrack(COURSES[key]), {
    klass: help ? 'picnic' : 'rally',
    laps: 3,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [help, help, help, help],
    autoGas: [true, true, true, true],
    cornering: 0,
  })
  const kids = Object.values(children).map((steer, seat) => ({
    seat,
    steer,
    mind: { hold: 0, steer: 0, seen: [] } as Mind,
    luck: dice(77 * (seat + 1)),
    far: -Infinity,
    since: 0,
    longest: 0,
    leap: 0,
  }))
  while (!race.done && race.tick < HZ * limit) {
    const inputs = new Map<number, Input>()
    inputs.set(3, gp.gpBot(race, 3, 'easy'))
    for (const kid of kids) {
      const want = gp.gpBot(race, kid.seat, 'easy').steer
      inputs.set(kid.seat, {
        steer: kid.steer(want, kid.mind, kid.luck),
        brake: false,
      })
    }
    gp.stepGp(race, inputs)
    if (race.gp!.flow !== 'race') continue
    for (const kid of kids) {
      const kart = race.karts.find((k) => k.seat === kid.seat)!
      if (kart.finish !== null) continue
      if (kart.s > kid.far + 1) {
        if (kid.far > 0) kid.leap = Math.max(kid.leap, kart.s - kid.far)
        kid.far = kart.s
        kid.since = 0
      } else kid.longest = Math.max(kid.longest, ++kid.since / HZ)
    }
  }
  return { race, kids }
}

describe.each(Object.keys(COURSES))('small children on %s', (key) => {
  it('finish on the Family level', () => {
    const { race, kids } = drive(key, true, 400)
    for (const kid of kids) {
      const kart = race.karts.find((k) => k.seat === kid.seat)!
      expect(kart.finish, `kid ${kid.seat} arrives`).not.toBeNull()
      expect(kid.longest, `kid ${kid.seat} moves on`).toBeLessThan(8)
    }
  })

  it('are carried back without steering help', () => {
    // Being lost ends after six seconds and the ride back, and once more if
    // they turn round at once. Nobody gains a lap by rolling over the line.
    const { kids } = drive(key, false, 150)
    for (const kid of kids) {
      expect(kid.longest, `kid ${kid.seat} moves on`).toBeLessThan(25)
      expect(kid.leap, `kid ${kid.seat} jumps ahead`).toBeLessThan(120)
    }
  })
})
