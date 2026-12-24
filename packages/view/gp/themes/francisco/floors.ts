import { hash, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import { arc, disc, lay, type P2, type Pen, shift } from './inlay'
import { GOLD, INK, PAPER, RED } from './palette'
import { RING, ROOMS } from './storeys'

/**
 * What cabinet makers did to the floors of the tower: borders of brass and
 * dark wood let into the boards, mats of straw with a hem of brocade, and
 * lacquer that a thousand wheels have worn through.
 */

const ROOT2 = Math.SQRT1_2
/** Light of its own, as the boards round it have. */
const GLOW = 0.12

const bar = (x0: number, y0: number, x1: number, y1: number): P2[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
const diamond = (x: number, y: number, k: number, ky = k): P2[] => [
  [x, y - ky],
  [x + k, y],
  [x, y + ky],
  [x - k, y],
]

/** Rings that overlap by half, so that petals appear where they meet. */
function treasures(pen: Pen, far: boolean, long: number, gold: string) {
  const r = 0.62
  const n = Math.round(long / (r * 2 * ROOT2))
  const step = long / n
  for (let i = 0; i < n; i++) {
    const y = -long / 2 + (i + 0.5) * step
    if (far) {
      pen(gold, diamond(0, y, 0.5, 0.36), 1)
      continue
    }
    for (let q = 0; q < 4; q++)
      pen(
        gold,
        shift(
          arc(r - 0.07, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2, 4),
          0,
          y,
        ),
        1,
      )
    pen(gold, diamond(0, y, 0.15), 1)
  }
}

/** Triangles stacked like the scales of a dragon, or like thunder. */
function scales(pen: Pen, far: boolean, long: number, a: string, b: string) {
  const n = Math.round(long / (far ? 1.6 : 0.8))
  const step = long / n
  for (let i = 0; i < n; i++) {
    const y = -long / 2 + i * step
    pen(
      i % 2 ? a : b,
      [
        [-0.55, y],
        [0.55, y + step / 2],
        [-0.55, y + step],
      ],
      1,
    )
  }
}

/** A key pattern that never ends, in one line. */
function keys(pen: Pen, far: boolean, long: number, tone: string) {
  const n = Math.round(long / 1.5)
  const step = long / n
  const w = 0.1
  for (let i = 0; i < n; i++) {
    const y = -long / 2 + i * step
    pen(tone, bar(-0.5, y, -0.5 + w, y + step * 0.66), 1)
    if (far) continue
    pen(tone, bar(-0.5, y + step * 0.66 - w, 0.5, y + step * 0.66), 1)
    pen(tone, bar(0.5 - w, y + step * 0.2, 0.5, y + step * 0.66), 1)
    pen(tone, bar(-0.12, y + step * 0.2, 0.5, y + step * 0.2 + w), 1)
    pen(tone, bar(-0.5, y, 0.5, y + w), 1)
    pen(tone, bar(0.5 - w, y - step * 0.34 + w, 0.5, y + w), 1)
  }
}

/** A border along both edges of a room, between two lines of brass. */
function* borders(
  stage: Stage,
  [s0, s1]: readonly [number, number],
  ground: string,
  line: string,
  draw: (pen: Pen, far: boolean, long: number) => void,
) {
  const LONG = 7.5
  const n = Math.round((s1 - s0) / LONG)
  const long = (s1 - s0) / n
  for (let i = 0; i < n; i++) {
    const s = s0 + (i + 0.5) * long
    const p = stage.sample(s)
    for (const lat of [-p.leftW + 1.35, p.rightW - 1.35])
      lay(
        stage,
        s,
        lat,
        (pen, far) => {
          // In pieces, as the road under it bends.
          const m = far ? 2 : 5
          for (let k = 0; k < m; k++) {
            const [a, b] = [k, k + 1].map((q) => (q / m - 0.5) * long)
            pen(ground, bar(-0.72, a, 0.72, b))
            for (const side of [-1, 1])
              pen(line, bar(side * 0.72 - 0.07, a, side * 0.72 + 0.07, b), 2)
          }
          draw(pen, far, long)
        },
        1,
        lat < 0 ? 0 : Math.PI,
        0,
        KIND.gloss,
        GLOW,
      )
    yield 'borders'
  }
}

/** Paint worn away where all wheels run: ragged, and longer than wide. */
function wear(pen: Pen, far: boolean, seed: number, tones: readonly string[]) {
  const n = far ? 7 : 26
  const rag = (k: number, w: number, h: number): P2[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const luck = (j: number) => hash(seed * 7.1 + (j % n) * 3.7)
      const r = k * (0.7 + 0.3 * (luck(i) + luck(i + 1)) + 0.14 * luck(i + 7))
      return [Math.cos(a) * r * w, Math.sin(a) * r * h]
    })
  pen(tones[0], rag(1, 0.5, 2.5))
  if (far) return
  pen(tones[1], rag(0.62, 0.4, 2.2), 1)
  // Flakes that came off beside it.
  for (let i = 0; i < 6; i++) {
    const a = hash(seed + i * 5.3) * Math.PI * 2
    const k = 1.2 + hash(seed + i * 2.9) * 0.5
    pen(
      tones[0],
      shift(
        disc(
          0,
          0,
          0.07 + hash(seed + i) * 0.08,
          6,
          0.16 + hash(seed - i) * 0.2,
        ),
        Math.cos(a) * k * 0.62,
        Math.sin(a) * k * 2.5,
      ),
    )
  }
}

/** One mat of straw, a tall as a man, with a hem of green brocade. */
function mat(
  pen: Pen,
  far: boolean,
  seed: number,
  hem: string,
  straw: string[],
) {
  const [w, h] = [0.93, 1.87]
  const m = far ? 1 : 3
  for (let k = 0; k < m; k++) {
    const [a, b] = [k, k + 1].map((q) => -h + (q / m) * 2 * h)
    pen(straw[Math.floor(hash(seed) * straw.length)], bar(-w, a, w, b))
    for (const side of [-1, 1])
      pen(hem, bar(side * 0.84 - 0.09, a, side * 0.84 + 0.09, b), 1)
  }
  if (far) return
  for (const side of [-1, 1])
    for (let k = 0; k < 6; k++)
      pen(GOLD, diamond(side * 0.84, -h + 0.32 + k * 0.62, 0.05, 0.13), 2)
}

/** A cat's face as wide as a car, in gold on red: she has seen you. */
function luck(pen: Pen, far: boolean) {
  const n = far ? 12 : 36
  pen(GOLD, disc(0, 0, 3.7, n, 5.4))
  pen('#a82a1c', disc(0, 0, 3.45, n, 5.1), 1)
  if (!far)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      pen(GOLD, disc(Math.cos(a) * 3.12, Math.sin(a) * 4.65, 0.14, 8, 0.2), 2)
    }
  for (const side of [-1, 1]) {
    pen(
      PAPER,
      [
        [side * 2.35, 1.1],
        [side * 2.2, 3.7],
        [side * 0.6, 2.6],
      ],
      2,
    )
    if (!far)
      pen(
        '#ff8f7a',
        [
          [side * 2.05, 1.6],
          [side * 1.98, 3.05],
          [side * 1, 2.45],
        ],
        3,
      )
  }
  pen(PAPER, disc(0, 0, 2.55, n, 3), 4)
  // One half of her is ginger.
  pen('#ff9d3c', shift(disc(0, 0, 0.95, far ? 8 : 18, 1.2), -1.2, 1.35), 5)
  for (const side of [-1, 1]) {
    // Eyes shut with joy.
    pen(
      INK,
      shift(
        arc(0.5, 0.72, 0.15, Math.PI - 0.15, far ? 3 : 9),
        side * 1.08,
        0.3,
      ),
      6,
    )
    if (far) continue
    pen('#ffb3a6', disc(side * 1.6, -0.75, 0.42, 14, 0.4), 6)
    for (const t of [-0.18, 0.1])
      pen(
        INK,
        shift(
          bar(0, -0.045, side * 1.25, 0.045),
          side * 1.75,
          -0.45 + t * 2,
          side * t,
        ),
        7,
      )
  }
  pen(
    RED,
    [
      [-0.34, -0.42],
      [0.34, -0.42],
      [0, -0.95],
    ],
    7,
  )
  if (!far)
    for (const side of [-1, 1])
      pen(
        INK,
        shift(arc(0.4, 0.55, Math.PI, Math.PI * 2, 8), side * 0.47, -0.98),
        6,
      )
}

/** A star of dark and light wood, eight points, in the middle of a room. */
function star(
  pen: Pen,
  far: boolean,
  tones: readonly [string, string, string],
) {
  const n = far ? 14 : 40
  pen(tones[0], disc(0, 0, 3.5, n, 4.6))
  pen(tones[2], disc(0, 0, 3.25, n, 4.3), 1)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const at = (r: number, t: number): P2 => [
      Math.sin(t) * r,
      Math.cos(t) * r * 1.3,
    ]
    const long = i % 2 ? 2.2 : 3.1
    pen(tones[0], [at(0, 0), at(1.05, a - Math.PI / 8), at(long, a)], 2)
    pen(tones[1], [at(0, 0), at(long, a), at(1.05, a + Math.PI / 8)], 2)
  }
  if (!far) pen(GOLD, disc(0, 0, 0.42, 16, 0.55), 3)
}

/** Mats, two by two. Every other pair lies across. */
function* mats(
  stage: Stage,
  [s0, s1]: readonly [number, number],
  share: number,
  hem: string,
) {
  let row = 0
  for (let s = s0 + 2.4; s < s1 - 1.5; s += 3.86, row++) {
    if (Math.abs(s - RING) < 8) continue
    const p = stage.sample(s)
    const l = -p.leftW + 2.15
    const r = l + (p.rightW - 2.15 - l) * share
    const cells = Math.round((r - l) / 3.86)
    const size = (r - l) / (cells * 3.86)
    for (let c = 0; c < cells; c++) {
      const lat = l + (c + 0.5) * 3.86 * size
      const across = (row + c) % 2 === 1
      for (const side of [-1, 1])
        lay(
          stage,
          s + (across ? side * 0.96 : 0),
          lat + (across ? 0 : side * 0.96 * size),
          (pen, far) =>
            mat(pen, far, s * 1.7 + c * 5 + side, hem, [
              '#e6e6a6',
              '#d9de98',
              '#efeab4',
              '#d2d88e',
            ]),
          size,
          across ? Math.PI / 2 : 0,
          0,
          KIND.straw,
          GLOW,
        )
    }
    yield 'mats'
  }
}

export function* inlaid(stage: Stage) {
  const [drums, doors, sumo, cats, tea] = ROOMS
  yield* borders(stage, drums, '#6d2418', GOLD, (pen, far, long) =>
    scales(pen, far, long, '#f3c46a', '#c2532f'),
  )
  yield* borders(stage, doors, '#1f4f4c', '#e8c98a', (pen, far, long) =>
    treasures(pen, far, long, '#f0dcae'),
  )
  yield* borders(stage, sumo, '#3c1f52', GOLD, (pen, far, long) =>
    keys(pen, far, long, '#d8b4f0'),
  )
  yield* borders(stage, cats, '#5e130d', GOLD, (pen, far, long) =>
    treasures(pen, far, long, GOLD),
  )
  yield* borders(stage, tea, '#23402c', '#cfe08a', (pen, far, long) =>
    keys(pen, far, long, '#cfe08a'),
  )

  // Stars of walnut and maple in the hall of doors.
  for (const s of [558, 583]) {
    lay(
      stage,
      s,
      0,
      (pen, far) => star(pen, far, ['#6b3f26', '#b97a45', '#f7e2b8']),
      1,
      0,
      0,
      KIND.wood,
      GLOW,
    )
    yield 'star'
  }

  // The cat of the house, let into her own floor.
  for (const s of [676, 703]) {
    lay(stage, s, 0, luck, 1, 0, 0, KIND.room, 0.14)
    yield 'luck'
  }

  // Tea is taken on mats, and wrestlers sleep on theirs.
  yield* mats(stage, tea, 1, '#274a35')
  yield* mats(stage, sumo, 0.42, '#4a2a62')

  // Where everybody drives, the paint has gone.
  for (const [rooms, tones] of [
    [drums, ['#c07a45', '#a9653a']],
    [doors, ['#d2a56c', '#bf9058']],
    [sumo, ['#cf9c62', '#b98650']],
    [cats, ['#b03a27', '#8f3322']],
  ] as const)
    for (let s = rooms[0] + 3, i = 0; s < rooms[1] - 3; s += 4.6, i++) {
      const lat = (i % 2 ? 1.9 : -1.7) + (hash(s) - 0.5) * 2.4
      lay(
        stage,
        s,
        lat,
        (pen, far) => wear(pen, far, s, tones),
        0.8 + hash(s * 3) * 0.5,
        (hash(s * 5) - 0.5) * 0.2,
        -0.012,
        KIND.wood,
        GLOW,
      )
      yield 'wear'
    }
}
