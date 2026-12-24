import { describe, expect, it } from 'vitest'
import { gpKeyboard } from '../apps/host/gp-host'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { createRace, HZ, type Race } from '../packages/sim'

/** A race on Family with the gas always on, up to the first glide or dive. */
function until(mode: 'glide' | 'swim') {
  const race = createRace([0], 7)
  gp.initGp(race, gp.compileTrack(gp.COURSES.falls), {
    klass: 'picnic',
    laps: 3,
    hazards: false,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, true, true, true],
    autoGas: [true, false, false, false],
    cornering: 0,
  })
  const kart = () => race.gp!.karts.find((k) => k.seat === 0)!
  for (let since = 0; since < 12;) {
    expect(race.tick).toBeLessThan(HZ * 200)
    const { steer } = gp.gpBot(race, 0, 'easy')
    gp.stepGp(race, new Map([[0, { ...REST, steer }]]))
    since = kart().mode === mode ? since + 1 : 0
  }
  return race
}
const REST: Input = { steer: 0, brake: false, use: false }

/** How high the kart is after half a second with these keys down. */
function after(from: Race, ...down: string[]) {
  const race = structuredClone(from)
  const look = (keys: Set<string>) => gpKeyboard(race, 0, keys, false)
  // One look with no key down: nothing was held through the takeoff.
  look(new Set())
  for (let i = 0; i < HZ / 2; i++)
    gp.stepGp(race, new Map([[0, look(new Set(down))]]))
  return race.gp!.karts.find((k) => k.seat === 0)!.y
}

describe('the arrow keys where the kart needs no gas', () => {
  for (const mode of ['glide', 'swim'] as const)
    it(`climb and dive in a ${mode}`, () => {
      const race = until(mode)
      const [up, rest, down] = [
        after(race, 'ArrowUp'),
        after(race),
        after(race, 'ArrowDown'),
      ]
      expect(up).toBeGreaterThan(rest + 0.2)
      expect(down).toBeLessThan(rest - 0.2)
    }, 60_000)
})
