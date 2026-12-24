import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { fallsCourse } from '../packages/gp/courses/falls'
import { compileTrack } from '../packages/gp/track'
import { Bag, withFine } from '../packages/view/gp/mesh'
import { capsOf } from '../packages/view/gp/quality'
import { fineOf, Plot, reachOf, Scenery } from '../packages/view/gp/scenery'

const track = compileTrack(fallsCourse)

/** A camera at `z` metres that looks along -z. */
function lens(x: number, y: number, z: number) {
  const cam = new T.PerspectiveCamera(60, 1.6, 0.1, 2000)
  cam.position.set(x, y, z)
  cam.updateMatrixWorld()
  return cam
}

describe('what a camera gets of the scenery', () => {
  const caps = capsOf(false, 'high')
  const plot = new Plot(track, undefined, fineOf(caps))
  const p = track.samples[60]
  const [near, far] = plot.at(p.s)
  near.box('#ff0000', p.x, p.y + 4, p.z, 3, 1, 3)
  far.box('#ff0000', p.x, p.y + 4, p.z, 3, 1, 3)
  const scenery = new Scenery(plot, false)
  const reach = reachOf(caps, false)
  const from = (d: number) =>
    scenery.view(lens(p.x, p.y + 4, p.z + d), 900, reach)

  it('is bevelled near by, plain from farther off, and the same shape', () => {
    // Six faces, twelve edges and eight corners.
    expect(from(6)).toBe(6 * 2 + 12 * 2 + 8)
    expect(from(reach.near + 10)).toBe(12)
    expect(from(reach.far + 80)).toBe(12)
  })

  it('leaves out what is behind it or past the haze', () => {
    expect(from(-10)).toBe(0)
    expect(scenery.view(lens(p.x, p.y + 4, p.z + 99), 50, reach)).toBe(0)
  })

  it('casts a plain shadow', () => {
    expect(scenery.solid.drawRange.count / 3).toBe(12)
  })
})

describe('a room', () => {
  const caps = capsOf(false, 'high')
  const p = track.samples[60]
  const from = (s: number, sees: [number, number][]) => {
    const plot = new Plot(track, undefined, fineOf(caps))
    plot.rooms = [{ s0: p.s - 20, s1: p.s + 60, sees }]
    plot.at(p.s)[0].box('#ff0000', p.x, p.y + 4, p.z, 3, 1, 3)
    const scenery = new Scenery(plot, false)
    const eye = lens(p.x, p.y + 4, p.z + 70)
    return scenery.view(eye, 900, reachOf(caps, false), scenery.roomAt(s))
  }

  it('hides what cannot be seen from its stretch of road', () => {
    expect(from(p.s, [[p.s - 9, p.s + 9]])).toBe(12)
    expect(from(p.s, [[p.s + 90, p.s + 200]])).toBe(0)
    expect(from(p.s + 80, [[p.s + 90, p.s + 200]])).toBe(12)
  })
})

describe('shapes', () => {
  const sides = (away: number, size = 1) =>
    withFine(1, () => {
      const b = new Bag()
      b.reach = () => away
      b.place(0, 0, 0, 0, size)
      b.tube('#ffffff', 0, 0, 0, 1, 0, 3, 0, 1, 6, false)
      return b.idx.length / 6
    })

  it('get as many sides as can be seen', () => {
    expect(sides(0)).toBeGreaterThan(24)
    expect(sides(0, 0.05)).toBeLessThan(12)
    expect(sides(200)).toBeLessThan(sides(10))
  })

  it('stay as asked without fineness', () => {
    const b = new Bag()
    b.tube('#ffffff', 0, 0, 0, 1, 0, 3, 0, 1, 6, false)
    b.box('#ffffff', 0, 0, 0, 1, 1, 1)
    expect(b.idx.length / 3).toBe(12 + 12)
    expect(b.mid.length).toBe(0)
  })

  it('face outwards, every one of them', () => {
    withFine(1, () => {
      const b = new Bag()
      const sphere = new T.IcosahedronGeometry(1, 0)
      const draw = [
        () => b.box('#ffffff', 0, 0, 0, 1, 1, 1),
        () => b.box('#ffffff', 0, 0, 0, 2, 1, 1, { x: 0.4, y: 1, z: 2 }),
        () => b.tube('#ffffff', 0, -1, 0, 0.4, 0, 1, 0, 0.6, 6),
        () => b.cone('#ffffff', 0, -0.3, 0, 1, 1.4, 7),
        () => b.cone('#ffffff', 0, -0.3, 0, 1, 1.4, 4),
        () => b.lump('#ffffff', 0, 0, 0, 1, 1, 1, 3, 1),
        () => b.geo(sphere, '#ffffff'),
      ]
      for (const [n, make] of draw.entries()) {
        const at = b.idx.length
        const mid = b.mid.length
        make()
        for (const [list, from] of [
          [b.idx, at],
          [b.mid, mid],
        ] as const)
          for (let i = from; i < list.length; i += 3) {
            const [p, q, r] = [0, 1, 2].map((k) =>
              new T.Vector3().fromArray(b.pos.raw, list.raw[i + k] * 3),
            )
            const out = q.clone().sub(p).cross(r.clone().sub(p))
            const from = p.clone().add(q).add(r)
            expect(out.dot(from), `shape ${n}`).toBeGreaterThan(-1e-6)
          }
      }
    })
  })
})
