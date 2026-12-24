import type { Block } from '../../../../battle'
import { type Bag, hash, KIND } from '../../../gp/mesh'
import { pipe } from '../../../gp/shapes'
import { at, solid, tree, wedge } from '../../stock'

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

export function draw(b: Bag, blk: Block, far: boolean) {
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

