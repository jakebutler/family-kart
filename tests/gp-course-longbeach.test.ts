import { beforeAll, describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { gpBot, type GpSkill } from '../packages/gp/ai'
import { auditCourse, auditRace } from '../packages/gp/audit'
import {
  BOW,
  CREST,
  LIP,
  longbeachCourse as course,
  SAND,
  SEA0,
  SEA1,
} from '../packages/gp/courses/longbeach'
import { initGp, stepGp } from '../packages/gp/race'
import { at, compileTrack } from '../packages/gp/track'
import { defaultTune } from '../packages/gp/tune'
import { createRace } from '../packages/sim'
import '../packages/view/gp/all'
import { plotCourse } from '../packages/view/gp/plot'
import { capsOf } from '../packages/view/gp/quality'
import { SIGHTS } from '../packages/view/gp/sights'
import { Signs } from '../packages/view/gp/signs'
import { buildWater } from '../packages/view/gp/water'
import { Scenery } from '../packages/view/gp/world'

const track = compileTrack(course)

/** Two ways past a stretch of road: how long each takes, by who took it. */
type Way = {
  name: string
  s0: number
  s1: number
  at: number
  first(lat: number, y: number): boolean
}
const WAYS: Way[] = [
  { name: "Julia's shop", s0: 20, s1: 84, at: 54, first: (l) => l < -8.4 },
  { name: 'high track', s0: 236, s1: 376, at: 306, first: (l) => l < -9 },
  { name: 'sun deck', s0: 622, s1: 790, at: 690, first: (l) => l < -8.8 },
  { name: 'wreck', s0: 792, s1: 866, at: 830, first: (l) => l < 0 },
  { name: 'pier', s0: 975, s1: 1140, at: 1060, first: (_, y) => y > 8 },
]

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1)

/** Races four computer drivers and times both ways of every split. */
function race(skill: GpSkill, cornering: 0 | 1 | 2, seeds: number[]) {
  const ends: number[] = []
  const took = WAYS.map(() => [[], []] as [number[], number[]])
  for (const seed of seeds) {
    const r = createRace([0, 1, 2, 3], seed)
    r.cpu = [0, 1, 2, 3]
    initGp(r, track, {
      klass: 'rally',
      laps: 3,
      hazards: true,
      tune: defaultTune(),
      liveTune: false,
      cornering,
      assists: [false, false, false, false],
      autoGas: [false, false, false, false],
    })
    const gp = r.gp!
    const inputs = new Map<number, Input>()
    const from = WAYS.map(() => [0, 0, 0, 0])
    const pick = WAYS.map(() => [-1, -1, -1, -1])
    const was = [0, 0, 0, 0]
    for (let i = 0; i < 400 * 60 && !r.done; i++) {
      for (let s = 0; s < 4; s++) inputs.set(s, gpBot(r, s, skill))
      stepGp(r, inputs)
      for (const k of gp.karts) {
        if (k.lap < 1) continue
        const [a, s] = [was[k.seat], k.wrapS]
        was[k.seat] = s
        const past = (q: number) => a < q && s >= q && s < q + 20
        WAYS.forEach((w, j) => {
          if (past(w.s0)) {
            from[j][k.seat] = r.tick
            pick[j][k.seat] = -1
          }
          if (past(w.at)) {
            const p = at(track, s, 0)
            const lat =
              (k.x - p.x) * Math.cos(p.yaw) + (k.z - p.z) * Math.sin(p.yaw)
            pick[j][k.seat] = w.first(lat, k.y) ? 0 : 1
          }
          const way = pick[j][k.seat]
          if (past(w.s1) && way >= 0)
            took[j][way].push((r.tick - from[j][k.seat]) / 60)
        })
      }
    }
    for (const k of r.karts)
      ends.push(k.finish === null ? 999 : k.finish / 1000)
  }
  return { ends, took }
}

describe('Retro Row GP', () => {
  const runs = {} as Record<GpSkill, ReturnType<typeof race>>
  beforeAll(() => {
    runs.easy = race('easy', 0, [1, 2, 3])
    runs.normal = race('normal', 1, [1, 2, 3, 4])
    runs.hard = race('hard', 2, [1, 2, 3])
  })

  it('has a road without errors', () => {
    const errors = auditCourse(course).filter((f) => f.level === 'error')
    expect(errors).toEqual([])
  })

  it('brings every driver home on every level', () => {
    for (const { ends } of Object.values(runs))
      expect(Math.max(...ends)).toBeLessThan(215)
  })

  it('is quicker for Expert than for Standard, and for Standard than Family', () => {
    expect(mean(runs.hard.ends)).toBeLessThan(mean(runs.normal.ends))
    expect(mean(runs.normal.ends)).toBeLessThan(mean(runs.easy.ends))
  })

  it('has two good ways past each split', () => {
    WAYS.forEach((w, j) => {
      const all = Object.values(runs).map((r) => r.took[j])
      const [a, b] = [0, 1].map((k) => all.flatMap((t) => t[k]))
      const share = a.length / (a.length + b.length)
      expect(share, `${w.name}: share`).toBeGreaterThan(0.12)
      expect(share, `${w.name}: share`).toBeLessThan(0.88)
      expect(Math.abs(mean(a) - mean(b)), `${w.name}: gap`).toBeLessThan(1.1)
    })
  })

  it('keeps the race open', () => {
    const r = auditRace(course, [11, 23, 37])
    expect(r.leads).toBeGreaterThan(2)
    expect(r.rescues).toBeLessThan(0.2)
    expect(r.quiet.seconds).toBeLessThan(5)
    // The bold lanes are worth having, and so are the safe ones.
    for (const share of r.used.decks) {
      expect(share).toBeGreaterThan(0.12)
      expect(share).toBeLessThan(0.88)
    }
  })

  it('rides like a coaster', () => {
    const y = (s: number) => at(track, s, 0).y
    // Up the hill, over the top, and down in the length of a breath.
    expect(y(CREST) - y(100)).toBeGreaterThan(20)
    expect(y(CREST) - y(306)).toBeGreaterThan(18)
    // Off a real bow into real water, then out of the top of a wave.
    expect(y(BOW)).toBeGreaterThan(14)
    expect(y((SEA0 + SEA1) / 2)).toBeLessThan(-8)
    expect(y(LIP)).toBeGreaterThan(14)
    expect(y(SAND)).toBeLessThan(3)
  })

  it('changes on the last lap', () => {
    const last = track.hazards.filter((h) => h.lap0 === 3)
    expect(last.map((h) => h.look)).toEqual(['rush', 'pinball'])
    // The ship is under way, so her bow throws everybody further.
    const extra = track.pads.filter((p) => p.lap0 === 3)
    expect(extra.length).toBeGreaterThan(1)
    for (const p of extra) expect(p.s).toBeGreaterThan(BOW - 30)
  })

  it('says something kind or silly to whoever runs into things', () => {
    for (const h of track.hazards) {
      if (h.kind === 'wind' || h.kind === 'zone') continue
      const text = h.ouch ?? h.cheer ?? ''
      expect(text, h.look).toMatch(/^.{4,18}$/)
    }
  })

  it('knows what can be seen of its scenery as it is now', async () => {
    const caps = capsOf(false, 'high')
    const { stage, theme, plot } = plotCourse(track, caps, new Signs())
    const sight = await SIGHTS.longbeach()
    // If this fails, everything still shows, but slower.
    // Run: node tools/gp-sight.mjs longbeach
    expect(new Scenery(plot, caps.detail, false, sight).sighted).toBe(true)
    expect(buildWater(stage, theme, sight.water).pieces.sighted).toBe(true)
  })
})
