// Christmas on the coast: no snow, but plenty of everything else.
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { FIELD, SAND } from './ground'
import { hangarLine } from './jumbo'
import { onBed } from './coast'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { across, anywhere, between } from './draw'
import { TOWER } from './terminal'

const BULBS = ['#ff4636', '#ffd24a', '#4dff7a', '#4ad0ff', '#ff7ad0']
const PINE = ['#1f7a45', '#23884d', '#1a6b3c']

/** A red hat with a white brim. The tip falls to one side. */
export function hat(b: Bag, x: number, y: number, z: number, r: number) {
  lathe(
    b,
    '#fffaf0',
    x,
    y,
    z,
    [
      [r * 0.8, 0],
      [r * 1.14, r * 0.12],
      [r * 1.14, r * 0.44],
      [r * 0.8, r * 0.56],
    ],
    10,
  )
  pipe(
    b,
    '#e5382f',
    [
      [x, y + r * 0.3, z],
      [x + r * 0.1, y + r * 1.3, z],
      [x + r * 0.6, y + r * 1.9, z],
      [x + r * 1.2, y + r * 1.7, z],
    ],
    (u: number) => r * (0.94 - u * 0.8),
    8,
  )
  b.lump(
    '#ffffff',
    x + r * 1.34,
    y + r * 1.56,
    z,
    r * 0.36,
    r * 0.36,
    r * 0.36,
    2,
  )
}

/** Bulbs of five colours along a line. */
function bulbs(
  b: Bag,
  line: readonly (readonly [number, number, number])[],
  size: number,
  from = 0,
) {
  b.glow = 1
  line.forEach(([x, y, z], i) =>
    b.box(BULBS[(i + from) % 5], x, y - size, z, size, size * 1.4, size, {
      y: i,
    }),
  )
  b.glow = 0
}

function wreath(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  far: boolean,
) {
  const n = far ? 8 : 16
  b.kind = KIND.leaf
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    b.lump(
      PINE[i % 3],
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z,
      r * 0.3,
      r * 0.3,
      r * 0.24,
      i,
    )
  }
  b.kind = KIND.plain
  for (const s of [-1, 1])
    b.box(
      '#e5382f',
      x + s * r * 0.3,
      y - r * 0.9,
      z + r * 0.26,
      r * 0.62,
      r * 0.36,
      r * 0.14,
      { z: s * 0.4 },
    )
  b.box('#b8231f', x, y - r * 0.9, z + r * 0.3, r * 0.22, r * 0.3, r * 0.16)
  if (far) return
  b.glow = 1
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2
    b.lump(
      BULBS[i % 5],
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z + r * 0.25,
      r * 0.1,
      r * 0.1,
      r * 0.1,
      i,
    )
  }
  b.glow = 0
}

function gift(
  b: Bag,
  x: number,
  z: number,
  y: number,
  s: number,
  seed: number,
) {
  const [paper, bow] = [
    ['#e5382f', '#ffd24a'],
    ['#2fae5e', '#fffaf0'],
    ['#2f7fd0', '#ffd24a'],
    ['#fffaf0', '#e5382f'],
    ['#ffc42e', '#7c1f2b'],
  ][seed % 5]
  b.box(paper, x, y + s / 2, z, s, s, s, { y: seed })
  b.box(bow, x, y + s / 2, z, s * 1.03, s * 1.02, s * 0.2, { y: seed })
  b.box(bow, x, y + s / 2, z, s * 0.2, s * 1.02, s * 1.03, { y: seed })
  b.box(bow, x, y + s * 1.12, z, s * 0.5, s * 0.22, s * 0.2, { y: seed + 0.6 })
}

/** The town's tree: a fir with an orange propeller where others have a star. */
function tree(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.tube('#7a4c2c', 0, -0.4, 0, 0.7, 0, 3, 0, 0.6, 7)
  b.kind = KIND.leaf
  for (let i = 0; i < 6; i++) {
    const r = 6.2 - i * 0.96
    lathe(
      b,
      (j) => PINE[(i + j) % 3],
      0,
      2 + i * 2.5,
      0,
      [
        [r * 0.7, 0.3],
        [r, 0],
        [r * 0.3, 3.3],
        [0.02, 3.9],
      ],
      n,
    )
  }
  b.kind = KIND.plain
  b.glow = 1
  const N = far ? 40 : 110
  for (let i = 0; i < N; i++) {
    const u = i / N
    const a = u * 46
    const layer = Math.min(5, Math.floor(u * 6))
    const v = u * 6 - layer
    const r = (6.2 - layer * 0.96) * (1 - v * 0.62)
    b.box(
      BULBS[i % 5],
      Math.cos(a) * r,
      2.1 + layer * 2.5 + v * 2.5,
      Math.sin(a) * r,
      0.36,
      0.36,
      0.36,
      { y: a },
    )
  }
  for (let i = 0; i < 3; i++)
    b.box('#ffb52e', 0, 18.6, 0, 0.5, 4.6, 0.3, { z: (i * Math.PI) / 3 })
  b.lump('#fff3b8', 0, 18.6, 0.2, 0.7, 0.7, 0.5, 1)
  b.glow = 0
  if (far) return
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const r = 4.4 + hash(i) * 2.4
    gift(b, Math.cos(a) * r, Math.sin(a) * r, 0, 0.9 + hash(i * 3) * 1, i)
  }
}

/** Seven boards, one star. It is a tree if you say that it is. */
function boardTree(b: Bag, far: boolean) {
  for (let k = 0; k < 3; k++) {
    const n = 7 - k * 2
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k
      const [r0, r1] = [2.6 - k * 0.8, 1.5 - k * 0.6]
      const [y0, y1] = [k * 2.6, k * 2.6 + 3.9]
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const tone = ['#2fae5e', '#38c2a0', '#7fcf5a'][(i + k) % 3]
      const m = (y0 + y1) / 2
      const rm = (r0 + r1) / 2 + 0.16
      b.tube(
        tone,
        c * r0,
        y0,
        s * r0,
        0.1,
        c * rm,
        m,
        s * rm,
        0.52,
        far ? 4 : 6,
      )
      b.tube(
        tone,
        c * rm,
        m,
        s * rm,
        0.52,
        c * r1,
        y1,
        s * r1,
        0.08,
        far ? 4 : 6,
      )
    }
  }
  b.glow = 1
  for (let i = 0; i < 5; i++)
    b.box('#ffd24a', 0, 9.9, 0, 0.36, 2, 0.3, { z: (i * Math.PI) / 5 })
  b.glow = 0
}

/** He will not melt. The tide is another matter. */
function sandman(b: Bag, far: boolean) {
  const n = far ? 7 : 12
  b.kind = KIND.sand
  ball(b, SAND[0], 0, 1, 0, 1.5, 1.4, n, far ? 4 : 7)
  ball(b, SAND[2], 0, 3, 0, 1.1, 1.1, n, far ? 4 : 7)
  ball(b, SAND[0], 0, 4.6, 0, 0.8, 0.8, n, far ? 4 : 7)
  b.kind = KIND.plain
  hat(b, 0, 5, 0, 0.76)
  for (const s of [-1, 1]) {
    b.box('#20262f', s * 0.32, 4.72, 0.76, 0.48, 0.32, 0.12)
    b.tube('#8a5a36', s * 1, 3.2, 0, 0.09, s * 2.2, 4.3, 0.2, 0.05, 4)
  }
  b.tube('#ff8b3d', 0, 4.5, 0.7, 0.16, 0, 4.4, 1.5, 0.02, 6)
  b.box('#e5382f', 0, 3.96, 0, 1.6, 0.34, 1.6)
  b.box('#e5382f', 0.5, 3.3, 0.94, 0.4, 1.3, 0.16)
}

/** Lines of light on the roof of a hangar: a sleigh and four who pull it. */
function neon(b: Bag, far: boolean) {
  b.glow = 1
  const line = (
    c: string,
    list: readonly (readonly [number, number])[],
    r = 0.24,
  ) =>
    pipe(
      b,
      c,
      list.map(([x, y]) => [x, y, 0] as const),
      r,
      far ? 3 : 5,
    )
  for (let i = 0; i < 4; i++) {
    const x = i * 8.4 + 9
    const y = 4 + i * 1.2
    const nose = i === 3
    // Back, neck, head and antlers in one stroke, then legs in full stride.
    line('#ffcf7a', [
      [x - 2.4, y - 0.4],
      [x - 2, y],
      [x + 1.6, y + 0.2],
      [x + 2.8, y + 2.6],
      [x + 4.1, y + 2.2],
      [x + 3, y + 1.4],
      [x + 2, y - 0.9],
      [x - 1.9, y - 1.1],
      [x - 2.4, y - 0.4],
    ])
    line('#ffcf7a', [
      [x - 1.8, y - 1],
      [x - 3.6, y - 2.6],
      [x - 5, y - 2.4],
    ])
    line('#ffcf7a', [
      [x - 1.3, y - 1],
      [x - 2.4, y - 3.2],
      [x - 3.6, y - 3.8],
    ])
    line('#ffcf7a', [
      [x + 1.8, y - 0.8],
      [x + 3.7, y - 1.6],
      [x + 3.8, y - 3],
    ])
    line('#ffcf7a', [
      [x + 1.5, y - 0.9],
      [x + 2.9, y - 2.6],
      [x + 4.3, y - 2.9],
    ])
    line(
      '#ffe9b8',
      [
        [x + 2.6, y + 2.6],
        [x + 2, y + 4],
        [x + 2.9, y + 5],
      ],
      0.16,
    )
    line(
      '#ffe9b8',
      [
        [x + 2.2, y + 3.5],
        [x + 1.2, y + 4.4],
      ],
      0.16,
    )
    b.lump(
      nose ? '#ff2f2f' : '#ffcf7a',
      x + 4.4,
      y + 2.2,
      0,
      nose ? 0.6 : 0.3,
      nose ? 0.6 : 0.3,
      0.3,
      i,
    )
    line(
      '#ff5a4a',
      [
        [x + 1.4, y - 0.2],
        [x + 5.8, y + 0.9],
      ],
      0.12,
    )
  }
  line(
    '#ff4636',
    [
      [-6, 4.6],
      [-5.4, 1.6],
      [2.4, 1.8],
      [3.8, 4.2],
      [2.2, 3.4],
      [-1, 3.2],
      [-2.6, 5.4],
      [-6, 4.6],
    ],
    0.3,
  )
  line(
    '#ffe14a',
    [
      [-6.6, 0.4],
      [3.4, 0.6],
      [4.8, 1.8],
    ],
    0.22,
  )
  // The driver, waving at the runway.
  line(
    '#fffaf0',
    [
      [-1.8, 5],
      [-1.6, 7],
      [0.4, 7],
      [0.2, 4.4],
    ],
    0.26,
  )
  line(
    '#ff4636',
    [
      [-1.5, 7.3],
      [-0.6, 9.2],
      [0.4, 7.3],
    ],
    0.26,
  )
  line(
    '#fffaf0',
    [
      [0.3, 6.2],
      [1.9, 7.8],
    ],
    0.2,
  )
  b.glow = 0
  if (!far)
    for (let x = -5; x < 40; x += 5)
      b.box('#3a4350', x, Math.max(0, x * 0.14) - 0.6, 0.2, 0.24, 4, 0.24)
}

export function* festive(stage: Stage) {
  const { track } = stage
  // Garlands over Main Street, with a big golden bell or star in each.
  for (const [i, s] of [1202, 1254, 1268, 1282, 16, 30, 82].entries()) {
    const p = between(stage, s)
    const at = across(stage, s, 0)
    const wide = 14.6
    stage.stand(at, (b, far) => {
      for (const side of [-1, 1]) {
        b.tube(
          '#5b6675',
          side * wide,
          -0.3,
          0,
          0.16,
          side * wide,
          9.4,
          0,
          0.12,
          5,
        )
        if (!far) hat(b, side * wide, 9.4, 0, 0.42)
      }
      const line = hang([-wide, 9.2, 0], [wide, 9.2, 0], 1.7, far ? 8 : 22)
      pipe(b, PINE[i % 3], line, 0.16, 4)
      bulbs(b, line, far ? 0.5 : 0.36, i)
      b.glow = 0.3
      if (i % 2) {
        lathe(
          b,
          '#ffb52e',
          0,
          5.2,
          0,
          [
            [1, 0],
            [0.8, 0.3],
            [0.6, 1.2],
            [0.3, 1.7],
            [0.02, 1.8],
          ],
          far ? 6 : 10,
        )
        b.lump('#ffe9a8', 0, 5.1, 0, 0.24, 0.24, 0.24, 1)
      } else
        for (let k = 0; k < 4; k++)
          b.box('#ffd24a', 0, 6, 0, 0.3, k % 2 ? 1.6 : 2.3, 0.24, {
            z: (k * Math.PI) / 4,
          })
      b.glow = 0
    })
    if (i % 2) stage.lamp(at, '#ffcf7a', 13, 1.1, 6)
  }
  yield 'decorations'
  // The tree stands where the road turns into town.
  const corner = { ...anywhere(stage, 20, null, 103), s: 1212 }
  stage.stand(corner, tree)
  stage.lamp(corner, '#ffd98a', 22, 1.8, 7)
  // Everything tall enough wears a hat.
  stage.stand(anywhere(stage, TOWER.x, FIELD, TOWER.z), (b) =>
    hat(b, 0, TOWER.top - FIELD + 2.6, 0, 3.4),
  )
  // Wreaths on both fins of the front door.
  const door = across(stage, 105, 0)
  const y0 = 17 - between(stage, 105).y
  stage.stand(door, (b, far) => {
    for (const s of [-1, 1]) wreath(b, s * 12.6, y0, 2.4, 1.9, far)
  })
  yield 'decorations'
  // Baubles under the beams of the hall, and presents that missed their belt.
  for (let s = SEGUNDO.hall[0] + 11, i = 0; s < SEGUNDO.hall[1]; s += 8, i++) {
    const p = between(stage, s)
    stage.stand(across(stage, s, 0), (b, far) => {
      const top = 17.4 - p.y
      for (const x of [-p.leftW * 0.72, p.rightW * 0.72]) {
        const drop = 0.4 + hash(i + x) * 0.8
        b.box('#d9cfbb', x, top - drop / 2, 0, 0.05, drop, 0.05)
        b.glow = 0.45
        ball(
          b,
          BULBS[(i + (x > 0 ? 2 : 0)) % 5],
          x,
          top - drop - 0.5,
          0,
          0.62,
          0.62,
          far ? 5 : 9,
          far ? 3 : 6,
        )
        b.glow = 0
      }
    })
  }
  yield 'decorations'
  // Lights along the lockers of the jumbo, all the way to its nose.
  const { seat } = hangarLine(stage)
  for (let s = SEGUNDO.tail + 6; s < SEGUNDO.nose - 4; s += 2.6) {
    const i = Math.round(s)
    stage.stand(seat(s, 0), (b) => {
      b.glow = 1
      b.box(BULBS[i % 5], -9, 6.4 + (i % 2) * 0.3, 0, 0.26, 0.36, 0.26)
      b.box(BULBS[(i + 2) % 5], 9, 6.4 + (i % 2) * 0.3, 0, 0.26, 0.36, 0.26)
      b.glow = 0
    })
  }
  yield 'decorations'
  // On the roof of a hangar, where every jet has to pass it.
  const roof: Site = { ...across(stage, 534, -76), y: FIELD + 21.4 }
  stage.stand({ ...roof, yaw: between(stage, 534).yaw + Math.PI / 2 }, neon)
  // The beach.
  const sandy = (s: number, lat: number) => {
    const q = stage.site(s, lat)
    return { ...onBed(stage, q.x, q.z), yaw: q.yaw, s }
  }
  const boards = sandy(1025, 21)
  stage.stand(boards, boardTree)
  stage.lamp(boards, '#9dffb0', 11, 1.4, 6)
  stage.stand(sandy(1034, 14), sandman, 1.1)
  stage.stand(sandy(1092, -13), sandman, 0.9)
  const pile = sandy(1056, -12)
  stage.stand(pile, (b) => {
    for (let i = 0; i < 6; i++)
      gift(
        b,
        (hash(i) - 0.5) * 5,
        (hash(i * 3) - 0.5) * 3,
        0,
        0.8 + hash(i * 7) * 0.7,
        i,
      )
  })
  yield 'decorations'
  // A garland all along the rail of the bluff.
  for (let s = 1122; s < 1176; s += 9)
    for (const lat of [-1, 1]) {
      const q = track.samples[Math.round(s / 2)]
      const out =
        lat *
        ((lat < 0 ? q.leftW + q.leftShoulder : q.rightW + q.rightShoulder) + 1)
      stage.stand(across(stage, s, out), (b, far) => {
        b.tube('#fffaf0', 0, -0.4, 0, 0.12, 0, 4.4, 0, 0.1, 4)
        const line = hang(
          [0, 4.3, 0],
          [0, 4.3 + (between(stage, s + 9).y - q.y), -9],
          0.8,
          far ? 3 : 7,
        )
        bulbs(b, line, 0.3, s | 0)
      })
    }
}
