import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { buildFx } from '../packages/view/gp/fx'
import '../packages/view/gp/all'
import { themeOf } from '../packages/view/gp/themes'

const track = compileTrack(fallsCourse)

afterEach(() => setGpTrack(null))

/** Counts the bursts from one horn blast when drawing every `every` steps. */
function blasts(every: number) {
  setGpTrack(track)
  const race = createRace([0], 1)
  initGp(race, track, {
    klass: 'rally',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
  })
  for (let i = 0; i < 180; i++) stepGp(race, new Map())
  const gp = race.gp!
  const none = new Proxy({}, { get: () => () => {}, set: () => true }) as never
  const caps = { particles: 100, phone: false } as never
  const fx = buildFx(track, caps, themeOf('falls'), none, none)
  let seen = 0
  const burst = fx.motes.burst.bind(fx.motes)
  fx.motes.burst = (...args: Parameters<typeof burst>) => {
    seen++
    return burst(...args)
  }
  for (let i = 0; i < 24; i++) {
    if (i === 7) Object.assign(gp.karts[0], { item: 'star', prevUse: 0 })
    const input = { steer: 0, brake: true, gas: false, use: i === 7 }
    stepGp(race, new Map([[0, input]]))
    if (i % every === 0 || i === 23)
      fx.update(gp.karts, [], [], gp.recent ?? [], race.tick, 0, 0.016, 0, 0, {
        tick: race.tick - 1,
        t: 0,
        dt: 0.016,
        lap: 1,
        on: false,
      })
  }
  return { seen, fired: gp.recent!.filter((e) => e.kind === 'itemFire').length }
}

describe('GP effects', () => {
  it('shows every event exactly once at any frame rate', () => {
    const smooth = blasts(1)
    expect(smooth.fired).toBe(1)
    expect(smooth.seen).toBeGreaterThan(0)
    expect(blasts(2).seen).toBe(smooth.seen)
    expect(blasts(5).seen).toBe(smooth.seen)
  })
})
