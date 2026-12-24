// The last child on the couch: far behind there is a little wind in the back,
// and one of the computer drivers waits to be overtaken.
import { afterEach, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { blowTailwind, tailOf } from '../packages/gp/physics'
import { createRace } from '../packages/sim'

afterEach(() => gp.setGpTrack(null))

const track = gp.compileTrack(gp.COURSES.lindsay)

function start(klass: gp.GpClass, cpu: number[], seed = 5) {
  const race = createRace([0, 1, 2, 3], seed)
  race.cpu = cpu
  gp.initGp(race, track, {
    klass,
    laps: 3,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, true, true, true],
    autoGas: [true, false, false, false],
    cornering: 0,
  })
  return race
}

/** What the wind gives four karts at these distances along the race. */
function wind(klass: gp.GpClass, cpu: number[], far: number[]) {
  const race = start(klass, cpu)
  race.karts.forEach((k) => (k.s = far[k.seat]))
  blowTailwind(race, race.gp!)
  return race.gp!.karts.map((k) => Number((tailOf(k) - 1).toFixed(3)))
}

describe('a tailwind for whoever has lost the others', () => {
  it('blows harder the further behind they are, and hardest for Family', () => {
    expect(wind('picnic', [], [100, 500, 520, 540])).toEqual([0.14, 0, 0, 0])
    expect(wind('rally', [], [100, 500, 520, 540])).toEqual([0.09, 0, 0, 0])
    expect(wind('dash', [], [100, 500, 520, 540])).toEqual([0, 0, 0, 0])
    expect(wind('picnic', [], [430, 500, 520, 540])[0]).toBeCloseTo(0.047, 2)
    expect(wind('picnic', [], [480, 500, 520, 540])).toEqual([0, 0, 0, 0])
  })

  it('helps a computer driver only to chase the leading player', () => {
    expect(wind('picnic', [2, 3], [600, 580, 400, 200])).toEqual([0, 0, 0, 0])
    expect(wind('picnic', [2, 3], [600, 100, 400, 90])).toEqual([
      0, 0.14, 0.14, 0,
    ])
  })
})

it('leaves a slow child alone for less than half of a race', () => {
  const race = start('picnic', [1, 2, 3])
  // Steers a third of a second late, all or nothing.
  const seen: number[] = []
  let alone = 0
  let all = 0
  while (!race.done && race.tick < 330 * 60) {
    const inputs = new Map<number, Input>()
    for (let s = 0; s < 4; s++) inputs.set(s, gp.gpBot(race, s, 'easy'))
    seen.push(inputs.get(0)!.steer)
    const then = seen.length > 20 ? seen.shift()! : 0
    const steer = Math.abs(then) < 0.12 ? 0 : Math.sign(then)
    inputs.set(0, { steer, brake: false })
    gp.stepGp(race, inputs)
    const me = race.karts.find((k) => k.seat === 0)!
    if (race.gp!.flow !== 'race' || me.finish !== null) continue
    all++
    if (race.karts.every((k) => k === me || Math.abs(k.s - me.s) > 80)) alone++
  }
  expect(all).toBeGreaterThan(100 * 60)
  expect(alone / all).toBeLessThan(0.5)
})
