import { expect } from 'vitest'
import { createRace } from '../packages/sim'
import { gpBot, type GpSkill } from '../packages/gp/ai'
import { fallsCourse } from '../packages/gp/courses/falls'
import { initGp, stepGp } from '../packages/gp/race'
import { setGpTrack } from '../packages/gp/session'
import { compileTrack, corridor, project } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import type { GpHit, GpInit, GpSample } from '../packages/gp/types'
import type { Input } from '../packages/contracts'
import { GP_ZONE } from '../packages/gp/types'

export const track = compileTrack(fallsCourse)
export const SEEDS = Array.from({ length: 20 }, (_, i) => 1000 + i * 17)

function initOf(): GpInit {
  return {
    klass: 'rally',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
  }
}

function blankSample(): GpSample {
  return {
    i: 0,
    s: 0,
    x: 0,
    y: 0,
    z: 0,
    tx: 0,
    ty: 0,
    tz: -1,
    nx: -1,
    ny: 0,
    nz: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    leftW: 8,
    rightW: 8,
    leftShoulder: 1,
    rightShoulder: 1,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones: 0,
    level: 0,
    line: 0,
  }
}

const hit: GpHit = {
  i: 0,
  s: 0,
  lateral: 0,
  y: 0,
  dist: 0,
  level: 0,
  sample: blankSample(),
}

const corr = {
  left: 0,
  right: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  wallL: 'rail' as const,
  wallR: 'rail' as const,
}

function inFall(s: number) {
  for (let i = 0; i < track.falls.length; i++) {
    const f = track.falls[i]
    if (s >= f.s0 && s <= f.s1) return true
  }
  return false
}

export function boot(seed: number) {
  setGpTrack(track)
  const race = createRace([0, 1, 2, 3], seed)
  race.cpu = [0, 1, 2, 3]
  initGp(race, track, initOf())
  return race
}

export function drive(
  race: ReturnType<typeof boot>,
  skill: GpSkill,
  watchCorridor: boolean,
) {
  const inputs = new Map<number, Input>()
  for (let i = 0; i < 180; i++) {
    for (let seat = 0; seat < 4; seat++)
      inputs.set(seat, gpBot(race, seat, skill))
    stepGp(race, inputs)
  }
  const maxTicks = 60 * 400
  let itemFires = 0
  let leftRoad = false
  for (let t = 0; t < maxTicks; t++) {
    for (let seat = 0; seat < 4; seat++)
      inputs.set(seat, gpBot(race, seat, skill))
    stepGp(race, inputs)
    for (let e = 0; e < race.gp!.events.length; e++)
      if (race.gp!.events[e].kind === 'itemFire') itemFires++
    if (watchCorridor) {
      for (let i = 0; i < race.gp!.karts.length; i++) {
        const k = race.gp!.karts[i]
        if (k.mode === 'rescue' || k.mode === 'glide') continue
        project(track, k.x, k.y, k.z, k.projI, k.hitLevel ?? 0, hit)
        if (inFall(hit.s) || (hit.sample.zones & GP_ZONE.fall) !== 0) continue
        if (k.mode === 'air' && hit.s >= 640 && hit.s <= 770) continue
        corridor(track, hit.s, corr)
        if (hit.lateral < corr.left - 0.6 || hit.lateral > corr.right + 0.6)
          leftRoad = true
      }
    }
    if (race.karts.every((k) => k.finish !== null || k.retired)) break
  }
  return { itemFires, leftRoad }
}

export function meanFinish(race: ReturnType<typeof boot>) {
  let sum = 0
  for (let i = 0; i < race.karts.length; i++) sum += race.karts[i].finish ?? 0
  return sum / race.karts.length
}

export function expectFinished(race: ReturnType<typeof boot>) {
  for (let i = 0; i < race.karts.length; i++) {
    expect(race.karts[i].finish).not.toBeNull()
    expect(race.karts[i].next).toBe(12)
    expect(race.karts[i].retired).toBe(false)
  }
}
