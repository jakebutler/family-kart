import { describe, expect, it } from 'vitest'
import { auditCourse, auditRace } from '../packages/gp/audit'
import { COURSES } from '../packages/gp/courses'
import { compileTrack } from '../packages/gp/track'

// Every course in the registry has to pass, so a new one needs no new test.
// For the warnings as well, run `node tools/gp-audit.mjs <key>`.
// A starter loop has no finish line yet. Its author adds one, and then it counts.
const all = Object.entries(COURSES)
const built = all.filter(([, c]) => c.checkpoints.some((p) => p.kind === 'lap'))

for (const [key, course] of all)
  if (!built.some(([k]) => k === key))
    it.todo(`course ${key}: build ${course.name}`)

describe.each(built)('course %s', (key, course) => {
  it('answers to its own name', () => {
    expect(course.key).toBe(key)
    expect(course.name).toBeTruthy()
    expect(course.laps).toBe(3)
  })

  it('compiles the same way every time', () => {
    expect(compileTrack(course).hash).toBe(compileTrack(course).hash)
  })

  it('has no errors in its road, pickups and hazards', () => {
    const errors = auditCourse(course).filter((f) => f.level === 'error')
    expect(errors.map((f) => `${f.s} m: ${f.message}`)).toEqual([])
  })

  it('races well between CPU drivers', () => {
    const r = auditRace(course, [11, 23])
    expect(r.lost).toBe(0)
    // Seconds. Two and a half to three minutes is the aim.
    expect(r.finish.mean).toBeGreaterThan(130)
    expect(r.finish.mean).toBeLessThan(215)
    expect(r.spread).toBeLessThan(40)
    expect(r.rescues).toBeLessThan(0.5)
    expect(r.walls).toBeLessThan(4)
    expect(r.quiet.seconds).toBeLessThan(10)
  })

  it('can be driven on Expert, which has the tightest bends', () => {
    const r = auditRace(course, [5], { cornering: 2, skill: 'hard' })
    expect(r.lost).toBe(0)
    expect(r.rescues).toBeLessThan(0.5)
  })
})
