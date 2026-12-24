// Station Mary: everything in orbit that stands still, from the dock to the
// hatch. Metres count from the road, which runs along the tops of its modules.
import { SEGUNDO as S, WALKWAYS } from '../../../../gp/courses/segundo'
import type { GpMag } from '../../../../gp/rides/types'
import { PLANTS } from '../../foliage'
import { type MagLook, onMag } from '../../mag'
import { figure } from '../../people'
import { type Bag, ease, hash, ink as tint, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import type { Theme } from '../../theme'
import { between, C, hull, loft, type Ring } from './draw'

export const HULL = '#dde3ea'
/** Plates of the deck: darker than the hull, so that karts stand out. */
export const DECK = ['#8f9cb1', '#8391a7', '#9aa7ba', '#7b899f']
const QUILT = ['#c3ccd8', '#b4bfcd', '#cfd6df']
const FOIL = '#e6b04c'
const DARK = '#39424f'
const LIT = '#ffe9b0'
const BLUE = '#7fd6ff'

export const PANEL = {
  back: '#17294f',
  edge: '#ffc42e',
  ink: '#ffffff',
  lit: true,
}
const WARN = {
  back: '#ffc42e',
  edge: '#20262f',
  ink: '#20262f',
  lit: true,
}

const TAU = Math.PI * 2

/** Where the road is, level, for things that lie along it. */
const flat = (stage: Stage, s: number, lat = 0, up = 0): Site => {
  const p = between(stage, s)
  return {
    x: p.x - p.nx * lat,
    y: p.y + up,
    z: p.z - p.nz * lat,
    yaw: p.yaw,
    s,
    p,
  }
}

type Tank = {
  /** Ends, along local z. */
  z0: number
  z1: number
  r: number
  y?: number
  x?: number
  stripe?: string
  /** Rows of windows on both flanks. */
  windows?: boolean
  /** Sides that show, for tanks with a road on top of them. */
  open?: boolean
  foil?: boolean
}

/** A pressure hull lying along z: quilted panels, hoops, portholes, stripes. */
export function tank(b: Bag, far: boolean, o: Tank) {
  const { z0, z1, r, y = 0, x = 0, stripe = C.orange } = o
  const long = z1 - z0
  const n = far ? 14 : 36
  const cells = Math.max(2, Math.round(long / (far ? 8 : 3)))
  const cone = Math.min(3, long * 0.2)
  const rings: Ring[] = [
    [z0, r * 0.62, r * 0.62, y],
    [z0 + cone, r, r, y],
    ...Array.from({ length: cells - 1 }, (_, i): Ring => [
      z0 + cone + ((long - 2 * cone) * (i + 1)) / cells,
      r,
      r,
      y,
    ]),
    [z1 - cone, r, r, y],
    [z1, r * 0.62, r * 0.62, y],
  ]
  b.kind = o.foil ? KIND.gloss : KIND.metal
  hull(
    b,
    rings,
    n,
    (ring, a, side) => {
      const up = Math.sin(a)
      // Nobody sees what is under the road.
      if (o.open && up > 0.93) return null
      if (o.foil)
        return (ring + side) % 3
          ? FOIL
          : (ring * 5 + side) % 2
            ? '#f2cc78'
            : '#c98f34'
      if (up > 0.1 && up < 0.32) return stripe
      if (up > 0.32 && up < 0.42) return C.teal
      const pick = Math.floor(hash(ring * 7.3 + Math.floor(side / 3) * 3.1) * 3)
      return QUILT[pick]
    },
    x,
    () => 1,
  )
  b.kind = KIND.plain
  // Hoops where the modules are bolted together.
  for (let i = 0; i <= cells; i += far ? 3 : 2) {
    const z = z0 + cone + ((long - 2 * cone) * i) / cells
    b.kind = KIND.steel
    turned(b, '#b8c2ce', x, y, z, r + 0.12, 0.34, 0.3, far ? 14 : 36, o.open)
    b.kind = KIND.plain
  }
  if (o.windows === false) return
  const step = far ? 7 : 3.5
  for (const side of [-1, 1])
    for (let z = z0 + cone + 1.6; z < z1 - cone - 1; z += step) {
      const a = -0.12
      const px = x + side * Math.cos(a) * (r + 0.05)
      const py = y + Math.sin(a) * r
      const lit = hash(z * 3.3 + side) > 0.25
      if (!far) {
        b.kind = KIND.steel
        b.tube(
          '#aab4c1',
          px - side * 0.1,
          py,
          z,
          0.78,
          px + side * 0.16,
          py,
          z,
          0.78,
          12,
        )
        b.kind = KIND.plain
      }
      b.glow = lit ? 0.85 : 0.1
      b.tube(
        lit ? LIT : '#33507a',
        px,
        py,
        z,
        0.56,
        px + side * 0.2,
        py,
        z,
        0.54,
        far ? 6 : 14,
      )
      b.glow = 0
    }
  if (far) return
  // Handrails, boxes and cables, as on every real one.
  for (const side of [-1, 1]) {
    const a = 0.62
    const at = (k: number, z: number) =>
      [x + side * Math.cos(a) * (r + k), y + Math.sin(a) * (r + k), z] as const
    b.kind = KIND.gloss
    pipe(b, C.yellow, [at(0.45, z0 + cone), at(0.45, z1 - cone)], 0.07, 6)
    for (let z = z0 + cone; z <= z1 - cone; z += 3) {
      const [p, q] = [at(0, z), at(0.45, z)]
      b.tube(C.yellow, p[0], p[1], p[2], 0.05, q[0], q[1], q[2], 0.05, 5)
    }
    b.kind = KIND.metal
    for (let z = z0 + cone + 2; z < z1 - cone - 1; z += 6.3) {
      const k = hash(z * 1.7 + side * 5)
      const q = -0.5 - 0.35 * k
      const [px, py] = [
        x + side * Math.cos(q) * (r + 0.3),
        y + Math.sin(q) * (r + 0.3),
      ]
      b.box(
        k > 0.6 ? FOIL : k > 0.3 ? '#c4ccd6' : HULL,
        px,
        py,
        z,
        0.9,
        1.1 + k,
        1.6 + k,
        { z: side * q },
      )
    }
    b.kind = KIND.plain
  }
}

/** A hoop round an axis along z. */
function turned(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  wide: number,
  deep: number,
  sides: number,
  open = false,
) {
  const rings: Ring[] = [
    [z - wide / 2, r - deep, r - deep, y],
    [z - wide / 2, r, r, y],
    [z + wide / 2, r, r, y],
    [z + wide / 2, r - deep, r - deep, y],
  ]
  hull(
    b,
    rings,
    sides,
    (_, a) => (open && Math.sin(a) > 0.93 ? null : color),
    x,
    () => 1,
  )
}

/** A lattice girder along z. */
export function truss(
  b: Bag,
  far: boolean,
  z0: number,
  z1: number,
  w: number,
  h: number,
  y: number,
  x = 0,
  color = '#c9d1da',
) {
  const r = 0.13
  b.kind = KIND.steel
  const bays = Math.max(1, Math.round((z1 - z0) / (far ? 6 : 3)))
  const corners = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  for (const [dx, dy] of corners)
    b.tube(color, x + dx, y + dy, z0, r, x + dx, y + dy, z1, r, 5)
  for (let i = 0; i <= bays; i++) {
    const z = z0 + ((z1 - z0) * i) / bays
    const e = z0 + ((z1 - z0) * Math.min(bays, i + 1)) / bays
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = corners[k]
      const [bx, by] = corners[(k + 1) % 4]
      if (!far)
        b.tube(color, x + ax, y + ay, z, r * 0.8, x + bx, y + by, z, r * 0.8, 4)
      if (i < bays && (!far || k % 2))
        b.tube(
          '#9aa6b4',
          x + ax,
          y + ay,
          z,
          r * 0.6,
          x + bx,
          y + by,
          e,
          r * 0.6,
          4,
        )
    }
  }
  b.kind = KIND.plain
}

/** A blanket of solar cells from the root outward along x. */
export function array(
  b: Bag,
  far: boolean,
  x0: number,
  x1: number,
  y: number,
  z: number,
  wide: number,
  tilt = 0,
) {
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  const side = Math.sign(x1 - x0)
  const long = Math.abs(x1 - x0)
  const nx = far ? 4 : Math.round(long / 2.4)
  const nz = far ? 1 : 3
  for (const half of [-1, 1]) {
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const w = wide / 2 - 0.5
        const oz = half * (0.4 + (w * (k + 0.5)) / nz)
        const x = x0 + side * (0.6 + ((long - 0.6) * (i + 0.5)) / nx)
        b.kind = KIND.gloss
        b.box(
          (i * 3 + k) % 4 === 0
            ? '#2a56b8'
            : (i + k) % 2
              ? '#1d3f92'
              : '#214aa6',
          x,
          y + oz * sin,
          z + oz * cos,
          (long - 0.6) / nx - 0.1,
          0.06,
          w / nz - 0.1,
          { x: -tilt },
        )
        if (!far && i % 3 === 0 && k === 1) {
          b.kind = KIND.metal
          b.box(
            FOIL,
            x,
            y + oz * sin - 0.06 * cos,
            z + oz * cos,
            (long / nx) * 0.9,
            0.05,
            w * 0.98,
            { x: -tilt },
          )
        }
      }
    b.kind = KIND.steel
    const oz = half * (wide / 2)
    b.tube(
      '#dfe5ec',
      x0,
      y + oz * sin,
      z + oz * cos,
      0.1,
      x1,
      y + oz * sin,
      z + oz * cos,
      0.1,
      5,
    )
  }
  b.kind = KIND.steel
  b.tube('#eef1f5', x0, y, z, 0.24, x1, y, z, 0.16, 8)
  b.tube(
    '#eef1f5',
    x1,
    y - sin * (wide / 2),
    z - cos * (wide / 2),
    0.1,
    x1,
    y + sin * (wide / 2),
    z + cos * (wide / 2),
    0.1,
    5,
  )
  b.kind = KIND.plain
}

/** A lamp that burns red, amber or green. */
function beacon(
  b: Bag,
  x: number,
  y: number,
  z: number,
  color: string,
  r = 0.3,
) {
  b.kind = KIND.steel
  b.tube('#5b6675', x, y - 0.5, z, r * 0.7, x, y, z, r * 0.8, 8)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, color, x, y + r * 0.6, z, r, r, 10, 6)
  b.glow = 0
}

/** A dish to talk to Earth with. Looks along +y before it is tilted. */
function antenna(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.kind = KIND.steel
  b.tube('#9aa6b4', x, y - r * 0.9, z, 0.18, x, y, z, 0.14, 6)
  b.kind = KIND.gloss
  lathe(
    b,
    (ring) => (ring === 3 ? C.orange : HULL),
    x,
    y,
    z,
    [
      [0.1, 0],
      [r * 0.5, r * 0.1],
      [r * 0.85, r * 0.3],
      [r, r * 0.42],
      [r * 0.96, r * 0.42],
      [r * 0.8, r * 0.3],
      [r * 0.45, r * 0.13],
      [0, r * 0.04],
    ],
    far ? 10 : 20,
  )
  b.kind = KIND.steel
  if (!far)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU
      b.tube(
        '#c9d1da',
        x + Math.cos(a) * r * 0.8,
        y + r * 0.3,
        z + Math.sin(a) * r * 0.8,
        0.04,
        x,
        y + r * 0.95,
        z,
        0.04,
        4,
      )
    }
  b.kind = KIND.plain
  b.glow = 0.8
  ball(b, '#ff5a4a', x, y + r, z, r * 0.09, r * 0.09, 8, 5)
  b.glow = 0
}

/** The gate at the end of the flight: a docking ring as wide as a house. */
function gate(b: Bag, far: boolean, r: number, y: number, tone: string) {
  const n = far ? 18 : 40
  b.kind = KIND.metal
  turned(b, HULL, 0, y, 0, r + 1.5, 3, 1.5, n)
  b.kind = KIND.steel
  turned(b, tone, 0, y, 1.7, r + 1.1, 0.5, 0.9, n)
  b.kind = KIND.plain
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    const [cx, cy] = [Math.cos(a), Math.sin(a)]
    if (y + cy * r < 0.4) continue
    b.glow = 1
    b.box(
      i % 2 ? '#8fe0ff' : LIT,
      cx * (r + 0.1),
      y + cy * (r + 0.1),
      0.6,
      0.24,
      0.9,
      1.4,
      { z: a },
    )
    b.glow = 0
    if (far || i % 3) continue
    // Latches that grip whatever arrives.
    b.kind = KIND.metal
    b.box(C.yellow, cx * (r + 1.5), y + cy * (r + 1.5), 2, 1.1, 1.7, 1.5, {
      z: a,
    })
    b.box(DARK, cx * (r + 0.7), y + cy * (r + 0.7), 2.6, 1, 0.7, 0.5, { z: a })
    b.kind = KIND.plain
  }
}

function* dock(stage: Stage) {
  const [, up] = S.launch
  const mid = (up + S.leap[0]) / 2
  const half = (S.leap[0] - up) / 2
  stage.stand(flat(stage, mid), (b, far) => {
    tank(b, far, { z0: -half + 1, z1: half + 3, r: 11.4, y: -12, open: true })
    // Two more modules, and the shuttle that brought them.
    for (const s of [-1, 1]) {
      const from = b.pos.length
      tank(b, far, {
        z0: -20,
        z1: -2,
        r: 4.6,
        y: 0,
        stripe: s < 0 ? C.teal : C.yellow,
      })
      b.rework(from, (v) => {
        const { x, y, z } = v
        v.set(s * (10.5 - z), y - 9, x - 4 * s)
      })
      b.kind = KIND.steel
      b.tube('#aab4c1', s * 9, -9, -4 * s, 3, s * 13, -9, -4 * s, 3, 16)
      b.kind = KIND.plain
    }
  })
  yield 'dock'
  stage.stand(flat(stage, up + 1), (b, far) => {
    gate(b, far, 12, 3, C.orange)
    for (const s of [-1, 1]) antenna(b, far, s * 10, 17.5, -1, 2.4)
  })
  const at = flat(stage, up + 0.2, 0, 13.4)
  stage.signs.add('STATION MARY', PANEL, at.x, at.y, at.z, at.yaw, 13, 2.6)
  const wipe = flat(stage, up + 0.2, 0, 11.4)
  stage.signs.add(
    'PLEASE WIPE YOUR WHEELS',
    { ...PANEL, slim: true },
    wipe.x,
    wipe.y,
    wipe.z,
    wipe.yaw,
    8.4,
    1.2,
  )
  for (const s of [-1, 1])
    stage.lamp(flat(stage, up + 12, s * 9), '#ffdca0', 18, 1.1, 5)
  yield 'gate'
  // The edge that one leaves from.
  stage.stand(flat(stage, S.leap[0]), (b, far) => {
    for (const s of [-1, 1]) {
      b.kind = KIND.metal
      b.box(C.yellow, s * 10.6, 1.2, 0, 1.2, 3.4, 1.6)
      b.kind = KIND.plain
      beacon(b, s * 10.6, 3.6, 0, '#ff4636', 0.5)
      for (let i = 0; i < (far ? 3 : 9); i++) {
        b.glow = 0.9
        b.box(
          i % 2 ? '#ffb02e' : '#ff5a3a',
          s * 9.7,
          0.24,
          2 + i * 2.2,
          0.4,
          0.3,
          1.2,
        )
        b.glow = 0
      }
    }
    // Torn pipes and cables hang out of the open end.
    if (far) return
    for (let i = 0; i < 7; i++) {
      const x = -9 + i * 3
      const drop = 2 + hash(i * 3.1) * 3
      pipe(
        b,
        ['#ff7a2f', '#1fa7a0', '#aab4c1', '#ffc42e'][i % 4],
        [
          [x, -1.6, 1],
          [x + 0.3, -1.8, -1.4],
          [x + 0.8, -1.8 - drop * 0.4, -2.6],
          [x + 1.4 * hash(i), -1.8 - drop, -2.2],
        ],
        0.16,
        6,
      )
    }
  })
  const gap = flat(stage, S.leap[0] - 6, 0, 7.6)
  stage.over(S.leap[0] - 6, 'MIND THE GAP', WARN, 7.6, 12, 2.6, '#c4ccd6')
  stage.signs.add(
    'it goes on for 250 miles',
    { ...WARN, slim: true },
    gap.x,
    gap.y - 2.1,
    gap.z,
    gap.yaw,
    8,
    1,
  )
  stage.lamp(gap, '#ffb46a', 20, 1.2, 0)
  yield 'edge'
}

/** The module on which one lands, with a net for those who do not. */
function* landing(stage: Stage) {
  const s0 = S.leap[1]
  const mid = (s0 + S.gap) / 2
  const half = (S.gap - s0) / 2
  stage.stand(flat(stage, mid), (b, far) => {
    tank(b, far, {
      z0: -half - 1,
      z1: half + 1,
      r: 13,
      y: -13.7,
      open: true,
      stripe: C.teal,
    })
    for (const s of [-1, 1]) {
      // Radiators, white and ribbed, stand out to both sides.
      b.kind = KIND.gloss
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < (far ? 1 : 6); k++)
          b.box(
            k % 2 ? '#f6f8fa' : '#e2e8ee',
            s * (15 + i * 5.2),
            -9 + i * 1.2,
            far ? 0 : -7.5 + k * 3,
            5,
            0.24,
            far ? 18 : 2.8,
            { z: s * 0.23 },
          )
      b.kind = KIND.plain
    }
  })
  stage.stand(flat(stage, s0), (b, far) => {
    b.kind = KIND.metal
    for (let i = 0; i < 11; i++)
      b.box(i % 2 ? C.orange : '#f7f4ec', -10 + i * 2, -0.7, -0.4, 2, 1.1, 0.9)
    b.kind = KIND.plain
    for (const s of [-1, 1]) beacon(b, s * 11.6, 1.4, 0, '#4dff7a', 0.5)
    if (far) return
    b.kind = KIND.fabric
    for (let i = 0; i < 12; i++)
      b.tube(
        '#ffb02e',
        -11 + i * 2,
        -1.2,
        0.4,
        0.06,
        -11 + i * 2,
        -4.6,
        5.4,
        0.06,
        4,
      )
    for (let i = 0; i < 5; i++)
      b.tube(
        '#ffb02e',
        -11,
        -1.5 - i * 0.75,
        0.8 + i * 1.1,
        0.06,
        11,
        -1.5 - i * 0.75,
        0.8 + i * 1.1,
        0.06,
        4,
      )
    b.kind = KIND.plain
  })
  yield 'landing'
}

/** The great dish, with the road round the inside of its bowl. */
function* dish(stage: Stage) {
  const s0 = S.gap - 4
  const s1 = S.dish + 6
  // The bowl goes on above the road, and has a rim of gold.
  loft(
    stage,
    s0,
    s1,
    3,
    (s) => {
      const p = between(stage, s)
      const u = ease(s0, s0 + 26, s) * (1 - ease(s1 - 26, s1, s))
      const x = p.rightW + 0.4
      const y = -p.ny * x
      return [
        [x + 0.2, y - 0.3],
        [x + 2.6 * u + 0.4, y + 2.2 * u],
        [x + 5.4 * u + 0.5, y + 5.6 * u],
        [x + 5.9 * u + 0.6, y + 6.2 * u],
        [x + 6.6 * u + 0.9, y + 6 * u],
        [x + 6 * u + 0.8, y + 4 * u - 0.4],
        [x + 2.6 * u + 0.6, y - 2.6 * u - 0.6],
        [x - 5, y - 6 * u - 1.6],
      ].reverse() as [number, number][]
    },
    (i, k) => {
      const row = 6 - i
      if (row === 2 || row === 3)
        return { color: '#ffc860', kind: KIND.chrome, glow: 0.12 }
      return {
        color: k % 4 === 0 ? '#b3bdcb' : k % 2 ? '#eef1f6' : '#e2e7ee',
        kind: row < 3 ? KIND.gloss : KIND.metal,
      }
    },
  )
  yield 'bowl'
  // Inside the bend it runs down to the horn in the middle.
  loft(
    stage,
    s0 + 18,
    s1 - 14,
    3,
    (s) => {
      const p = between(stage, s)
      const x = -p.leftW - 0.4
      const y = -p.ny * x
      return [
        [x - 16.5, y - 4.6],
        [x - 12, y - 4.2],
        [x - 6, y - 2.6],
        [x - 0.1, y - 0.3],
      ] as const
    },
    (_i, k) => ({
      color: k % 4 === 0 ? '#b3bdcb' : k % 2 ? '#eef1f6' : '#e2e7ee',
      kind: KIND.gloss,
    }),
  )
  const mid = (S.gap + S.dish) / 2
  const centre = flat(stage, mid, -28.5, -4)
  stage.stand(centre, (b, far) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (ring) => (ring % 2 ? '#e2e7ee' : '#eef1f6'),
      0,
      -1.4,
      0,
      [
        [0, 0.4],
        [6, 0.5],
        [13, 1.4],
      ],
      far ? 16 : 32,
    )
    b.kind = KIND.steel
    // Three legs carry the horn that listens.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4
      b.tube(
        '#c9d1da',
        Math.cos(a) * 11,
        0,
        Math.sin(a) * 11,
        0.4,
        Math.cos(a) * 1.4,
        19,
        Math.sin(a) * 1.4,
        0.26,
        8,
      )
    }
    b.kind = KIND.metal
    lathe(
      b,
      (ring) => (ring === 1 ? C.orange : ring === 3 ? C.teal : HULL),
      0,
      17.4,
      0,
      [
        [1.5, 0],
        [2.5, 1.4],
        [2.5, 2.4],
        [1.8, 3.4],
        [1.8, 4.4],
        [0.5, 5.6],
        [0.12, 8],
        [0, 8.1],
      ],
      far ? 10 : 20,
    )
    b.kind = KIND.plain
    b.glow = 1
    ball(b, '#ff4636', 0, 25.8, 0, 0.5, 0.5, 10, 6)
    hoop(b, BLUE, 0, 14.6, 0, 1.6, 0.16, 0.2, 18)
    b.glow = 0
    // Its back, with ribs and the column that turns it.
    b.kind = KIND.metal
    b.tube('#aab4c1', 0, -20, 0, 4, 0, -2, 0, 3, far ? 10 : 20)
    b.kind = KIND.plain
  })
  yield 'horn'
  for (const [s, text] of [
    [S.gap + 8, 'EVERYBODY CAN HEAR YOU'],
    [S.dish - 18, 'HELLO, SAN FRANCISCO?'],
  ] as const) {
    const at = flat(stage, s, 21, 11)
    stage.signs.add(text, PANEL, at.x, at.y, at.z, at.yaw - 0.35, 9, 2.2)
    stage.stand(
      { ...at, y: at.y },
      (b) => {
        b.kind = KIND.steel
        b.tube('#aab4c1', 0, -6, -0.4, 0.2, 0, 1, -0.3, 0.16, 6)
        b.kind = KIND.plain
      },
      1,
      -0.35,
    )
  }
  for (let i = 0; i < 4; i++)
    stage.lamp(flat(stage, S.gap + 10 + i * 20, -14), '#9fd0ff', 20, 0.9, 6)
}

function* sails(stage: Stage) {
  const mid = (S.dish + S.solar) / 2
  const half = (S.solar - S.dish) / 2
  stage.stand(flat(stage, mid), (b, far) => {
    truss(b, far, -half - 2, half + 2, 12, 5, -4.2)
    tank(b, far, {
      z0: -half,
      z1: half,
      r: 3.6,
      y: -8.4,
      foil: true,
      windows: false,
    })
    b.kind = KIND.metal
    b.box('#8b96a5', 0, -0.9, 0, 20, 0.7, half * 2 + 3)
    b.kind = KIND.plain
  })
  yield 'girder'
  for (let i = 0; i < 4; i++) {
    const s = S.dish + 5 + i * 11
    for (const side of [-1, 1])
      stage.stand(flat(stage, s), (b, far) => {
        b.kind = KIND.steel
        b.tube('#c4ccd6', side * 6, -3, 0, 0.5, side * 14, -1.4, 0, 0.5, 10)
        b.tube(C.orange, side * 13.4, -1.5, 0, 0.8, side * 15, -1.2, 0, 0.8, 12)
        b.kind = KIND.plain
        array(
          b,
          far,
          side * 15,
          side * 56,
          -1.2,
          0,
          10,
          0.5 * (i % 2 ? 1 : 0.4),
        )
        beacon(b, side * 56.4, -0.8, 0, side < 0 ? '#ff4636' : '#4dff7a', 0.4)
      })
    yield 'sail'
  }
  const at = flat(stage, S.dish + 20, 0, 0)
  stage.lamp({ ...at }, '#bcd6ff', 24, 1, 7)
  stage.notice(S.dish + 8, -12, 'SUN: 93 MILLION MILES', 6, 1.6, PANEL, 3)
}

/** Two glass houses side by side: vegetables on the left, science on the right. */
function* houses(stage: Stage) {
  const s0 = S.solar + 4
  const s1 = S.lab - 8
  const R = 6.4
  const arc = (cx: number, r: number, from: number, to: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n
      return [cx + Math.cos(a) * r, 3.4 + Math.sin(a) * r] as const
    })
  for (const [cx, tone, frame] of [
    [-7.3, '#cfeee0', '#f7f4ec'],
    [7.3, '#d6e9fb', '#dfe5ec'],
  ] as const) {
    // Ribs of the vault, upright as high as a lens can swing out.
    for (let s = s0; s <= s1 + 0.1; s += 6)
      stage.stand(flat(stage, Math.min(s, s1)), (b, far) => {
        b.kind = KIND.metal
        const ribs = arc(cx, R, 0, Math.PI, far ? 7 : 14)
        pipe(
          b,
          frame,
          [
            [ribs[0][0], -0.8, 0],
            ...ribs.map(([x, y]) => [x, y, 0] as const),
            [ribs[ribs.length - 1][0], -0.8, 0],
          ],
          0.26,
          8,
        )
        b.kind = KIND.plain
      })
    // Panes, with bars along them. Between the two rooms the wall is low, so
    // that one sees across.
    const out = [
      [cx - R + 0.06, 0.2] as const,
      [cx - R + 0.06, 1.35] as const,
      ...arc(cx, R - 0.06, Math.PI, 0, 8),
      [cx + R - 0.06, 1.35] as const,
      [cx + R - 0.06, 0.2] as const,
    ]
    const solid = cx < 0 ? [0, 1, 11] : [0, 10, 11]
    const inside = solid.map((i) => 11 - i)
    loft(
      stage,
      s0,
      s1,
      6,
      out,
      (i) => (solid.includes(i) ? { color: frame, kind: KIND.metal } : null),
      {},
    )
    loft(
      stage,
      s0,
      s1,
      6,
      [...out].reverse(),
      (i) =>
        inside.includes(i) ? { color: '#c9d3de', kind: KIND.metal } : null,
      { far: false },
    )
    for (const k of [4, 6, 8])
      for (let s = s0; s < s1 - 0.1; s += 6)
        stage.stand(flat(stage, s), (b) => {
          b.kind = KIND.metal
          b.tube(
            frame,
            out[k][0],
            out[k][1],
            0,
            0.12,
            out[k][0],
            out[k][1],
            -6,
            0.12,
            5,
          )
          b.kind = KIND.plain
        })
    yield 'vault'
  }
  // The hull below, and the wall of racks between the two.
  stage.stand(flat(stage, (s0 + s1) / 2), (b, far) => {
    const half = (s1 - s0) / 2 + 3
    for (const x of [-7.3, 7.3])
      tank(b, far, {
        z0: -half,
        z1: half,
        r: 6.8,
        y: -7.2,
        x,
        open: true,
        stripe: x < 0 ? '#6fbf52' : C.blue,
      })
  })
  yield 'hulls'
  for (let s = s0 + 3, i = 0; s < s1 - 1; s += 4, i++) {
    for (const side of [-1, 1])
      stage.stand(
        flat(stage, s, side * 1.55),
        (b, far) => (side < 0 ? shelf(b, far, i, true) : bench(b, far, i)),
        1,
        (-side * Math.PI) / 2,
      )
    // Beds along the outer wall of the greenhouse; benches in the laboratory.
    stage.stand(
      flat(stage, s, -13.2),
      (b, far) => shelf(b, far, i + 9),
      0.9,
      -Math.PI / 2,
    )
    stage.stand(
      flat(stage, s, 13.2),
      (b, far) => rack(b, far, i + 4),
      0.8,
      Math.PI / 2,
    )
    if (i % 2 === 0) {
      stage.lamp(flat(stage, s, -7.3), '#ff9ae8', 9, 1, 5)
      stage.lamp(flat(stage, s, 7.3), '#a8dcff', 10, 1.1, 5)
    }
    if (i % 3 === 2) yield 'racks'
  }
  stage.stand(flat(stage, s0 - 1), (b, far) => {
    // The nose of the wall that parts the two.
    b.kind = KIND.metal
    b.box(C.yellow, 0, 2.4, 0, 3.4, 5.4, 0.8)
    b.kind = KIND.plain
    if (far) return
    b.glow = 1
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        b.box('#20262f', s * 0.8, 1.2 + i * 1.3, 0.46, 0.9, 0.24, 0.1, {
          z: s * 0.6,
        })
        b.box('#20262f', s * 0.8, 1.66 + i * 1.3, 0.46, 0.9, 0.24, 0.1, {
          z: -s * 0.6,
        })
      }
    b.glow = 0
  })
  for (const [lat, text, joke] of [
    [-7.3, 'GREENHOUSE', 'please do not water the astronauts'],
    [7.3, 'ZERO-G LAB', 'you may get wet'],
  ] as const) {
    const at = flat(stage, s0 - 1.2, lat, 8.4)
    stage.signs.add(text, PANEL, at.x, at.y, at.z, at.yaw, 9.4, 2.1)
    stage.signs.add(
      joke,
      { ...PANEL, slim: true },
      at.x,
      at.y - 1.6,
      at.z,
      at.yaw,
      9,
      0.9,
    )
  }
}

/**
 * A bench of the laboratory, low enough for a lens to look over it: screens
 * that lean back, drawers, and on top whatever somebody was busy with.
 */
function bench(b: Bag, far: boolean, n: number) {
  b.kind = KIND.gloss
  b.box('#e6ebf1', 0, 0.62, 0, 3.94, 1.24, 0.8)
  b.box(n % 2 ? C.teal : C.orange, 0, 1.29, 0, 4, 0.12, 0.96)
  b.kind = KIND.plain
  if (far) {
    b.glow = 0.8
    b.box('#5dffb0', -0.9, 0.7, 0.42, 1.3, 0.5, 0.04)
    b.glow = 0
    return
  }
  for (let i = 0; i < 3; i++) {
    const x = -1.28 + i * 1.28
    const k = (n + i) % 3
    b.kind = KIND.gloss
    b.box(k === 1 ? '#2f3a4a' : '#f8fafc', x, 0.66, 0.42, 1.16, 0.92, 0.1)
    b.kind = KIND.plain
    if (k === 1) {
      b.glow = 0.95
      b.box(n % 2 ? '#123a34' : '#1c2f6a', x, 0.66, 0.48, 0.98, 0.74, 0.03)
      const pts = [-0.44, -0.2, -0.08, 0, 0.1, 0.2, 0.44]
      const ups = [0, 0, 0.16, -0.2, 0.26, 0, 0]
      for (let j = 0; j + 1 < pts.length; j++)
        b.tube(
          n % 2 ? '#5dffb0' : '#ffd24a',
          x + pts[j],
          0.66 + ups[j],
          0.51,
          0.022,
          x + pts[j + 1],
          0.66 + ups[j + 1],
          0.51,
          0.022,
          4,
        )
      b.glow = 0
    } else if (k === 2) {
      // Drawers, with labels that nobody can read any more.
      b.kind = KIND.steel
      for (const y of [0.42, 0.9]) {
        b.box('#8b96a5', x, y, 0.5, 0.5, 0.06, 0.08)
        b.box('#ffe9b0', x, y + 0.14, 0.48, 0.3, 0.1, 0.02)
      }
    } else {
      b.kind = KIND.steel
      b.tube('#c9d3de', x, 0.7, 0.44, 0.34, x, 0.7, 0.5, 0.32, 18)
      b.kind = KIND.plain
      b.glow = 0.6
      b.tube('#fff6dc', x, 0.7, 0.46, 0.28, x, 0.7, 0.515, 0.28, 18)
      b.glow = 0
      const a = n * 1.7 + i
      b.box(
        C.red,
        x + Math.cos(a) * 0.1,
        0.7 + Math.sin(a) * 0.1,
        0.53,
        0.24,
        0.04,
        0.02,
        { z: a },
      )
    }
  }
  const top = 1.35
  b.kind = KIND.gloss
  switch (n % 6) {
    case 0: {
      // Glasses that bubble in three colours.
      const tones = ['#5dffb0', '#ff8ae0', '#ffd24a']
      tones.forEach((tone, i) => {
        const x = -0.9 + i * 0.9
        b.kind = KIND.gloss
        b.glow = 0.35
        lathe(
          b,
          () => tone,
          x,
          top,
          0,
          [
            [0.3, 0],
            [0.32, 0.16],
            [0.1, 0.6],
          ],
          16,
        )
        b.glow = 0
        b.kind = KIND.glass
        lathe(
          b,
          () => '#dff2ff',
          x,
          top,
          0,
          [
            [0.1, 0.6],
            [0.09, 0.95],
            [0.13, 1],
          ],
          16,
        )
        b.kind = KIND.gloss
        ball(b, tone, x + 0.05, top + 1.25, 0, 0.09, 0.09, 8, 6)
        ball(b, tone, x - 0.06, top + 1.55, 0.05, 0.06, 0.06, 8, 6)
      })
      break
    }
    case 1: {
      // A toaster. What it lets go of never comes down.
      b.box('#e5382f', 0, top + 0.36, 0, 1.3, 0.72, 0.6)
      b.kind = KIND.steel
      b.box('#c9d3de', 0, top + 0.75, 0, 1.1, 0.06, 0.42)
      b.kind = KIND.peel
      for (const [x, y, z] of [
        [-0.26, 1.25, 0.2],
        [0.3, 1.9, -0.3],
      ]) {
        b.box('#b9743a', x, top + y, 0, 0.56, 0.6, 0.14, { z, y: z })
        b.box('#f0cf90', x, top + y, 0, 0.46, 0.5, 0.17, { z, y: z })
      }
      break
    }
    case 2: {
      // A globe with home on it, and a flag where home is.
      b.kind = KIND.steel
      b.tube('#c9a24a', 0, top, 0, 0.32, 0, top + 0.12, 0, 0.12, 18)
      b.tube('#c9a24a', 0, top + 0.1, 0, 0.05, 0, top + 0.3, 0, 0.05, 8)
      b.kind = KIND.gloss
      ball(b, '#2f7fd0', 0, top + 0.82, 0, 0.56, 0.56, 24, 14)
      for (let i = 0; i < 6; i++)
        b.lump(
          '#6fb04a',
          Math.cos(i * 1.9) * 0.42,
          top + 0.82 + Math.sin(i * 2.7) * 0.3,
          Math.sin(i * 1.9) * 0.42,
          0.2,
          0.22,
          0.2,
          i,
          1,
        )
      b.tube(C.red, 0.2, top + 1.3, 0.2, 0.02, 0.28, top + 1.75, 0.28, 0.02, 5)
      b.box(C.red, 0.46, top + 1.66, 0.28, 0.34, 0.2, 0.03)
      break
    }
    case 3: {
      // A microscope, with a gingerbread man under it.
      b.box('#39424f', 0, top + 0.08, 0, 0.8, 0.16, 0.56)
      b.tube('#39424f', 0.26, top + 0.1, 0, 0.09, 0.2, top + 1, 0, 0.09, 12)
      b.tube('#f4f6f8', -0.06, top + 0.42, 0, 0.09, 0.1, top + 1.3, 0, 0.14, 16)
      b.tube('#20262f', 0.1, top + 1.3, 0, 0.1, 0.14, top + 1.46, 0, 0.12, 14)
      b.kind = KIND.peel
      ball(b, '#b9743a', -0.16, top + 0.2, 0.16, 0.12, 0.05, 12, 6)
      b.box('#b9743a', -0.16, top + 0.2, -0.04, 0.16, 0.08, 0.26)
      break
    }
    case 4: {
      // Books, held by a strap. The mouse has read them all.
      const tones = ['#4f74c9', C.orange, '#7a55c4', C.teal, C.red]
      tones.forEach((tone, i) =>
        b.box(
          tone,
          -0.8 + i * 0.27,
          top + 0.44,
          0,
          0.23,
          0.88 - (i % 2) * 0.14,
          0.62,
        ),
      )
      b.kind = KIND.fabric
      ball(b, '#b9b3ae', 0.95, top + 0.2, 0, 0.2, 0.2, 16, 10)
      ball(b, '#b9b3ae', 1.14, top + 0.34, 0.06, 0.13, 0.12, 14, 9)
      b.kind = KIND.gloss
      for (const s of [-1, 1])
        ball(b, '#f0b8b0', 1.1, top + 0.48, 0.06 + s * 0.11, 0.08, 0.08, 10, 6)
      ball(b, '#20262f', 1.26, top + 0.35, 0.12, 0.025, 0.03, 6, 4)
      break
    }
    default: {
      // A model of the station, by somebody who has the time.
      b.kind = KIND.steel
      b.tube('#c9d3de', 0, top, 0, 0.05, 0, top + 0.6, 0, 0.05, 8)
      const ring = Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * TAU
        return [Math.cos(a) * 0.56, top + 0.95 + Math.sin(a) * 0.56, 0] as const
      })
      b.kind = KIND.gloss
      pipe(b, '#f4f6f8', ring, 0.1, 10)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI
        const [x, y] = [Math.cos(a) * 0.56, Math.sin(a) * 0.56]
        b.tube(
          C.orange,
          x,
          top + 0.95 + y,
          0,
          0.04,
          -x,
          top + 0.95 - y,
          0,
          0.04,
          8,
        )
      }
      for (const s of [-1, 1])
        b.box('#234ba6', s * 1.05, top + 0.95, 0, 0.7, 0.4, 0.04)
    }
  }
  b.kind = KIND.plain
}

/** A planter: soil, a lamp that glows pink, and dinner. */
function shelf(b: Bag, far: boolean, n: number, low = false) {
  b.kind = KIND.gloss
  b.box('#f4f6f8', 0, 0.5, 0, 3.8, 1, 0.9)
  b.kind = KIND.dirt
  b.box('#5a3b26', 0, 1.04, 0, 3.5, 0.12, 0.7)
  if (!low) {
    b.kind = KIND.plain
    b.glow = 0.9
    b.box('#ff8ae0', 0, 4.3, 0.1, 3.4, 0.12, 0.3)
    b.glow = 0
    b.kind = KIND.steel
    for (const x of [-1.8, 1.8])
      b.tube('#dfe5ec', x, 1, 0, 0.06, x, 4.3, 0, 0.06, 5)
  }
  b.kind = KIND.plain
  if (far) {
    b.box('#4f9a3e', 0, 1.8, 0, 3.2, 1.5, 0.6)
    return
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.35 + i * 0.9
    const k = (n + (i >> 1)) % 4
    if (k === 0) b.stamp(PLANTS.fern, { x, y: 1, size: 0.75, turn: i })
    else if (k === 1) {
      // Tomatoes, on strings.
      b.kind = KIND.foliage
      b.lump('#4f9a3e', x, 2, 0, 0.4, 1, 0.34, n + i, 1)
      b.kind = KIND.gloss
      for (let j = 0; j < 5; j++)
        ball(
          b,
          j % 3 ? '#f0402c' : '#ff9a2e',
          x + (hash(j + i) - 0.5) * 0.7,
          1.4 + j * 0.36,
          0.32,
          0.17,
          0.17,
          10,
          6,
        )
      b.kind = KIND.plain
    } else if (k === 2) {
      // A pumpkin that nobody has told about gravity.
      b.kind = KIND.gloss
      b.lump('#f28a1e', x, 1.5, 0, 0.5, 0.42, 0.46, 5 + i, 1)
      b.kind = KIND.plain
      b.tube('#5c8a3a', x, 1.86, 0, 0.07, x + 0.06, 2.1, 0, 0.05, 5)
    } else b.stamp(PLANTS.flowers, { x, y: 1, size: 1, turn: i * 2 })
  }
}

/** A rack of instruments: screens, dials, drawers and one cup of tea. */
function rack(b: Bag, far: boolean, n: number) {
  b.kind = KIND.metal
  b.box('#dbe2ea', 0, 2.4, 0, 3.8, 4.8, 0.7)
  b.kind = KIND.plain
  if (far) {
    b.glow = 0.8
    b.box('#7fd6ff', 0, 3, 0.4, 2.6, 1, 0.1)
    b.glow = 0
    return
  }
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 0.95 : -0.95
    const y = 0.9 + Math.floor(i / 2) * 1.5
    const k = Math.floor(hash(n * 7.7 + i * 3.3) * 5)
    b.kind = KIND.gloss
    b.box(
      ['#f4f6f8', '#2f3a4a', '#eef1f5', '#c9d3de', '#223050'][k],
      x,
      y,
      0.4,
      1.7,
      1.3,
      0.16,
    )
    b.kind = KIND.plain
    b.glow = 0.95
    if (k === 1 || k === 4) {
      // A screen with a heartbeat on it.
      b.box(k === 1 ? '#123a34' : '#1c2f6a', x, y, 0.5, 1.4, 0.95, 0.04)
      const pts = [-0.6, -0.25, -0.1, 0, 0.12, 0.25, 0.6]
      const ups = [0, 0, 0.18, -0.24, 0.32, 0, 0]
      for (let j = 0; j + 1 < pts.length; j++)
        b.tube(
          k === 1 ? '#5dffb0' : '#ffd24a',
          x + pts[j],
          y + ups[j],
          0.54,
          0.025,
          x + pts[j + 1],
          y + ups[j + 1],
          0.54,
          0.025,
          4,
        )
    } else if (k === 0) {
      for (let j = 0; j < 4; j++)
        b.box(
          ['#ff5a4a', '#ffd24a', '#4dff7a', '#7fd6ff'][(j + n) % 4],
          x - 0.5 + j * 0.34,
          y + 0.3,
          0.5,
          0.16,
          0.16,
          0.06,
        )
      b.glow = 0
      for (let j = 0; j < 3; j++)
        b.tube(
          '#39424f',
          x - 0.45 + j * 0.45,
          y - 0.24,
          0.48,
          0.15,
          x - 0.45 + j * 0.45,
          y - 0.24,
          0.6,
          0.12,
          10,
        )
    }
    b.glow = 0
    if (k === 2 || k === 3) {
      b.kind = KIND.steel
      b.box('#8b96a5', x, y + 0.3, 0.5, 1, 0.1, 0.12)
      b.kind = KIND.plain
    }
  }
}

/** Middle and half width of the great wheel. */
export function wheelAt(stage: Stage) {
  const { samples } = stage.track
  let [x0, x1, y0, y1, z0, z1] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]
  for (const p of samples) {
    if (!p.mag || p.s < S.lab || p.s > S.wheel) continue
    x0 = Math.min(x0, p.x)
    x1 = Math.max(x1, p.x)
    y0 = Math.min(y0, p.y)
    y1 = Math.max(y1, p.y)
    z0 = Math.min(z0, p.z)
    z1 = Math.max(z1, p.z)
  }
  return {
    x: (x0 + x1) / 2,
    y: (y0 + y1) / 2,
    z: (z0 + z1) / 2,
    r: (y1 - y0) / 2,
    wide: z1 - z0,
  }
}

/** The road round the outside of the wheel. */
export const mag: NonNullable<Theme['mag']> = (ride: GpMag): MagLook => {
  const long = ride.s1 - ride.s0
  const lane = (row: number, u: number) => row % 4 < 2 && Math.abs(u) < 0.07
  /** On a walkway: 1 on the belt, 2 on its bright edge. */
  const walk = (d: number, u: number) => {
    const s = ride.s0 + d
    const i = WALKWAYS.findIndex(([a, b]) => s > a && s < b)
    if (i < 0) return 0
    const lat = Math.abs(u * 8 - (i ? 4.4 : -4.4))
    return lat < 2.5 ? 1 : lat < 3.4 ? 2 : 0
  }
  return {
    kind: KIND.metal,
    cell: 1.45,
    paint: ({ edge, row, col, d, u }) => {
      if (edge < 0.9) return row % 4 < 2 ? C.orange : '#aab4c4'
      const on = walk(d, u)
      if (on) return on === 1 ? '#2b313b' : C.yellow
      if (Math.abs(u) < 0.07) return lane(row, u) ? '#7fd6ff' : '#5c6a82'
      // Half way round, one hangs from the ceiling. A line says so.
      if (d > long * 0.49 && d < long * 0.51 && Math.abs(u) < 0.8)
        return (row + col) % 2 ? C.yellow : '#2b313b'
      return DECK[
        Math.floor(hash(Math.floor(row / 3) * 3.7 + Math.floor(col / 2)) * 4)
      ]
    },
    glow: ({ u, edge, row, d }) =>
      walk(d, u) ? 0.12 : edge < 0.9 ? 0.08 : lane(row, u) ? 0.7 : 0,
    back: ({ row }) => (row % 6 < 3 ? '#c3ccd7' : '#b2bcc9'),
    backKind: KIND.metal,
    thick: 0.6,
    rim: () => [
      { y0: 0, y1: 0.4, thick: 0.4, color: HULL },
      { y0: 0.86, y1: 0.98, thick: 0.14, color: C.yellow, glow: 0.15 },
    ],
  }
}

function* wheel(stage: Stage) {
  const { track } = stage
  const c = wheelAt(stage)
  // The rim that people live in lies on the inside of the road.
  const N = 40
  const s0 = S.lab + 6
  const s1 = S.wheel - 6
  for (let i = 0; i < N; i++) {
    const s = s0 + ((s1 - s0) * i) / N
    const e = s0 + ((s1 - s0) * (i + 1)) / N
    const [a, b] = [onMag(track, s), onMag(track, e)]
    stage.plot.at(s).forEach((bag, level) => {
      const at = (f: typeof a, lat: number, up: number) =>
        [
          f.x + f.rx * lat + f.ux * up,
          f.y + f.ry * lat + f.uy * up,
          f.z + f.rz * lat + f.uz * up,
        ] as const
      bag.kind = KIND.metal
      const shape = [
        [-7.6, -0.6],
        [-7.9, -2.6],
        [-6.8, -5],
        [6.8, -5],
        [7.9, -2.6],
        [7.6, -0.6],
      ]
      for (let k = 0; k + 1 < shape.length; k++) {
        const tone =
          k === 0 || k === 4
            ? i % 5 === 2
              ? C.orange
              : HULL
            : QUILT[(i + k) % 3]
        quad(bag, tone, [
          at(a, shape[k][0], shape[k][1]),
          at(a, shape[k + 1][0], shape[k + 1][1]),
          at(b, shape[k][0], shape[k][1]),
          at(b, shape[k + 1][0], shape[k + 1][1]),
        ])
      }
      bag.kind = KIND.plain
      // Windows along both flanks.
      const mid = onMag(track, (s + e) / 2)
      for (const side of [-1, 1]) {
        const p = at(mid, side * 8, -1.8)
        const q = at(mid, side * 8.18, -1.8)
        bag.glow = i % 4 === 3 ? 0.1 : 0.85
        bag.tube(
          i % 4 === 3 ? '#33507a' : LIT,
          p[0],
          p[1],
          p[2],
          0.8,
          q[0],
          q[1],
          q[2],
          0.76,
          level ? 6 : 14,
        )
        bag.glow = 0
      }
    })
    if (i % 8 === 7) yield 'rim'
  }
  // Spokes to the hub.
  for (let i = 0; i < 7; i++) {
    const s = s0 + ((s1 - s0) * (i + 0.5)) / 7
    const f = onMag(track, s)
    const from = [f.x - f.ux * 5, f.y - f.uy * 5, f.z - f.uz * 5]
    stage.plot.at(s).forEach((b, level) => {
      b.kind = KIND.metal
      const to = [
        c.x + (from[0] - c.x) * 0.16,
        c.y + (from[1] - c.y) * 0.16,
        from[2],
      ]
      b.tube(
        HULL,
        from[0],
        from[1],
        from[2],
        1.5,
        to[0],
        to[1],
        to[2],
        1.5,
        level ? 8 : 18,
      )
      for (const u of [0.2, 0.5, 0.8]) {
        const p = from.map((v, k) => v + (to[k] - v) * u)
        const q = from.map((v, k) => v + (to[k] - v) * (u + 0.03))
        b.tube(
          C.orange,
          p[0],
          p[1],
          p[2],
          1.72,
          q[0],
          q[1],
          q[2],
          1.72,
          level ? 8 : 18,
        )
      }
      b.kind = KIND.plain
    })
  }
  yield 'spokes'
  // The hub is a drum along the axle, with a cone and a lamp at either end.
  stage.plot.at((S.lab + S.wheel) / 2).forEach((b, level) => {
    b.place(c.x, c.y, c.z, 0)
    const far = level === 1
    tank(b, far, { z0: -26, z1: 26, r: 6, stripe: C.teal })
    b.kind = KIND.steel
    for (const s of [-1, 1]) {
      b.tube('#aab4c1', 0, 0, s * 25, 3.4, 0, 0, s * 33, 1.6, far ? 10 : 20)
      b.tube('#c9d1da', 0, 0, s * 33, 0.3, 0, 0, s * 44, 0.12, 6)
    }
    b.kind = KIND.plain
    for (const s of [-1, 1]) beacon(b, 0, 0, s * 44.4, '#ff4636', 0.7)
    b.home()
  })
  for (let i = 0; i < 9; i++) {
    const f = onMag(track, S.lab + 14 + i * 22)
    stage.lamps.add(
      f.x + f.ux * 6,
      f.y + f.uy * 6,
      f.z + f.uz * 6,
      '#ffd9a0',
      17,
      0.8,
    )
  }
  yield 'hub'
}

function quad(
  b: Bag,
  color: string,
  [p, q, r, s]: readonly (readonly [number, number, number])[],
) {
  const c = tint(color)
  const v = (o: readonly [number, number, number]) =>
    b.vert(o[0], o[1], o[2], c)
  b.quad(v(q), v(p), v(s), v(r))
}

function* hatch(stage: Stage) {
  const mid = (S.wheel + S.hatch) / 2
  const half = (S.hatch - S.wheel) / 2
  stage.stand(flat(stage, mid), (b, far) => {
    tank(b, far, { z0: -half - 1, z1: half + 2, r: 9.4, y: -10, open: true })
  })
  yield 'tank of the hatch'
  for (const s of [-1, 1]) {
    stage.stand(flat(stage, mid), (b, far) => {
      // Racks of heat shields, one for every kart.
      const long = half * 1.6
      b.kind = KIND.gloss
      b.box('#f1f4f8', s * 11.4, 1.6, 0, 0.5, 4.6, long)
      b.box(C.orange, s * 11.36, 4.05, 0, 0.62, 0.36, long + 0.1)
      b.box(C.teal, s * 11.36, -0.5, 0, 0.62, 0.36, long + 0.1)
      b.kind = KIND.steel
      for (const z of [-1, 1])
        b.tube(
          '#8b96a5',
          s * 11.4,
          -0.8,
          z * long * 0.42,
          0.2,
          s * 9.4,
          -4.6,
          z * long * 0.36,
          0.2,
          far ? 6 : 12,
        )
      b.kind = KIND.plain
      const n = far ? 2 : 4
      for (let i = 0; i < n; i++) {
        const mid = ((i + 0.5) / n - 0.5) * long * 0.94
        const from = b.pos.length
        b.kind = KIND.gloss
        lathe(
          b,
          (ring) => ['#c9d1da', C.orange, '#4a342e', '#6a4a40', C.yellow][ring],
          0,
          0,
          0,
          [
            [1.5, -0.1],
            [1.62, 0.1],
            [1.44, 0.2],
            [0.95, 0.4],
            [0.42, 0.52],
            [0, 0.56],
          ],
          far ? 12 : 30,
        )
        // Straps and two lamps say that this one is ready.
        b.box('#dfe5ec', 0, 0.12, 1.72, 0.5, 0.2, 0.3)
        b.box('#dfe5ec', 0, 0.12, -1.72, 0.5, 0.2, 0.3)
        b.kind = KIND.plain
        b.glow = 1
        for (const o of [-0.5, 0.5])
          ball(b, '#7dff9a', s * 1.98, 0.08, o, 0.1, 0.1, 10, 6)
        b.glow = 0
        b.rework(from, (v) => {
          const { x, y, z } = v
          v.set(s * (11.1 - y), 1.9 + s * x, mid + z)
        })
      }
      // Whoever waves them out has the longest shift of all.
      figure(b, {
        x: s * 9.2,
        z: -long * 0.3,
        turn: s * -0.5,
        size: 1.25,
        hands: [
          [0.42, 1.72, 0.12],
          [-0.3, 1.5, 0.4],
        ],
        hat: 'hard',
        sleeves: 'long',
        legs: 'long',
        shirt: 'vest',
        top: '#ff7a2f',
        pants: '#e9edf2',
        hair: '#ffd23a',
        seed: 90 + s,
      })
      b.glow = 1
      const w = s * 9.2
      const z = -long * 0.3
      b.tube('#ff6a2a', w + 0.5, 2.15, z + 0.1, 0.07, w + 0.8, 2.95, z, 0.06, 8)
      b.tube(
        '#ff6a2a',
        w - 0.5,
        1.88,
        z + 0.5,
        0.07,
        w - 1,
        2.5,
        z + 0.7,
        0.06,
        8,
      )
      b.glow = 0
    })
    yield 'rack of shields'
  }
  stage.stand(flat(stage, S.hatch - 1), (b, far) =>
    gate(b, far, 10.4, 2.6, '#e5382f'),
  )
  const at = flat(stage, S.hatch - 2.2, 0, 11.6)
  stage.signs.add(
    'EL SEGUNDO: DOWN',
    { ...PANEL, back: '#a8281e' },
    at.x,
    at.y,
    at.z,
    at.yaw,
    12,
    2.4,
  )
  stage.signs.add(
    'PLEASE STOW YOUR BANANA',
    { ...PANEL, slim: true },
    at.x,
    at.y - 1.9,
    at.z,
    at.yaw,
    8.4,
    1.1,
  )
  stage.lamp(flat(stage, S.hatch - 8), '#ff8a6a', 20, 1.2, 6)
  yield 'hatch'
}

/** What else goes round the Earth, some way off. */
function* neighbours(stage: Stage) {
  // The shuttle that nobody has tidied away, beside the dock.
  stage.stand(
    flat(stage, S.launch[1] + 26, 34, -4),
    (b, far) => {
      b.kind = KIND.gloss
      const n = far ? 14 : 28
      hull(
        b,
        [
          [-15, 0.3, 0.3, -0.6],
          [-13.6, 1.4, 1.1, -0.5],
          [-10.6, 2.5, 2.2, 0],
          [-7, 2.9, 2.8, 0.3],
          [8, 2.9, 2.8, 0.3],
          [9.4, 2.6, 2.5, 0.3],
        ],
        n,
        (ring, a) => {
          const up = Math.sin(a)
          if (up < -0.35) return '#2b313b'
          if (ring === 2 && up > 0.45 && up < 0.9) return '#1c2d4a'
          if (up > 0.05 && up < 0.3) return C.orange
          return '#f7f4ec'
        },
      )
      for (const s of [-1, 1]) {
        // Delta wings lie flat, dark below.
        for (const [c, y] of [
          ['#eef1f5', -0.5],
          ['#2b313b', -0.72],
        ] as const) {
          const from = b.pos.length
          plate(
            b,
            c,
            [
              [0, -12],
              [2.2, -3],
              [9, 4],
              [9, 7.4],
              [0, 9],
            ].map(([x, z]) => [s * (1.6 + x), z] as const),
            0,
            0.24,
          )
          b.rework(from, (v) => v.set(v.x, y + v.z, v.y))
        }
        b.kind = KIND.metal
        b.tube('#5b6675', s * 1.5, 1.6, 9, 0.7, s * 1.6, 1.7, 11, 1.2, 14)
        b.kind = KIND.gloss
      }
      b.tube('#5b6675', 0, 3, 9, 0.7, 0, 3.1, 11.2, 1.2, 14)
      b.kind = KIND.gloss
      const from = b.pos.length
      plate(
        b,
        C.orange,
        [
          [3, 2.6],
          [9.4, 2.6],
          [11, 9],
          [8.4, 9],
        ],
        -0.22,
        0.22,
      )
      b.rework(from, (v) => v.set(-v.z, v.y, v.x))
      b.kind = KIND.plain
    },
    1,
    0.7,
  )
  yield 'shuttle'
  // Satellites with ideas of their own.
  for (const [s, lat, up, k] of [
    [960, -46, 12, 0],
    [1030, 62, 18, 1],
    [1150, -44, 16, 2],
    [1240, 70, 10, 0],
    [1410, 44, 14, 1],
  ] as const)
    stage.stand(
      flat(stage, s, lat, up),
      (b, far) => {
        b.kind = KIND.gloss
        b.box(k === 1 ? HULL : FOIL, 0, 0, 0, 3, 3.4, 3)
        b.kind = KIND.plain
        for (const side of [-1, 1])
          array(b, far, side * 1.8, side * 12, 0, 0, 4, 0.4 + k)
        antenna(b, far, 0, 2.6, 0, 1.6)
        if (far) return
        // A face, because somebody has to keep an eye on things.
        b.glow = 0.4
        for (const x of [-0.6, 0.6]) {
          ball(b, '#ffffff', x, 0.5, 1.5, 0.46, 0.46, 14, 8)
          ball(b, '#14181f', x + 0.1, 0.44, 1.84, 0.2, 0.2, 10, 6)
        }
        b.glow = 0
        pipe(
          b,
          '#20262f',
          [
            [-0.6, -0.6, 1.54],
            [0, -0.9, 1.6],
            [0.6, -0.6, 1.54],
          ],
          0.08,
          6,
        )
      },
      1,
      lat < 0 ? 0.6 : -0.6,
    )
  yield 'satellites'
}

export const orbit = [
  dock,
  landing,
  dish,
  sails,
  houses,
  wheel,
  hatch,
  neighbours,
]
