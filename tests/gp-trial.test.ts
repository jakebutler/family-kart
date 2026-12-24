import { describe, expect, it } from 'vitest'
import { GrandTrial, trialRecords } from '../apps/host/gp-trial'
import { gpKeys } from '../apps/host/gp-courses'
import * as gp from '../packages/gp'
import type { Input } from '../packages/contracts'
import { createRace, type Race } from '../packages/sim'
import {
  ghostAt,
  GhostTape,
  readTape,
  RunRecorder,
  STRIDE,
  tapeLength,
} from '../packages/sim/ghost'
import {
  CLASS,
  CORNERING,
  medalFor,
  medalTimes,
  staffRun,
  trialTrack,
} from '../packages/sim/trial'

const box = () => {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}
const track = trialTrack(gp.compileTrack(gp.COURSES.falls))
const staff = staffRun(gp, 'falls', 'easy')!

function solo(seat = 2, road = track) {
  const race = createRace([seat], 1)
  race.difficulty = 'easy'
  gp.initGp(race, road, {
    klass: CLASS.easy,
    laps: 3,
    hazards: true,
    tune: gp.defaultTune(),
    liveTune: false,
    assists: [true, true, true, true],
    autoGas: [false, false, false, false],
    cornering: CORNERING.easy,
  })
  return race
}
/** The computer drives a whole run, `late` seconds after the lights. */
function drive(trial: GrandTrial, race: Race, late = 0) {
  const inputs = new Map()
  let ghosts = 0
  const splits: string[] = []
  for (let i = 0; i < 60 * 420 && !race.done; i++) {
    trial.before(race)
    if (i > 180 + late * 60) inputs.set(2, gp.gpBot(race, 2, 'easy'))
    gp.stepGp(race, inputs)
    trial.update(race, i * 16)
    if (race.gpGhost) ghosts++
    if (trial.split && splits.at(-1) !== trial.split.text)
      splits.push(trial.split.text)
  }
  return { ghosts, splits, result: trial.finish() }
}

describe('ghost tapes', () => {
  it('repeats a run within a few centimetres, full turns included', () => {
    const tape = new GhostTape()
    const at = (t: number) => ({
      seat: 0,
      x: 40 * Math.cos(t / 90) - 300,
      y: 12 + 6 * Math.sin(t / 50),
      z: 40 * Math.sin(t / 90),
      yaw: ((t / 90 + Math.PI) % (2 * Math.PI)) - Math.PI,
      pitch: 0.2 * Math.sin(t / 30),
      roll: -0.1,
      mode: t > 300 ? 'glide' : 'ground',
      inWater: t < 60,
    })
    for (let t = 0; t <= 1200; t++)
      tape.record({ gp: { karts: [at(t)] } } as never, 0, t)
    const text = tape.text()
    // About ten bytes a sample.
    expect(text.length).toBeLessThan(tape.count * 14)
    const read = readTape(text)!
    expect(tapeLength(read)).toBe(1200 / STRIDE + 1)
    for (const t of [0, 7, 65, 299, 601, 1100]) {
      const pose = ghostAt(read, t, 0, 'BEST')!
      const k = at(t)
      expect(Math.hypot(pose.x - k.x, pose.y - k.y, pose.z - k.z)).toBeLessThan(
        0.12,
      )
      expect(Math.cos(pose.yaw - k.yaw)).toBeGreaterThan(0.999)
    }
    expect(ghostAt(read, 30, 0, '')?.mode).toBe('swim')
    expect(ghostAt(read, 400, 0, '')?.mode).toBe('glide')
    expect(ghostAt(read, 1200, 0, '')).toBeNull()
  })
  it('refuses a damaged tape', () => {
    expect(readTape('%%%')).toBeNull()
    expect(readTape('')).toBeNull()
    expect(readTape(btoa('\xff\xff'))).toBeNull()
  })
})

describe('Grand Prix time trial', () => {
  it('has a staff ghost and medals around its time', () => {
    expect(staff.hash).toBe(track.hash)
    expect(staff.marks).toHaveLength(12)
    expect(staff.marks[11]).toBe(staff.ms)
    expect(staff.tape.length).toBeLessThan(60_000)
    const [gold, silver, bronze] = medalTimes(staff.ms, 'easy')
    expect(gold).toBeLessThan(silver)
    expect(silver).toBeLessThan(bronze)
    expect(medalFor(gold, staff.ms, 'easy')).toBe('gold')
    expect(medalFor(bronze + 1, staff.ms, 'easy')).toBeNull()
  })

  it.each(gpKeys)('sets medals on %s that a beginner can win', (key) => {
    const road = trialTrack(gp.compileTrack(gp.COURSES[key]))
    const best = staffRun(gp, key, 'easy')!
    expect(best.marks).toHaveLength(12)
    // Reacts late, wobbles, and never touches an item.
    const race = solo(2, road)
    const recorder = new RunRecorder(2)
    const inputs = new Map<number, Input>()
    const late: Input[] = []
    for (let i = 0; i < 60 * 420 && !race.done; i++) {
      const bot = gp.gpBot(race, 2, 'easy')
      const steer = Math.sign(bot.steer) * Number(Math.abs(bot.steer) > 0.15)
      late.push({ ...bot, steer: i % 90 < 9 ? 0 : steer, use: false })
      inputs.set(2, late.length > 14 ? late.shift()! : late[0])
      gp.stepGp(race, inputs)
      recorder.update(race)
    }
    const time = recorder.ms!
    expect(medalFor(time, best.ms, 'easy')).not.toBeNull()
    expect(medalFor(time, best.ms, 'easy')).not.toBe('gold')
  })

  it('races the staff ghost, then your own best, and forgets both when the road changes', () => {
    const store = box()
    const first = new GrandTrial(store, 'falls', 'easy', track.hash, 2, staff)
    expect(first.rival).toContain('Staff ghost')
    const slow = drive(first, solo(), 25)
    expect(slow.ghosts).toBeGreaterThan(5000)
    expect(slow.splits.length).toBeGreaterThan(3)
    const saved = trialRecords(store, 'falls', 'easy', track.hash)!
    expect(saved.run?.seat).toBe(2)
    expect(saved.lap).toBeLessThan(saved.run!.ms / 3 + 1)

    const second = new GrandTrial(store, 'falls', 'easy', track.hash, 2, staff)
    expect(second.rival).toContain('Your best')
    const fast = drive(second, solo())
    expect(fast.result.title).toMatch(/!/)
    const better = trialRecords(store, 'falls', 'easy', track.hash)!
    expect(better.run!.ms).toBeLessThan(saved.run!.ms)

    // Another level keeps its own records.
    expect(trialRecords(store, 'falls', 'hard', track.hash)).toBeNull()
    expect(trialRecords(store, 'falls', 'easy', 'new road')).toBeNull()
    const moved = new GrandTrial(store, 'falls', 'easy', 'new road', 2, staff)
    expect(moved.rival).toContain('Staff ghost')
  })

  it('leaves alone what was driven when every level had the same class', () => {
    const store = box()
    const at = 'family-kart:grand-prix-trial:1:falls:'
    drive(new GrandTrial(store, 'falls', 'easy', track.hash, 2, staff), solo())
    const save = store.data.get(at + 'easy:picnic')!
    expect(save).toContain(track.hash)
    // The same records, as they were kept before.
    store.data.clear()
    for (const skill of ['easy', 'normal', 'hard'] as const)
      store.data.set(at + skill, save)
    expect(trialRecords(store, 'falls', 'easy')).toBeNull()
    expect(trialRecords(store, 'falls', 'hard')).toBeNull()
    expect(trialRecords(store, 'falls', 'normal')?.run).toBeTruthy()
    const next = new GrandTrial(store, 'falls', 'easy', track.hash, 2, staff)
    expect(next.rival).toContain('Staff ghost')
    expect(store.data.get(at + 'easy')).toBe('null')
  })

  it('has no item boxes, but a mushroom for every lap', () => {
    const race = solo()
    const trial = new GrandTrial(null, 'falls', 'easy', track.hash, 2, null)
    trial.before(race)
    expect(race.gp!.boxes).toHaveLength(0)
    expect(race.gp!.karts[0].item).toBe('mushroom')
    expect(trial.rival).toBe('No ghost')
  })
})
