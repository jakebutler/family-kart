import { describe, expect, it } from 'vitest'
import { PLANTS } from '../packages/view/gp/foliage'
import { Bag, geometryOf, KIND } from '../packages/view/gp/mesh'
import { grainOf } from '../packages/view/gp/normals'
import { lathe } from '../packages/view/gp/shapes'

function corners(b: Bag) {
  const g = geometryOf([b])
  const n = g.getAttribute('normal')
  const p = g.getAttribute('position')
  return Array.from({ length: g.index!.count }, (_, i) => {
    const v = g.index!.getX(i)
    return {
      at: [p.getX(v), p.getY(v), p.getZ(v)],
      n: [n.getX(v), n.getY(v), n.getZ(v)],
      grain: Math.round(n.getW(v) * 127),
    }
  })
}
const dot = (a: number[], b: number[]) =>
  a.reduce((sum, v, i) => sum + v * b[i], 0)

/** A bare cuboid, whose faces share their corners. */
function cube(b: Bag) {
  const v = Array.from({ length: 8 }, (_, i) =>
    b.vert(i & 1, (i >> 1) & 1, (i >> 2) & 1, { r: 1, g: 1, b: 1 } as never),
  )
  for (const [p, q, r, s] of [
    [0, 4, 6, 2],
    [5, 1, 3, 7],
    [1, 0, 2, 3],
    [4, 5, 7, 6],
    [2, 6, 7, 3],
    [0, 1, 5, 4],
  ])
    b.idx.push(v[p], v[q], v[r], v[p], v[r], v[s])
}

describe('normals', () => {
  it('splits the corners of a cube and keeps its faces flat', () => {
    const b = new Bag()
    cube(b)
    const all = corners(b)
    expect(all).toHaveLength(36)
    for (const { n, grain } of all) {
      expect(Math.max(...n.map(Math.abs))).toBeCloseTo(1, 3)
      expect(grain).toBeGreaterThan(0)
    }
  })

  it('shades a turned shape as round, all the way about', () => {
    const b = new Bag()
    lathe(
      b,
      '#fff',
      0,
      0,
      0,
      [
        [1, 0],
        [1, 2],
      ],
      16,
    )
    for (const { at, n } of corners(b)) {
      expect(n[1]).toBeCloseTo(0, 2)
      expect(dot(n, [at[0], 0, at[2]])).toBeGreaterThan(0.99)
    }
  })

  it('lets the pen ask for facets', () => {
    const b = new Bag()
    b.crease = 0
    lathe(
      b,
      '#fff',
      0,
      0,
      0,
      [
        [1, 0],
        [1, 2],
      ],
      16,
    )
    for (const { at, n } of corners(b))
      expect(dot(n, [at[0], 0, at[2]])).toBeLessThan(0.99)
  })

  it('gives both sides of a leaf their own normal', () => {
    const b = new Bag()
    b.kind = KIND.leaf
    b.sway = 0.1
    const c = { r: 1, g: 1, b: 1 } as never
    const v = [b.vert(0, 0, 0, c), b.vert(1, 0, 0, c), b.vert(0, 1, 0, c)]
    b.idx.push(v[0], v[1], v[2], v[0], v[2], v[1])
    expect(corners(b).map(({ n }) => n[2])).toEqual([1, 1, 1, -1, -1, -1])
  })

  it('tells how the grain of a face lies', () => {
    expect(grainOf(0, 0, 1, 1, 0, 0)).toBe(1)
    expect(grainOf(0, 0, 1, 0, 1, 0)).toBe(64)
    expect(grainOf(0, 0, 1, 0, -1, 0)).toBe(64)
    expect(grainOf(0, 1, 0, 1, 0, 0)).toBe(1)
  })

  it('moves only the stamps that came after the mark', () => {
    const b = new Bag()
    b.keep = true
    b.box('#ffffff', 0, 0, 0, 1, 1, 1)
    b.stamp(PLANTS.fir, { x: 1 })
    const from = b.pos.length
    b.stamp(PLANTS.fir, { x: 2 })
    b.box('#ffffff', 3, 0, 0, 1, 1, 1)
    b.stamp(PLANTS.fir, { x: 4 })
    b.rework(from, (v) => v.setX(v.x + 100))
    expect(b.stamps.map((s) => s.at.x)).toEqual([1, 102, 104])
  })
})
