import * as T from 'three'
import type { Room } from '../../../../battle'
import { actor } from '../../../gp/cast'
import { type Prowl, jojoWalk, prowl } from '../../../gp/jojo'
import { type Bag, hash, KIND } from '../../../gp/mesh'
import { joint } from '../../../gp/rig'
import type { ArenaFrame, Site } from '../../site'
import { type Mover, mover } from '../../stock'
import {
  as,
  ball,
  bow,
  GOLD,
  jit,
  lathe,
  lit,
  mix,
  ring,
  skin,
  smooth,
  snowPad,
  tone,
  type V3,
} from './kit'
import { homeOf } from './globe'
import { gondola, WHEEL, WHEEL_AT, wheelFrame, wheelSpokes } from './longbeach'
import { clearOf, onRim, spotFor } from './rim'
import { BASE, shelfOf } from './shelf'

const PI = Math.PI
const TAU = PI * 2

/** Rails that run round a globe, just inside the glass and over the portals. */
const RAILS = {
  train: { out: 0.42, y: () => 9.5 },
  coaster: {
    out: 0.35,
    y: (a: number) =>
      10.9 + 1.25 * Math.sin(a * 3 + 0.6) + 0.7 * Math.sin(a * 5),
  },
}
const onCircle = (r: number, a: number, y: number): V3 => [
  Math.sin(a) * r,
  y,
  -Math.cos(a) * r,
]

/** The little railway round Snoqualmie, on posts of timber. */
export function drawRailway(site: Site, i: number) {
  const room = site.def.rooms[i]
  const r = room.r + RAILS.train.out
  const y = RAILS.train.y()
  site.both(i, (b, far) => {
    b.place(room.x, room.y, room.z)
    const n = far ? 60 : 170
    const rail = (d: number, h: number, w: number, tall: number, c: string) =>
      skin(
        b,
        n,
        4,
        (u, v) => {
          const [x, k] = [
            [-w, 0],
            [-w, tall],
            [w, tall],
            [w, 0],
            [-w, 0],
          ][Math.round(v * 4)]
          return onCircle(r + d - x, u * TAU, y + h + k)
        },
        c,
      )
    as(b, KIND.wood, () => {
      rail(0, -0.36, 0.5, 0.24, '#7a4d2c')
      if (!far)
        for (let k = 0; k < 220; k++) {
          const a = (k / 220) * TAU
          const [x, , z] = onCircle(r, a, 0)
          b.box(
            k % 3 ? '#5d3b22' : '#6d4629',
            x,
            y - 0.07,
            z,
            1.16,
            0.12,
            0.26,
            { y: PI / 2 - a },
          )
        }
      // Posts lean on the rim wherever no portal is.
      const posts = 26
      for (let k = 0; k < posts; k++) {
        const a = ((k + 0.5) / posts) * TAU
        if (clearOf(site, i, a) < 0.03) continue
        const [x, , z] = onCircle(r + 0.02, a, 0)
        const [fx, , fz] = onCircle(room.r + 0.3, a, 0)
        b.tube('#6b4327', fx, -0.1, fz, 0.13, x, y - 0.3, z, 0.1, far ? 5 : 8)
        if (far) continue
        for (const s of [-1, 1]) {
          const [bx, , bz] = onCircle(r, a + s * 0.036, 0)
          b.tube('#7a4d2c', fx, y - 1.7, fz, 0.06, bx, y - 0.32, bz, 0.06, 6)
        }
      }
    })
    as(b, KIND.steel, () => {
      for (const s of [-1, 1]) rail(s * 0.32, 0, 0.035, 0.09, '#cfd8e4')
    })
    as(b, KIND.snow, () => {
      const m = far ? 30 : 120
      for (let k = 0; k < m; k++) {
        const a = (k / m) * TAU
        const [x, , z] = onCircle(r + 0.42, a, 0)
        if (hash(k * 3 + i) > 0.35)
          b.lump('#f4f8ff', x, y - 0.06, z, 0.3, 0.11, 0.34, k, far ? 0 : 1)
      }
    })
  })
}

/** Red rails on white arches round Long Beach: a coaster for very small folk. */
export function drawCoaster(site: Site, i: number) {
  const room = site.def.rooms[i]
  const { out, y } = RAILS.coaster
  const r = room.r + out
  site.both(i, (b, far) => {
    b.place(room.x, room.y, room.z)
    const n = far ? 72 : 200
    as(b, KIND.gloss, () => {
      for (const [d, h, w, c] of [
        [-0.34, 0, 0.055, '#ff3d6e'],
        [0.34, 0, 0.055, '#ff3d6e'],
        [0, -0.34, 0.09, '#fffaf2'],
      ] as const)
        skin(
          b,
          n,
          far ? 4 : 6,
          (u, v) => {
            const q = v * TAU
            return onCircle(
              r + d + Math.cos(q) * w,
              u * TAU,
              y(u * TAU) + h + Math.sin(q) * w,
            )
          },
          c,
        )
      const ties = far ? 40 : 150
      for (let k = 0; k < ties; k++) {
        const a = (k / ties) * TAU
        const p = onCircle(r - 0.34, a, y(a))
        const q = onCircle(r + 0.34, a, y(a))
        const m = onCircle(r, a, y(a) - 0.34)
        b.tube('#fffaf2', ...p, 0.03, ...m, 0.03, 4)
        b.tube('#fffaf2', ...q, 0.03, ...m, 0.03, 4)
      }
      const posts = 30
      for (let k = 0; k < posts; k++) {
        const a = ((k + 0.5) / posts) * TAU
        if (clearOf(site, i, a) < 0.03) continue
        const h = y(a) - 0.36
        b.tube(
          '#fffaf2',
          ...onCircle(room.r + 0.3, a, -0.1),
          0.1,
          ...onCircle(r, a, h),
          0.08,
          far ? 5 : 8,
        )
        if (!far)
          for (const s of [-1, 1])
            b.tube(
              '#fffaf2',
              ...onCircle(room.r + 0.34, a, h - 2),
              0.045,
              ...onCircle(r, a + s * 0.05, y(a + s * 0.05) - 0.36),
              0.045,
              5,
            )
      }
    })
    const bulbs = far ? 48 : 130
    lit(b, 1, () => {
      for (let k = 0; k < bulbs; k++) {
        const a = ((k + 0.5) / bulbs) * TAU
        b.phase = hash(k)
        ball(
          b,
          ['#ff5fa8', '#ffd24a', '#36d6d0', '#ffffff'][k % 4],
          ...onCircle(r - 0.12, a, y(a) - 0.42),
          0.09,
          0.09,
          6,
          4,
        )
      }
      b.phase = 0
    })
  })
}

/** Something on rails: `cars` joints, each as far behind as `gaps` says. */
function onRails(
  phone: boolean,
  room: Room,
  rails: { out: number; y(a: number): number },
  gaps: readonly number[],
  draw: (b: Bag, k: number, far: boolean) => void,
  at: (f: ArenaFrame) => number,
): Mover {
  const r = room.r + rails.out
  const long = Math.max(...gaps)
  return mover(
    phone,
    long / 2 + 9,
    (far) => {
      const root = new T.Group()
      gaps.forEach((_, k) => {
        const g = joint(root, 0, 0, 0, (b) => draw(b, k, far))
        g.name = `car${k}`
      })
      return root
    },
    (o, f) => {
      const head = at(f)
      // It is where its middle is, for whoever asks whether one can see it.
      const mid = onCircle(r, head - long / 2 / r, 0)
      o.position.set(room.x + mid[0], room.y, room.z + mid[2])
      gaps.forEach((gap, k) => {
        const a = head - gap / r
        const g = o.children[k]
        const [x, y, z] = onCircle(r, a, rails.y(a))
        g.position.set(x - mid[0], y, z - mid[2])
        // It runs clockwise and tilts with the slope of the rails.
        const rise = (rails.y(a + 0.02) - rails.y(a - 0.02)) / (0.04 * r)
        g.rotation.set(Math.atan(rise), -(a + PI / 2), 0, 'YXZ')
      })
    },
  )
}

/** What each frame leaves behind for the smoke and the sparks. */
export type Trace = {
  chimney: T.Vector3
  /** Direction in which the train goes. */
  way: number
  /** Portals that somebody went through, and seconds since. */
  rush: { portal: number; t: number }[]
  /** Springs that threw somebody. */
  jump: { spring: number; t: number }[]
  dark: number[]
  shake: { room: number; t: number }
}
export const trace: Trace = {
  chimney: new T.Vector3(),
  way: 0,
  rush: [],
  jump: [],
  dark: [],
  shake: { room: -1, t: 0 },
}

/** An engine in green, red and brass, 2.3 m long. It looks towards -z. */
function engine(b: Bag, far: boolean) {
  const n = far ? 8 : 20
  as(b, KIND.gloss, () => {
    b.box('#a3242b', 0, 0.34, 0, 0.74, 0.14, 2.3)
    b.tube('#1f6a48', 0, 0.78, 0.35, 0.36, 0, 0.78, -0.98, 0.36, n)
    b.tube('#17181f', 0, 0.78, -0.98, 0.37, 0, 0.78, -1.06, 0.34, n)
    for (const z of [-0.7, -0.2, 0.25])
      b.tube(GOLD, 0, 0.78, z, 0.37, 0, 0.78, z - 0.06, 0.37, n)
    // Cab with a roof that bows.
    b.box('#1f6a48', 0, 0.92, 0.74, 0.8, 0.98, 0.72)
    b.box('#a3242b', 0, 1.46, 0.74, 0.96, 0.1, 0.96)
    lathe(
      b,
      '#17181f',
      0,
      1.08,
      -0.76,
      [
        [0.1, 0],
        [0.11, 0.3],
        [0.2, 0.46],
        [0.19, 0.52],
        [0.12, 0.5],
      ],
      far ? 7 : 16,
    )
    for (const z of [-0.36, 0.1])
      lathe(
        b,
        GOLD,
        0,
        1.1,
        z,
        [
          [0.13, 0],
          [0.13, 0.1],
          [0.07, 0.2],
          [0, 0.22],
        ],
        far ? 6 : 14,
      )
    for (const s of [-1, 1]) {
      for (const [z, w] of [
        [-0.72, 0.2],
        [-0.12, 0.3],
        [0.56, 0.3],
      ]) {
        b.tube('#c8302c', s * 0.33, w, z, w, s * 0.42, w, z, w, n)
        b.tube(GOLD, s * 0.42, w, z, w * 0.3, s * 0.45, w, z, w * 0.3, 10)
      }
      b.box('#e9eef6', s * 0.46, 0.26, 0.2, 0.04, 0.07, 0.86)
    }
    // The cowcatcher and a wreath in front.
    b.box('#a3242b', 0, 0.16, -1.2, 0.7, 0.2, 0.22, { x: 0.5 })
    ring(b, '#2c7a48', 0, 0.78, -1.1, 0.24, 0.07, true, 16)
  })
  bow(b, '#e8325a', 0, 0.54, -1.18, 0.12)
  lit(b, 1, () => {
    ball(b, '#fff2c0', 0, 1.22, -1.02, 0.12, 0.12, 10, 6)
    for (const s of [-1, 1])
      b.box('#ffcf7a', s * 0.405, 1.12, 0.74, 0.02, 0.36, 0.42)
    b.box('#ffb060', 0, 1.12, 1.11, 0.5, 0.36, 0.02)
  })
  snowPad(b, 0, 1.5, 0.74, 0.44, 0.44, 0.12, 3, 5)
}
function wagon(b: Bag, k: number, far: boolean) {
  const hue = ['#2a5fa8', '#e0a22c', '#a3242b', '#6a3f9a'][k % 4]
  as(b, KIND.gloss, () => {
    b.box('#2a2024', 0, 0.3, 0, 0.62, 0.12, 1.5)
    for (const s of [-1, 1])
      for (const z of [-0.45, 0.45])
        b.tube(
          '#c8302c',
          s * 0.3,
          0.19,
          z,
          0.19,
          s * 0.4,
          0.19,
          z,
          0.19,
          far ? 7 : 16,
        )
    if (k === 3) {
      // Last of all a coach with its windows lit.
      b.box(hue, 0, 0.82, 0, 0.78, 0.92, 1.56)
      b.box(GOLD, 0, 0.56, 0, 0.8, 0.05, 1.58)
      b.box('#f4e3bd', 0, 1.32, 0, 0.9, 0.1, 1.74)
    } else {
      b.box(hue, 0, 0.56, 0, 0.78, 0.4, 1.5)
      b.box(GOLD, 0, 0.76, 0, 0.82, 0.05, 1.54)
    }
  })
  if (k === 3) {
    lit(b, 1, () => {
      for (const s of [-1, 1])
        for (const z of [-0.5, 0, 0.5])
          b.box('#ffcf7a', s * 0.395, 0.94, z, 0.02, 0.36, 0.32)
      ball(b, '#ff4030', 0, 0.62, 0.8, 0.08, 0.08, 8, 5)
    })
    snowPad(b, 0, 1.35, 0, 0.42, 0.82, 0.13, k, 5)
    return
  }
  if (k === 0) {
    as(b, KIND.gloss, () => {
      for (let i = 0; i < (far ? 5 : 16); i++)
        b.lump(
          '#1c1c24',
          jit(i) * 0.26,
          0.8 + 0.12 * hash(i),
          jit(i * 5) * 0.6,
          0.17,
          0.13,
          0.17,
          i,
          far ? 0 : 1,
        )
    })
    return
  }
  // Presents, or a fir on its way home.
  for (const [i, [x, z, w]] of [
    [-0.16, -0.42, 0.36],
    [0.15, 0.02, 0.42],
    [-0.12, 0.46, 0.34],
  ].entries()) {
    const c = ['#e8325a', '#2fa36b', '#ffd24a', '#36a6d8'][(i + k) % 4]
    as(b, KIND.gloss, () => {
      b.box(c, x, 0.78 + w / 2, z, w, w, w, { y: i })
      b.box('#fffaf0', x, 0.78 + w / 2, z, w * 1.02, w * 1.02, w * 0.2, {
        y: i,
      })
      b.box('#fffaf0', x, 0.78 + w / 2, z, w * 0.2, w * 1.02, w * 1.02, {
        y: i,
      })
    })
    if (!far) bow(b, '#fffaf0', x, 0.8 + w, z, 0.11)
  }
}

const trains = (site: Site, phone: boolean, room: Room) =>
  onRails(
    phone,
    room,
    RAILS.train,
    [0, 1.95, 3.7, 5.45, 7.2],
    (b, k, far) => (k ? wagon(b, k - 1, far) : engine(b, far)),
    ({ t }) => {
      const r = room.r + RAILS.train.out
      const a = (t * 3.4) / r
      trace.chimney
        .set(room.x, room.y + 9, room.z)
        .add(new T.Vector3(...onCircle(r, a + 0.76 / r, 0)))
      trace.way = a + PI / 2
      return a
    },
  )

/** Little cars with little people, whose arms go up on the way down. */
function coasterCar(b: Bag, k: number, far: boolean) {
  const hue = ['#ffd24a', '#36c9c6', '#ff5fa8', '#7a5cff'][k % 4]
  as(b, KIND.gloss, () => {
    b.bevel = 0.09
    b.box(hue, 0, 0.36, 0, 0.8, 0.5, 1.14)
    b.box(tone(hue, -0.14), 0, 0.7, 0.5, 0.74, 0.5, 0.16)
    b.bevel = undefined
    b.box('#fffaf2', 0, 0.46, 0, 0.83, 0.08, 1.16)
    for (const s of [-1, 1]) {
      const c = ['#c8302c', '#2f6fd0', '#2fa36b', '#ff8a2a'][
        (k * 2 + s + 5) % 4
      ]
      ball(b, c, s * 0.18, 0.76, 0.12, 0.16, 0.22, far ? 6 : 12, far ? 4 : 8)
      ball(
        b,
        '#f0bf9c',
        s * 0.18,
        1.07,
        0.1,
        0.13,
        0.14,
        far ? 6 : 12,
        far ? 4 : 8,
      )
      ball(
        b,
        tone(c, 0.12),
        s * 0.18,
        1.14,
        0.12,
        0.135,
        0.11,
        far ? 6 : 12,
        far ? 4 : 6,
      )
      if (!far) {
        ball(b, '#ffffff', s * 0.18, 1.27, 0.12, 0.05, 0.05, 8, 5)
        for (const e of [-1, 1])
          b.tube(
            c,
            s * 0.18 + e * 0.12,
            0.84,
            0.1,
            0.05,
            s * 0.18 + e * 0.19,
            1.24,
            0.02,
            0.04,
            6,
          )
      }
    }
    if (!k)
      lathe(
        b,
        GOLD,
        0,
        0.3,
        -0.62,
        [
          [0.2, 0],
          [0.12, 0.2],
          [0, 0.32],
        ],
        12,
      )
  })
}
const coasters = (phone: boolean, room: Room) => {
  // Faster downhill and slower uphill, but always once round in 26 seconds.
  const pace = (t: number) => {
    const a = (t / 26) * TAU
    return a - 0.13 * Math.sin(a * 3 + 0.6 + PI) - 0.04 * Math.sin(a * 5 + PI)
  }
  return onRails(
    phone,
    room,
    RAILS.coaster,
    [0, 1.3, 2.6, 3.9],
    coasterCar,
    ({ t }) => pace(t),
  )
}

/** The big wheel behind the pier: its frame stands still, the rest turns. */
export function drawWheel(site: Site, i: number) {
  onRim(site, i, spotFor(site, i, WHEEL_AT, 11), (b, far) => {
    const from = b.pos.length
    wheelFrame(b, far)
    b.rework(from, (v) => v.setZ(v.z - 1.25 * smooth(0, 6, v.y)))
  })
}
function wheel(site: Site, phone: boolean, i: number): Mover {
  const room = site.def.rooms[i]
  const a = spotFor(site, i, WHEEL_AT, 11)
  const n = 12
  return mover(
    phone,
    WHEEL.r + 2,
    (far) => {
      const root = new T.Group()
      joint(root, 0, 0, 0, (b) => wheelSpokes(b, far)).name = 'spokes'
      for (let k = 0; k < n; k++)
        joint(root, 0, 0, 0, (b) =>
          gondola(
            b,
            far,
            ['#ff5fa8', '#ffd24a', '#36c9c6', '#7a5cff', '#ff8a4a', '#8fd84a'][
              k % 6
            ],
          ),
        ).name = `seat${k}`
      return root
    },
    (o, { t }) => {
      const at = onCircle(room.r + 1.35, a, WHEEL.y)
      o.position.set(room.x + at[0], room.y + at[1], room.z + at[2])
      // Its front, +z, looks to the middle.
      o.rotation.y = -a
      const turn = t * 0.16
      o.children[0].rotation.z = turn
      for (let k = 0; k < n; k++) {
        const q = turn + (k / n) * TAU
        const g = o.children[k + 1]
        g.position.set(Math.cos(q) * WHEEL.r, Math.sin(q) * WHEEL.r, -0.2)
        g.rotation.z = 0.09 * Math.sin(t * 1.3 + k * 2)
      }
    },
  )
}

const DOTS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10101', '10011', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
}
/** A line of small bulbs in the shape of letters, by column. */
function bulbsOf(text: string) {
  const out: [x: number, y: number][] = []
  let x = 0
  for (const c of text) {
    const rows = DOTS[c]
    if (!rows) {
      x += 3
      continue
    }
    rows.forEach((row, j) =>
      [...row].forEach((d, i) => {
        if (d === '1') out.push([x + i, 6 - j])
      }),
    )
    x += rows[0].length + 1
  }
  return { dots: out, wide: x - 1 }
}

/** A biplane that tows wishes over the orange trees. */
function biplane(phone: boolean, room: Room): Mover {
  const { dots, wide } = bulbsOf('MERRY CHRISTMAS')
  const parts = 9
  const cell = 0.125
  const long = wide * cell + 0.6
  const each = long / parts
  const r = room.r * 0.7
  return mover(
    phone,
    r + 4,
    (far) => {
      const root = new T.Group()
      const plane = joint(root, 0, 0, 0, (b) => {
        const red = '#d8302c'
        as(b, KIND.gloss, () => {
          b.tube(red, 0, 0, -0.9, 0.34, 0, 0, 0.2, 0.36, far ? 8 : 18)
          b.tube(red, 0, 0, 0.2, 0.36, 0, 0.12, 1.7, 0.1, far ? 8 : 18)
          b.tube(GOLD, 0, 0, -0.9, 0.35, 0, 0, -1.02, 0.28, far ? 8 : 18)
          b.bevel = 0.05
          for (const y of [-0.24, 0.66]) {
            b.box('#fffaf0', 0, y, -0.36, 4.1, 0.09, 0.78)
            for (const s of [-1, 1])
              b.box(red, s * 1.62, y + 0.004, -0.36, 0.5, 0.1, 0.8)
          }
          b.box('#fffaf0', 0, 0.16, 1.56, 1.5, 0.07, 0.42)
          b.box(red, 0, 0.44, 1.6, 0.07, 0.6, 0.44)
          b.bevel = undefined
          for (const s of [-1, 1])
            for (const z of [-0.62, -0.1])
              b.tube(
                '#c98f5a',
                s * 1.3,
                -0.24,
                z,
                0.035,
                s * 1.3,
                0.66,
                z,
                0.035,
                6,
              )
          for (const s of [-1, 1]) {
            b.tube(
              '#c98f5a',
              s * 0.26,
              0.2,
              -0.4,
              0.03,
              s * 0.42,
              0.66,
              -0.4,
              0.03,
              5,
            )
            b.tube(
              '#17181f',
              s * 0.46,
              -0.72,
              -0.5,
              0.2,
              s * 0.56,
              -0.72,
              -0.5,
              0.2,
              far ? 7 : 16,
            )
            b.tube(
              '#c98f5a',
              s * 0.1,
              -0.24,
              -0.4,
              0.03,
              s * 0.5,
              -0.72,
              -0.5,
              0.03,
              5,
            )
          }
          // Somebody in a bobble hat, scarf in the wind.
          ball(b, '#f0bf9c', 0, 0.52, 0.32, 0.19, 0.2, 12, 8)
          ball(b, '#1f6a48', 0, 0.63, 0.34, 0.2, 0.16, 12, 7)
          ball(b, '#ffffff', 0, 0.82, 0.34, 0.07, 0.07, 8, 5)
          b.box('#ffd24a', 0, 0.36, 0.56, 0.12, 0.06, 0.5, { x: 0.2 })
        })
        lit(b, 1, () => {
          ball(b, '#ff4030', -2.05, 0.66, -0.36, 0.08, 0.08, 8, 5)
          ball(b, '#40ff70', 2.05, 0.66, -0.36, 0.08, 0.08, 8, 5)
        })
      })
      const prop = joint(plane, 0, 0, -1.06, (b) => {
        as(b, KIND.gloss, () => {
          b.box('#c98f5a', 0, 0, 0, 0.14, 1.5, 0.04)
          ball(b, GOLD, 0, 0, -0.03, 0.1, 0.1, 10, 6)
        })
      })
      prop.name = 'prop'
      for (let k = 0; k < parts; k++)
        joint(root, 0, 0, 0, (b) => {
          // Letters read from outside of the circle's left, front to back.
          as(b, KIND.fabric, () => {
            b.box('#8c1f2c', 0, 0, 0, 0.04, 1.36, each * 1.01)
            for (const s of [-1, 1])
              b.box(GOLD, 0, s * 0.66, 0, 0.055, 0.08, each * 1.01)
          })
          lit(b, 1, () => {
            for (const [x, y] of dots) {
              const z = x * cell + 0.3 - (k + 0.5) * each
              if (Math.abs(z) > each / 2) continue
              for (const s of far ? [-1] : [-1, 1])
                ball(
                  b,
                  '#fff0c0',
                  s * 0.05,
                  (y - 3) * 0.155,
                  s < 0 ? z : -z,
                  0.062,
                  0.062,
                  6,
                  4,
                )
            }
          })
        }).name = `cloth${k}`
      return root
    },
    (o, { t }) => {
      o.position.set(room.x, room.y, room.z)
      // It flies against the clock, so that its left side, with the letters,
      // looks to the middle.
      const a = -t * 0.2
      const place = (g: T.Object3D, back: number, wave: number) => {
        const q = a + back / r
        const y = 11.6 + 0.7 * Math.sin(q * 2) + wave
        g.position.set(...onCircle(r, q, y))
        g.rotation.set(0, -(q - PI / 2), 0, 'YXZ')
      }
      const [plane, ...cloth] = o.children
      place(plane, 0, 0)
      plane.rotation.z = 0.3
      plane.rotation.x = 0.05 * Math.sin(t * 1.1)
      plane.getObjectByName('prop')!.rotation.z = t * 21
      cloth.forEach((g, k) => {
        const s = 3.2 + (k + 0.5) * each
        place(g, s, 0.16 * Math.sin(t * 3.4 - k * 0.8) * (0.4 + k * 0.1))
        g.rotation.y += 0.13 * Math.sin(t * 3.1 - k * 0.8)
      })
    },
  )
}

/** A dragon of silk and paper that flies round over San Francisco. */
function dragon(phone: boolean, room: Room): Mover {
  const n = 22
  const r = room.r - 1.1
  const wide = (k: number) =>
    0.66 * (k < 2 ? 0.8 + k * 0.1 : 1) * (1 - 0.72 * (k / n) ** 2.4)
  return mover(
    phone,
    r + 4,
    (far) => {
      const root = new T.Group()
      const m = far ? 8 : 18
      joint(root, 0, 0, 0, (b) => {
        // A head like at a parade: gold, with a mane, horns and a red tongue.
        as(b, KIND.gloss, () => {
          ball(b, '#d8302c', 0, 0.1, 0, 0.82, 0.72, m, far ? 6 : 12)
          b.lump('#ffb02e', 0, 0.02, -0.72, 0.6, 0.34, 0.62, 3, far ? 1 : 2)
          b.lump('#d8302c', 0, -0.36, -0.6, 0.5, 0.17, 0.58, 5, far ? 1 : 2)
          b.box('#ff5fa8', 0, -0.2, -1.18, 0.24, 0.05, 0.44, { x: -0.3 })
          for (const s of [-1, 1]) {
            ball(b, '#ffb02e', s * 0.24, 0.2, -1.18, 0.15, 0.13, 10, 6)
            ball(b, '#ffffff', s * 0.4, 0.5, -0.46, 0.25, 0.26, 14, 9)
            ball(b, '#17181f', s * 0.43, 0.53, -0.65, 0.12, 0.13, 10, 6)
            // Brows, horns and long whiskers.
            b.lump('#2fae7a', s * 0.42, 0.78, -0.46, 0.3, 0.1, 0.18, s + 4, 1)
            const horn: V3[] = [
              [s * 0.3, 0.7, 0.05],
              [s * 0.46, 1.1, 0.3],
              [s * 0.4, 1.42, 0.7],
            ]
            for (let q = 0; q < 2; q++)
              b.tube(
                GOLD,
                ...horn[q],
                0.12 - q * 0.05,
                ...horn[q + 1],
                0.07 - q * 0.05,
                8,
              )
            b.tube(GOLD, ...horn[1], 0.06, s * 0.78, 1.36, 0.3, 0.015, 6)
            const beard: V3[] = [
              [s * 0.36, 0.05, -1.1],
              [s * 0.9, 0.02, -1.24],
              [s * 1.24, 0.24, -0.9],
              [s * 1.4, 0.14, -0.3],
            ]
            for (let q = 0; q < 3; q++)
              b.tube(
                '#ffd24a',
                ...beard[q],
                0.05 - q * 0.013,
                ...beard[q + 1],
                0.037 - q * 0.013,
                6,
              )
          }
          for (let q = 0; q < (far ? 4 : 8); q++) {
            const x = (q / (far ? 3 : 7) - 0.5) * 0.7
            b.tube(
              '#ffffff',
              x,
              -0.16,
              -1.02 + x * x,
              0.055,
              x,
              -0.3,
              -1.04 + x * x,
              0.008,
              6,
            )
          }
        })
        as(b, KIND.fabric, () => {
          const strands = far ? 9 : 26
          for (let q = 0; q < strands; q++) {
            const a = (q / strands) * TAU
            const [c, s] = [Math.cos(a), Math.sin(a)]
            b.tube(
              ['#2fae7a', '#ffd24a', '#36a6d8'][q % 3],
              c * 0.7,
              0.1 + s * 0.62,
              0.2,
              0.13,
              c * 1.12,
              0.16 + s * 1.02,
              0.72 + 0.2 * hash(q),
              0.02,
              6,
            )
          }
        })
        lit(b, 0.6, () => ball(b, '#ffd24a', 0, 0.86, -0.4, 0.14, 0.14, 10, 6))
      })
      for (let k = 1; k < n; k++)
        joint(root, 0, 0, 0, (b) => {
          const w = wide(k)
          const next = wide(k + 1)
          as(b, KIND.fabric, () => {
            skin(
              b,
              m,
              far ? 1 : 4,
              (u, v) => {
                const a = -u * TAU
                const q = mix(w, next, v) * (1 + 0.05 * Math.sin(v * PI))
                return [Math.cos(a) * q, Math.sin(a) * q, (v - 0.5) * 1.12]
              },
              (u, v) => {
                const low = Math.sin(-u * TAU) < -0.45
                if (low) return Math.floor(v * 4) % 2 ? '#ffd98a' : '#ffb02e'
                const scale = Math.floor(u * m) + Math.floor(v * 4)
                return scale % 2 ? '#d8302c' : '#f04a30'
              },
              { cells: true },
            )
          })
          as(b, KIND.gloss, () => {
            ring(b, GOLD, 0, 0, -0.52, w * 1.02, 0.05, true, m)
            // Fins along its back, and little lamps on its sides.
            if (!far || k % 2)
              b.tube('#2fae7a', 0, w * 0.9, 0, 0.2, 0, w + 0.46, 0.34, 0.02, 5)
          })
          lit(b, 1, () => {
            for (const s of [-1, 1])
              ball(b, '#ffe08a', s * w * 0.99, 0.05, 0, 0.085, 0.085, 7, 5)
          })
          if (k === 4 || k === 14)
            as(b, KIND.gloss, () => {
              for (const s of [-1, 1]) {
                b.tube(
                  '#d8302c',
                  s * w * 0.8,
                  -0.3,
                  0,
                  0.17,
                  s * w * 1.3,
                  -0.72,
                  0.1,
                  0.12,
                  8,
                )
                b.tube(
                  '#d8302c',
                  s * w * 1.3,
                  -0.72,
                  0.1,
                  0.12,
                  s * w * 1.2,
                  -1.02,
                  -0.3,
                  0.09,
                  8,
                )
                for (const e of [-1, 0, 1])
                  b.tube(
                    GOLD,
                    s * w * 1.2,
                    -1.02,
                    -0.3,
                    0.06,
                    s * w * 1.2 + e * 0.16,
                    -1.14,
                    -0.58,
                    0.01,
                    5,
                  )
              }
            })
          if (k === n - 1)
            as(b, KIND.fabric, () => {
              for (let q = 0; q < 7; q++) {
                const a = (q / 7) * PI - PI / 2
                b.tube(
                  q % 2 ? '#2fae7a' : '#ffd24a',
                  0,
                  0,
                  0.4,
                  0.12,
                  Math.cos(a) * 0.12,
                  Math.sin(a) * 0.8,
                  1.7,
                  0.02,
                  5,
                )
              }
            })
        }).name = `ring${k}`
      return root
    },
    (o, { t }) => {
      o.position.set(room.x, room.y, room.z)
      const head = t * 0.17
      const spot = (s: number): V3 => {
        const a = head - s / r
        const w = t * 1.7 - s * 0.62
        return onCircle(
          r + 0.5 * Math.sin(w * 0.8 + 1),
          a,
          10 + 0.75 * Math.sin(w) + 0.7 * Math.sin(a * 3),
        )
      }
      const from = new T.Vector3()
      const to = new T.Vector3()
      o.children.forEach((g, k) => {
        const s = k * 1.06
        from.set(...spot(s + 0.5))
        to.set(...spot(s - 0.5))
        g.position.copy(from).add(to).multiplyScalar(0.5)
        to.sub(from)
        g.rotation.set(
          Math.atan2(to.y, Math.hypot(to.x, to.z)),
          Math.atan2(-to.x, -to.z),
          0.16 * Math.sin(t * 1.7 - s * 0.5),
          'YXZ',
        )
      })
      o.children[0].rotation.z += 0.1 * Math.sin(t * 2.3)
    },
  )
}

/** A fan of a windpump that turns in no wind at all. */
export const PUMP = { at: 2.7, y: 8.3, r: 2.1 }
export function drawPump(site: Site, i: number) {
  onRim(site, i, spotFor(site, i, PUMP.at, 4), (b, far) => {
    as(b, KIND.gloss, () => {
      for (const s of [-1, 1])
        for (const z of [-0.1, -1.1]) {
          b.tube(
            '#8d9aa8',
            s * 1.1,
            0,
            z,
            0.07,
            s * 0.16,
            PUMP.y,
            -0.75 + z * 0.1,
            0.05,
            6,
          )
          if (far) continue
          for (let k = 0; k < 5; k++) {
            const [p, q] = [k / 5, (k + 1) / 5]
            b.tube(
              '#8d9aa8',
              s * mix(1.1, 0.16, p),
              p * PUMP.y,
              mix(z, -0.75, p),
              0.03,
              -s * mix(1.1, 0.16, q),
              q * PUMP.y,
              mix(z, -0.75, q),
              0.03,
              4,
            )
          }
        }
      b.box('#d8302c', 0.6, PUMP.y + 0.1, -1.6, 0.06, 0.9, 1.1)
      // The tank at its foot, and a drip that froze.
      lathe(
        b,
        '#b9793a',
        1.9,
        0,
        -0.1,
        [
          [0.7, 0],
          [0.74, 0.9],
          [0.66, 0.9],
          [0.6, 0.7],
          [0, 0.7],
        ],
        far ? 9 : 22,
      )
    })
  })
}
function pump(site: Site, phone: boolean, i: number): Mover {
  const room = site.def.rooms[i]
  const a = spotFor(site, i, PUMP.at, 4)
  return mover(
    phone,
    PUMP.r + 1,
    (far) => {
      const root = new T.Group()
      joint(root, 0, 0, 0, (b) => {
        as(b, KIND.gloss, () => {
          const n = far ? 9 : 18
          for (let k = 0; k < n; k++) {
            const q = (k / n) * TAU
            const [c, s] = [Math.cos(q), Math.sin(q)]
            const from = b.pos.length
            b.box(
              k % 6 ? '#dfe7ef' : '#d8302c',
              0,
              PUMP.r * 0.64,
              0,
              (TAU * PUMP.r * 0.6) / n,
              PUMP.r * 0.72,
              0.03,
              { y: 0.5 },
            )
            b.rework(from, (v) =>
              v.set(v.x * c - v.y * s, v.x * s + v.y * c, v.z),
            )
          }
          ring(b, '#8d9aa8', 0, 0, 0.02, PUMP.r * 0.92, 0.03, true, 32)
          ring(b, '#8d9aa8', 0, 0, 0.02, PUMP.r * 0.34, 0.03, true, 20)
          b.tube(GOLD, 0, 0, -0.1, 0.16, 0, 0, 0.16, 0.12, 12)
        })
      })
      return root
    },
    (o, { t }) => {
      const at = onCircle(room.r + 0.55, a, PUMP.y)
      o.position.set(room.x + at[0], room.y + at[1], room.z + at[2])
      o.rotation.y = -a
      o.children[0].rotation.z = -t * 1.1
    },
  )
}

/** Jojo as she is to a town in a glass ball: fifty metres of cat. */
const HUGE = 25
/** She walks from end to end of the shelf, and looks into every globe. */
function cat(site: Site, phone: boolean): Mover {
  const s = shelfOf(site.def)
  const lane = -(s.r + 7.7 + 9)
  const speed = 9
  const stay = 9
  const spin = 5
  const [a, z] = [s.ends[0] - 4, s.ends[1] + 4]
  // One way: from a to z, with a stop where her head is at a globe's middle.
  type Leg = { t: number; x0: number; x1: number; stop: boolean }
  const plan: Leg[] = []
  let x = a
  for (const room of site.def.rooms) {
    const to = room.x - HUGE * 0.78
    plan.push({ t: (to - x) / speed, x0: x, x1: to, stop: false })
    plan.push({ t: stay, x0: to, x1: to, stop: true })
    x = to
  }
  plan.push({ t: (z - x) / speed, x0: x, x1: z, stop: false })
  const long = plan.reduce((n, l) => n + l.t, 0)
  const one: Mover = {
    a: actor((far) => jojoWalk(far, 2), phone, HUGE * 1.6),
    play(o, { t }) {
      const all = (t + long * 0.12) % (2 * (long + spin))
      const home = all >= long + spin
      let u = home ? all - long - spin : all
      const pose: Prowl = { t, way: 0, pace: 1 }
      let at = z
      let turn = 0
      if (u > long) {
        // Round she goes, away from the glass.
        turn = smooth(0, 1, (u - long) / spin)
        pose.way = (z - a + (u - long) * 4) / HUGE
        pose.pace = 0.7
      } else {
        for (const l of plan) {
          if (u > l.t) {
            u -= l.t
            continue
          }
          at = mix(l.x0, l.x1, l.stop ? 1 : u / l.t)
          if (l.stop) {
            const up = smooth(0.2, 1.6, u) * smooth(stay, stay - 1.3, u)
            pose.look = home ? -up : up
            pose.pat = smooth(2.6, 3.6, u) * smooth(7.4, 6.4, u)
            pose.pace = 1 - smooth(0, 0.6, u) + smooth(stay - 0.7, stay, u)
          }
          break
        }
        pose.way = (at - a) / HUGE
      }
      // On the way back everything is mirrored end to end.
      const px = home ? a + z - at : at
      const near = Math.abs(pose.look ?? 0)
      o.scale.setScalar(HUGE)
      o.position.set(
        px + Math.sin(turn * PI) * 10,
        -BASE,
        lane - Math.sin(turn * PI) * 10 + near * 3.5,
      )
      // Heading +x is a yaw of a quarter turn: the glass is on her right.
      o.rotation.y = -(PI / 2) + (home ? PI : 0) + turn * PI
      prowl(o, pose)
    },
  }
  return one
}

/** The net of the trampoline, which gives when somebody lands on it. */
function net(site: Site, phone: boolean): Mover[] {
  return site.def.springs.flatMap((p, i) =>
    p.look !== 'trampoline'
      ? []
      : [
          mover(
            phone,
            p.r + 1,
            (far) => {
              const root = new T.Group()
              joint(root, 0, 0, 0, (b) => {
                as(b, KIND.fabric, () =>
                  skin(
                    b,
                    far ? 16 : 48,
                    far ? 3 : 9,
                    (u, v) => {
                      const q = p.r * 0.93 * (1 - v)
                      return [
                        Math.sin(u * TAU) * q,
                        0.36 - 0.12 * v,
                        Math.cos(u * TAU) * q,
                      ]
                    },
                    (u, v) =>
                      v > 0.62
                        ? '#ffffff'
                        : Math.floor(u * 12) % 2
                          ? '#ff4f93'
                          : '#36c9c6',
                    { cells: true, flip: true },
                  ),
                )
              })
              return root
            },
            (o, { t }) => {
              o.position.set(p.x, p.y, p.z)
              const j = trace.jump.find((e) => e.spring === i)
              const s = j ? j.t : 9
              const dip = s < 1.6 ? Math.exp(-s * 3) * Math.cos(s * 17) : 0
              o.scale.y = 1 - dip * 1.1 + 0.03 * Math.sin(t * 2)
            },
          ),
        ],
  )
}

/** Everything that moves in and round the globes. */
export function toysOf(site: Site, phone: boolean) {
  // Their shadows would fall behind the globes or among the roofs of the rim.
  const pale = (m: Mover, fine: number, shade: 'none' | 'plain' = 'none') => {
    m.a.pale = shade
    m.a.fine = fine
    return m
  }
  const list: Mover[] = [pale(cat(site, phone), 64), ...net(site, phone)]
  const home = (town: string, add: (room: Room, i: number) => Mover[]) => {
    const i = homeOf(site, town)
    if (i >= 0) list.push(...add(site.def.rooms[i], i))
  }
  home('snoqualmie', (room) => [pale(trains(site, phone, room), 38)])
  home('lindsay', (room, i) => [
    pale(biplane(phone, room), 58, 'plain'),
    pump(site, phone, i),
  ])
  home('longbeach', (room, i) => [
    pale(coasters(phone, room), 38),
    pale(wheel(site, phone, i), 40),
  ])
  home('sanfrancisco', (room) => [pale(dragon(phone, room), 58, 'plain')])
  return list
}
