import * as T from 'three'
import type { Block } from '../../../battle'
import { type Bag, hash, KIND } from '../../gp/mesh'
import { joint } from '../../gp/rig'
import { ball, hoop, lathe } from '../../gp/shapes'
import { SKIES } from '../../gp/skies'
import type { ArenaLook } from '../site'
import { at, castOf, drums, solid, spinners, tree, wedge } from '../stock'

const RED = '#e8433a'
const CREAM = '#fff3dc'
const TEAL = '#1fa7a0'
const GOLD = '#ffc83c'

/** A round roof with stripes, horses on poles and a floor that turns. */
const carousel = (blk: Block) => (far: boolean) => {
  const root = new T.Group()
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 12 : 24
    b.kind = KIND.gloss
    lathe(
      b,
      (_, i) => (i % 2 ? RED : CREAM),
      0,
      0,
      0,
      [
        [blk.r, -0.1],
        [blk.r, blk.y1 - 0.06],
        [blk.r - 0.1, blk.y1],
      ],
      n,
    )
    b.kind = KIND.wood
    lathe(
      b,
      (_, i) => (i % 2 ? '#e9c98f' : '#d9b173'),
      0,
      0,
      0,
      [
        [blk.r - 0.1, blk.y1],
        [1.4, blk.y1],
      ],
      n,
    )
    b.kind = KIND.gloss
  })
  return root
}

function hedge(b: Bag, blk: Block, far: boolean) {
  at(b, blk, 0)
  b.kind = KIND.leaf
  b.box('#2f7a36', 0, blk.y1 / 2, 0, 2 * blk.hx, blk.y1, 2 * blk.hz)
  if (far) return
  const n = Math.round(blk.hx * blk.hz * 6)
  for (let i = 0; i < n; i++) {
    const s = i * 7.3 + (blk.x + 90) * 3
    const x = (hash(s) * 2 - 1) * blk.hx
    const z = (hash(s + 1) * 2 - 1) * blk.hz
    b.lump('#3a8c3f', x, blk.y1 - 0.05, z, 0.5, 0.34, 0.5, s, 1, '#6fbf4e')
  }
}

export const PARK_LOOK: ArenaLook = {
  sky: [
    { ...SKIES.noon, near: 90, far: 330 },
    { ...SKIES.sunset, near: 70, far: 300 },
  ],
  build(site) {
    const [room] = site.def.rooms
    site.floor(
      0,
      2,
      (x, z, gap) =>
        gap < 2.5
          ? '#e9d9b0'
          : Math.hypot(x, z) < 9
            ? '#ffd27a'
            : (Math.round(x / 4) + Math.round(z / 4)) % 2
              ? '#5fb8d8'
              : '#6cc4e2',
      KIND.plain,
      1.5,
    )
    for (const [blk, , r] of site.still())
      site.both(r, (b, far) => {
        if (blk.look === 'pole') {
          at(b, blk, 0)
          b.kind = KIND.gloss
          lathe(
            b,
            (ring) => (ring % 2 ? CREAM : RED),
            0,
            0,
            0,
            [
              [blk.r, 0],
              [blk.r, 1.2],
              [blk.r * 0.86, 1.4],
              [blk.r * 0.86, 4.6],
              [blk.r, 4.8],
              [blk.r, 6],
              [0, 6.2],
            ],
            16,
          )
        } else if (blk.look === 'hedge') hedge(b, blk, far)
        else if (blk.look === 'ramp') {
          b.kind = KIND.wood
          wedge(b, blk, GOLD, '#f0b64a')
        } else {
          b.kind = KIND.wood
          solid(b, blk, '#b5793f')
        }
        b.kind = KIND.plain
      })
    // The rim: a low wall of stripes with a rounded cap.
    const { hx, hz, corner: c } = room
    const path: [number, number][] = []
    for (const [sx, sz, from] of [
      [1, -1, 0],
      [1, 1, 1],
      [-1, 1, 2],
      [-1, -1, 3],
    ])
      for (let i = 0; i <= 8; i++) {
        const a = ((from + i / 8) * Math.PI) / 2
        path.push([
          sx * (hx - c) + Math.sin(a) * c,
          sz * (hz - c) - Math.cos(a) * c,
        ])
      }
    path.push(path[0])
    site.both(0, (b) => {
      let k = 0
      for (let i = 0; i + 1 < path.length; i++) {
        const [x0, z0] = path[i]
        const [x1, z1] = path[i + 1]
        const long = Math.hypot(x1 - x0, z1 - z0)
        const n = Math.max(1, Math.round(long / 2))
        const yaw = Math.atan2(x1 - x0, -(z1 - z0))
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5) / n
          b.place(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u, yaw)
          b.kind = KIND.gloss
          b.box(k++ % 2 ? RED : CREAM, 0.45, 0.4, 0, 0.9, 1.2, long / n + 0.02)
        }
      }
    })
    const [near, distant] = site.bags(0)
    for (const [b, far] of [
      [near, false],
      [distant, true],
    ] as const)
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * Math.PI * 2
        const x = Math.cos(a) * (hx + 7 + hash(i) * 14)
        const z = Math.sin(a) * (hz + 6 + hash(i * 3) * 12)
        b.place(x, 0, z, hash(i) * 6)
        tree(
          b,
          far,
          5 + hash(i * 7) * 4,
          2.4 + hash(i * 5),
          '#3f9a44',
          '#8fd35c',
          i,
        )
        b.home()
      }
    site.both(0, (b) => {
      b.kind = KIND.leaf
      b.home()
      b.box('#58ad48', 0, -0.35, 0, 190, 0.3, 170)
      b.kind = KIND.plain
    })
  },
  cast(site, phone) {
    return castOf([
      ...spinners(site, phone, carousel),
      ...drums(site, phone, (b, blk) => {
        b.kind = KIND.gloss
        lathe(
          b,
          (ring) => [TEAL, CREAM, TEAL, CREAM, GOLD][ring] ?? GOLD,
          0,
          0,
          0,
          [
            [blk.r * 0.86, 0],
            [blk.r, 0.5],
            [blk.r, 1.1],
            [blk.r, 1.6],
            [blk.r * 0.8, blk.y1 - 0.2],
            [0, blk.y1],
          ],
          20,
        )
        b.place(0, 0.8, 0, 0, 1, Math.PI / 2)
        hoop(b, '#ffffff', 0, 0, 0, blk.r + 0.06, 0.12, 0.3, 24)
        b.home()
        ball(b, RED, 0, blk.y1 + 0.2, 0, 0.5)
      }),
    ])
  },
}
