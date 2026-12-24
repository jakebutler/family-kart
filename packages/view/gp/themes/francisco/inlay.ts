import * as T from 'three'
import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { hash, ink, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import { sampleAt } from '../../course'
import { inlaid } from './floors'
import { CHERRY, CREAM, DUSK, GOLD, INK, PAPER, RED } from './palette'

/** Metres above the road. Shadows lie a little higher. */
const LIFT = 0.022

export type P2 = readonly [x: number, y: number]
/** Draws flat shapes on the road round one spot: x to the right, y ahead. */
export type Pen = (
  color: string,
  outline: readonly P2[],
  layer?: number,
) => void

/** A place on the road for a picture made of stones. */
export function lay(
  stage: Stage,
  s: number,
  lat: number,
  draw: (pen: Pen, far: boolean) => void,
  size = 1,
  turn = 0,
  up = 0,
  kind: number = KIND.road,
  glow = 0,
) {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
  stage.plot.at(s).forEach((b, level) => {
    b.kind = kind
    b.glow = glow
    const pen: Pen = (color, outline, layer = 0) => {
      const pts = outline.map(([x, y]) => new T.Vector2(x, y))
      if (T.ShapeUtils.area(pts) < 0) pts.reverse()
      const c = ink(color)
      const put = (x: number, y: number) => {
        const u = lat + (x * cos + y * sin) * size
        const p = sampleAt(stage.track, s + (y * cos - x * sin) * size)
        return b.vert(
          p.x - p.nx * u,
          p.y - p.ny * u + LIFT + up + layer * 0.006,
          p.z - p.nz * u,
          c,
        )
      }
      const v = pts.map((p) => put(p.x, p.y))
      // Long edges are halved, or they would cut through the crown of the road.
      const most = (level === 1 ? 4.2 : 1.7) / size
      const halves = new Map<number, number>()
      const half = (i: number, j: number) => {
        const [p, q] = [pts[i], pts[j]]
        if (p.distanceTo(q) < most) return -1
        const key = Math.min(i, j) * 4096 + Math.max(i, j)
        let m = halves.get(key)
        if (m === undefined) {
          m = pts.push(new T.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2)) - 1
          v.push(put(pts[m].x, pts[m].y))
          halves.set(key, m)
        }
        return m
      }
      const fill = (i: number, j: number, k: number, deep = 0): void => {
        const [a, d, e] =
          deep > 3 ? [-1, -1, -1] : [half(i, j), half(j, k), half(k, i)]
        if (a < 0 && d < 0 && e < 0) return b.tri(v[i], v[j], v[k])
        // Turn it so that the first edge is one of those that are cut.
        if (a < 0) return fill(j, k, i, deep)
        if (d >= 0 && e >= 0) {
          fill(i, a, e, deep + 1)
          fill(a, j, d, deep + 1)
          fill(e, d, k, deep + 1)
          return fill(a, d, e, deep + 1)
        }
        if (d >= 0) {
          fill(a, j, d, deep + 1)
          fill(i, a, d, deep + 1)
          return fill(i, d, k, deep + 1)
        }
        if (e >= 0) {
          fill(i, a, e, deep + 1)
          fill(a, j, e, deep + 1)
          return fill(j, k, e, deep + 1)
        }
        fill(i, a, k, deep + 1)
        fill(a, j, k, deep + 1)
      }
      for (const [i, j, k] of T.ShapeUtils.triangulateShape([...pts], []))
        fill(i, j, k)
    }
    draw(pen, level === 1)
    b.kind = KIND.plain
    b.glow = 0
  })
}

export const disc = (x: number, y: number, r: number, n = 20, ry = r): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * ry]
  })
/** Part of a ring, as a band. */
export const arc = (
  r0: number,
  r1: number,
  a0: number,
  a1: number,
  n = 8,
): P2[] => {
  const edge = (r: number, i: number): P2 => {
    const a = a0 + ((a1 - a0) * i) / n
    return [Math.cos(a) * r, Math.sin(a) * r]
  }
  return [
    ...Array.from({ length: n + 1 }, (_, i) => edge(r1, i)),
    ...Array.from({ length: n + 1 }, (_, i) => edge(r0, n - i)),
  ]
}
export const shift = (pts: readonly P2[], x: number, y: number, a = 0): P2[] =>
  pts.map(([u, v]) => [
    x + u * Math.cos(a) - v * Math.sin(a),
    y + u * Math.sin(a) + v * Math.cos(a),
  ])

/** A carp that swims round the middle of a ring. */
function carp(pen: Pen, a0: number, skin: string, spot: string, far: boolean) {
  const n = far ? 5 : 11
  const spine = (u: number): [number, number, number] => {
    const a = a0 + u * 2.2
    return [Math.cos(a) * 3.1, Math.sin(a) * 3.1, a]
  }
  const wide = (u: number) =>
    1.12 * Math.sin(Math.min(1, u * 1.2 + 0.18) * 3) ** 0.8
  const flank = (side: number, k = 1) =>
    Array.from({ length: n + 1 }, (_, i): P2 => {
      const u = i / n
      const [x, y, a] = spine(1 - u)
      const w = side * Math.max(0.14, wide(u)) * k
      return [x + Math.cos(a) * w, y + Math.sin(a) * w]
    })
  pen(skin, [...flank(1), ...flank(-1).reverse()], 2)
  // The tail, two fins and the patches on its back.
  const [tx, ty, ta] = spine(0)
  pen(
    skin,
    shift(
      [
        [0, 0.2],
        [1.2, -1.7],
        [0.1, -1.1],
        [-1.1, -1.5],
      ],
      tx,
      ty,
      ta,
    ),
    2,
  )
  if (far) return
  for (const side of [-1, 1]) {
    const [x, y, a] = spine(0.72)
    pen(
      spot,
      shift(
        [
          [side * 0.8, 0.3],
          [side * 2, -0.5],
          [side * 1.5, -0.9],
          [side * 0.8, -0.5],
        ],
        x,
        y,
        a,
      ),
      1,
    )
    const [ex, ey, ea] = spine(0.93)
    pen(DUSK, shift(disc(side * 0.42, 0, 0.17, 7), ex, ey, ea), 4)
  }
  for (const [u, r] of [
    [0.3, 0.5],
    [0.55, 0.72],
    [0.8, 0.52],
  ]) {
    const [x, y, a] = spine(u)
    pen(spot, shift(disc(0.1, 0, r * 0.8, 9, r), x, y, a), 3)
  }
}

/** Two carp chase each other in a ring of waves. */
function pond(pen: Pen, far: boolean) {
  const n = far ? 18 : 40
  pen(CREAM, disc(0, 0, 6.6, n))
  pen('#2f5f9a', disc(0, 0, 6.2, n), 1)
  if (!far) {
    // Scales of water round the rim.
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      for (const [r, c, k] of [
        [0.92, '#8fc4e8', 2],
        [0.62, '#2f5f9a', 3],
        [0.34, '#8fc4e8', 4],
      ] as const)
        pen(
          c,
          shift(
            arc(0, r, 0, Math.PI, 6),
            Math.cos(a) * 5.3,
            Math.sin(a) * 5.3,
            a - Math.PI / 2,
          ),
          k,
        )
    }
  }
  carp(pen, 0.4, '#ff6a3c', PAPER, far)
  carp(pen, 0.4 + Math.PI, PAPER, '#ff6a3c', far)
}

/** A crane with its wings spread in a ring, as on a festival coat. */
function crane(pen: Pen, far: boolean) {
  const n = far ? 16 : 36
  pen(GOLD, disc(0, 0, 5.8, n))
  pen('#c8452f', disc(0, 0, 5.4, n), 1)
  for (const s of [-1, 1]) {
    // Feathers fan out to the rim and nearly meet over the head.
    const f = far ? 4 : 7
    for (let i = 0; i < f; i++) {
      const a = -0.35 + (i / (f - 1)) * 1.75
      const r = 4.9 - i * 0.05
      pen(
        PAPER,
        [
          [0, -0.6],
          [s * Math.cos(a - 0.13) * r, Math.sin(a - 0.13) * r],
          [s * Math.cos(a + 0.05) * (r + 0.2), Math.sin(a + 0.05) * (r + 0.2)],
        ],
        2,
      )
      if (!far)
        pen(
          DUSK,
          [
            [s * Math.cos(a - 0.12) * r * 0.86, Math.sin(a - 0.12) * r * 0.86],
            [s * Math.cos(a - 0.13) * r, Math.sin(a - 0.13) * r],
            [
              s * Math.cos(a + 0.05) * (r + 0.2),
              Math.sin(a + 0.05) * (r + 0.2),
            ],
            [s * Math.cos(a + 0.02) * r * 0.88, Math.sin(a + 0.02) * r * 0.88],
          ],
          3,
        )
    }
  }
  pen(PAPER, disc(0, -0.8, 1.1, 12, 1.7), 4)
  pen(
    PAPER,
    [
      [-0.3, 0.4],
      [0.3, 0.4],
      [0.24, 3.1],
      [-0.16, 3.1],
    ],
    4,
  )
  pen(PAPER, disc(0.06, 3.2, 0.46, 10), 5)
  pen(RED, disc(0.06, 3.42, 0.32, 8, 0.24), 6)
  pen(
    DUSK,
    [
      [-0.14, 3.5],
      [0.26, 3.5],
      [0.08, 4.5],
    ],
    5,
  )
  for (const x of [-0.7, 0, 0.7])
    pen(
      DUSK,
      [
        [x * 0.5, -2],
        [x - 0.3, -3.6],
        [x + 0.3, -3.6],
      ],
      4,
    )
}

const PETAL: P2[] = [
  [0, 0.16],
  [0.42, 0.62],
  [0.5, 1.12],
  [0.26, 1.42],
  [0, 1.2],
  [-0.26, 1.42],
  [-0.5, 1.12],
  [-0.42, 0.62],
]
/** A cherry flower, 1.4 m from its heart to a tip. */
function flower(pen: Pen, _far: boolean, color = CHERRY[1]) {
  for (let i = 0; i < 5; i++)
    pen(color, shift(PETAL, 0, 0, (i / 5) * Math.PI * 2), 1)
  pen(GOLD, disc(0, 0, 0.26, 7), 2)
}

/** An iron cover with a pattern, as every town in Japan is proud of. */
function cover(pen: Pen, far: boolean, n: number) {
  pen('#3a4058', disc(0, 0, 1.02, far ? 8 : 18))
  if (far) return
  pen('#7f879c', disc(0, 0, 0.92, 18), 1)
  if (n % 3 === 0) {
    pen('#454c66', disc(0, 0, 0.84, 18), 2)
    for (let i = 0; i < 5; i++)
      pen(
        '#ffb3cb',
        shift(PETAL, 0, 0, (i / 5) * 6.283).map(
          ([x, y]) => [x * 0.54, y * 0.54] as const,
        ),
        3,
      )
  } else if (n % 3 === 1) {
    // Mochi, of course.
    pen('#454c66', disc(0, 0, 0.84, 18), 2)
    for (const s of [-1, 1])
      pen(
        PAPER,
        [
          [s * 0.14, 0.3],
          [s * 0.56, 0.16],
          [s * 0.5, 0.7],
        ],
        3,
      )
    pen(PAPER, disc(0, 0, 0.56, 14, 0.46), 4)
    for (const s of [-1, 1]) pen(DUSK, disc(s * 0.22, 0.06, 0.08, 6, 0.05), 5)
    pen(RED, disc(0, -0.08, 0.07, 6, 0.05), 5)
  } else {
    pen('#2f6fb0', disc(0, 0, 0.84, 18), 2)
    for (const [x, y] of [
      [-0.4, -0.2],
      [0.4, -0.2],
      [0, 0.2],
      [0, -0.55],
    ])
      for (const [r, c, k] of [
        [0.4, PAPER, 3],
        [0.28, '#2f6fb0', 4],
        [0.16, PAPER, 5],
      ] as const)
        pen(c, shift(arc(0, r, 0, Math.PI, 5), x, y), k)
  }
}

/** Three commas chase each other, as on the skin of a drum. */
function commas(pen: Pen, far: boolean) {
  // In small pieces: long ones would cut through the crown of the road.
  pen('#8f2f22', disc(0, 0, far ? 2.25 : 2, far ? 6 : 12), 1)
  for (let i = 0; i < 6; i++) {
    const [a0, a1] = [(i * Math.PI) / 3, ((i + 1) * Math.PI) / 3]
    pen('#8f2f22', arc(1.9, 3.8, a0, a1, far ? 2 : 5), 1)
    pen('#fff0d0', arc(3.8, 4.2, a0, a1, far ? 2 : 5), 1)
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const m = far ? 6 : 14
    // A round head, and a tail that thins along the rim.
    pen('#fff0d0', disc(Math.cos(a) * 1.95, Math.sin(a) * 1.95, 1.2, m), 4)
    const edge = (r: (u: number) => number) =>
      Array.from({ length: m + 1 }, (_, k): P2 => {
        const t = a + (k / m) * 2
        return [Math.cos(t) * r(k / m), Math.sin(t) * r(k / m)]
      })
    pen(
      '#fff0d0',
      [...edge(() => 3.15), ...edge((u) => 0.95 + 2.15 * u ** 0.55).reverse()],
      5,
    )
  }
}

/** An open fan of five colours. */
function fan(pen: Pen, far: boolean) {
  const tones = ['#e2472d', '#ffcf4a', '#fffaf0', '#5fb8d0', '#2f7f7a']
  const n = far ? 5 : 10
  for (let i = 0; i < n; i++) {
    const a = 0.35 + (i / n) * 2.44
    pen(tones[i % 5], arc(1.5, 4.6, a, a + 2.44 / n - 0.02, far ? 1 : 3))
    if (!far) pen('#8a5a34', arc(0.2, 1.5, a + 0.08, a + 0.15, 1), 1)
  }
  if (!far) pen(GOLD, disc(0, 0.1, 0.34, 9), 2)
}

/** The print of an enormous paw. */
function print(pen: Pen, far: boolean, color = '#fffaf0') {
  const n = far ? 7 : 14
  pen(color, disc(0, -0.5, 1.5, n, 1.2))
  for (const [x, y] of [
    [-1.6, 0.9],
    [-0.6, 1.7],
    [0.6, 1.7],
    [1.6, 0.9],
  ])
    pen(color, disc(x, y, 0.56, far ? 6 : 10, 0.72))
}

/** An old gold coin, longer than wide, with the paw of the house on it. */
function koban(pen: Pen, far: boolean) {
  const n = far ? 8 : 26
  pen('#a8661a', disc(0, 0, 1.5, n, 2.5))
  pen('#ffd652', disc(0, 0, 1.38, n, 2.36), 1)
  if (far) return
  for (const q of [0, 1, 2, 3])
    pen(
      '#c98a22',
      arc(1.12, 1.2, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2, 7).map(
        ([x, y]) => [x, y * 1.78],
      ),
      2,
    )
  pen('#b8701a', disc(0, -0.35, 0.55, 14, 0.55), 2)
  for (const [x, y] of [
    [-0.62, 0.3],
    [-0.23, 0.72],
    [0.23, 0.72],
    [0.62, 0.3],
  ])
    pen('#b8701a', disc(x, y, 0.2, 9, 0.3), 2)
}

/** Three leaves of tea on one stalk. */
function leaves(pen: Pen, far: boolean) {
  const n = far ? 3 : 7
  for (const [a, k, c] of [
    [0, 1.25, '#5f9a4a'],
    [0.95, 1, '#7ab85a'],
    [-0.95, 1, '#4f8a46'],
  ] as const) {
    const rim = (side: number) =>
      Array.from({ length: n + 1 }, (_, i): P2 => {
        const u = i / n
        return [side * Math.sin(u * Math.PI) ** 0.8 * 0.95 * k, 0.4 + u * 3 * k]
      })
    pen(c, shift([...rim(1), ...rim(-1).reverse()], 0, 0, a), 0)
    if (!far)
      pen(
        '#dff0a8',
        shift(
          [
            [-0.05, 0.4],
            [0.05, 0.4],
            [0, 3 * k],
          ],
          0,
          0,
          a,
        ),
        1,
      )
  }
}

/** A curly cloud. */
export function cloud(pen: Pen, far: boolean, color: string) {
  const n = far ? 7 : 16
  for (const [x, y, r] of [
    [-2.4, 0, 1.1],
    [-0.9, 0.6, 1.5],
    [0.9, 0.3, 1.3],
    [2.3, -0.1, 0.95],
  ])
    pen(color, disc(x, y, r, n, r * 0.8))
  if (far) return
  for (const [x, y, r] of [
    [-0.9, 0.6, 0.9],
    [0.95, 0.3, 0.75],
    [-2.4, 0, 0.6],
  ]) {
    pen('#9fd0ff', shift(arc(r * 0.76, r, -0.6, 4.2, 12), x, y), 1)
  }
}

/** A broad arrow of gold leaf with a red edge, `w` metres to either side. */
function arrow(pen: Pen, w: number) {
  const vee = (k: number, d: number): P2[] => [
    [-w - k, -w * 0.42 - d],
    [0, w * 0.3 - d],
    [w + k, -w * 0.42 - d],
    [w + k, -w * 0.42 + 1.5 + d],
    [0, w * 0.3 + 1.7 + d * 1.2],
    [-w - k, -w * 0.42 + 1.5 + d],
  ]
  pen(RED, vee(0.22, 0.2))
  pen(GOLD, vee(0, 0), 1)
}

/** What is painted on the floors of the tower. */
function* floors(stage: Stage) {
  for (const s of [490, 508, 526]) lay(stage, s, 0, commas, 1.05, s)
  yield 'commas'
  for (const [i, s] of [552, 562, 576, 588].entries())
    lay(stage, s, i % 2 ? 1.6 : -1.6, fan, 1, i % 2 ? 0.3 : -0.3)
  yield 'fans'
  for (const [i, s] of [610, 616, 648, 654].entries())
    lay(stage, s, i % 2 ? 3 : 1, print, 0.8, i % 2 ? 0.2 : -0.2)
  yield 'paws'
  for (const [i, s] of [666, 685, 688, 692, 695, 713].entries())
    lay(
      stage,
      s,
      [2, -2.4, 0.4, 2.8, -2, 0.6][i],
      i % 3 === 2 ? (pen, far) => print(pen, far) : koban,
      1,
      hash(s) * 1.6 - 0.8,
      0,
      KIND.gloss,
      0.16,
    )
  yield 'gold'
  for (const [i, s] of [730, 742, 755, 768].entries())
    lay(
      stage,
      s,
      i % 2 ? 2.2 : -0.6,
      leaves,
      0.8,
      hash(s) * 2 - 1,
      0.02,
      KIND.gloss,
      0.12,
    )
  yield 'leaves'
  for (const [i, s] of [541, 601, 661, 721, 778].entries())
    lay(
      stage,
      s,
      [-2.6, 2.4, -3, 2.8, -2.6, 3, -2.4][i],
      (pen, far) => cloud(pen, far, i % 3 === 1 ? '#ffd0e2' : '#ffffff'),
      1.1,
    )
  yield 'clouds'
  // This way off the roof, faster and faster.
  for (const [s, w] of [
    [785, 3.2],
    [793.5, 3.9],
    [799.5, 4.6],
  ])
    lay(stage, s, 0, (pen) => arrow(pen, w))
}

/** Broad white bars from kerb to kerb. */
function crosswalk(stage: Stage, s: number, long = 3.4) {
  const p = stage.sample(s)
  const [l, r] = [-p.leftW + 0.7, p.rightW - 0.7]
  const n = Math.floor((r - l) / 1.5)
  for (let i = 0; i < n; i++) {
    const x = l + ((i + 0.5) * (r - l)) / n
    lay(stage, s, 0, (pen) =>
      pen('#f4efe4', [
        [x - 0.4, -long / 2],
        [x + 0.4, -long / 2],
        [x + 0.4, long / 2],
        [x - 0.4, long / 2],
      ]),
    )
  }
}

/** An arrow on the asphalt that bends to the right, 7 m long. */
function turnRight(pen: Pen) {
  const white = '#e9e4d8'
  pen(white, [
    [-0.2, -3.4],
    [0.2, -3.4],
    [0.2, 0.2],
    [-0.2, 0.2],
  ])
  for (let i = 0; i < 4; i++) {
    const [a0, a1] = [i, i + 1].map((k) => Math.PI - (k / 4) * (Math.PI / 2))
    pen(white, shift(arc(1, 1.4, a1, a0, 2), 1.2, 0.2))
  }
  pen(white, [
    [1.18, 0.7],
    [1.18, 2.1],
    [2.6, 1.4],
  ])
}

/** Where men have dug for pipes: a darker square with a seam of tar. */
function patch(pen: Pen, far: boolean, w: number, h: number, seed: number) {
  const at = (x: number, y: number, k: number): P2 => [
    x * (w / 2 + k) + (hash(seed + x * 3 + y) - 0.5) * 0.3,
    y * (h / 2 + k) + (hash(seed + x + y * 5) - 0.5) * 0.3,
  ]
  const square = (k: number) => [
    at(-1, -1, k),
    at(1, -1, k),
    at(1, 1, k),
    at(-1, 1, k),
  ]
  if (!far) pen('#2c303c', square(0.07))
  pen(pick4(['#4b505e', '#525766', '#474c5a', '#585d6b'], seed), square(0), 1)
}
const pick4 = (list: readonly string[], seed: number) =>
  list[Math.floor(hash(seed) * list.length)]

/** A crack that somebody has filled with tar, `long` metres along the road. */
function seam(pen: Pen, long: number, seed: number) {
  const n = Math.round(long / 0.9)
  let x = 0
  for (let i = 0; i < n; i++) {
    const to = x + (hash(seed + i * 1.7) - 0.5) * 0.7
    const [y0, y1] = [i * 0.9 - long / 2, (i + 1) * 0.9 - long / 2]
    pen('#2f333f', [
      [x - 0.05, y0],
      [x + 0.05, y0],
      [to + 0.05, y1 + 0.03],
      [to - 0.05, y1 + 0.03],
    ])
    x = to
  }
}

/** Streets that have been driven on since 1873. */
function* worn(stage: Stage) {
  for (const [s, lat] of [
    [193, -5.2],
    [193, 1.6],
    [207, -5.2],
    [207, 1.6],
  ])
    lay(stage, s, lat, (pen) => turnRight(pen), 1.1)
  for (const [i, [s, lat, w, h]] of (
    [
      [200, -6.4, 2.6, 5],
      [211, -1.4, 3.4, 2.4],
      [222, 2.2, 2.2, 6],
      [231, -6, 3, 4],
      [241, 2.4, 2.8, 3.4],
      [274, -5.6, 3, 5],
      [283, 2.6, 2.6, 3],
      [303, -6.6, 2.2, 6],
      [310, 2.4, 3, 2.6],
      [331, -5.4, 3, 4],
      [357, -6, 2.8, 5],
      [366, 2.2, 2.4, 4],
      [390, -5.2, 3.2, 3],
      [401, 2.2, 2.6, 5],
    ] as const
  ).entries())
    lay(stage, s, lat, (pen, far) => patch(pen, far, w, h, i * 3.1))
  yield 'patches'
  for (let i = 0; i < 26; i++) {
    const s = 192 + i * 8.3
    if (JAPANTOWN.crests.some((c) => s > c - 14 && s < c + 6)) continue
    const lat = (hash(i * 5.7) - 0.5) * 15
    lay(stage, s, lat, (pen, far) => {
      if (!far) seam(pen, 4 + hash(i) * 5, i * 9.3)
    })
  }
  yield 'seams'
}

/** Petals that the wind has swept against a kerb. */
function drift(stage: Stage, s: number, side: number, long: number) {
  const p = stage.sample(s)
  const edge = side * ((side < 0 ? p.leftW : p.rightW) - 0.06)
  lay(stage, s, edge, (pen, far) => {
    const n = far ? 4 : 10
    const rim = (k: number, seed: number) =>
      Array.from({ length: n + 1 }, (_, i): P2 => {
        const u = i / n
        const w =
          Math.sin(u * Math.PI) ** 0.7 * k * (0.7 + hash(seed + i) * 0.6)
        return [-side * w, (u - 0.5) * long]
      })
    pen(CHERRY[1], [[0, -long / 2], ...rim(0.95, s), [0, long / 2]])
    pen(
      '#ffc6d8',
      [
        [0, -long * 0.4],
        ...rim(0.5, s * 3).map(([x, y]) => [x, y * 0.8] as const),
        [0, long * 0.4],
      ],
      1,
    )
    if (far) return
    // A few have got away.
    for (let i = 0; i < 9; i++) {
      const [x, y, a] = [
        hash(s + i) * 2.6 + 0.6,
        (hash(s * 2 + i) - 0.5) * long * 1.3,
        hash(i * 3) * 6,
      ]
      pen(
        i % 3 ? CHERRY[1] : '#ffd3e0',
        shift(
          [
            [0, -0.17],
            [0.11, 0],
            [0, 0.19],
            [-0.11, 0],
          ],
          -side * x,
          y,
          a,
        ),
        1,
      )
    }
  })
}

/** Iron covers on the hills. The nights are cold, and what is below is warm. */
export const LIDS = [
  [203, 5.4],
  [216, 1.4],
  [234, -4.4],
  [272, 2.6],
  [300, -4.6],
  [334, 2.9],
  [358, 2.8],
  [396, 2.8],
  [406, -4.8],
] as const

/** Everything that lies flat on the ground of the town. */
export function* inlays(stage: Stage) {
  yield* inlaid(stage)
  yield* floors(stage)
  // A path of flowers leads to the pictures, down the middle of the plaza.
  lay(stage, 34, 0, crane, 1.18)
  yield 'crane'
  lay(stage, 60, 0, pond, 1.12)
  yield 'koi'
  for (const [i, s] of [20, 47, 70, 90, 108, 126, 144, 162].entries())
    for (const lat of s < 78 ? [-5.5, 5.5] : [i % 2 ? 4.2 : -0.4])
      lay(
        stage,
        s,
        lat,
        (pen, far) => flower(pen, far, i % 2 ? '#ffd9e4' : CHERRY[0]),
        s < 78 ? 1.1 : 1.7,
        hash(s + lat) * 6,
      )
  yield 'flowers'
  // The fans of the festival, laid across the road where the mall begins.
  for (let i = 0; i < 9; i++)
    lay(
      stage,
      79,
      -8 + i * 2,
      (pen, far) => {
        for (const [r, c, k] of [
          [1, INK, 0],
          [0.74, CREAM, 1],
          [0.5, INK, 2],
          [0.24, GOLD, 3],
        ] as const)
          if (!far || k < 2) pen(c, arc(0, r, 0, Math.PI, far ? 4 : 9), k)
      },
      1.04,
    )
  yield* worn(stage)
  for (const s of [227, 285, 297, 341, 353, 1280]) {
    crosswalk(stage, s)
    yield 'crosswalk'
  }
  // The market has its own: a drum, flowers, and a carp by the bowl.
  lay(stage, 1300, 1, commas, 1.15)
  lay(stage, 1382, 0, crane, 1.1)
  for (const [i, s] of [1284, 1290, 1312, 1322, 1362, 1372].entries())
    lay(
      stage,
      s,
      i % 2 ? 4.6 : -4.2,
      (pen, far) => flower(pen, far, i % 2 ? '#ffd9e4' : CHERRY[0]),
      1.5,
      hash(s) * 6,
    )
  yield 'pictures of the market'
  for (const [n, [s, lat]] of (
    [
      [86, -4],
      [112, 6],
      [150, -2],
      ...LIDS,
      [1286, 7.6],
      [1330, 3],
      [1376, -3],
    ] as const
  ).entries())
    lay(
      stage,
      s,
      lat,
      (pen, far) => cover(pen, far, n),
      1.15,
      hash(n) * 0.4 - 0.2,
    )
  yield 'covers'
  for (let i = 0, s = 6; s < 182; s += 13.7, i++) {
    yield 'petals'
    drift(stage, s + hash(i) * 5, i % 2 ? 1 : -1, 5 + hash(i * 5) * 4)
    if (s < 78) drift(stage, s + 6, i % 2 ? -1 : 1, 4 + hash(i * 7) * 3)
  }
  for (const [s, side] of [
    [418, 1],
    [440, -1],
    [456, 1],
    [1300, 1],
    [1340, -1],
    [1372, 1],
  ])
    drift(stage, s, side, 7)
}
