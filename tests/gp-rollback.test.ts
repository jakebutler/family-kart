import { describe, expect, it } from 'vitest'
import type { Input } from '../packages/contracts'
import { COURSES } from '../packages/gp/courses'
import { compileTrack } from '../packages/gp/track'
import { drive, put, startAt } from './gp-drive'

/** Every flight that a course throws its karts over. */
const flights = Object.values(COURSES).flatMap((course) =>
  (course.rides ?? [])
    .filter((r) => r.kind === 'cannon')
    .map((r) => ({ course, name: `${course.key} ${r.s0}`, end: r.s1 })),
)

describe('rolling backwards', () => {
  it.each(flights)(
    'never takes a kart back down the flight of $name',
    ({ course, end }) => {
      const track = compileTrack(course)
      const run = (speed: number, input: Partial<Input>, turned = 0) => {
        const race = startAt(track, 600, { hazards: false })
        const k = race.gp!.karts[0]
        put(track, k, end + 3, 0, speed)
        k.yaw += turned
        let least = Infinity
        const events = drive(race, 480, input, (o) => {
          least = Math.min(least, o.wrapS)
        })
        expect(least).toBeGreaterThan(end - 1)
        expect(events.some((e) => e.kind === 'launch')).toBe(false)
        return k
      }
      // It landed and holds the brake for too long, or was knocked back.
      run(20, { brake: true })
      run(-6, {})
      // Turned right round with the gas on, it finds its way again.
      const k = run(-6, { gas: true }, Math.PI)
      expect(k.wrapS).toBeGreaterThan(end + 10)
    },
  )

  it('does not happen on any hill unless the driver asks for it', () => {
    for (const course of Object.values(COURSES)) {
      const track = compileTrack(course)
      const race = startAt(track, 600, { hazards: false })
      const k = race.gp!.karts[0]
      // Rides and mag roads move a kart by themselves.
      const own = (s: number) =>
        (course.rides ?? []).some(
          (r) => r.kind !== 'gravity' && s > r.s0 - 30 && s < r.s1 + 6,
        )
      for (let s = 6; s < track.lapLength - 40; s += 12) {
        if (own(s) || track.samples[Math.round(s / 2)].ty < 0.05) continue
        put(track, k, s, 0, 0)
        drive(race, 90)
        expect(k.wrapS, `${course.key} at ${s} m`).toBeGreaterThan(s - 0.5)
      }
    }
  })

  it('still lets the brake back a kart up', () => {
    const track = compileTrack(COURSES.segundo)
    const race = startAt(track, 600, { hazards: false })
    const k = race.gp!.karts[0]
    put(track, k, 540, 0, 0)
    drive(race, 120, { brake: true })
    expect(k.wrapS).toBeLessThan(535)
  })
})
