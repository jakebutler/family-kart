import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { COURSES } from '../packages/gp/courses'
import {
  blankFrame,
  compileTrack,
  frameOf,
  sampleAt,
} from '../packages/gp/track'
import type { GpKart, GpSample } from '../packages/gp/types'
import { Flyover, reel } from '../packages/view/gp/flyover'

const row = [0, 1, 2, 3].map((i) => ({ wrapS: -i, x: i, y: 0, z: i, yaw: 0 }))

describe.each(Object.entries(COURSES))('the look round %s', (_, course) => {
  const track = compileTrack(course)
  const takes = reel(track)
  const cam = new T.PerspectiveCamera()
  const up = new T.Vector3()
  const way = new T.Vector3()
  const fly = new Flyover(track, false, takes)
  const span = fly.home / takes.length

  it('stands upright over the road, and looks along it', () => {
    expect(takes.length).toBeGreaterThan(0)
    for (const [n, take] of takes.entries())
      for (const u of [0.05, 0.35, 0.65, 0.95]) {
        fly.aim(cam, (n + u) * span, row as GpKart[])
        cam.updateMatrixWorld()
        const s = take.s0 + (take.s1 - take.s0) * u
        const lap = track.lapLength
        const p = sampleAt(track, ((s % lap) + lap) % lap, {} as GpSample)
        const f = frameOf(p, 0, 0, blankFrame())
        const where = `${take.word || 'a view'} at ${s.toFixed(0)} m`
        // The top of the picture is where the road's own up is.
        up.set(0, 1, 0).applyQuaternion(cam.quaternion)
        cam.getWorldDirection(way)
        if (take.air) {
          const level = Math.abs(way.x * up.z - way.z * up.x)
          const flat = Math.hypot(way.x, way.z)
          expect(level, `${where}, level`).toBeLessThan(0.02)
          // A rocket is followed 54 degrees up. Straight up or down there
          // would be no telling which way the picture stands.
          expect(flat, `${where}, not too steep`).toBeGreaterThan(0.5)
        } else {
          const upright = up.x * f.ux + up.y * f.uy + up.z * f.uz
          expect(upright, `${where}, upright`).toBeGreaterThan(0.6)
          const along = way.x * f.fx + way.y * f.fy + way.z * f.fz
          expect(along, `${where}, ahead`).toBeGreaterThan(0.5)
        }
        const q = cam.position
        const high =
          (q.x - f.x) * f.ux + (q.y - f.y) * f.uy + (q.z - f.z) * f.uz
        expect(high, `${where}, above`).toBeGreaterThan(1)
      }
  })

  it('never jerks between two cuts', () => {
    const was = new T.Vector3()
    const step = 1 / 30
    for (const [n, take] of takes.entries())
      for (let t = 0.01; t < span - 0.01; t += step) {
        fly.aim(cam, n * span + t, row as GpKart[])
        cam.getWorldDirection(way)
        const turn = t > step ? way.angleTo(was) * T.MathUtils.RAD2DEG : 0
        const where = `${take.word || 'a view'} after ${t.toFixed(2)} s`
        expect(turn, where).toBeLessThan(9)
        was.copy(way)
      }
  })

  it('looks at the drivers with a level horizon', () => {
    fly.aim(cam, fly.home + 1, row as GpKart[])
    cam.updateMatrixWorld()
    up.set(1, 0, 0).applyQuaternion(cam.quaternion)
    expect(Math.abs(up.y)).toBeLessThan(0.01)
  })
})
