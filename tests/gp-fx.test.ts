import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { fallsCourse } from '../packages/gp/courses/falls'
import { lindsayCourse } from '../packages/gp/courses/lindsay'
import { initGp, stepGp } from '../packages/gp/race'
import { BALL_R, inBall } from '../packages/gp/rides/ball'
import { setGpTrack } from '../packages/gp/session'
import { compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { gpScriptedDrive } from '../packages/gp/testing'
import { buildFx } from '../packages/view/gp/fx'
import { SHELL } from '../packages/view/gp/shells'
import { ballHeart } from '../packages/view/gp/toys'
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

  it('draws no bubble round an orange but a shield, which encloses it', () => {
    const lindsay = compileTrack(lindsayCourse)
    setGpTrack(lindsay)
    const race = createRace([0, 1, 2, 3], 1)
    initGp(race, lindsay, {
      klass: 'gp',
      laps: 3,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      assists: [false, false, false, false],
      autoGas: [true, true, true, true],
    })
    const none = new Proxy(
      {},
      { get: () => () => {}, set: () => true },
    ) as never
    let bubbles: number[][] = []
    const shells = {
      owner: -1,
      add: (kind: number, ...at: number[]) => {
        if (kind === SHELL.bubble) bubbles.push(at)
      },
    } as never
    const caps = { particles: 100, phone: false } as never
    const fx = buildFx(lindsay, caps, themeOf('lindsay'), none, shells)
    let hard = 0
    let squeezed = 0
    let stray = 0
    let shields = 0
    for (let i = 0; i < 2300; i++) {
      const inputs = new Map(
        race.karts.map((k) => [k.seat, gpScriptedDrive(race, k.seat)]),
      )
      stepGp(race, inputs)
      const gp = race.gp!
      squeezed += gp.events.filter((e) => e.kind === 'squeeze').length
      const [k] = gp.karts
      const riding = gp.karts.filter((o) => inBall(lindsay, o))
      if (!riding.length) continue
      hard += gp.events.filter((e) => e.kind === 'bounce' && e.a > 6).length
      const shielded = i % 2 === 1 && riding.includes(k)
      k.bubbleTicks = shielded ? 200 : 0
      bubbles = []
      fx.update(gp.karts, [], [], gp.events, race.tick, 0, 0.016, 0, 0, {
        tick: race.tick - 1,
        t: 0,
        dt: 0.016,
        lap: 1,
        on: false,
      })
      if (!shielded) {
        stray += bubbles.length
        continue
      }
      shields++
      expect(bubbles).toHaveLength(1)
      const [x, y, z, , wide, tall] = bubbles[0]
      const heart = ballHeart(lindsay, k)
      expect(Math.hypot(x - heart.x, y - heart.y, z - heart.z)).toBeLessThan(
        1e-6,
      )
      expect(Math.min(wide, tall)).toBeGreaterThan(BALL_R)
    }
    expect(hard).toBeGreaterThan(5)
    expect(squeezed).toBeGreaterThan(0)
    expect(shields).toBeGreaterThan(100)
    expect(stray).toBe(0)
  })
})
