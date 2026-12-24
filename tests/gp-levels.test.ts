// Family, Standard and Expert: a class each, as the menu promises, and a hand
// on the wheel for Family that never takes it.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { compactGpView } from '../packages/gp/view-codec'
import { project } from '../packages/gp/track'
import type { GpHit, GpKart, GpTrack } from '../packages/gp/types'
import { setGpTrack } from '../packages/gp/session'
import { createRace } from '../packages/sim'
import { CLASS, CORNERING } from '../packages/sim/trial'
import * as host from '../apps/host/gp-host'
import { soloRecord } from '../apps/host/solo'
import { drive, flat, put, startAt } from './gp-drive'

const LEVELS = ['easy', 'normal', 'hard'] as const
const NONE = [false, false, false, false]
const ALL = [true, true, true, true]

describe('the level that the host picks', () => {
  afterEach(() => host.leaveGp())
  const open = (skill: (typeof LEVELS)[number]) => {
    const race = createRace([0, 1, 2, 3], 1)
    host.configureGp(race, true, undefined, skill)
    return race
  }

  it.each(['lindsay', 'park'])('is a class of its own in %s', async (where) => {
    if (where === 'park') await host.enterArena('park')
    else await host.enterGp(where)
    const classes = LEVELS.map((skill) => {
      const race = open(skill)
      const gp = race.gp!
      const kid = skill === 'easy'
      expect(gp.assists).toEqual(kid ? ALL : NONE)
      if (where !== 'park') expect(gp.cornering).toBe(CORNERING[skill])
      // The box on the phone decides, except where everybody has help.
      host.gpSetHelp(race, 2, true)
      expect(gp.assists![2]).toBe(true)
      host.gpSetHelp(race, 2, false)
      expect(gp.assists![2]).toBe(kid)
      return gp.klass
    })
    expect(classes).toEqual(['picnic', 'rally', 'gp'])
    expect(classes).toEqual(LEVELS.map((l) => CLASS[l]))
  })

  it('is told to the second screen, which draws the same hazards', async () => {
    await host.enterGp('lindsay')
    expect(compactGpView(open('easy')).klass).toBe('picnic')
  })

  it('has medals of its own, and Standard keeps the old ones', async () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    })
    const race = createRace([0, 1, 2, 3], 1)
    race.cpu = [1, 2, 3]
    race.done = true
    race.karts.forEach((k, i) => (k.finish = 200000 + i * 1000))
    for (const skill of LEVELS)
      data.set(
        'family-kart:solo:gp:lindsay:' + skill,
        JSON.stringify({ place: 1, ms: 150000 }),
      )
    expect(soloRecord('lindsay', 'easy', race)?.record).toBe(true)
    expect(soloRecord('lindsay', 'normal', race)?.best).toBe(150000)
    expect(soloRecord('lindsay', 'hard', race)?.record).toBe(true)
    vi.unstubAllGlobals()
  })
})

describe('the hand on the wheel at Family', () => {
  afterEach(() => setGpTrack(null))
  let open: GpTrack
  beforeAll(() => {
    // An island in the road from 120 to 160 m, and a raised lane at 200 m.
    open = flat([], {
      blocks: [{ s0: 120, s1: 160, lat0: -1.5, lat1: 1.5, look: 'island' }],
      decks: [
        {
          s0: 200,
          s1: 280,
          lat0: 3,
          lat1: 7.5,
          rise: [
            [200, 0],
            [215, 2],
            [265, 2],
            [280, 0],
          ],
          rail: false,
        },
      ],
    })
  })
  const kart = (help: boolean, s: number, lat = 0) => {
    const race = startAt(open, 600, {
      klass: 'picnic',
      assists: [help, false, false, false],
    })
    const [k, ...others] = race.gp!.karts
    others.forEach((o, i) => put(open, o, 20 - i * 6, 0, 0))
    put(open, k, s, lat, 20)
    return { race, k }
  }
  const lateral = (k: GpKart) =>
    project(open, k.x, k.y, k.z, k.projI, 0, { sample: {} } as GpHit).lateral

  it('leaves a firm push alone in the middle of the road', () => {
    const turned = [true, false].map((help) => {
      const { race, k } = kart(help, 40, -4)
      const from = k.yaw
      drive(race, 24, { gas: true, steer: 0.75 })
      return k.yaw - from
    })
    expect(turned[1]).toBeGreaterThan(0.1)
    expect(turned[0] / turned[1]).toBeGreaterThan(0.99)
  })

  it.each([-1, 1])(
    'goes round an island on the side one leans to: %i',
    (way) => {
      // From the other side of the middle, with half a push.
      const { race, k } = kart(true, 70, way * -1)
      drive(race, 35, { gas: true, steer: way * 0.5 })
      let hits = 0
      drive(race, 260, { gas: true }, () => {
        hits += race.gp!.events.filter(
          (e) => e.seat === 0 && e.kind === 'wall',
        ).length
        if (k.wrapS > 120 && k.wrapS < 160)
          expect(lateral(k) * way).toBeGreaterThan(1.5)
      })
      expect(k.wrapS).toBeGreaterThan(160)
      expect(hits).toBe(0)
    },
  )

  it('does not pull a kart off a raised lane', () => {
    const { race, k } = kart(true, 192, 4.6)
    let top = 0
    drive(race, 150, { gas: true }, () => (top = Math.max(top, k.y)))
    expect(k.wrapS).toBeGreaterThan(230)
    expect(top).toBeGreaterThan(1.9)
    expect(lateral(k)).toBeGreaterThan(3)
  })

  it('keeps a kart on the road that is let go, or pushed at its edge', () => {
    const { race, k } = kart(true, 20, 2)
    k.yaw += 0.35
    let far = 0
    drive(race, 200, { gas: true }, () => (far = Math.max(far, lateral(k))))
    expect(far).toBeLessThan(8)
    expect(Math.abs(lateral(k))).toBeLessThan(6)
  })
})
