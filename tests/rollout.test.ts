import { describe, expect, it } from 'vitest'
import { COURSES } from '../packages/gp/courses'
import {
  blankFrame,
  compileTrack,
  frameOf,
  groundHeight,
  project,
  sampleAt,
} from '../packages/gp/track'
import type { GpKart, GpSample } from '../packages/gp/types'
import { HZ, type Race } from '../packages/sim'
import { rollOut } from '../packages/view/gp/rollout'

const GO = 180

describe.each(Object.entries(COURSES))(
  'after the finish of %s',
  (_, course) => {
    const track = compileTrack(course)
    const line = frameOf(
      sampleAt(track, 0.2, {} as GpSample),
      1,
      0,
      blankFrame(),
    )
    // Four who cross the line at the same place, a fifth of a second apart.
    const speed = 24
    const race = (seconds: number, home = 4) =>
      ({
        tick: GO + (60 + seconds) * HZ + 1,
        karts: [0, 1, 2, 3].map((seat) => ({
          seat,
          finish: seat < home ? 60000 + seat * 200 : null,
        })),
        gp: {
          tune: { countdownTicks: GO },
          karts: [0, 1, 2, 3].map((seat) => ({
            seat,
            x: line.x,
            y: line.y,
            z: line.z,
            vx: line.fx * speed,
            vy: 0,
            vz: line.fz * speed,
            yaw: Math.atan2(line.fx, -line.fz),
            yawRate: 0,
            roll: 0,
            wrapS: 0.2,
            boostTicks: 40,
            mode: 'ground',
          })),
        },
      }) as unknown as Race
    const shown = (seconds: number, home?: number) =>
      rollOut(race(seconds, home), track).gp!.karts
    const apart = (p: GpKart, q: GpKart) =>
      Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)

    it('gives everybody a place of their own, the winner furthest', () => {
      const karts = shown(6)
      for (const p of karts)
        for (const q of karts)
          if (p !== q) expect(apart(p, q)).toBeGreaterThan(5)
      const far = karts.map((k) => k.wrapS)
      expect([...far].sort((p, q) => q - p)).toEqual(far)
      for (const k of karts) {
        const hit = project(track, k.x, k.y, k.z, -1, 0)
        expect(Math.abs(k.y - groundHeight(track, hit, k.y))).toBeLessThan(0.2)
        expect(k.boostTicks).toBe(0)
      }
    })

    it('leaves the line without a jump, and leaves the others alone', () => {
      let was = shown(0)
      expect(apart(was[0], { x: line.x, y: line.y, z: line.z } as GpKart)).toBe(
        0,
      )
      for (let t = 1; t < 5 * HZ; t++) {
        const now = shown(t / HZ)
        for (const [i, k] of now.entries())
          expect(apart(k, was[i])).toBeLessThan(0.62)
        was = now
      }
      const some = race(5, 1)
      expect(rollOut(some, track).gp!.karts.slice(1)).toEqual(
        some.gp!.karts.slice(1),
      )
    })
  },
)
