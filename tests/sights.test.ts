import { describe, expect, it } from 'vitest'
import type { Stage } from '../apps/host/sound/play'
import { local } from '../apps/host/sound/scenery'
import { type Juice, Sights } from '../apps/host/sound/sights'
import { COURSES } from '../packages/gp'
import { hazardPoseLap } from '../packages/gp/hazards'
import { compileTrack } from '../packages/gp/track'
import type { GpKart } from '../packages/gp/types'
import type { Race } from '../packages/sim'

type Heard = { name: string; at: number; seat?: number }

/** One driver on a course, and a stage that writes down what it plays. */
function drive(key: string, juices?: () => Juice[]) {
  const track = compileTrack(COURSES[key])
  const heard: Heard[] = []
  const ctx = { currentTime: 0 }
  const k = { seat: 0, x: 0, z: 0, yaw: 0, wrapS: 0 }
  const stage = {
    ctx,
    ears: [k],
    play: (name: string, o: { delay?: number; seat?: number } = {}) =>
      heard.push({ name, at: ctx.currentTime + (o.delay ?? 0), seat: o.seat }),
    hold: (name: string) => heard.push({ name, at: ctx.currentTime }),
  }
  const race = { gp: { karts: [k as unknown as GpKart] } }
  const sights = new Sights(
    stage as unknown as Stage,
    race as unknown as Race,
    track,
    juices,
  )
  const names = (name: string) => heard.filter((h) => h.name === name)
  return { track, names, ctx, k, stage, race, sights }
}

describe('El Segundo', () => {
  it('lights the ramp once a visit, and rings below the clouds', () => {
    const { track, names, k, sights, ctx } = drive('segundo')
    const up = (track.rides ?? []).find((r) => r.kind === 'cannon')!
    for (const from of [up.s0 - 90, up.s0 - 90]) {
      for (let s = 0; s < 120; s += 2) {
        k.wrapS = from + s
        ctx.currentTime += 0.1
        sights.update()
      }
    }
    expect(names('gasFlames')).toHaveLength(2)
    expect(names('cheer')).toHaveLength(2)
    expect(names('sleigh')).toHaveLength(0)
    const down = (track.rides ?? []).filter((r) => r.kind === 'cannon')[1]
    for (let u = 0; u < 1; u += 0.01) {
      k.wrapS = down.s0 + u * (down.s1 - down.s0)
      sights.update()
    }
    expect(names('sleigh')).toHaveLength(1)
  })
  it('sends one sleigh for all who fall together', () => {
    const { track, names, k, stage, race, sights, ctx } = drive('segundo')
    const down = (track.rides ?? []).filter((r) => r.kind === 'cannon')[1]
    const other = { ...k, seat: 1 }
    stage.ears.push(other)
    race.gp.karts.push(other as unknown as GpKart)
    for (let u = 0; u < 1; u += 0.01) {
      k.wrapS = down.s0 + u * (down.s1 - down.s0)
      other.wrapS = k.wrapS - 20
      ctx.currentTime += 0.05
      sights.update()
    }
    expect(names('sleigh')).toHaveLength(1)
  })
  it('pops a drop of juice when somebody hits it', () => {
    const drops = [
      { x: 0, z: 0, hit: -9 },
      { x: 9, z: 0, hit: -9 },
    ]
    const { names, sights } = drive('segundo', () => drops)
    sights.update()
    sights.update()
    expect(names('juicePop')).toHaveLength(0)
    drops[1].hit = 4
    sights.update()
    sights.update()
    expect(names('juicePop')).toHaveLength(1)
  })
})

describe('Snoqualmie Falls', () => {
  it('hears Bigfoot run at an even pace, and greets him once', () => {
    const { track, names, ctx, k, sights } = drive('falls')
    const run = track.hazards.find((h) => h.kind === 'escort')!
    const poses = (t: number) =>
      hazardPoseLap(track, Math.round(t * 60) + 1170, true, 2).filter(
        (p) => p.id === run.id,
      )
    // A driver stands beside the road where he comes by.
    for (let t = 0; t < 20; t += 0.12) {
      const [p] = poses(t)
      if (p.active && p.s > 1160 && p.s < 1162.5)
        Object.assign(k, { x: p.x + 2, z: p.z, yaw: p.yaw })
    }
    for (let t = 0; t < 19.5; t += 0.12) {
      ctx.currentTime = t
      sights.poll(poses(t))
      sights.update()
    }
    const steps = names('bigStep').map((h) => h.at)
    expect(steps.length).toBeGreaterThan(12)
    expect(steps.length).toBeLessThan(60)
    const gaps = steps.slice(1).map((at, i) => at - steps[i])
    const even = gaps.filter((g) => g > 0.2 && g < 0.36)
    expect(even.length).toBeGreaterThan(gaps.length * 0.7)
    expect(names('bigfoot')).toHaveLength(1)
    expect(names('treeBells').length).toBeGreaterThan(10)
  })
  it('has recorded what it will need', () => {
    for (const name of ['bigStep', 'bigfoot', 'treeBells'] as const)
      expect(local.falls).toContain(name)
    for (const name of ['gasFlames', 'juicePop', 'sleigh', 'cheer'] as const)
      expect(local.segundo).toContain(name)
  })
})
