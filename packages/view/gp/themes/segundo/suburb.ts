// The city beyond the edge of the ground. Only those who fly see it: a quilt of
// lawns and streets, a few hundred roofs, and at night their lamps.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { pick } from '../../course'
import { hash, ink, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import { BED, inland, LAWN, SAND } from './ground'

const CELL = 58
/** How far it goes on. Beyond that is haze. */
const REACH = 620
/** The ground reaches so far beyond the course. A strip lies under its edge. */
const PAD = 150 - 34

const ROOFS = ['#c96f4a', '#b85a3c', '#d9a066', '#8f9aa6', '#e8e0d0', '#a9674a']
const WALLS = '#f1e7d6'

export function* suburb(stage: Stage) {
  const { land } = stage
  const [x0, x1] = [land.x0 - PAD, land.x1 + PAD]
  const [z0, z1] = [land.z0 - PAD, land.z1 + PAD]
  const under = (x: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1
  const high = (x: number, z: number) =>
    inland(x, z) < 6 ? -3 : land.height(x, z) - (under(x, z) ? 5 : 0.4)
  const nx = Math.ceil((x1 - x0 + REACH * 2) / CELL)
  const nz = Math.ceil((z1 - z0 + REACH * 2) / CELL)
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [ax, az] = [x0 - REACH + i * CELL, z0 - REACH + j * CELL]
      const [bx, bz] = [ax + CELL, az + CELL]
      if (under(ax, az) && under(bx, bz) && under(ax, bz) && under(bx, az))
        continue
      const [mx, mz] = [ax + CELL / 2, az + CELL / 2]
      const deep = inland(mx, mz)
      if (deep < -20) {
        // The bed of the bay goes on below the water, as far as one can see.
        const at = (x: number, z: number) =>
          land.height(
            Math.max(x0 + 1, Math.min(x1 - 1, x)),
            Math.max(z0 + 1, Math.min(z1 - 1, z)),
          ) - 0.5
        const bed = ink(pick(BED, i * 3.3 + j * 5.7))
        stage.plot.both(S.runway - 10, (b) => {
          b.kind = KIND.sand
          const v = [
            [ax, az],
            [bx, az],
            [ax, bz],
            [bx, bz],
          ].map(([x, z]) => b.vert(x, Math.min(-2, at(x, z)), z, bed))
          b.tri(v[0], v[2], v[1])
          b.tri(v[1], v[2], v[3])
          b.kind = KIND.plain
        })
        continue
      }
      const y = [
        high(ax, az),
        high(bx, az),
        high(ax, bz),
        high(bx, bz),
      ] as const
      const seed = i * 7.3 + j * 3.1
      const sandy = deep < 34
      const tone = ink(pick(sandy ? SAND : LAWN, seed))
      const mid = (y[0] + y[1] + y[2] + y[3]) / 4
      stage.plot.both(S.runway - 10, (b) => {
        b.kind = sandy ? KIND.sand : KIND.lawn
        const p = b.vert(ax, y[0], az, tone, 0.95)
        const q = b.vert(bx, y[1], az, tone, 1)
        const r = b.vert(ax, y[2], bz, tone, 1)
        const s = b.vert(bx, y[3], bz, tone, 0.95)
        b.tri(p, r, q)
        b.tri(q, r, s)
        b.kind = KIND.plain
        if (sandy || under(mx, mz)) return
        // A street along two sides of every block.
        const grey = ink('#767d86')
        const lane = (
          x: number,
          z: number,
          y0: number,
          dx: number,
          dz: number,
          y1: number,
        ) => {
          const [ox, oz] = dx ? [0, 3.4] : [3.4, 0]
          const c = [
            b.vert(x - ox, y0 + 0.5, z - oz, grey),
            b.vert(x + dx - ox, y1 + 0.5, z + dz - oz, grey),
            b.vert(x + ox, y0 + 0.5, z + oz, grey),
            b.vert(x + dx + ox, y1 + 0.5, z + dz + oz, grey),
          ]
          if (dx) {
            b.tri(c[0], c[2], c[1])
            b.tri(c[1], c[2], c[3])
          } else {
            b.tri(c[0], c[1], c[2])
            b.tri(c[1], c[3], c[2])
          }
        }
        lane(ax, az, y[0], CELL, 0, y[1])
        lane(ax, az, y[0], 0, CELL, y[2])
        b.glow = 1
        b.box('#ffd28a', ax + 4, y[0] + 4, az + 4, 1.4, 1, 1.4)
        b.glow = 0
        for (let k = 0; k < 4; k++) {
          const h = hash(seed + k * 11.7)
          if (h < 0.18) continue
          const x = ax + CELL * (k % 2 ? 0.7 : 0.32) + h * 4
          const z = az + CELL * (k > 1 ? 0.7 : 0.32) - h * 3
          const tall = h > 0.93 ? 16 : 5 + h * 2
          const [w, d] = h > 0.5 ? [13, 9.6] : [9.6, 12]
          b.box(WALLS, x, mid + tall / 2 - 2, z, w, tall + 2, d)
          b.box(
            ROOFS[Math.floor(h * 97) % ROOFS.length],
            x,
            mid + tall - 0.6,
            z,
            w + 1.6,
            1.4,
            d + 1.6,
          )
        }
      })
    }
    yield 'suburb'
  }
  yield 'suburb'
}
