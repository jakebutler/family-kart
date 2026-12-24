import { type Bag, hash, ink } from '../../mesh'
import type { Stage } from '../../stage'
import type { Model } from '../../stamps'
import { broadleaf, palm } from '../../town'
import { dry } from './ground'
import { MAT, type P3, some } from './kit'

/** The rest of the town, inland: gardens, trees and hundreds of small houses. */

/** A roof with four slopes over `w` by `l`, with eaves at `y`. */
function hip(b: Bag, w: number, l: number, y: number, high: number) {
  const c = ink('#ffffff')
  const v = (x: number, h: number, z: number) => b.vert(x, h, z, c)
  const [x, z, r] = [w / 2, l / 2, Math.max(0, (w - l) / 2)]
  const e: P3[] = [
    [-x, y, z],
    [x, y, z],
    [x, y, -z],
    [-x, y, -z],
  ]
  const [a, d]: P3[] = [
    [-r, y + high, 0],
    [r, y + high, 0],
  ]
  b.quad(v(...e[0]), v(...e[1]), v(...a), v(...d))
  b.quad(v(...e[2]), v(...e[3]), v(...d), v(...a))
  b.tri(v(...e[1]), v(...e[2]), v(...d))
  b.tri(v(...e[3]), v(...e[0]), v(...a))
}

const cottage: Model = {
  key: 'long beach cottage',
  size: 8,
  hues: ['#f0dcb4', '#a24b36'],
  reach: [45, 140, Infinity],
  draw(b, level) {
    b.crisp = level > 0
    b.kind = MAT.stucco
    b.slot = 1
    b.box('#ffffff', 0, 1.6, 0, 10, 3.2, 7.4)
    b.slot = 2
    b.kind = MAT.roof
    b.crease = 0
    hip(b, 11.4, 8.8, 3.1, 2.4)
    b.crease = undefined
    b.slot = 0
    b.kind = MAT.plain
    if (level === 2) {
      b.crisp = false
      return
    }
    // A porch, a door, windows with frames and a chimney.
    b.kind = MAT.wood
    b.box('#fffaf0', -2.2, 2.75, 4.7, 4.8, 0.24, 2.3)
    for (const x of [-4.4, 0]) b.box('#fffaf0', x, 1.35, 5.6, 0.24, 2.7, 0.24)
    b.kind = MAT.gloss
    b.box('#2f6a8f', -2.2, 1.15, 3.74, 1.1, 2.3, 0.1)
    for (const [x, z, turn] of [
      [2.4, 3.73, 0],
      [5.03, 0.6, 1],
      [-5.03, 0.6, 1],
    ]) {
      b.kind = MAT.wood
      b.box('#fffaf0', x, 1.8, z, turn ? 0.1 : 2.5, 1.6, turn ? 2.5 : 0.1)
      b.kind = MAT.glass
      b.phase = hash(x + z)
      b.box('#ffdf9a', x, 1.8, z, turn ? 0.16 : 2.1, 1.2, turn ? 2.1 : 0.16)
      b.phase = 0
    }
    b.kind = MAT.brick
    b.box('#a8604a', 3, 5, -1.4, 0.9, 2.4, 0.8)
    b.kind = MAT.plain
    b.crisp = false
  },
}

const WALLS = [
  '#f6d9a8',
  '#bfe3d6',
  '#ffc9b5',
  '#fff1d6',
  '#cfd8f2',
  '#f7b9c4',
  '#e9e2d2',
]
const TILES = ['#a24b36', '#7a4a3c', '#4f6a72', '#b5673f', '#8a5a86', '#6b6f78']

/** Blocks of nine lots, with a street between one and the next. */
export function* uptown(stage: Stage) {
  let i = 0
  for (let col = 0; col < 17; col++) {
    for (let row = 0; row < 26; row++) {
      i++
      // Streets stay open: a wide one after each fourth house.
      const x = 60 + col * 30 + (col % 2 ? -5 : 0)
      const n = -150 + row * 17 + Math.floor(row / 4) * 11
      if (dry(x, n) < 8) continue
      let [wide, s] = [1e9, 0]
      for (const p of stage.track.samples) {
        const d = Math.hypot(p.x - x, p.z + n) - Math.max(p.leftW, p.rightW)
        if (d < wide) [wide, s] = [d, p.s]
      }
      if (wide < 26) continue
      const z = -n
      const y = stage.land.height(x, z)
      const [near] = stage.plot.at(s)
      near.stamp(cottage, {
        x,
        y: y - 0.1,
        z,
        turn: (col % 2 ? 1 : -1) * (Math.PI / 2) + (hash(i) - 0.5) * 0.05,
        size: [0.94 + hash(i * 3) * 0.2, 0.95 + hash(i * 5) * 0.25, 1],
        hues: [some(WALLS, i * 1.3), some(TILES, i * 2.7)],
      })
      // A tree behind each house, a palm at every other gate.
      const back = (col % 2 ? -1 : 1) * 10
      near.place(x + back, y, z + (hash(i * 7) - 0.5) * 9)
      broadleaf(near, false, 5 + hash(i * 9) * 4, i)
      if (i % 2) {
        near.place(x - back * 0.85, y, z + 6)
        palm(near, false, 9 + hash(i * 11) * 6, i)
      }
      near.home()
    }
    if (col % 4 === 3) yield 'uptown'
  }
  yield 'uptown'
}
