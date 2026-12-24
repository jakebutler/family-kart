import { PerspectiveCamera, Quaternion } from 'three'
import { describe, expect, it } from 'vitest'
import { hashBattle, initBattle, stepBattle } from '../packages/battle'
import type { Input } from '../packages/contracts'
import { compileTrack, defaultTune, initGp, stepGp } from '../packages/gp'
import { fallsCourse } from '../packages/gp/courses/falls'
import { LABS } from '../packages/gp/courses/labs'
import { spinTicksFor, startSpin } from '../packages/gp/physics'
import type { GpClass, GpKart, GpTrack } from '../packages/gp/types'
import { createRace, type Race } from '../packages/sim'
import { blankChase, frameChase } from '../packages/view/gp/chase'

// Whoever is hit turns once and drives on. For a long time a spin in Standard
// was one and a half turns, and everybody came out of it facing backwards.

const CLASSES: GpClass[] = ['picnic', 'gp', 'rally']
const NO = [false, false, false, false]
const GAS: Input = { steer: 0, gas: true, brake: false }
const turned = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

function drive(track: GpTrack, klass: GpClass, ticks: number, help = false) {
  const race = createRace([0], 4)
  const on = [help, help, help, help]
  initGp(race, track, {
    klass,
    laps: 3,
    hazards: false,
    tune: defaultTune(),
    liveTune: false,
    assists: on,
    autoGas: on,
  })
  const inputs = new Map([[0, GAS]])
  while (race.gp!.flow === 'countdown') stepGp(race, inputs)
  for (let t = 0; t < ticks; t++) stepGp(race, inputs)
  const k = race.gp!.karts[0]
  k.invulnTicks = 0
  return { race, k, step: () => stepGp(race, inputs) }
}

/** How long it spins, seen by whoever steps the race. */
function spin(race: Race, k: GpKart, step: () => void, each?: () => void) {
  const want = spinTicksFor(race.gp!)
  startSpin(race.gp!, k, want, race.tick)
  let ticks = 0
  while (k.mode === 'spin' && ticks < 200) {
    step()
    each?.()
    ticks++
  }
  expect(ticks).toBe(want)
}

describe('a spin', () => {
  const falls = compileTrack(fallsCourse)

  it.each(CLASSES)('is one whole turn in %s', (klass) => {
    const { race, k, step } = drive(falls, klass, 110)
    const { yaw } = k
    let half = 0
    spin(race, k, step, () => (half = Math.max(half, turned(k.yaw, yaw))))
    expect(half).toBeGreaterThan(3)
    expect(turned(k.yaw, yaw)).toBeLessThan(0.01)
  })

  it.each(CLASSES)('costs %s no more than the time that it takes', (klass) => {
    const { race, k, step } = drive(falls, klass, 110, true)
    spin(race, k, step)
    const from = k.wrapS
    for (let t = 0; t < 60; t++) {
      step()
      expect(k.wrapS).toBeGreaterThan(from - 0.1)
    }
    expect(k.wrapS - from).toBeGreaterThan(5)
  })

  it('is one whole turn upside down in a loop too', () => {
    const track = compileTrack(LABS.lab1)
    const { race, k, step } = drive(track, 'gp', 0, true)
    const { s0, s1 } = track.rides![0]
    while (k.wrapS > s1 || k.wrapS < (s0 + s1) / 2 - 8) step()
    k.invulnTicks = 0
    const { yaw } = k.flat!
    spin(race, k, step)
    expect(turned(k.flat!.yaw, yaw)).toBeLessThan(0.01)
  })

  it.each([false, true])('leaves the lens still, reduced %s', (reduced) => {
    const { race, k, step } = drive(falls, 'gp', 110)
    const cam = new PerspectiveCamera()
    const state = blankChase()
    const was = new Quaternion()
    const { tune } = race.gp!
    const look = () => {
      was.copy(cam.quaternion)
      const t = race.tick / 60
      frameChase(cam, k, tune, state, 1 / 60, 16 / 9, reduced, t, falls)
      return (was.angleTo(cam.quaternion) * 180) / Math.PI
    }
    for (let t = 0; t < 30; t++) {
      step()
      look()
    }
    k.invulnTicks = 0
    // It shook with the kart before, by more than eight degrees a frame.
    spin(race, k, step, () => expect(look()).toBeLessThan(2.5))
    for (let t = 0; t < 30; t++) {
      step()
      expect(look()).toBeLessThan(2.5)
    }
  })

  it.each(CLASSES)('is one whole turn in a battle in %s', (klass) => {
    const race = createRace([0, 1], 4)
    initBattle(race, { arena: 'park', klass, assists: NO, autoGas: NO })
    const none = new Map<number, Input>()
    while (race.gp!.flow === 'countdown') stepBattle(race, none)
    const k = race.gp!.karts[0]
    const { yaw } = k
    const before = hashBattle(race)
    spin(race, k, () => stepBattle(race, none))
    expect(hashBattle(race)).not.toBe(before)
    expect(turned(k.yaw, yaw)).toBeLessThan(0.01)
  })
})
