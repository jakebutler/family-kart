import type { Block } from '../../../battle'
import { type Bag, hash, KIND } from '../../gp/mesh'
import { hoop, lathe, pipe } from '../../gp/shapes'
import { SKIES } from '../../gp/skies'
import type { ArenaLook } from '../site'
import { at, castOf, solid, tree, wedge } from '../stock'

const HOUSES = [
  '#f3b6c0',
  '#bfe0d8',
  '#ffe39a',
  '#c9c2ef',
  '#ffc79a',
  '#bcdcf4',
]
const SNOW = '#eef4fb'
const TINT: Record<string, [kind: number, color: string]> = {
  path: [KIND.rock, '#8b8f96'],
  rock: [KIND.rock, '#7d828a'],
  ledge: [KIND.rock, '#868b93'],
  boulder: [KIND.rock, '#8d9299'],
  shedwall: [KIND.wood, '#b5533c'],
  shedroof: [KIND.wood, '#c9c4b8'],
  crates: [KIND.wood, '#d79a4e'],
  planks: [KIND.wood, '#c49a63'],
  pier: [KIND.wood, '#c8a06a'],
  pile: [KIND.wood, '#7f6242'],
  hut: [KIND.wood, '#4fb0c6'],
  pillar: [KIND.gloss, '#d8372f'],
  pagoda: [KIND.gloss, '#3a8f6a'],
}

function draw(b: Bag, blk: Block, far: boolean) {
  const seed = blk.x * 1.3 + blk.z
  switch (blk.look) {
    case 'fir':
      at(b, blk, 0)
      b.kind = KIND.leaf
      for (let i = 0; i < 4; i++)
        b.cone(
          i % 2 ? '#2f6b46' : '#37784e',
          0,
          0.8 + i * 1.05,
          0,
          1.7 - i * 0.36,
          1.9,
          far ? 7 : 12,
        )
      b.kind = KIND.wood
      b.tube('#6b4a30', 0, -0.2, 0, 0.3, 0, 1.2, 0, 0.24)
      break
    case 'orange':
      at(b, blk, 0)
      tree(b, far, blk.y1, 1.5, '#2f8a3c', '#66b84a', seed)
      if (!far)
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4
          const y = blk.y1 * (0.55 + 0.35 * hash(seed + i))
          b.kind = KIND.gloss
          b.lump(
            '#ff9a1f',
            Math.cos(a) * 1.35,
            y,
            Math.sin(a) * 1.35,
            0.17,
            0.17,
            0.17,
            i,
            1,
          )
        }
      break
    case 'palm':
      at(b, blk, 0)
      b.kind = KIND.wood
      b.tube('#9a7a52', 0, -0.2, 0, 0.32, 0.3, blk.y1, 0, 0.2, 8)
      b.kind = KIND.leaf
      for (let i = 0; i < (far ? 5 : 9); i++) {
        const a = (i / (far ? 5 : 9)) * Math.PI * 2
        pipe(
          b,
          '#3f9a55',
          [0, 0.4, 0.8, 1].map((u) => [
            0.3 + Math.cos(a) * 2.3 * u,
            blk.y1 + 0.5 * Math.sin(u * 2.4) - u * u * 1.1,
            Math.sin(a) * 2.3 * u,
          ]),
          (u) => 0.22 * (1 - u * 0.8),
          4,
        )
      }
      break
    case 'house': {
      at(b, blk, 0)
      const c = HOUSES[(blk.style ?? 0) % HOUSES.length]
      b.kind = KIND.wood
      b.box(c, 0, blk.y1 / 2 - 0.1, 0, 2 * blk.hx, blk.y1 + 0.2, 2 * blk.hz)
      if (far) break
      b.kind = KIND.plain
      for (const s of [-1, 1])
        for (const y of [1, 2.4]) {
          b.box('#ffffff', -blk.hx - 0.02, y, s * 1.1, 0.12, 1, 0.9)
          b.kind = KIND.glass
          b.box('#8fb8d8', -blk.hx - 0.06, y, s * 1.1, 0.12, 0.8, 0.7)
          b.kind = KIND.plain
        }
      break
    }
    case 'gate':
      break
    default: {
      const [kind, color] = TINT[blk.look] ?? [KIND.plain, '#cccccc']
      b.kind = kind
      if (blk.y2 !== undefined) wedge(b, blk, color)
      else solid(b, blk, color)
    }
  }
  b.kind = KIND.plain
}

export const MANTEL_LOOK: ArenaLook = {
  sky: [
    {
      ...SKIES.sunset,
      near: 120,
      far: 420,
      cover: 0,
      zenith: '#5a2f2a',
      horizon: '#ffb46a',
      at: [190, 40],
      sun: '#ffe0b0',
      hemiSky: '#ffe9d6',
      hemiGround: '#a07a70',
    },
    { ...SKIES.night, near: 100, far: 380, cover: 0 },
  ],
  build(site) {
    site.def.rooms.forEach((room, i) => {
      const road = [
        ['#e4ecf4', '#d8e3ee'],
        ['#e6d7a8', '#dccb98'],
        ['#f0dcab', '#e8d29d'],
        ['#cfd3da', '#c4c9d1'],
      ][i]
      site.floor(
        i,
        1.6,
        (x, z, gap) =>
          gap < 1.6 ? SNOW : road[(Math.floor(x) + Math.floor(z)) & 1],
        i === 2 ? KIND.sand : i === 3 ? KIND.road : KIND.snow,
        0.3,
      )
      site.both(i, (b) => {
        // The foot of the globe, and the shelf that it stands on.
        b.place(room.x, 0, room.z)
        b.kind = KIND.wood
        lathe(
          b,
          '#7a3f24',
          0,
          0,
          0,
          [
            [room.r + 3.4, -6],
            [room.r + 3.2, -4.6],
            [room.r + 1.6, -3.4],
            [room.r + 1.9, -1],
            [room.r + 1.1, 0.5],
            [room.r + 0.3, 0.6],
          ],
          40,
        )
      })
    })
    for (const [blk, , r] of site.still())
      site.both(r, (b, far) => draw(b, blk, far))
    site.def.portals.forEach((p) =>
      site.both(p.room, (b) => {
        b.place(p.x, p.y, p.z, p.yaw)
        b.kind = KIND.gloss
        b.glow = 0.35
        const r = p.w / 2
        const line: [number, number, number][] = []
        line.push([-r - 0.16, 0, 0])
        for (let k = 0; k <= 16; k++) {
          const a = Math.PI - (k / 16) * Math.PI
          line.push([
            Math.cos(a) * (r + 0.16),
            p.h - r + Math.sin(a) * (r + 0.16),
            0,
          ])
        }
        line.push([r + 0.16, 0, 0])
        pipe(b, p.color, line, 0.24, 10)
        b.glow = 0
        b.kind = KIND.plain
      }),
    )
    void hoop
  },
  around(site, plot) {
    for (const b of [plot.near[0], plot.far[0]]) {
      b.kind = KIND.wood
      b.box('#8a5a35', 0, -7, 0, 300, 2, 66)
      b.kind = KIND.brick
      b.box('#8c4a3c', 0, 30, 60, 300, 110, 4)
      b.kind = KIND.plain
    }
    void site
  },
  cast() {
    return castOf([])
  },
}
