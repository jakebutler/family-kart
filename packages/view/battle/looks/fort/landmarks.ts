import { type Bag, hash, KIND } from '../../../gp/mesh'
import { ball, lathe, pipe } from '../../../gp/shapes'
import { bow, crate, kraft, type Stand } from './boxes'
import {
  arch,
  BULB,
  card,
  FOIL,
  type Frame,
  type P2,
  ragged,
  rect,
  ring,
  upright,
  type V3,
} from './card'
import type { Corner } from './corners'

/**
 * What the children built for each corner of the fort. They stand outside the
 * maze, higher than all its walls, and look towards the middle: +z is their
 * front.
 */

/** A band of painted battlements round a tower of radius `r`. */
function crown(b: Bag, color: string, y: number, r: number, h: number, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const w = ((2 * Math.PI * r) / n) * 0.62
    const u: V3 = [Math.cos(a), 0, -Math.sin(a)]
    const o: V3 = [
      Math.sin(a) * r - (u[0] * w) / 2,
      y,
      Math.cos(a) * r - (u[2] * w) / 2,
    ]
    card(b, color, { o, u, v: [0, 1, 0] }, rect(w, h), { thick: 0.16 })
  }
}

/** A flag on a skewer. */
function pennant(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  k = 1,
) {
  b.kind = KIND.wood
  b.tube('#e2c48f', x, y, z, 0.07 * k, x, y + 2.9 * k, z, 0.03 * k, 7)
  b.kind = KIND.fabric
  b.sway = 0.35
  b.phase = hash(x + y)
  card(
    b,
    color,
    upright(x + 0.04, y + 1.6 * k, z),
    [
      [0, 0],
      [2.1 * k, 0.55 * k],
      [0, 1.15 * k],
    ],
    { thick: 0.03, folded: true },
  )
  b.sway = 0
}

/** A window cut into something dark, with a light on behind it. */
function lit(b: Bag, line: P2[], f: Frame, color = '#ffd27a') {
  b.kind = KIND.plain
  b.glow = 0.55
  card(b, color, f, line, { thick: 0.03, folded: true })
  b.glow = 0
}

export function castle(b: Bag, far: boolean, stand: Stand, c: Corner) {
  const towers: [number, number, number, number][] = [
    [-5.2, 2.6, 1.75, 11.5],
    [5.2, 2.6, 1.75, 12.6],
    [-4.4, -4.6, 1.6, 14.4],
    [4.6, -4.4, 1.6, 13.6],
  ]
  // The keep: three boxes on each other, painted and with rows of windows.
  const keep: [number, number, number, number, string][] = [
    [8.6, 7.4, 7.6, 0, c.hue],
    [6.4, 4.6, 5.8, 7.4, '#f0dcc0'],
    [4.4, 3.4, 4.2, 12, c.hue],
  ]
  keep.forEach(([w, h, l, y, color], i) => {
    stand(0, -1.6, (hash(i + 3) - 0.5) * 0.07, y)
    crate(b, far, w, h, l, { seed: i + 2, color, tapeColor: c.pale })
    if (far) return
    b.kind = KIND.cardboard
    const teeth = Math.round(w / 1.25)
    for (const s of [-1, 1])
      for (let k = 0; k < teeth; k++) {
        const x = -w / 2 + ((k + 0.2) * w) / teeth
        const wide = (w / teeth) * 0.6
        card(b, color, upright(x, h - 0.1, (s * l) / 2), rect(wide, 1), {
          thick: 0.16,
        })
      }
    const n = i ? 2 : 3
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * w * 0.86
      if (!i && k === 1) continue
      const hole = ragged(
        arch(x - 0.55, h * 0.38, 1.1, 2),
        0.05,
        i * 5 + k,
        0.5,
      )
      lit(b, hole, upright(0, 0, l / 2 + 0.03))
      b.kind = KIND.plain
      for (const [px, py, pw, ph] of [
        [x - 0.05, h * 0.38, 0.1, 2],
        [x - 0.55, h * 0.38 + 0.9, 1.1, 0.1],
      ])
        card(b, '#5d3a22', upright(px, py, l / 2 + 0.09), rect(pw, ph), {
          thick: 0.05,
          folded: true,
        })
      b.kind = KIND.cardboard
    }
  })
  // The gate, its bridge on two strings, and bricks in felt pen.
  stand(0, -1.6)
  b.kind = KIND.plain
  card(b, '#2a1712', upright(0, 0, 3.84), arch(-1.6, 0, 3.2, 4.8), {
    thick: 0.03,
    folded: true,
  })
  b.kind = KIND.cardboard
  for (const s of [-1, 1])
    card(b, '#f0dcc0', upright(s * 1.95 - 0.35, 0, 4.02), rect(0.7, 4.4), {
      thick: 0.2,
    })
  card(
    b,
    c.deep,
    { o: [-1.7, 0.06, 4], u: [1, 0, 0], v: [0, 0.06, 0.998] },
    rect(3.4, 4.4),
    {},
  )
  if (!far)
    for (const s of [-1, 1]) {
      b.kind = KIND.fabric
      pipe(
        b,
        '#f7efe0',
        [
          [s * 1.5, 4.4, 4],
          [s * 1.5, 0.4, 8.2],
        ],
        0.05,
        5,
      )
    }
  towers.forEach(([x, z, r, h], i) => {
    stand(x, z - 1.6)
    // A tube, a collar, and a hat rolled from paper.
    b.kind = KIND.cardboard
    const body = i % 2 ? '#f0dcc0' : c.hue
    lathe(
      b,
      body,
      0,
      0,
      0,
      [
        [r, -0.1],
        [r, h],
      ],
      22,
    )
    lathe(
      b,
      c.deep,
      0,
      0,
      0,
      [
        [r + 0.02, h * 0.66],
        [r + 0.06, h * 0.67],
        [r + 0.06, h * 0.72],
        [r + 0.02, h * 0.73],
      ],
      22,
    )
    lathe(
      b,
      kraft(i),
      0,
      0,
      0,
      [
        [r + 0.05, h - 0.5],
        [r + 0.45, h],
        [r + 0.45, h + 0.2],
        [0, h + 0.2],
      ],
      22,
    )
    if (!far) crown(b, kraft(i + 1), h + 0.15, r + 0.45, 0.8)
    b.kind = KIND.gloss
    const hat = i % 2 ? c.hue : c.deep
    lathe(
      b,
      (j, k) => ((k + j) % 4 === 0 ? c.pale : hat),
      0,
      0,
      0,
      [
        [r + 0.7, h + 0.75],
        [(r + 0.7) * 0.68, h + 2.1],
        [(r + 0.7) * 0.35, h + 3.5],
        [0.03, h + 5],
      ],
      16,
    )
    if (far) return
    for (const y of [h * 0.42, h * 0.86])
      lit(b, arch(-0.32, y - 0.6, 0.64, 1.3), upright(0, 0, r + 0.02))
    pennant(b, i % 2 ? '#ffd34a' : c.pale, 0, h + 4.8, 0)
  })
  stand(0, -1.6)
  pennant(b, '#ffd34a', 0, 15.3, 0, 1.6)
  stand()
}

export function rocket(b: Bag, far: boolean, stand: Stand, c: Corner) {
  stand()
  const white = '#f3f1ea'
  // The pad it starts from is a pizza box and four cans.
  b.kind = KIND.cardboard
  b.box(kraft(4), 0, 0.5, 0, 11, 1.2, 11)
  b.kind = KIND.steel
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    lathe(
      b,
      '#c8ccd2',
      x * 2.1,
      1,
      z * 2.1,
      [
        [0.9, 0],
        [0.95, 0.1],
        [0.85, 0.2],
        [0.85, 2.3],
        [0.95, 2.4],
        [0.8, 2.45],
        [0, 2.4],
      ],
      18,
    )
  // Two tubes and a bowl, with a stripe between them.
  const y = 3.6
  b.kind = KIND.cardboard
  const hull: P2[] = [
    [1.9, y],
    [2.35, y + 0.7],
    [2.55, y + 2.4],
    [2.6, y + 5.2],
    [2.5, y + 8],
    [2.2, y + 10.4],
  ]
  lathe(b, white, 0, 0, 0, hull, 28)
  b.kind = KIND.gloss
  lathe(
    b,
    c.hue,
    0,
    0,
    0,
    [
      [2.2, y + 10.35],
      [1.8, y + 12],
      [1.15, y + 13.7],
      [0.45, y + 15.1],
      [0, y + 15.6],
    ],
    28,
  )
  lathe(
    b,
    c.hue,
    0,
    0,
    0,
    [
      [2.58, y + 2.5],
      [2.66, y + 2.6],
      [2.67, y + 3.5],
      [2.6, y + 3.6],
    ],
    28,
  )
  lathe(
    b,
    '#e23a2e',
    0,
    0,
    0,
    [
      [2.52, y + 7.7],
      [2.58, y + 7.8],
      [2.55, y + 8.3],
      [2.46, y + 8.4],
    ],
    28,
  )
  b.kind = FOIL
  lathe(
    b,
    '#d7dbe2',
    0,
    0,
    0,
    [
      [2.1, y - 1.4],
      [1.7, y - 0.6],
      [1.5, y + 0.1],
    ],
    24,
  )
  ball(b, '#ffd34a', 0, y + 15.8, 0, 0.4)
  // Fins are four pieces of a box, bent a little by last week's landing.
  b.kind = KIND.cardboard
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const u: V3 = [Math.sin(a), 0, Math.cos(a)]
    card(
      b,
      i % 2 ? '#e23a2e' : c.hue,
      { o: [u[0] * 2.2, y - 2.3, u[2] * 2.2], u, v: [0, 1, 0] },
      [
        [0.1, 1.9],
        [1.9, -0.2],
        [2.9, 0],
        [2.7, 2.4],
        [1.7, 4.6],
        [0.2, 6.3],
      ],
      { thick: 0.22 },
    )
  }
  // A porthole, and who looks out of it.
  for (const [py, r] of [
    [y + 9.2, 0.95],
    [y + 6, 1.15],
  ]) {
    const z = py > y + 8 ? 2.36 : 2.6
    b.kind = KIND.plain
    b.glow = 0.5
    card(
      b,
      '#ffe2a0',
      upright(0, py, z + 0.06),
      ring(0, 0, r * 0.86, r * 0.86, 22),
      { thick: 0.05, folded: true },
    )
    b.glow = 0
    b.kind = KIND.gloss
    const rim: V3[] = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2
      return [Math.cos(a) * r, py + Math.sin(a) * r, z + 0.05]
    })
    pipe(b, '#ffc62e', rim, 0.17, 8)
    if (far) continue
    b.kind = KIND.fabric
    // A bear in the upper one, a duck in the lower.
    if (py > y + 8) {
      ball(b, '#9a6a3e', 0, py - 0.35, z + 0.02, 0.56, 0.52)
      for (const s of [-1, 1]) {
        ball(b, '#9a6a3e', s * 0.42, py + 0.08, z, 0.19)
        b.kind = KIND.gloss
        ball(b, '#1b1512', s * 0.19, py - 0.22, z + 0.5, 0.075)
        b.kind = KIND.fabric
      }
      ball(b, '#e3c39a', 0, py - 0.46, z + 0.45, 0.22, 0.18)
      b.kind = KIND.gloss
      ball(b, '#1b1512', 0, py - 0.4, z + 0.65, 0.08, 0.06)
    } else {
      b.kind = KIND.gloss
      ball(b, '#ffd028', 0, py - 0.32, z + 0.05, 0.62, 0.6)
      ball(b, '#ff8a1c', 0, py - 0.38, z + 0.62, 0.26, 0.1)
      for (const s of [-1, 1])
        ball(b, '#1b1512', s * 0.24, py - 0.12, z + 0.56, 0.085)
    }
  }
  if (!far) {
    // Tape holds it all, and stars of foil make it fast.
    for (let i = 0; i < 9; i++) {
      const a = 0.7 + i * 0.68
      const h = y + 1.4 + hash(i) * 8
      const r = 2.62
      const n: V3 = [Math.sin(a), 0, Math.cos(a)]
      const at: V3 = [n[0] * r, h, n[2] * r]
      if (Math.abs(a) < 0.5 || Math.abs(a - Math.PI * 2) < 0.6) continue
      b.kind = FOIL
      card(
        b,
        i % 2 ? '#ffd34a' : '#b9d6ff',
        { o: at, u: [Math.cos(a), 0, -Math.sin(a)], v: [0, 1, 0] },
        ring(0, 0, 0.55, 0.55, 10, 0.44),
        { thick: 0.04, folded: true },
      )
    }
    // Flames of tissue paper under the engine.
    b.kind = KIND.foliage
    b.sway = 0.4
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const r = i % 2 ? 1.2 : 1.7
      const tone = ['#ff6a1a', '#ffb01e', '#ff3b1f', '#ffe05a'][i % 4]
      const u: V3 = [Math.cos(a), 0, -Math.sin(a)]
      b.glow = 0.6
      b.phase = hash(i)
      card(
        b,
        tone,
        {
          o: [Math.sin(a) * r, y - 0.9, Math.cos(a) * r],
          u,
          v: [Math.sin(a) * 0.25, -0.97, Math.cos(a) * 0.25],
        },
        [
          [-0.4, 0],
          [0.4, 0],
          [0.24, 1],
          [0.05, 1.9],
          [-0.1, 1.2],
          [-0.25, 1.5],
        ],
        { thick: 0.02, folded: true },
      )
    }
    b.glow = b.sway = 0
    // The tower beside it, of ice lolly sticks.
    b.kind = KIND.wood
    const x = -4.3
    for (const [dx, dz] of [
      [-0.8, -0.8],
      [0.8, -0.8],
      [0.8, 0.8],
      [-0.8, 0.8],
    ])
      b.box('#e6cf9e', x + dx, 8, dz, 0.3, 14, 0.12)
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        b.box(
          ['#e6cf9e', '#e9705c', '#7fb6e8'][i % 3],
          x,
          2.6 + i * 2.2,
          s * 0.92,
          2.7,
          0.3,
          0.1,
          { z: i % 2 ? 0.85 : -0.85 },
        )
        b.box('#e6cf9e', x + s * 0.92, 2.6 + i * 2.2, 0, 0.1, 0.3, 2.7, {
          x: i % 2 ? 0.85 : -0.85,
        })
      }
    b.box('#e9705c', x + 1.5, 13, 0, 2.6, 0.12, 0.5)
  }
  stand()
}

export function lighthouse(b: Bag, far: boolean, stand: Stand, c: Corner) {
  stand()
  // Rocks are scrunched paper.
  b.kind = KIND.rock
  for (let i = 0; i < (far ? 5 : 11); i++) {
    const a = (i / 11) * Math.PI * 2
    b.lump(
      i % 2 ? '#a99f90' : '#c2b8a6',
      Math.cos(a) * 4.4,
      0.4,
      Math.sin(a) * 4.4,
      1.9 + hash(i),
      1.5 + 1.2 * hash(i + 4),
      1.7,
      i + 2,
      1,
    )
  }
  // Drums of paint tins, each a little smaller, white and amber in turn.
  b.kind = KIND.cardboard
  let y = 0.4
  let r = 3.4
  for (let i = 0; i < 6; i++) {
    const h = 2.3
    const next = r - 0.24
    lathe(
      b,
      i % 2 ? '#f6f0e2' : c.hue,
      (hash(i) - 0.5) * 0.14,
      y,
      (hash(i + 9) - 0.5) * 0.14,
      [
        [r, 0],
        [r - 0.12, h - 0.04],
        [next, h],
      ],
      26,
    )
    y += h
    r = next
  }
  // The gallery, its rail and the lamp room.
  lathe(
    b,
    c.deep,
    0,
    y,
    0,
    [
      [r, -0.5],
      [r + 0.9, 0],
      [r + 0.9, 0.24],
      [0, 0.24],
    ],
    26,
  )
  b.kind = KIND.wood
  if (!far)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      b.tube(
        '#f3e3bf',
        Math.cos(a) * (r + 0.7),
        y + 0.2,
        Math.sin(a) * (r + 0.7),
        0.055,
        Math.cos(a) * (r + 0.7),
        y + 1.2,
        Math.sin(a) * (r + 0.7),
        0.055,
        6,
      )
    }
  const rail: V3[] = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    return [Math.cos(a) * (r + 0.7), y + 1.2, Math.sin(a) * (r + 0.7)]
  })
  pipe(b, '#f3e3bf', rail, 0.08, 6)
  // A jar with a torch in it.
  b.kind = BULB
  b.glow = 0.9
  lathe(
    b,
    '#ffe39a',
    0,
    y + 0.24,
    0,
    [
      [1.15, 0],
      [1.25, 0.3],
      [1.25, 2],
      [1.1, 2.3],
    ],
    22,
  )
  b.glow = 0
  b.kind = KIND.gloss
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    b.tube(
      c.deep,
      Math.cos(a) * 1.32,
      y + 0.24,
      Math.sin(a) * 1.32,
      0.07,
      Math.cos(a) * 1.32,
      y + 2.6,
      Math.sin(a) * 1.32,
      0.07,
      6,
    )
  }
  lathe(
    b,
    c.hue,
    0,
    y + 2.5,
    0,
    [
      [1.75, 0],
      [1.7, 0.2],
      [1.2, 0.95],
      [0.5, 1.5],
      [0.2, 1.7],
      [0.2, 2.1],
      [0, 2.2],
    ],
    24,
  )
  ball(b, '#ffd34a', 0, y + 4.9, 0, 0.3)
  if (far) return
  // Door, windows, and a gull on the rail.
  b.kind = KIND.plain
  card(b, '#7a3f1c', upright(0, 0.4, 3.45), arch(-0.9, 0, 1.8, 3.2), {
    thick: 0.14,
  })
  b.kind = KIND.gloss
  ball(b, '#ffd34a', 0.55, 1.9, 3.55, 0.13)
  for (let i = 1; i < 5; i++)
    lit(
      b,
      arch(-0.36, 0, 0.72, 1.25),
      upright(i % 2 ? 0.4 : -0.4, 2.9 + i * 2.3, 3.4 - i * 0.25),
    )
  const g: V3 = [Math.sin(0.5) * (r + 0.7), y + 1.62, Math.cos(0.5) * (r + 0.7)]
  b.kind = KIND.plain
  ball(b, '#ffffff', g[0], g[1], g[2], 0.42, 0.34)
  ball(b, '#ffffff', g[0] + 0.1, g[1] + 0.42, g[2] + 0.28, 0.22)
  b.cone(
    '#ff9d2e',
    g[0] + 0.14,
    g[1] + 0.4,
    g[2] + 0.56,
    0.07,
    0.3,
    6,
    Math.PI / 2,
  )
  b.box('#8d98a6', g[0] - 0.05, g[1] + 0.1, g[2] - 0.2, 0.7, 0.14, 0.7)
  stand()
}

/** Body of the great dinosaur, from tail to chin: x, y, z and thickness. */
const SPINE: [number, number, number, number][] = [
  [-10.5, 1.4, -1.2, 0.12],
  [-8.2, 1.9, -0.8, 0.55],
  [-5.8, 3.1, -0.3, 1.2],
  [-3.4, 4.6, 0, 2.2],
  [-0.8, 5.3, 0, 2.75],
  [1.7, 5.4, 0, 2.5],
  [3.7, 6.7, 0, 1.75],
  [5, 9, 0, 1.25],
  [5.8, 11.6, 0.1, 1.02],
  [6.6, 13.8, 0.3, 0.95],
  [7.6, 14.9, 0.5, 1],
]

export function dinosaur(b: Bag, far: boolean, stand: Stand, c: Corner) {
  // It walks past, and turns its head to look at the maze.
  stand(0, -1, -0.35)
  b.kind = KIND.cardboard
  const path = SPINE.map(([x, y, z]) => [x, y, z] as V3)
  const wide = (u: number) => {
    const k = u * (SPINE.length - 1)
    const i = Math.min(SPINE.length - 2, Math.floor(k))
    return SPINE[i][3] + (SPINE[i + 1][3] - SPINE[i][3]) * (k - i)
  }
  pipe(b, c.hue, path, wide, 20)
  // The belly is a sheet of lighter paper.
  ball(b, c.pale, -0.6, 4.75, 0, 2.62, 2.35, 22, 12)
  // Legs are tubes with toes of bottle tops.
  for (const [x, z, h] of [
    [-2.9, 1.6, 4.4],
    [-2.6, -1.6, 4.4],
    [2.1, 1.5, 4.8],
    [2.3, -1.5, 4.8],
  ]) {
    b.kind = KIND.cardboard
    lathe(
      b,
      c.hue,
      x,
      0,
      z,
      [
        [1.05, 0],
        [0.98, 0.4],
        [0.92, h * 0.5],
        [1.15, h * 0.8],
        [1.1, h],
      ],
      18,
    )
    b.kind = KIND.gloss
    for (let i = -1; i < 2; i++)
      ball(b, '#fff2cf', x + 0.75, 0.28, z + i * 0.52, 0.32, 0.26)
  }
  // The head, wide awake and very pleased.
  b.kind = KIND.cardboard
  const [hx, hy, hz] = [8.5, 15.3, 0.8]
  ball(b, c.hue, hx - 0.5, hy + 0.15, hz - 0.1, 1.5, 1.35, 22, 12)
  ball(b, c.hue, hx + 0.7, hy - 0.3, hz + 0.5, 1.35, 0.95, 22, 12)
  ball(b, c.pale, hx + 0.72, hy - 0.62, hz + 0.52, 1.3, 0.72, 22, 12)
  b.kind = KIND.gloss
  for (const [x, y, z] of [
    [hx - 0.25, hy + 1.05, hz + 1.05],
    [hx + 0.6, hy + 1, hz - 0.65],
  ]) {
    // Eyes that children glue on: a white button with a loose black one in it.
    ball(b, '#ffffff', x, y, z, 0.55)
    ball(b, '#14100e', x + 0.16, y + 0.02, z + 0.36, 0.28)
    ball(b, '#ffffff', x + 0.22, y + 0.16, z + 0.58, 0.08)
  }
  if (far) {
    stand()
    return
  }
  const smile: V3[] = Array.from({ length: 11 }, (_, i) => {
    const a = -0.95 + (i / 10) * 1.9 + 0.62
    return [
      hx + 0.72 + Math.sin(a) * 1.28,
      hy - 0.5 - 0.24 * Math.cos((i / 10 - 0.5) * 3),
      hz + 0.52 + Math.cos(a) * 1.28,
    ]
  })
  pipe(b, '#17381f', smile, 0.055, 6)
  for (const s of [-1, 1])
    ball(
      b,
      '#17381f',
      hx + 1.55 + s * 0.12,
      hy + 0.12,
      hz + 1.12 - s * 0.24,
      0.09,
    )
  // Plates along its back, cut from the lid.
  b.kind = KIND.cardboard
  for (let i = 0; i < 13; i++) {
    const k = 0.7 + i * 0.7
    const j = Math.min(SPINE.length - 2, Math.floor(k))
    const f = k - j
    const at = [0, 1, 2, 3].map(
      (q) => SPINE[j][q] + (SPINE[j + 1][q] - SPINE[j][q]) * f,
    )
    const dx = SPINE[j + 1][0] - SPINE[j][0]
    const dy = SPINE[j + 1][1] - SPINE[j][1]
    const l = Math.hypot(dx, dy)
    const [nx, ny] = [-dy / l, dx / l]
    const size = 0.55 + 0.5 * Math.min(1, at[3])
    const o: V3 = [
      at[0] + nx * at[3] * 0.9,
      at[1] + ny * at[3] * 0.9,
      at[2] + 0.07,
    ]
    card(
      b,
      i % 2 ? '#ff9d3a' : '#ffd34a',
      { o, u: [dx / l, dy / l, 0], v: [nx, ny, 0] },
      [
        [-size * 0.75, 0],
        [size * 0.75, 0],
        [size * 0.5, size],
        [0, size * 1.7],
        [-size * 0.5, size],
      ],
      { thick: 0.14 },
    )
  }
  // Spots of poster paint.
  b.kind = KIND.plain
  for (let i = 0; i < 15; i++) {
    const k = 1.8 + (i / 15) * 7
    const j = Math.floor(k)
    const at = [0, 1, 2, 3].map(
      (q) => SPINE[j][q] + (SPINE[j + 1][q] - SPINE[j][q]) * (k - j),
    )
    const a = 0.15 + hash(i * 3) * 0.9
    const r = at[3]
    ball(
      b,
      i % 3 ? c.deep : c.pale,
      at[0],
      at[1] + Math.sin(a) * r * 0.93,
      at[2] + Math.cos(a) * r * 0.93,
      0.2 + 0.2 * Math.min(1, r * 0.6) * (1 + hash(i)),
      undefined,
      12,
      6,
    )
  }
  // Somebody gave it a bow.
  bow(b, '#e23a2e', 5.35, 9.9, 1.15, 0.9)
  stand()
}

export const LANDMARKS = { castle, rocket, lighthouse, dinosaur }
