// @vitest-environment node
import { expect, it } from 'vitest'
import { Highlights } from '../apps/host/highlights'
import type { Input } from '../packages/contracts'
import * as gp from '../packages/gp'
import { createRace, HZ } from '../packages/sim'

it('keeps the best moment of a race, with what came before and after', () => {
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
  const moments = new Highlights()
  for (let i = 0; i < 240 * HZ && !race.done; i++) {
    const inputs = new Map<number, Input>()
    for (const { seat } of race.karts)
      inputs.set(seat, gp.gpBot(race, seat, 'normal'))
    gp.stepGp(race, inputs)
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
