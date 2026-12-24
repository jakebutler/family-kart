import { expect, test } from 'vitest'
import type { GpEvent, GpKart, GpState } from '../packages/gp/types'
import type { Race } from '../packages/sim'
import { Acting } from '../packages/view/gp/acting'

/** Blaze ahead on the left, Jojo behind on the right, both going north. */
const kart = (seat: number, ahead: number, side: number) =>
  ({
    seat,
    x: side,
    y: 0,
    z: -ahead,
    vx: 0,
    vz: -15,
    yaw: 0,
    yawRate: 0,
    lap: 1,
    wrapS: 100 + ahead,
    mode: 'ground',
    shockTicks: 0,
    boostTicks: 0,
    starTicks: 0,
  }) as GpKart

function stage(finish: (number | null)[] = [null, null]) {
  const acting = new Acting()
  const karts = [kart(0, 4, -2), kart(1, 0, 2)]
  const gp = {
    karts,
    lapLength: 1000,
    flow: 'race',
    countdownTick: 0,
    projectiles: [],
    events: [],
  } as unknown as GpState
  const race = {
    tick: 0,
    looks: [0, 70],
    karts: finish.map((f, seat) => ({ seat, finish: f })),
  } as unknown as Race
  const run = (n: number, at?: GpEvent[]) => {
    for (let i = 0; i < n; i++) {
      race.tick++
      gp.events = i ? [] : (at ?? []).map((e) => ({ ...e, tick: race.tick }))
      acting.update(race, gp)
    }
  }
  return { acting, gp, race, run }
}
const event = (kind: GpEvent['kind'], seat: number, a = 0, b = 0) =>
  ({ tick: 0, kind, seat, a, b }) as GpEvent

test('a driver who was hit shakes a fist at who did it, once it can', () => {
  const { acting, gp, run } = stage()
  run(5)
  gp.karts[0].mode = 'spin'
  run(20, [event('explode', 1), event('spin', 0)])
  expect(acting.of(0).cue.fist).toBeUndefined()
  // Whoever threw it has a laugh in the meantime.
  expect(Object.keys(acting.of(1).cue)).toEqual(['wave'])
  gp.karts[0].mode = 'ground'
  run(10)
  expect(acting.of(0).cue.fist).toBe(1)
  // Jojo is behind, on the right.
  expect(acting.of(0).hand).toBe(1)
  expect(acting.of(0).look).toBeGreaterThan(1.5)
  run(200)
  expect(acting.of(0).cue.fist).toBeUndefined()
})

test('drivers hide from what is thrown at them', () => {
  const { acting, gp, run } = stage()
  const shot = { live: true, owner: 1, kind: 'seeker', target: 0, x: 0, z: 0 }
  gp.projectiles = [shot as GpState['projectiles'][number]]
  run(2)
  expect(acting.of(0).cue.cover).toBe(1)
  expect(acting.of(1).cue.cover).toBeUndefined()
})

test('the winner is glad, and nobody else is as glad', () => {
  const { acting, run } = stage([100, 200])
  let [first, second] = [0, 0]
  for (let i = 0; i < 20; i++) {
    run(50)
    first += acting.of(0).joy
    second += acting.of(1).joy
  }
  expect(first).toBeGreaterThan(second)
})

test('upside down in a loop everybody shows what they think of it', () => {
  const { acting, gp, run } = stage()
  gp.karts[0].flat = {} as GpKart['flat']
  gp.karts[0].pitch = 0
  gp.karts[0].roll = 0
  run(5)
  expect(acting.of(0).cue.whee).toBeUndefined()
  gp.karts[0].pitch = Math.PI * 0.9
  run(5)
  expect(acting.of(0).cue.whee).toBe(1)
})
