// @vitest-environment node
import { expect, it } from 'vitest'
import { RaceFilm } from '../apps/host/race-film'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { createRace, HZ } from '../packages/sim'

it('keeps a whole race as it was, from the green light to the last one home', () => {
  const race = createRace([0, 1, 2, 3], 7)
  race.cpu = [1, 2, 3]
  gp.initGp(race, gp.compileTrack(gp.COURSES.falls), {
    klass: 'rally',
    laps: 1,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [true, true, true, true],
    cornering: 0,
  })
  const film = new RaceFilm()
  const { frames } = film as unknown as { frames: (typeof race)[] }
  const kinds: string[] = []
  let green = -1
  let taken = 0
  for (let i = 0; i < 240 * HZ && !race.done; i++) {
    const inputs = new Map<number, Input>()
    for (const { seat } of race.karts)
      inputs.set(seat, gp.gpBot(race, seat, 'normal'))
    gp.stepGp(race, inputs)
    film.capture(race)
    if (race.gp!.flow === 'countdown') continue
    if (green < 0) green = race.tick
    kinds.push(...race.gp!.events.map((e) => e.kind))
    taken = Math.max(taken, race.gp!.coins.filter((c) => c.cool).length)
  }
  expect(race.done).toBe(true)
  expect(film.ready).toBe(true)
  expect(frames[0].tick - green).toBeLessThan(5)
  expect(frames.at(-1)!.tick).toBe(race.tick)
  // Nothing that happened is lost between two pictures.
  expect(frames.flatMap((f) => f.gp!.events.map((e) => e.kind))).toEqual(kinds)
  // The coins are where they were, not where they are now.
  expect(frames[0].gp!.coins.every((c) => !c.cool)).toBe(true)
  const gone = frames.map((f) => f.gp!.coins.filter((c) => c.cool).length)
  expect(taken).toBeGreaterThan(0)
  expect(Math.max(...gone)).toBeGreaterThan(0)
  expect(frames[0].gp!.karts[0].x).not.toBe(race.gp!.karts[0].x)
  // Once everybody is home there is nothing more to keep.
  const { length } = frames
  film.capture(race)
  expect(frames.length).toBe(length)
  film.clear()
  expect(film.ready).toBe(false)
}, 120_000)
