import { afterEach, describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { cornersOf, nextCorner, type GpCornering } from '../packages/gp/corners'
import { gpBot } from '../packages/gp/ai'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { gpScriptedDrive } from '../packages/gp/testing'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type { GpEventKind } from '../packages/gp/types'

const track = compileTrack(fallsCourse)

afterEach(() => setGpTrack(null))

function boot(cornering: GpCornering) {
  setGpTrack(track)
  const race = createRace([0], 1)
  initGp(race, track, {
    klass: 'rally',
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    cornering,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
  })
  for (let i = 0; i < 180; i++) stepGp(race, new Map())
  return race
}

type Race = ReturnType<typeof boot>

function place(race: Race, s: number, v: number) {
  const p = at(track, s, 0)
  const k = race.gp!.karts[0]
  Object.assign(k, {
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    vx: Math.sin(p.yaw) * v,
    vy: 0,
    vz: -Math.cos(p.yaw) * v,
    mode: 'ground',
    wrapS: s,
    prevS: s,
    projI: p.i,
    lap: 1,
    armed: 1,
    groundedTicks: 12,
  })
  return k
}

/** Drives through a bend, braking on the way in like a CPU or not at all. */
function take(level: GpCornering, brakes: boolean) {
  const race = boot(level)
  const c = nextCorner(
    track,
    1,
    cornersOf(track).find((b) => b.radius < 27)!.s0,
  )!
  const k = place(race, c.s0 - 30, 21)
  const seen = new Set<GpEventKind>()
  for (let i = 0; i < 600 && k.wrapS < c.s1 + 8; i++) {
    const input = brakes ? gpBot(race, 0, 'hard') : gpScriptedDrive(race, 0)
    stepGp(race, new Map([[0, input]]))
    for (const e of race.gp!.events) seen.add(e.kind)
  }
  expect(k.wrapS).toBeGreaterThan(c.s1)
  return seen
}

describe('GP corners', () => {
  it('finds more demanding bends on Expert than on Standard, and none on Family', () => {
    const count = (level: number) =>
      cornersOf(track).filter((c) => nextCorner(track, level, c.s0 + 0.1) === c)
        .length
    expect(count(0)).toBe(0)
    expect(count(1)).toBeGreaterThan(0)
    expect(count(2)).toBeGreaterThan(count(1))
  })

  it('pays an exit boost for braking into a tight bend', () => {
    const seen = take(1, true)
    expect(seen.has('corner')).toBe(true)
    expect(seen.has('wide')).toBe(false)
  })

  it('washes a kart wide when it arrives flat out', () => {
    const seen = take(1, false)
    expect(seen.has('wide')).toBe(true)
    expect(seen.has('corner')).toBe(false)
  })

  it('lets a Family driver take the same bend flat out', () => {
    const seen = take(0, false)
    expect(seen.has('wide')).toBe(false)
  })
})

describe('GP ramps', () => {
  it('pays a trick boost off a ramp without any button', () => {
    const race = boot(0)
    const k = place(race, 2, 20)
    const seen: GpEventKind[] = []
    let paid = false
    for (let i = 0; i < 4200 && !paid; i++) {
      stepGp(race, new Map([[0, gpScriptedDrive(race, 0)]]))
      for (const e of race.gp!.events) seen.push(e.kind)
      paid = seen.includes('trickLand')
    }
    expect(seen).toContain('trick')
    expect(paid).toBe(true)
    expect(k.boostTicks).toBeGreaterThan(0)
  })
})
