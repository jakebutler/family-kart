// @vitest-environment node
import { expect, it } from 'vitest'
import { Highlights } from '../apps/host/highlights'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { createRace, HZ } from '../packages/sim'

/** A race of one lap that computers drive. */
function start() {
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
  return race
}
function step(race: ReturnType<typeof start>) {
  const inputs = new Map<number, Input>()
  for (const { seat } of race.karts)
    inputs.set(seat, gp.gpBot(race, seat, 'normal'))
  gp.stepGp(race, inputs)
}

it('keeps the best moment of a race, with what came before and after', () => {
  const race = start()
  const moments = new Highlights()
  for (let i = 0; i < 240 * HZ && !race.done; i++) {
    step(race)
    moments.watch(race, (seat) => !seat)
  }
  moments.finish()
  expect(moments.ready).toBe(true)
  const { best, clip } = moments as unknown as {
    best: { tick: number; words: string }
    clip: (typeof race)[]
  }
  expect(best.words).toMatch(/\w/)
  expect(best.words).not.toMatch(/undefined|null/)
  // The lens has something to look at from two seconds before.
  expect(clip[0].tick).toBeLessThan(best.tick - 2 * HZ)
  expect(clip.at(-1)!.tick).toBeGreaterThanOrEqual(best.tick - 1)
  // It shows the karts where they were, not where they are now.
  const first = clip[0].gp!.karts[0]
  expect(first.x).not.toBe(race.gp!.karts[0].x)
}, 120_000)

it('does not let a moment without pictures outdo a later one', () => {
  const race = start()
  const moments = new Highlights()
  const human = (seat: number) => !seat
  while (race.tick < 400) step(race)
  // A great goal, but nobody sees more than a glimpse of it.
  race.gp!.events.push({ ...race.gp!.events[0], kind: 'goal', seat: 0 })
  moments.watch(race, human)
  for (let i = 0; i < 600; i++) step(race)
  // Nobody is home yet: a photo finish would beat any goal.
  while (race.karts.every((k) => k.finish === null)) {
    moments.watch(race, human)
    step(race)
  }
  moments.finish()
  expect(moments.ready).toBe(true)
}, 120_000)
