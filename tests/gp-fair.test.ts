// A child picks a driver for its looks, so none may be the one that always
// wins: equally good computer drivers, every kart type on every place of the
// grid, on all six courses.
import { expect, it } from 'vitest'
import * as gp from '../packages/gp'
import { createRace, HZ, raceMs } from '../packages/sim'

it('gives the four kart types the same chance', () => {
  const time = [0, 0, 0, 0]
  const wins = [0, 0, 0, 0]
  for (const def of Object.values(gp.COURSES)) {
    const track = gp.compileTrack(def)
    for (let turn = 0; turn < 4; turn++) {
      const builds = [0, 1, 2, 3].map((seat) => (seat + turn) % 4)
      const race = createRace([0, 1, 2, 3], 20 + turn)
      gp.initGp(race, track, {
        klass: 'rally',
        laps: 3,
        hazards: true,
        tune: gp.defaultTune(),
        liveTune: false,
        assists: [false, false, false, false],
        autoGas: [true, true, true, true],
        cornering: 0,
        builds,
      })
      while (!race.done && race.tick < HZ * 480)
        gp.stepGp(
          race,
          new Map(
            race.karts.map((k) => [k.seat, gp.gpBot(race, k.seat, 'easy')]),
          ),
        )
      let best = race.karts[0]
      for (const k of race.karts) {
        time[builds[k.seat]] += k.finish ?? raceMs(race)
        if ((k.finish ?? Infinity) < (best.finish ?? Infinity)) best = k
      }
      wins[builds[best.seat]]++
    }
  }
  const mean = time.reduce((a, b) => a + b) / 4
  for (const t of time) expect(Math.abs(t / mean - 1)).toBeLessThan(0.012)
  // 24 races: a fair share is six each.
  expect(Math.max(...wins), wins.join(' ')).toBeLessThan(13)
  expect(Math.min(...wins), wins.join(' ')).toBeGreaterThan(0)
  // Twenty-four races take longer than most tests on a slow machine.
}, 120_000)
