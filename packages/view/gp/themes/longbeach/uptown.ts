import { type Bag, hash, ink } from '../../mesh'
import type { Stage } from '../../stage'
import type { Model } from '../../stamps'
import { broadleaf, car, palm } from '../../town'
import { dry } from './ground'
import { MAT, type P3, some } from './kit'
import { inLot, ribbon } from './midway'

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
      if (dry(x, n) < 8 || inLot(x, n, 9)) continue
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
  yield* avenues(stage)
  yield* blocks(stage)
}

/** Streets between the gardens, with a line down the middle and parked cars. */
function* avenues(stage: Stage) {
  const lanes: [number, number][][] = []
  for (const x of [102.5, 162.5, 222.5, 282.5])
    lanes.push(Array.from({ length: 62 }, (_, i) => [x, -160 + i * 8]))
  for (const n of [-85, -6, 73, 152, 231, 310])
    lanes.push(Array.from({ length: 30 }, (_, i) => [58 + i * 8, n]))
  let k = 0
  for (const lane of lanes) {
    // Only where nothing else is: a street may stop at the park.
    let part: [number, number][] = []
    const lay = () => {
      if (part.length > 2) {
        ribbon(stage, part, 13, ['#cfc7bb', '#c6beb2'], MAT.concrete, 0.16)
        ribbon(stage, part, 8.6, ['#5b6473', '#565f6e'], MAT.road, 0.24)
        ribbon(stage, part, 0.24, ['#f2d76a', ''], MAT.plain, 0.3)
      }
      part = []
    }
    for (const [x, n] of lane) {
      const { hit, s } = nearest(stage, x, n)
      if (hit < 17 || dry(x, n) < 6 || inLot(x, n, 7)) {
        lay()
        continue
      }
      part.push([x, n])
      if (hash(++k * 3.7) < 0.55) continue
      const along = Math.abs(lane[0][0] - lane[1][0]) < 1
      const side = k % 2 ? 1 : -1
      const [cx, cn] = along ? [x + side * 3.1, n] : [x, n + side * 3.1]
      const [near] = stage.plot.at(s)
      near.place(
        cx,
        stage.land.height(cx, -cn) + 0.28,
        -cn,
        (along ? 0 : Math.PI / 2) + (side > 0 ? 0 : Math.PI),
      )
      car(near, false, some(PAINTS, k), some(CARLOOKS, k * 3))
      near.home()
    }
    lay()
    yield 'avenue'
  }
}

const PAINTS = [
  '#d8443c',
  '#2f7fd0',
  '#f2efe6',
  '#2fa79a',
  '#ffb53a',
  '#3a3f4f',
  '#ff8fb8',
]
const CARLOOKS = ['sedan', 'fifties', 'pickup'] as const

const nearest = (stage: Stage, x: number, n: number) => {
  let [hit, s] = [1e9, 0]
  for (const p of stage.track.samples) {
    const d = Math.hypot(p.x - x, p.z + n) - Math.max(p.leftW, p.rightW)
    if (d < hit) [hit, s] = [d, p.s]
  }
  return { hit, s }
}

/** Ten floors of offices or flats, with a roof that has seen some use. */
const midrise: Model = {
  key: 'long beach midrise',
  size: 22,
  hues: ['#e8d6b8', '#7a8fa3'],
  reach: [70, 260, Infinity],
  draw(b, level) {
    b.crisp = true
    b.kind = MAT.stucco
    b.slot = 1
    b.box('#ffffff', 0, 15, 0, 18, 30, 14)
    b.box('#ffffff', 0, 31, 0, 18.8, 1.2, 14.8)
    if (level < 2) {
      b.box('#ffffff', -4, 33, 0, 6, 4, 6)
      b.kind = MAT.steel
      b.slot = 0
      b.tube('#a5764c', 5, 33.4, -2, 1.8, 5, 37, -2, 1.8, 14)
      b.cone('#7b5637', 5, 37, -2, 2.1, 1.6, 14)
      b.slot = 1
    }
    b.kind = MAT.glass
    b.slot = 2
    for (let f = 0; f < 9; f++) {
      const y = 2.6 + f * 3.2
      if (level === 2) {
        b.phase = hash(f)
        b.box('#ffffff', 0, y, 0, 18.1, 1.5, 14.1)
        continue
      }
      for (let k = 0; k < 6; k++) {
        b.phase = hash(f * 7 + k)
        b.box('#ffffff', -7.4 + k * 2.96, y, 0, 1.9, 1.8, 14.1)
        if (k < 4) {
          b.phase = hash(f * 11 + k + 3)
          b.box('#ffffff', 0, y, -4.9 + k * 3.26, 18.1, 1.8, 2)
        }
      }
    }
    b.slot = 0
    b.phase = 0
    b.kind = MAT.plain
    b.crisp = false
  },
}

const STONE = ['#e8d6b8', '#d9b79a', '#cfd6dc', '#e9e4da', '#c98f74', '#b9c9c4']
const PANES = ['#7a8fa3', '#6d8794', '#8d8a9c', '#5f7f8c']

/** Downtown, where the gardens end. Behind it there are only hills and air. */
function* blocks(stage: Stage) {
  for (let i = 0; i < 74; i++) {
    const east = i < 46
    const x = east ? 262 + hash(i * 3.1) * 44 : 40 + (i - 46) * 9 + hash(i) * 6
    const n = east ? -196 + i * 11.4 : 312 + hash(i * 1.9) * 26
    if (dry(x, n) < 14) continue
    const { hit, s } = nearest(stage, x, n)
    if (hit < 70) continue
    const [near] = stage.plot.at(s)
    const tall = 0.45 + hash(i * 5.3) ** 2 * 1.25
    near.stamp(midrise, {
      x,
      y: stage.land.height(x, -n) - 1.5,
      z: -n,
      turn: (Math.PI / 2) * (i % 4) + (hash(i * 7) - 0.5) * 0.06,
      size: [0.8 + hash(i * 9) * 0.5, tall, 0.8 + hash(i * 13) * 0.4],
      hues: [some(STONE, i * 1.7), some(PANES, i * 2.9)],
    })
    if (i % 24 === 23) yield 'downtown'
  }
  yield 'downtown'
}
