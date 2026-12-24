// The jumbo at Gate 7, big enough to race through: in where its tail swings
// open, down either aisle, and out of the nose.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { person } from '../../people'
import { ball, lathe, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import {
  type Along,
  between,
  C,
  type Corner,
  fin,
  hull,
  loft,
  type Ring,
  wing,
} from './draw'
import { FIELD } from './ground'
import { luggage } from './luggage'
import { letters } from './letters'

const [TAIL, NOSE] = SEGUNDO.cabin
const LONG = NOSE - TAIL
const TAU = Math.PI * 2

/** The plane is straight and level, whatever the road under it does. */
export function cabinLine(stage: Stage) {
  const p = between(stage, TAIL + 30)
  const line = (s: number): Along => ({
    x: p.x + p.tx * (s - TAIL - 30),
    y: p.y,
    z: p.z + p.tz * (s - TAIL - 30),
    nx: p.nx,
    nz: p.nz,
  })
  /** A place inside: metres right of the middle, and above the floor. */
  const seat = (s: number, lat: number, up = 0): Site => {
    const o = line(s)
    return {
      x: o.x - o.nx * lat,
      y: o.y + up,
      z: o.z - o.nz * lat,
      yaw: p.yaw,
      s,
      p,
    }
  }
  return { line, seat }
}

/** The fuselage in section: a round tube, a little higher than wide. */
const MID = 3.6
const tubeAt = (r: number, a: number, k = 1): Corner => [
  -Math.cos(a) * r,
  MID + Math.sin(a) * r * 0.86 * k,
]
/** Angles from the keel on the left over the crown to the keel on the right. */
const OUTER = 14.2
const INNER = 13.7
const STEPS = 40
const rind: Corner[] = Array.from({ length: STEPS + 1 }, (_, i) =>
  tubeAt(OUTER, -Math.PI / 2 + (i / STEPS) * TAU),
)
/** Where the floor meets the wall, inside. */
const SILL = Math.asin((0.1 - MID) / (INNER * 0.86))
const ROWS = 26
const lining: Corner[] = Array.from({ length: ROWS + 1 }, (_, i) =>
  tubeAt(INNER, SILL + (i / ROWS) * (Math.PI - 2 * SILL)),
)
/** Windows lie at this height above the floor. */
const PANE = 2.7
const paneAngle = (r: number, up: number) => Math.asin((up - MID) / (r * 0.86))

function* skin(stage: Stage) {
  const { line, seat } = cabinLine(stage)
  const band = (i: number) => {
    const up = Math.min(rind[i][1], rind[i + 1][1])
    if (up < -4.5) return '#a9b4bd'
    if (up < -1.6) return '#c3ccd3'
    if (up < 0.6) return C.orange
    if (up < 1.4) return C.yellow
    if (up < 4.2) return C.white
    if (up < 4.9) return C.teal
    return C.white
  }
  const open = (up0: number, up1: number) =>
    Math.max(up0, up1) > PANE - 1 && Math.min(up0, up1) < PANE + 1
  loft(
    stage,
    TAIL,
    NOSE,
    2,
    rind,
    (i, k) =>
      // Every other bay has a window.
      open(rind[i][1], rind[i + 1][1]) && k % 2 === 1
        ? null
        : {
            color: band(i),
            kind: KIND.gloss,
            shade: 0.86 + 0.14 * Math.min(1, Math.max(0, rind[i][1] / 14)),
          },
    { along: line, far: false },
  )
  loft(
    stage,
    TAIL,
    NOSE,
    8,
    rind.filter((_, i) => i % 4 === 0),
    (i, _k) => ({ color: band(i * 4), kind: KIND.gloss }),
    { along: line, near: false },
  )
  yield 'skin'
  const wall = (i: number) => {
    const up = Math.min(lining[i][1], lining[i + 1][1])
    if (up < 0.9) return { color: '#b8562e', glow: 0.1 }
    if (up < 1.3) return { color: C.yellow, glow: 0.3 }
    if (up < 4.6) return { color: '#fbeed6', glow: 0.2 }
    if (up < 8.6) return { color: '#ffe0b4', glow: 0.22 }
    if (up < 13) return { color: '#fff3dc', glow: 0.24 }
    // A band of light that runs along the ceiling.
    return { color: '#fff6df', glow: 0.8 }
  }
  const inside = [...lining].reverse()
  loft(
    stage,
    TAIL,
    NOSE,
    2,
    inside,
    (i, k) =>
      open(inside[i][1], inside[i + 1][1]) && k % 2 === 1
        ? null
        : { ...wall(ROWS - 1 - i), kind: KIND.room },
    { along: line, far: false },
  )
  loft(
    stage,
    TAIL,
    NOSE,
    8,
    inside.filter((_, i) => i % 2 === 0),
    (i) => ({ ...wall(ROWS - 2 - i * 2), kind: KIND.room }),
    { along: line, near: false },
  )
  yield 'lining'
  for (const side of [-1, 1]) {
    const flip = (list: readonly Corner[]) =>
      side < 0 ? list : [...list].reverse().map(([a, b]) => [-a, b] as const)
    // The floor beside the aisle, with a strip of lamps to steer by.
    loft(
      stage,
      TAIL,
      NOSE,
      4,
      flip([
        [-13.4, 0.12],
        [-10.3, 0.12],
        [-10.1, 0.02],
      ]),
      (i, k) =>
        (side < 0 ? i === 0 : i === 1)
          ? { color: k % 2 ? '#6b2a39' : '#752f3e', kind: KIND.carpet }
          : { color: C.yellow, glow: 0.9 },
      { along: line },
    )
    // Lockers with round corners and a door for every row.
    loft(
      stage,
      TAIL + 4,
      NOSE - 4,
      2,
      flip([
        [-13.1, 6.4],
        [-11.4, 6.3],
        [-10.2, 6.6],
        [-9.7, 7.2],
        [-9.6, 8],
        [-10, 8.8],
        [-10.8, 9.4],
        [-12, 9.6],
      ]),
      (i, k) => {
        const row = side < 0 ? i : 6 - i
        if (row === 0) return { color: '#fff3d0', glow: 0.75 }
        if (row === 1) return { color: '#e6dcc6', kind: KIND.gloss }
        return {
          color: row === 2 ? C.teal : k % 3 === 0 ? '#ddd3bd' : '#fbf5e8',
          kind: KIND.gloss,
          glow: 0.08,
        }
      },
      { along: line },
    )
    // Frames round the windows, with a blind here and there.
    for (let k = 1; k * 2 < LONG; k += 2) {
      const s = TAIL + k * 2 + 1
      stage.stand(seat(s, 0), (b, far) => {
        if (far) return
        const a = paneAngle(INNER, PANE)
        const x = side * Math.cos(a) * INNER
        const oval = (r: number, h: number, dx: number) =>
          Array.from({ length: 21 }, (_, i) => {
            const t = (i / 20) * TAU
            const c = Math.cos(t)
            const n = Math.sin(t)
            const q = 1 / (Math.abs(c) ** 4 + Math.abs(n) ** 4) ** 0.25
            const up = PANE + n * q * h
            const dy = paneAngle(INNER, up)
            return [side * (Math.cos(dy) * INNER + dx), up, c * q * r] as const
          })
        b.kind = KIND.gloss
        pipe(b, '#e6dcc6', oval(0.98, 1.05, -0.04), 0.13, 8)
        pipe(b, '#c4ced6', oval(0.98, 1.05, 0.52), 0.14, 8)
        b.kind = KIND.plain
        if (hash(k * 3.7 + side) > 0.72)
          b.box('#f2e6cd', x + side * 0.1, PANE + 0.55, 0, 0.08, 1.1, 1.9)
      })
    }
    yield 'windows'
  }
}

/** The tail stands open to the side, like the door of an oven. */
function tail(stage: Stage) {
  const { seat } = cabinLine(stage)
  const rings: Ring[] = [
    [0, OUTER, OUTER * 0.86, MID],
    [6, OUTER * 0.96, OUTER * 0.83, MID + 0.6],
    [16, OUTER * 0.76, OUTER * 0.66, MID + 2.2],
    [28, OUTER * 0.46, OUTER * 0.42, MID + 4.4],
    [38, OUTER * 0.18, OUTER * 0.2, MID + 6],
    [42, 0.4, 0.5, MID + 6.4],
  ]
  // It is on the apron, on a trolley, and nobody will say why.
  const spot = seat(TAIL + 74, 62, FIELD - seat(TAIL, 0).y)
  stage.stand(
    spot,
    (b, far) => {
      const from = b.pos.length
      b.kind = KIND.gloss
      hull(b, rings, far ? 16 : 48, (_, a) => {
        const up = Math.sin(a)
        if (up < -0.55) return '#b6c0c8'
        if (up < -0.26) return C.orange
        if (up < -0.18) return C.yellow
        return up > 0.02 && up < 0.1 ? C.teal : C.white
      })
      b.kind = KIND.metal
      b.tube(
        '#5b6675',
        0,
        MID,
        0.3,
        OUTER * 0.85,
        0,
        MID,
        0.4,
        OUTER * 0.85,
        far ? 14 : 40,
      )
      b.kind = KIND.plain
      b.rework(from, (v) => {
        v.y += 11
      })
      b.kind = KIND.steel
      for (const z of [3, 14, 26]) {
        b.box(C.yellow, 0, 1.4, z, 14 - z * 0.3, 0.6, 1.4)
        for (const x of [-4, 4]) b.box('#5b6675', x, 0.7, z, 1.4, 1.4, 2)
      }
      b.kind = KIND.plain
      person(b, 9, { x: -7, z: -5, who: 'dad', turn: 2.6, shirt: C.orange })
      person(b, 14, { x: -4.6, z: -6, who: 'tail', turn: 3.4, shirt: C.teal })
    },
    1,
    2.4,
  )
  stage.signs.add(
    'TAIL: BACK IN 5 MINUTES',
    { back: C.yellow, edge: '#20262f', ink: '#20262f' },
    spot.x - 4,
    spot.y + 3.4,
    spot.z + 13,
    spot.yaw - 0.5,
    11,
    2.4,
  )
  // A ring of bulbs round the way in, and the lip.
  stage.stand(seat(TAIL, 0), (b, far) => {
    const n = far ? 18 : 48
    for (let i = 0; i <= n; i++) {
      const a = SILL + (i / n) * (Math.PI - 2 * SILL)
      const [x, y] = tubeAt(OUTER - 0.25, a)
      const [x1, y1] = tubeAt(OUTER - 0.25, a + (Math.PI - 2 * SILL) / n)
      if (i < n) {
        b.kind = KIND.gloss
        b.tube(i % 2 ? C.yellow : '#262b34', x, y, 0, 0.5, x1, y1, 0, 0.5, 8)
        b.kind = KIND.plain
      }
      if (far && i % 2) continue
      b.glow = 1
      ball(
        b,
        '#fff0b0',
        x * 0.965,
        MID + (y - MID) * 0.965,
        0.5,
        0.2,
        0.2,
        8,
        5,
      )
      b.glow = 0
    }
  })
}

/** Fin, wings, engines and wheels. */
function* limbs(stage: Stage) {
  const { seat } = cabinLine(stage)
  // The fin has moved forward a little, so that everybody sees it.
  stage.stand(seat(TAIL + 14, 0), (b, far) => {
    const n = far ? 14 : 40
    b.kind = KIND.gloss
    fin(
      b,
      C.orange,
      [
        [-16, 14.6],
        [-8, 18],
        [4, 38],
        [15, 38],
        [13, 14.6],
      ],
      1.3,
    )
    fin(
      b,
      C.teal,
      [
        [2.6, 35.6],
        [4, 38],
        [15, 38],
        [14.8, 35.6],
      ],
      1.5,
    )
    const [cz, cy] = [6, 26.4]
    const disc = (color: string, r: number, wide: number, dz = 0, dy = 0) =>
      fin(
        b,
        color,
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU
          return [cz + dz + Math.cos(a) * r, cy + dy + Math.sin(a) * r] as const
        }),
        wide,
      )
    // A sun in dark glasses on both sides.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      const p = (r: number, w: number) =>
        [cz + Math.cos(a + w) * r, cy + Math.sin(a + w) * r] as const
      fin(b, '#ffdf6b', [p(4.4, -0.16), p(5.8, 0), p(4.4, 0.16)], 1.6)
    }
    disc(C.yellow, 4.1, 1.7)
    for (const s of [-1, 1]) disc('#20262f', 1.25, 1.9, s * 1.6, 0.6)
    fin(
      b,
      '#20262f',
      [
        [cz - 3.6, cy + 1.5],
        [cz + 3.6, cy + 1.5],
        [cz + 3.6, cy + 1.1],
        [cz - 3.6, cy + 1.1],
      ],
      1.9,
    )
    for (const s of [-1, 1])
      pipe(
        b,
        '#20262f',
        Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI * (1.18 + (i / 8) * 0.64)
          return [
            s * 0.92,
            cy + 0.2 + Math.sin(a) * 2.6,
            cz + Math.cos(a) * 2.6,
          ] as const
        }),
        0.2,
        6,
      )
    for (const s of [-1, 1])
      wing(
        b,
        [s * 1, 16.4, -4, 11],
        [s * 21, 19, 8, 15],
        1.3,
        '#dfe5ea',
        '#c2ccd4',
        C.orange,
      )
    b.kind = KIND.plain
  })
  yield 'fin'
  for (const s of [-1, 1]) {
    stage.stand(seat(TAIL + 36, 0), (b, far) => {
      b.kind = KIND.gloss
      wing(
        b,
        [s * 11, -2.6, -15, 15],
        [s * 52, 3.4, 13, 24],
        2.8,
        '#e3e8ec',
        '#aeb9c4',
        '#cbd4db',
      )
      fin(
        b,
        C.orange,
        [
          [13, 3],
          [24, 3],
          [32, 12],
          [25, 12],
        ],
        0.6,
        s * 52,
      )
      for (const [lat, z, up] of [
        [25, -8, -4],
        [38, 2, -2],
      ]) {
        const x = s * lat
        const n = far ? 12 : 40
        b.kind = KIND.gloss
        hull(
          b,
          [
            [z - 5, 2.2, 2.2, up],
            [z - 5.3, 2.45, 2.45, up],
            [z - 4.8, 2.75, 2.75, up],
            [z - 2, 2.86, 2.86, up],
            [z + 1.5, 2.6, 2.6, up],
            [z + 4.6, 1.8, 1.8, up],
          ],
          n,
          (j) => (j < 3 ? '#eef2f5' : j === 3 ? C.orange : '#c9d2d9'),
          x,
        )
        b.kind = KIND.steel
        b.tube('#141a24', x, up, z - 4, 2.3, x, up, z - 4.06, 2.3, n)
        // Each fan has a swirl, as on the real thing.
        for (let i = 0; i < (far ? 6 : 18); i++) {
          const a = (i / (far ? 6 : 18)) * TAU
          b.box(
            i % 3 ? '#59636f' : '#79858f',
            x + Math.cos(a) * 1.3,
            up + Math.sin(a) * 1.3,
            z - 4.2,
            1.9,
            far ? 0.6 : 0.36,
            0.08,
            { z: a, x: 0.5 },
          )
        }
        const from = b.pos.length
        lathe(
          b,
          (r) => (r === 1 ? '#20262f' : '#eef2f5'),
          0,
          0,
          0,
          [
            [0.7, 0],
            [0.6, 0.4],
            [0.3, 0.9],
            [0, 1.1],
          ],
          16,
        )
        b.rework(from, (v) => {
          const { x: px, y, z: pz } = v
          v.set(x + px, up + pz, z - 4.2 - y)
        })
        b.kind = KIND.gloss
        b.box('#dfe5ea', x, up + 2.9, z + 1.4, 0.5, 2.4, 6)
        b.kind = KIND.plain
        b.glow = 0.7
        b.tube('#ff9a4a', x, up, z + 4.5, 1.4, x, up, z + 4.62, 1.4, n)
        b.glow = 0
      }
      // Wheels as tall as a kart, four on each leg.
      const ground = FIELD - seat(TAIL, 0).y
      b.kind = KIND.steel
      b.tube('#c4ced6', s * 6, -8, 2, 0.6, s * 6, ground + 1.4, 2, 0.5, 12)
      for (const z of [-0.2, 3.6])
        for (const o of [-0.9, 0.9]) {
          b.kind = KIND.rubber
          b.tube(
            '#20262f',
            s * 6 + o - 0.45,
            ground + 1.35,
            z,
            1.35,
            s * 6 + o + 0.45,
            ground + 1.35,
            z,
            1.35,
            far ? 10 : 28,
          )
          b.kind = KIND.metal
          b.tube(
            '#dfe5ea',
            s * 6 + o - 0.5,
            ground + 1.35,
            z,
            0.7,
            s * 6 + o + 0.5,
            ground + 1.35,
            z,
            0.7,
            far ? 6 : 18,
          )
        }
      b.kind = KIND.plain
    })
    yield 'wing'
  }
}

/** The nose, tipped up like the lid of a box, with a face on it. */
function visor(stage: Stage) {
  const { seat } = cabinLine(stage)
  const hinge = seat(NOSE + 0.6, 0, 15.4)
  stage.plot.at(NOSE + 1).forEach((b, level) => {
    b.place(hinge.x, hinge.y, hinge.z, hinge.yaw, 1, 1.32)
    const mid = MID - 15.4
    const n = level ? 16 : 48
    const rings: Ring[] = [
      [-15.4, 0.3, 0.3, mid - 2.2],
      [-15, 2.6, 2.2, mid - 2.1],
      [-13.6, 5.6, 4.6, mid - 1.8],
      [-11, 8.8, 7.2, mid - 1.2],
      [-7, 11.8, 9.8, mid - 0.6],
      [-3, 13.6, 11.6, mid - 0.1],
      [0, OUTER, OUTER * 0.86, mid],
    ]
    b.kind = KIND.gloss
    hull(b, rings, n, (_, a) => {
      const up = Math.sin(a)
      return up < -0.55
        ? '#b6c0c8'
        : up < -0.26
          ? C.orange
          : up < -0.18
            ? C.yellow
            : C.white
    })
    // Its ribbed inside, seen from the slide.
    b.kind = KIND.room
    for (let j = 0; j + 1 < rings.length; j++)
      for (let k = 0; k < n; k++) {
        const at = (r: Ring, i: number) => {
          const a = (i / n) * TAU
          return b.vert(
            Math.cos(a) * r[1] * 0.965,
            r[3] + Math.sin(a) * r[2] * 0.965,
            r[0] + 0.24,
            ink(Math.floor(k / 3) % 2 ? '#d9cdb6' : '#e8decb'),
          )
        }
        const v = [
          at(rings[j], k),
          at(rings[j], k + 1),
          at(rings[j + 1], k),
          at(rings[j + 1], k + 1),
        ]
        b.tri(v[0], v[3], v[1])
        b.tri(v[0], v[2], v[3])
      }
    // Cockpit windows are its eyes, and somebody has drawn a smile.
    b.kind = KIND.glass
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++)
        b.box(
          '#26364a',
          s * (1.7 + i * 2.9),
          mid + 5.8 - i * 0.8,
          -9.5 + i * 0.8,
          2.6,
          1.9,
          0.6,
          { x: -0.75, y: -s * (0.24 + i * 0.4) },
        )
    b.kind = KIND.plain
    b.home()
  })
  stage.stand(seat(NOSE, 0), (b, far) => {
    const n = far ? 18 : 48
    for (let i = 0; i < n; i++) {
      const step = (Math.PI - 2 * SILL) / n
      const [x, y] = tubeAt(OUTER - 0.25, SILL + i * step)
      const [x1, y1] = tubeAt(OUTER - 0.25, SILL + (i + 1) * step)
      b.kind = KIND.gloss
      b.tube(i % 2 ? C.yellow : '#262b34', x, y, 0, 0.5, x1, y1, 0, 0.5, 8)
      b.kind = KIND.plain
      if (far && i % 2) continue
      b.glow = 1
      ball(b, '#fff0b0', x * 0.985, y, -0.5, 0.2, 0.2, 8, 5)
      b.glow = 0
    }
    // The pistons that hold the lid.
    b.kind = KIND.steel
    for (const s of [-1, 1]) {
      b.tube('#5b6675', s * 13, 6, -0.4, 0.34, s * 12.4, 14, -7.4, 0.34, 12)
      b.tube('#dfe5ec', s * 12.4, 14, -7.4, 0.2, s * 12, 19, -11.6, 0.2, 10)
    }
    b.kind = KIND.plain
  })
}

const SEATS = ['#1fa7a0', '#ff8b3d', '#24608f', '#d9551f']

/**
 * A row of seats, seen from behind as one drives along. Whoever sits there has
 * turned round to look at the karts, over the headrest.
 */
function row(b: Bag, far: boolean, seed: number, wide: number, gap = 1.36) {
  const c = SEATS[Math.floor(seed) % SEATS.length]
  for (let i = 0; i < wide; i++) {
    const x = (i - (wide - 1) / 2) * gap
    b.kind = KIND.fabric
    b.box(c, x, 1.12, 0, 1.16, 1.5, 0.34, { x: 0.12 })
    b.box(c, x, 0.56, -0.62, 1.16, 0.34, 1.2)
    b.box('#fff3dc', x, 1.72, 0.12, 0.84, 0.5, 0.34, { x: 0.12 })
    b.kind = KIND.gloss
    if (!far) {
      b.box('#c9d1da', x, 0.34, -0.5, 1, 0.24, 0.9)
      // A small screen in the back of each seat, showing this very race.
      b.box('#20262f', x, 1.2, 0.2, 0.74, 0.5, 0.06, { x: 0.12 })
      b.glow = 0.8
      b.box(
        ['#7ad0ff', '#7ed67a', '#ffb163'][(i + Math.floor(seed)) % 3],
        x,
        1.2,
        0.24,
        0.62,
        0.38,
        0.04,
        { x: 0.12 },
      )
      b.glow = 0
      b.box('#8b96a5', x, 0.84, 0.24, 0.8, 0.1, 0.3, { x: 0.12 })
    }
    b.kind = KIND.plain
    if (i < wide - 1 || !far)
      b.box('#5b6675', x + gap / 2, 0.98, -0.5, 0.14, 0.14, 0.9)
    const k = seed * 3.7 + i * 1.9
    if (hash(k) < 0.2) continue
    person(b, Math.floor(k * 13) + 3, {
      x,
      y: 0.44,
      z: -0.42,
      turn: (hash(k * 5) - 0.5) * 0.5,
    })
  }
}

function* cabin(stage: Stage) {
  const { seat } = cabinLine(stage)
  // The teddy has a row to himself on the right, some way in.
  const free = (s: number) => s < TAIL + 25 || s > TAIL + 35
  for (let i = 0, s = TAIL + 3; s < NOSE - 3; s += 2.5, i++) {
    stage.stand(seat(s, -11.9, 0.12), (b, far) => row(b, far, i + 1, 2, 1.24))
    if (free(s))
      stage.stand(seat(s, 11.9, 0.12), (b, far) => row(b, far, i + 7, 2, 1.24))
    if (i % 8 === 7) yield 'window seats'
  }
  // The middle seats part the two aisles, with a galley at their head.
  for (let i = 0, s = TAIL + 14.4; s < NOSE - 13; s += 2.6, i++) {
    stage.stand(seat(s, 0, 0.02), (b, far) => {
      b.kind = KIND.gloss
      b.box('#c9d1da', 0, 0.12, -0.3, 3.7, 0.24, 2.6)
      b.kind = KIND.plain
      row(b, far, i + 3, 3, 1.18)
    })
    if (i % 6 === 5) yield 'middle seats'
  }
  stage.stand(seat(TAIL + 11.6, 0), (b, far) => {
    b.kind = KIND.gloss
    b.box(C.orange, 0, 1.7, 0, 3.6, 3.4, 1.5)
    b.box('#fff3dc', 0, 3.5, 0, 3.9, 0.2, 1.8)
    b.box('#20262f', 0, 1.7, 0.78, 3, 2.5, 0.1)
    b.kind = KIND.plain
    b.glow = 1
    // Arrows to both sides.
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++)
        for (const o of [-1, 1])
          b.box(
            '#ffd24a',
            s * (0.55 + i * 0.5),
            1.7 + o * 0.28,
            0.86,
            0.2,
            0.8,
            0.06,
            { z: s * o * 0.7 },
          )
    b.glow = 0
    if (far) return
    // Tea, a cake, and a cat who has not paid.
    lathe(
      b,
      '#ef7fb2',
      -1.1,
      3.6,
      0,
      [
        [0.2, 0],
        [0.34, 0.14],
        [0.34, 0.36],
        [0.16, 0.5],
        [0, 0.6],
      ],
      18,
    )
    lathe(
      b,
      (r) => (r % 2 ? '#fff3dc' : '#8a4a2a'),
      0.9,
      3.6,
      0,
      [
        [0.5, 0],
        [0.5, 0.2],
        [0.48, 0.22],
        [0.48, 0.42],
        [0, 0.44],
      ],
      22,
    )
    b.kind = KIND.gloss
    ball(b, '#e5382f', 0.9, 4.12, 0, 0.1, 0.1, 10, 6)
    b.kind = KIND.plain
  })
  // Lit signs hang over the aisles.
  for (const [s, lat, above, below] of [
    [TAIL + 8, 0, 'CABIN CREW: ARMS IN', 'KARTS TO THE LEFT AND RIGHT'],
    [TAIL + 26, -5.8, 'PLEASE RETURN YOUR', 'TRAY TABLE & BANANA'],
    [TAIL + 26, 5.8, 'CAUTION', 'TEDDY HAS A COLD'],
    [TAIL + 50, -5.8, 'NO RUNNING IN THE AISLE', 'DRIVING IS FINE'],
    [TAIL + 50, 5.8, 'BLESS YOU', 'TISSUES IN ROW 40'],
    [NOSE - 6, 0, 'EXIT IS IN FRONT OF YOU', 'ALL OF IT'],
  ] as const) {
    const at = seat(s, lat, 8.6)
    ;[above, below].forEach((text, i) =>
      stage.signs.add(
        text,
        {
          slim: true,
          back: '#2b1f1a',
          edge: '#2b1f1a',
          ink: i ? '#ffffff' : '#ffc84a',
          bare: true,
          lit: true,
        },
        at.x,
        at.y - i * 1.1,
        at.z,
        at.yaw,
        7.4,
        1.1,
      ),
    )
    stage.stand(at, (b) => {
      b.kind = KIND.gloss
      b.box('#2b1f1a', 0, -0.55, -0.2, 7.9, 2.5, 0.34)
      b.box(C.orange, 0, 0.8, -0.2, 8, 0.2, 0.42)
      b.kind = KIND.steel
      for (const x of [-3.2, 3.2])
        b.tube('#aab4c1', x, 0.8, -0.2, 0.07, x, 7, -0.2, 0.07, 8)
      b.kind = KIND.plain
    })
  }
}

/** The yellow slide at the nose, blown up for the day. */
function slide(stage: Stage) {
  const end = SEGUNDO.nose + 1
  for (const side of [-1, 1])
    for (let s = NOSE; s < end - 0.5; s += 2) {
      const p = between(stage, s)
      const q = between(stage, Math.min(end, s + 2))
      stage.plot.both(s, (b) => {
        b.kind = KIND.rubber
        for (const [lat, up, r, c] of [
          [10.9, 0.6, 0.8, '#ff8a2e'],
          [11.8, -0.7, 0.95, '#ffc42e'],
          [11.4, -2.2, 1.05, '#ff8a2e'],
        ] as const)
          b.tube(
            c,
            p.x - p.nx * lat * side,
            p.y + up,
            p.z - p.nz * lat * side,
            r,
            q.x - q.nx * lat * side,
            q.y + up,
            q.z - q.nz * lat * side,
            r,
            16,
            s + 2 >= end - 0.5,
          )
        b.kind = KIND.plain
      })
    }
}

/** Its name, painted over the curve of the roof on both sides. */
function name(stage: Stage) {
  const { seat } = cabinLine(stage)
  for (const side of [-1, 1])
    stage.stand(seat(TAIL + 50, 0), (b) => {
      const from = b.pos.length
      b.kind = KIND.gloss
      letters(b, 'JETSTREAM', '#f2722b', 2.9, 0, 0.12)
      b.rework(from, (v) => {
        const { x, y, z } = v
        // Letters wrap round the tube above the teal line.
        const a = paneAngle(OUTER, 8) + (y / OUTER) * 1.05
        const r = OUTER + 0.06 + z
        v.set(side * Math.cos(a) * r, MID + Math.sin(a) * r * 0.86, -side * x)
      })
      b.kind = KIND.plain
    })
}

/** A glass bridge from the hall to the plane, as wide as a street. */
function* gate(stage: Stage) {
  const s0 = SEGUNDO.carousel - 8
  const s1 = TAIL - 1
  const half = 11.4
  const arc = (r: number): Corner[] =>
    Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI * (1 - i / 12)
      return [Math.cos(a) * r, 3.2 + Math.sin(a) * r * 0.66]
    })
  for (let s = s0; s <= s1; s += 6) {
    const p = between(stage, s)
    stage.stand({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, s, p }, (b, far) => {
      b.kind = KIND.steel
      const ribs = arc(half)
      pipe(
        b,
        '#f7f4ec',
        [
          [-half, -0.6, 0],
          ...ribs.map(([x, y]) => [x, y, 0] as const),
          [half, -0.6, 0],
        ],
        0.26,
        far ? 5 : 10,
      )
      // Legs down to the apron.
      for (const x of [-half + 1.4, half - 1.4]) {
        // None in the way of those who drive below.
        const [gx, gz] = [p.x - p.nx * x, p.z - p.nz * x]
        const low = stage.track.samples.some(
          (q) =>
            q.s < SEGUNDO.xray + 40 &&
            Math.hypot(q.x - gx, q.z - gz) < q.rightW + 3,
        )
        if (low) continue
        b.tube('#aab4c1', x, -0.6, 0, 0.4, x, -6.4, 0, 0.5, far ? 6 : 14)
        b.box('#5b6675', x, -6.1, 0, 1.6, 0.3, 1.6)
      }
      b.kind = KIND.plain
      b.glow = 0.9
      b.box('#ffe9b0', 0, 3.2 + half * 0.66 - 0.4, 0, 5, 0.1, 0.4)
      b.glow = 0
    })
  }
  yield 'ribs of the gate'
  // Bars between the ribs, a low wall, and the underside.
  const wall = (side: number): Corner[] =>
    side < 0
      ? [
          [-half - 0.1, -0.5],
          [-half - 0.1, 1],
          [-half + 0.1, 1.06],
          [-half + 0.1, 0],
        ]
      : [
          [half - 0.1, 0],
          [half - 0.1, 1.06],
          [half + 0.1, 1],
          [half + 0.1, -0.5],
        ]
  for (const side of [-1, 1])
    loft(stage, s0, s1, 3, wall(side), () => ({
      color: C.orange,
      kind: KIND.gloss,
    }))
  for (const i of [1, 3, 6, 9, 11]) {
    const [x, y] = arc(half)[i]
    loft(
      stage,
      s0,
      s1,
      3,
      [
        [x - 0.12, y + 0.1],
        [x + 0.12, y + 0.1],
      ],
      () => ({ color: '#e4e9ee', kind: KIND.metal }),
    )
    loft(
      stage,
      s0,
      s1,
      3,
      [
        [x + 0.12, y - 0.1],
        [x - 0.12, y - 0.1],
      ],
      () => ({ color: '#c9d1da', kind: KIND.metal }),
    )
  }
  loft(
    stage,
    s0,
    s1,
    3,
    [
      [half, -0.7],
      [-half, -0.7],
    ],
    () => ({ color: '#8b96a5', kind: KIND.metal }),
  )
  yield 'gate'
  // People who are late for something, behind the rail.
  for (let i = 0; i < 9; i++) {
    const s = s0 + 5 + i * 4.4
    const side = i % 2 ? 1 : -1
    const p = between(stage, s)
    const lat = side * (half - 1.1)
    if (Math.abs(lat) < p.rightW + 0.4) continue
    stage.stand(
      { x: p.x - p.nx * lat, y: p.y, z: p.z - p.nz * lat, yaw: p.yaw, s, p },
      (b, far) => {
        person(b, i * 5 + 2, { turn: -side * 1.1 })
        const from = b.pos.length
        luggage(b, far, i * 3, 0.5)
        b.rework(from, (v) => v.set(v.x + 0.6, v.y, v.z + 0.4))
      },
    )
  }
  stage.over(
    SEGUNDO.carousel + 8,
    'GATE 7',
    { back: '#24406b', edge: C.yellow, ink: '#ffffff', lit: true },
    8.6,
    9,
    2.2,
    '#f7f4ec',
  )
  const p = between(stage, TAIL - 4)
  stage.signs.add(
    'NOW BOARDING: GROUP 9 OF 4',
    {
      slim: true,
      back: '#20262f',
      edge: '#20262f',
      ink: '#ffc84a',
      bare: true,
      lit: true,
    },
    p.x,
    p.y + 9.4,
    p.z,
    p.yaw,
    13,
    1.6,
  )
}

export function* jumbo(stage: Stage) {
  yield* skin(stage)
  tail(stage)
  yield 'tail'
  yield* limbs(stage)
  visor(stage)
  yield 'visor'
  yield* cabin(stage)
  slide(stage)
  name(stage)
  yield 'slide'
  yield* gate(stage)
  const { seat } = cabinLine(stage)
  for (let s = TAIL + 5; s < NOSE; s += 11) {
    stage.lamp(seat(s, -5.6), '#ffdca8', 13, 1, 7)
    stage.lamp(seat(s + 5, 5.6), '#ffdca8', 13, 1, 7)
  }
  stage.lamp(seat(NOSE + 8, 0), '#ffc42e', 16, 1.2, 5)
}
