// One-picture hints for each new way to move: short, once, and never for a
// computer driver.
import { afterEach, describe, expect, it } from 'vitest'
import * as gp from '../packages/gp'
import { lab2Course } from '../packages/gp/courses/lab2'
import { createHints, type Hint, locked } from '../packages/gp/hints'
import { createRace } from '../packages/sim'

const track = gp.compileTrack(lab2Course)

/** Drives lab 2 and keeps each hint that a seat gets, with its last tick. */
function watch(
  memory: Set<string>,
  how: { cpu?: number[]; hand?: number; laps?: number } = {},
) {
  const race = createRace([0, 1, 2, 3], 5)
  race.cpu = how.cpu ?? []
  gp.initGp(race, track, {
    klass: 'picnic',
    laps: how.laps ?? 1,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, true, true, true],
    autoGas: [true, true, true, true],
    cornering: 0,
  })
  const hints = createHints(memory)
  const seen: (Hint & { end: number })[] = []
  let shut = 0
  for (let t = 0; t < 14000 && !race.done; t++) {
    const inputs = new Map()
    for (let s = 0; s < 4; s++) inputs.set(s, gp.gpBot(race, s, 'normal'))
    gp.stepGp(race, inputs)
    const k = race.gp!.karts[0]
    if (locked(track, k)) shut++
    const h = hints.at(race, 0, how.hand)
    if (!h) continue
    const last = seen[seen.length - 1]
    if (last?.key === h.key && last.tick === h.tick) last.end = race.tick
    else seen.push({ ...h, end: race.tick })
  }
  return { seen, shut }
}

afterEach(() => gp.setGpTrack(null))

describe('hints', () => {
  it('teach each way once, for a second and a half', () => {
    const memory = new Set<string>()
    const { seen, shut } = watch(memory, { hand: 0, laps: 2 })
    expect(seen.map((h) => h.words)).toEqual([
      'ROLL!',
      'RINGS!',
      'FLOAT!',
      'SHOOT!',
    ])
    for (const h of seen) {
      expect(h.end - h.tick).toBeLessThanOrEqual(96)
      // It shoots before the time is up, and has learnt that.
      if (h.kind !== 'goals') expect(h.end - h.tick).toBeGreaterThan(48)
    }
    expect(shut).toBeGreaterThan(180)
    // The next race needs none of them.
    expect(watch(memory, { hand: 0 }).seen).toEqual([])
  })

  it('go as soon as somebody has understood', () => {
    const { seen } = watch(new Set(), { hand: 1 })
    const roll = seen.find((h) => h.kind === 'ball')!
    expect(roll.end - roll.tick).toBeLessThan(40)
  })

  it('are not for computer drivers', () => {
    expect(watch(new Set(), { cpu: [0] }).seen).toEqual([])
  })
})
