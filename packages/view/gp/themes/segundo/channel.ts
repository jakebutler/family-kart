// The channel off the coast, for the second and a half in which a kart hangs
// on its rockets above it: an island with a round ballroom, a regatta, a white
// ship on a cruise, and a freighter that is late with everybody's presents.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { boat } from '../../town'
import { wake } from './bay'
import { anywhere, C, hull } from './draw'

const TAU = Math.PI * 2
/** Everything here is drawn with the launch, and goes with the ground. */
const HOME = S.launch[0] + 6

const LONG = 74
const WIDE = 40

/** Height of the island above the water, in its own metres. */
function island(x: number, z: number) {
  const a = Math.atan2(z / WIDE, x / LONG)
  const shore = 0.82 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)
  const d = Math.hypot(x / LONG, z / WIDE) / shore
  // A bay on the side that looks to the mainland.
  const bite = 1 - ease(26, 12, Math.hypot(x - 14, z - WIDE * 0.95))
  const up = (1 - ease(0.35, 1, d)) * bite
  const ridge = 0.62 + 0.5 * noise2(x / 21 + 7, z / 17)
  const peaks =
    1 + 0.9 * Math.exp(-(((x + 26) / 20) ** 2) - ((z + 4) / 14) ** 2)
  // Below the water it slopes away, so that the shallows shine all round it.
  return (
    0.3 - 1.4 * (1 - bite) - 15 * Math.max(0, d - 1) + up * 17 * ridge * peaks
  )
}

function land(b: Bag, far: boolean) {
  const step = far ? 8 : 3.4
  const nx = Math.ceil((LONG * 2.3) / step)
  const nz = Math.ceil((WIDE * 2.3) / step)
  const rows: number[][] = []
  b.kind = KIND.lawn
  for (let j = 0; j <= nz; j++) {
    const row: number[] = []
    for (let i = 0; i <= nx; i++) {
      const [x, z] = [(i - nx / 2) * step, (j - nz / 2) * step]
      const y = island(x, z)
      const slope = Math.abs(island(x + 1.5, z) - island(x - 1.5, z)) / 3
      const steep = Math.max(
        slope,
        Math.abs(island(x, z + 1.5) - island(x, z - 1.5)) / 3,
      )
      const tone = ink(y < 1.5 ? '#ecd9ab' : y > 21 ? '#c9b98a' : '#8fae58')
        .clone()
        .lerp(ink('#5f8d45'), y > 2.5 ? hash(i * 3.1 + j * 7.7) * 0.7 : 0)
        .lerp(ink('#bfa27a'), ease(0.7, 1.4, steep))
      row.push(b.vert(x, y, z, tone))
    }
    rows.push(row)
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [x, z] = [(i + 0.5 - nx / 2) * step, (j + 0.5 - nz / 2) * step]
      if (island(x, z) < -6) continue
      b.quad(rows[j + 1][i], rows[j + 1][i + 1], rows[j][i], rows[j][i + 1])
    }
  b.kind = KIND.foam
  // Surf all round it.
  const n = far ? 24 : 72
  const ring = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * TAU
    let r = 1.35
    while (
      r > 0.2 &&
      island(Math.cos(a) * LONG * r, Math.sin(a) * WIDE * r) < 0
    )
      r -= 0.012
    return [Math.cos(a) * LONG, Math.sin(a) * WIDE, r] as const
  })
  const v = ring.map(([x, z, r], i) =>
    [0.004, 0.03 + 0.014 * Math.sin(i * 1.9)].map((d) =>
      b.vert(x * (r + d), 0.12, z * (r + d), ink('#f7fffd')),
    ),
  )
  for (let i = 0; i < n; i++) b.quad(v[i][0], v[i + 1][0], v[i][1], v[i + 1][1])
  b.kind = KIND.plain
}

/** The town on its bay: a round ballroom, houses, a jetty and trees. */
function harbour(b: Bag, far: boolean) {
  const n = far ? 14 : 40
  const [cx, cz] = [36, 30]
  const y = Math.max(0.6, island(cx, cz)) - 0.4
  b.kind = KIND.stucco
  lathe(
    b,
    (r) =>
      r < 2 ? '#fff6e4' : r === 2 ? C.teal : r < 5 ? '#fffaf0' : '#d8643c',
    cx,
    y,
    cz,
    [
      [7.6, 0],
      [7.6, 4.2],
      [8, 4.4],
      [8, 5],
      [6.8, 5.2],
      [6.8, 9],
      [7.4, 9.2],
      [3, 11.6],
      [0, 12],
    ],
    n,
  )
  b.kind = KIND.plain
  b.glow = 0.7
  for (let i = 0; i < (far ? 8 : 20); i++) {
    const a = (i / (far ? 8 : 20)) * TAU
    const [x, z] = [Math.cos(a), Math.sin(a)]
    b.tube(
      '#ffdc98',
      cx + x * 7.62,
      y + 0.7,
      cz + z * 7.62,
      0.55,
      cx + x * 7.62,
      y + 3.2,
      cz + z * 7.62,
      0.55,
      far ? 4 : 8,
    )
  }
  b.glow = 0
  ball(b, C.yellow, cx, y + 12.6, cz, 0.7, 0.7, 12, 8)
  const tones = ['#ffb9a0', '#ffe2a0', '#a8dcd8', '#f7f4ec', '#d9b4e0']
  for (let i = 0; i < 26; i++) {
    const a = -0.25 - (i % 13) * 0.225
    const r = 21 + Math.floor(i / 13) * 8 + hash(i) * 1.5
    const [x, z] = [14 + Math.cos(a) * r * 1.15, 38 + Math.sin(a) * r]
    const g = island(x, z)
    if (g < 0.8) continue
    const turn = Math.PI / 2 - a
    b.kind = KIND.stucco
    b.box(tones[i % 5], x, g + 1.2, z, 4.2, 4.4, 3.6, { y: turn })
    // A pointed roof, turned with its house.
    b.kind = KIND.tile
    const c = ink(i % 3 ? '#c96f4a' : '#7a8fa8')
    const [cs, sn] = [Math.cos(turn), Math.sin(turn)]
    const top = b.vert(x, g + 5.6, z, c)
    const eaves = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([p, q]) =>
      b.vert(
        x + p * 2.6 * cs + q * 2.3 * sn,
        g + 3.3,
        z - p * 2.6 * sn + q * 2.3 * cs,
        c,
        0.9,
      ),
    )
    for (let k = 0; k < 4; k++) b.tri(top, eaves[k], eaves[(k + 1) % 4])
  }
  b.kind = KIND.planks
  b.box('#b98a5a', 14, 1.1, 40, 2.4, 0.3, 22)
  for (let i = 0; i < 6; i++)
    b.tube('#8a6440', 14, -1.5, 31 + i * 4, 0.3, 14, 1, 31 + i * 4, 0.3, 6)
  b.kind = KIND.leaf
  for (let i = 0; i < (far ? 26 : 90); i++) {
    const a = hash(i * 3.3) * TAU
    const r = Math.sqrt(hash(i * 7.1)) * 0.8
    const [x, z] = [Math.cos(a) * r * LONG, Math.sin(a) * r * WIDE]
    const g = island(x, z)
    if (g < 3 || Math.hypot(x - cx, z - cz) < 12) continue
    const size = 1.3 + hash(i * 1.9) * 1.5
    ball(
      b,
      ['#4f8a42', '#5f9a4c', '#3f7a3c'][i % 3],
      x,
      g + size * 0.7,
      z,
      size,
      size * 1.1,
      far ? 6 : 10,
      far ? 4 : 7,
    )
  }
  b.kind = KIND.plain
}

/** A white ship, 66 m long, bow at +z. There is a slide round its funnel. */
export function liner(b: Bag, far: boolean) {
  const n = far ? 12 : 28
  b.kind = KIND.gloss
  hull(
    b,
    [
      [-31, 4.4, 4.6, 1],
      [-28, 5.6, 5, 1],
      [10, 6, 5, 1],
      [22, 4.6, 5.2, 1.3],
      [30, 1.7, 5.6, 1.9],
      [34, 0.2, 5.4, 2.6],
    ],
    n,
    (_ring: number, a: number) =>
      Math.sin(a) > 0.55 ? '#d9b27c' : Math.sin(a) > 0.1 ? C.teal : '#fffdf8',
  )
  for (let i = 0; i < 5; i++) {
    const l = 46 - i * 6.4
    const w = 9.6 - i * 0.7
    const y = 6.6 + i * 2.1
    b.kind = KIND.gloss
    b.box('#ffffff', 0, y, -5 - i * 0.9, w, 1.9, l)
    b.kind = KIND.plain
    b.glow = 0.55
    b.box('#ffe0a0', 0, y + 0.1, -5 - i * 0.9, w + 0.08, 0.8, l - 1.4)
    b.glow = 0
    b.kind = KIND.gloss
    if (!far)
      for (let k = 0; k * 1.7 < l - 2; k++)
        for (const s of [-1, 1])
          b.box(
            '#ffffff',
            (s * (w + 0.08)) / 2,
            y,
            -5 - i * 0.9 - l / 2 + 1.4 + k * 1.7,
            0.12,
            1.9,
            0.5,
          )
  }
  // Pools on the top deck, and deckchairs round them.
  for (const [z, r] of [
    [7, 2],
    [-3, 2.6],
  ]) {
    b.kind = KIND.planks
    b.box('#d9b27c', 0, 16.1, z, 7, 0.16, r * 3)
    b.kind = KIND.gloss
    b.tube('#ffffff', 0, 16.1, z, r + 0.4, 0, 16.4, z, r + 0.4, n)
    b.kind = KIND.wet
    b.tube('#39c6e0', 0, 16.1, z, r, 0, 16.46, z, r, n)
    b.kind = KIND.plain
  }
  b.kind = KIND.gloss
  b.tube(C.orange, 0, 16, -15, 2.6, 0, 22, -16.4, 2.1, n)
  b.tube('#ffffff', 0, 18.6, -15.62, 2.46, 0, 20.2, -15.98, 2.34, n)
  b.tube('#262b34', 0, 21.9, -16.4, 2.14, 0, 22.5, -16.5, 2, n)
  const slide = Array.from({ length: far ? 14 : 44 }, (_, i) => {
    const u = i / (far ? 13 : 43)
    const a = u * TAU * 1.6
    return [
      Math.sin(a) * 3.7,
      21.4 - u * 4.6,
      -15.6 + Math.cos(a) * 3.7,
    ] as const
  })
  pipe(b, C.yellow, slide, 0.6, far ? 5 : 10)
  // Boats along both sides, just in case.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      ball(b, C.orange, s * 5.6, 7.2, 8 - i * 5, 0.8, 0.7, 10, 6)
  b.kind = KIND.plain
}

/** A freighter with a deck full of boxes. Some have a bow on them. */
export function freighter(b: Bag, far: boolean) {
  const n = far ? 10 : 24
  b.kind = KIND.gloss
  hull(
    b,
    [
      [-34, 5, 5, 0.6],
      [-31, 6.4, 5.2, 0.6],
      [20, 6.4, 5.2, 0.6],
      [30, 3, 5.6, 1],
      [36, 0.2, 5.6, 1.6],
    ],
    n,
    (_ring: number, a: number) => (Math.sin(a) > 0 ? '#6b7683' : '#27405f'),
  )
  const tones = [C.red, C.teal, C.orange, C.yellow, '#4f74c9', '#7a55c4']
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const tall = 2 + Math.floor(hash(i * 5.1 + j * 2.3) * 3)
      for (let k = 0; k < tall; k++) {
        const seed = i * 7 + j * 3 + k * 5
        const [x, y, z] = [-4.2 + j * 2.8, 6.2 + k * 2.5, 21 - i * 6.3]
        b.kind = KIND.metal
        b.box(tones[seed % 6], x, y, z, 2.6, 2.4, 5.9)
        if (k < tall - 1 || seed % 3) continue
        // A present for somebody who must have been very good indeed.
        b.kind = KIND.fabric
        b.box('#fffaf0', x, y + 0.03, z, 0.5, 2.46, 5.96)
        b.box('#fffaf0', x, y + 0.03, z, 2.66, 2.46, 0.6)
        if (far) continue
        for (const s of [-1, 1])
          pipe(
            b,
            '#fffaf0',
            [
              [x, y + 1.2, z],
              [x + s * 0.9, y + 2.1, z],
              [x + s * 1.1, y + 1.5, z],
              [x, y + 1.2, z],
            ],
            0.2,
            6,
          )
      }
    }
  b.kind = KIND.gloss
  b.box('#fffaf0', 0, 12, -28, 9.6, 13, 5)
  b.box('#fffaf0', 0, 17.4, -27.6, 13, 2, 4)
  b.kind = KIND.glass
  b.box('#26384a', 0, 17.6, -25.55, 12, 1, 0.12)
  b.kind = KIND.gloss
  b.tube(C.red, 0, 18, -31.4, 1.6, 0, 23, -32, 1.3, n)
  b.kind = KIND.plain
}

export function* channel(stage: Stage) {
  const put = (
    x: number,
    z: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => stage.stand({ ...anywhere(stage, x, 0, z, yaw), s: HOME }, draw, scale)
  put(-505, -96, -Math.PI / 2, land)
  yield 'island'
  put(-505, -96, -Math.PI / 2, harbour)
  yield 'harbour'
  put(-398, -150, 0.5, (b, far) => {
    liner(b, far)
    b.kind = KIND.plain
  })
  put(-398, -150, 0.5, (b, far) => wake(b, far, 90, 16))
  yield 'liner'
  put(-408, 6, 2.5, freighter)
  put(-408, 6, 2.5, (b, far) => wake(b, far, 80, 14))
  yield 'freighter'
  const sails = ['#ffffff', C.orange, C.teal, C.yellow, '#ff6fa0', C.red]
  for (let i = 0; i < 9; i++) {
    const x = -352 - (i % 3) * 22 - hash(i) * 9
    const z = -112 + Math.floor(i / 3) * 26 + hash(i * 3) * 10
    const tone = sails[i % 6]
    put(x, z, 0.9, (b, far) => boat(b, far, '#fffaf0', tone, tone), 2.3)
    put(x, z, 0.9, (b, far) => wake(b, far, 20, 4))
  }
  yield 'regatta'
}
