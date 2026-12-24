// Hay Bounce: terraces of bales with canvas stretched between them, up and
// over the railway. The little depot, its yard and the county road lie below.
import type * as T from 'three'
import type { Model } from '../../clones'
import { sampleAt } from '../../course'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { car } from '../../town'
import { folk, moved } from './folk'
import { heap } from './fruit'
import { crate } from './models'
import {
  CANVAS,
  CREAM,
  GREEN,
  INK,
  ORANGE,
  pickOf,
  RAILWAY,
  RED,
  RUST,
  TIMBER,
  WHITE,
  YOLK,
} from './place'
import { across, roadSite, sweep } from './sweep'
import { shed } from './works'

const STRAW = ['#e6c35c', '#dcb64e', '#eccd6e', '#d4ab45'] as const

/** Metres along the rails: from the depot in the west to the hills. */
export const TRACK = { from: -74, to: 190 }
/** Where the rails cross below the road, and the way east along them. */
export function railway(stage: Stage) {
  const p = sampleAt(stage.track, (RAILWAY.s0 + RAILWAY.s1) / 2)
  return { x: p.x, z: p.z, y: 4.4, ux: 1, uz: 0, yaw: 0 }
}
/** The county road and the canal beside it run north to south. */
export const COUNTY = { x: -39, z0: -270, z1: 92, canal: -47.5 }

/** Bales stacked up from the ground to the road's edge. */
function* stacks(stage: Stage) {
  const { land } = stage
  const [a, z] = [1170, RAILWAY.s0]
  for (const [s0, s1] of [
    [a, z],
    [RAILWAY.s1, 1276],
  ])
    for (const side of [-1, 1]) {
      for (let s = s0 + 1.3; s < s1; s += 2.6) {
        const p = sampleAt(stage.track, s)
        const w = side < 0 ? p.leftW : p.rightW
        across(stage, s, (b, far) => {
          const low =
            land.height(
              p.x - p.nx * side * (w + 3),
              p.z - p.nz * side * (w + 3),
            ) - p.y
          b.kind = KIND.straw
          if (far) {
            b.box(STRAW[1], side * (w + 0.8), low / 2, 0, 1.6, -low, 2.6)
            return
          }
          let row = 0
          for (let y = -0.75; y > low - 1; y -= 1.3, row++)
            b.box(
              pickOf(STRAW, s * 3 + y),
              side * (w + 0.9 + row * 0.34),
              y,
              hash(s + y) * 0.2,
              1.9,
              1.26,
              2.52,
              { y: (hash(s * 5 + y) - 0.5) * 0.12 },
            )
          // A low wall on top, with gaps to look through.
          if (Math.floor(s / 2.6) % 3)
            b.box(pickOf(STRAW, s), side * (w + 1), 0.55, 0, 1.2, 1.1, 2.4)
        })
      }
      yield 'bales'
    }
}

/** A sunflower, taller than a driver, with its face toward +z. */
const SUNFLOWER: Model = {
  key: 'lindsay sunflower',
  hues: ['#ffffff'],
  reach: [22, 60, Infinity],
  size: 2.8,
  draw(b, level) {
    const n = [16, 10, 7][level]
    b.kind = KIND.plain
    b.tube('#5f8f3a', 0, 0, -0.1, 0.07, 0.05, 2.3, -0.1, 0.05, level ? 4 : 7)
    const ring = (
      r0: number,
      r1: number,
      z: number,
      hue: string,
      off: number,
    ) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2
        const wide = (Math.PI / n) * 1.15
        const at = (q: number, r: number, out: number) =>
          b.vert(
            Math.cos(a + q) * r,
            2.4 + Math.sin(a + q) * r,
            z + out,
            ink(hue),
          )
        const mid = r0 + (r1 - r0) * 0.45
        const v = [
          at(0, r0, 0),
          at(wide, mid, 0.05),
          at(0, r1, -0.06),
          at(-wide, mid, 0.05),
        ]
        b.tri(v[0], v[2], v[1])
        b.tri(v[0], v[3], v[2])
        // The back of it, green at the foot.
        const w = [
          at(0, r0, -0.03),
          at(wide, mid, 0.02),
          at(0, r1, -0.09),
          at(-wide, mid, 0.02),
        ]
        b.tri(w[0], w[1], w[2])
        b.tri(w[0], w[2], w[3])
      }
    }
    ring(0.2, 0.92, 0, '#ffb81f', 0)
    if (!level) ring(0.2, 0.74, 0.07, '#ffd23a', 0.5)
    const from = b.pos.length
    ball(b, '#6a3d1e', 0, 0, 0, 0.42, 0.42, n, level ? 4 : 8)
    b.rework(from, (v) => v.set(v.x, v.y + 2.4, v.z * 0.42 + 0.02))
    if (level === 2) return
    // Two broad leaves.
    for (const e of [-1, 1]) {
      const y = e < 0 ? 0.9 : 1.35
      const leaf = [
        [0, y, -0.1],
        [e * 0.45, y + 0.36, 0.08],
        [e * 0.95, y + 0.2, 0.05],
        [e * 0.5, y + 0.04, 0.14],
      ].map(([x, h, z]) => b.vert(x, h, z, ink(e < 0 ? '#6fa544' : '#639a3c')))
      const [p, q, r, s] = e > 0 ? leaf : [leaf[0], leaf[3], leaf[2], leaf[1]]
      b.tri(p, s, r)
      b.tri(p, r, q)
      b.tri(p, r, s)
      b.tri(p, q, r)
    }
  },
}

/** Sunflowers look over the bales on both sides, and into the race. */
function flowers(stage: Stage) {
  for (let s = 1174, i = 0; s < 1274; s += 2.3, i++) {
    if (s > RAILWAY.s0 - 3 && s < RAILWAY.s1 + 3) continue
    for (const side of [-1, 1]) {
      const seed = i * 2.7 + side
      if (hash(seed) < 0.22) continue
      const p = sampleAt(stage.track, s)
      const lat =
        side * ((side < 0 ? p.leftW : p.rightW) + 1.7 + hash(seed * 3) * 0.5)
      const at = roadSite(stage, s + hash(seed * 7) * 1.4, lat, -0.35)
      stage.stand(
        { ...at, yaw: at.yaw - side * (0.35 + hash(seed * 5) * 0.6) },
        (b) =>
          b.stamp(SUNFLOWER, {
            size: 0.95 + hash(seed * 11) * 0.45,
            lean: (hash(seed * 13) - 0.5) * 0.16,
          }),
      )
    }
  }
}

/** Frames that hold the canvas. The cloth itself moves with the cast. */
function frames(stage: Stage) {
  CANVAS.forEach((s, i) =>
    across(stage, s, (b, far) => {
      for (const lat of [-6, 0, 6]) {
        b.kind = KIND.wood
        for (const e of [-1, 1]) {
          b.box('#8a5a36', lat + e * 2.8, 0.1, 0, 0.36, 0.5, 5.9)
          b.box('#8a5a36', lat, 0.1, e * 2.8, 5.9, 0.5, 0.36)
        }
        b.kind = KIND.plain
        if (far) continue
        // Rolls of foam in stripes along the edges that karts meet.
        b.kind = KIND.fabric
        for (const e of [-1, 1])
          for (let k = 0; k < 7; k++)
            b.tube(
              (k + i) % 2 ? CREAM : ORANGE,
              lat - 2.8 + k * 0.8,
              0.26,
              e * 2.96,
              0.21,
              lat - 2 + k * 0.8,
              0.26,
              e * 2.96,
              0.21,
              10,
            )
        // A small lantern at each corner: brass, glass and a flame.
        for (const x of [-2.8, 2.8])
          for (const z of [-2.8, 2.8]) {
            const [u, v] = [lat + x, z]
            b.kind = KIND.steel
            b.tube('#a5752e', u, 0.34, v, 0.15, u, 0.44, v, 0.11, 8)
            b.tube('#a5752e', u, 0.7, v, 0.13, u, 0.8, v, 0.03, 8)
            for (let k = 0; k < 4; k++) {
              const a = (k / 4 + 1 / 8) * Math.PI * 2
              const [p, q] = [Math.cos(a) * 0.13, Math.sin(a) * 0.13]
              b.box('#a5752e', u + p, 0.57, v + q, 0.025, 0.28, 0.025)
            }
            b.kind = KIND.plain
            b.glow = 0.42
            ball(b, '#ffb04a', u, 0.57, v, 0.09, 0.13, 8, 6)
            b.glow = 0
          }
      }
    }),
  )
}

/** The end of the timbers above the rails, and the sill on the far side. */
function lips(stage: Stage) {
  across(stage, RAILWAY.s0, (b, far) => {
    b.kind = KIND.wood
    for (let y = 0; y < (far ? 1 : 10); y++)
      b.box(
        pickOf(TIMBER, y * 3.1),
        0,
        far ? -5 : -0.5 - y * 0.95,
        -0.1,
        22,
        far ? 9.6 : 0.9,
        0.5,
      )
    b.kind = KIND.plain
    for (let i = 0; i < 12; i++)
      b.box(i % 2 ? INK : YOLK, -10 + i * 1.82, -0.25, -0.42, 1.82, 0.5, 0.1)
    for (const s of [-1, 1]) {
      const x = s * 11.6
      b.box(WHITE, x, 2.4, 0, 0.32, 7, 0.32)
      for (const r of [0.75, -0.75])
        b.box(WHITE, x, 6, 0.2, 3.4, 0.5, 0.12, { z: r })
      b.box(INK, x, 4, 0.1, 2.1, 0.6, 0.24)
      b.glow = 1
      for (const e of [-1, 1])
        ball(
          b,
          '#ff3b2a',
          x + e * 0.66,
          4,
          0.28,
          0.36,
          undefined,
          far ? 5 : 10,
          far ? 3 : 6,
        )
      b.glow = 0
    }
  })
  across(stage, RAILWAY.s1, (b, far) => {
    b.kind = KIND.wood
    for (let y = 0; y < (far ? 1 : 8); y++)
      b.box(
        pickOf(TIMBER, y * 5.1),
        0,
        far ? -4 : -0.5 - y * 0.95,
        0.2,
        22,
        far ? 8 : 0.9,
        0.5,
      )
    b.kind = KIND.plain
  })
}

function railroad(stage: Stage) {
  const { land } = stage
  const t = railway(stage)
  const stationOf = (x: number) =>
    Math.abs(x - t.x) < 40 ? RAILWAY.s0 : land.nearest(x, t.z).p.s
  for (let k = TRACK.from; k < TRACK.to; k += 10) {
    const x = t.x + k + 5
    stage.plot.at(stationOf(x)).forEach((b, level) => {
      b.place(x, t.y, t.z, t.yaw)
      b.kind = KIND.rock
      b.box('#b3a48c', 0, -0.9, 0, 10, 1.6, 4.8)
      b.box('#a89a84', 0, -0.2, 0, 10, 0.3, 3.4)
      b.kind = KIND.wood
      if (level === 0)
        for (let i = 0; i < 9; i++)
          b.box('#6e4a30', -4.6 + i * 1.12, 0.02, 0, 0.42, 0.16, 2.9)
      b.kind = KIND.steel
      for (const z of [-0.8, 0.8]) b.box('#aeb8c0', 0, 0.16, z, 10, 0.16, 0.14)
      b.home()
      b.kind = KIND.plain
    })
  }
  // The depot: the train rolls into its shed and comes out again, empty.
  const x = t.x + TRACK.from + 16
  const site: Site = {
    x,
    y: t.y - 0.1,
    z: t.z,
    yaw: Math.PI / 2 + Math.PI,
    s: land.nearest(x, t.z).p.s,
    p: stage.sample(RAILWAY.s0),
  }
  stage.stand(site, (b, far) => shed(b, far, '#f6d9a0', '#3f8f6a'))
  stage.letter(site, 'LINDSAY DEPOT', 5.35, 0.5, 6.8, 1.2, {
    back: '#2f6a4a',
    edge: '#ffd98a',
    ink: '#fffaf0',
    lit: true,
  })
  stage.lamp(site, '#ffb868', 18, 1.7, 5)
}

/** Yard, county road and canal: what the leaps go over. */
function* below(stage: Stage) {
  const { land } = stage
  const { x, z0, z1, canal } = COUNTY
  const lane = (
    mid: number,
    lats: readonly number[],
    tone: (k: number, i: number) => string,
    kind: number,
    up: number,
  ) => {
    for (let z = z0; z < z1; z += 6) {
      const rows = [z, z + 6].map((q) => {
        const top =
          Math.max(
            land.height(mid - 3, q),
            land.height(mid + 3, q),
            land.height(mid, q),
          ) + up
        return lats.map((l) => [mid + l, top, q] as const)
      })
      const s = land.nearest(mid, z).p.s
      stage.plot.both(s, (b) => {
        b.kind = kind
        for (let k = 0; k + 1 < lats.length; k++) {
          const c = tone(k, Math.floor(z / 6))
          const v = [
            rows[1][k],
            rows[1][k + 1],
            rows[0][k],
            rows[0][k + 1],
          ].map((o) => b.vert(...o, tint(c)))
          b.quad(v[0], v[1], v[2], v[3])
        }
        b.kind = KIND.plain
      })
    }
  }
  lane(
    x,
    [-4.6, -3.8, -0.12, 0.12, 3.8, 4.6],
    (k, i) =>
      k === 0 || k === 4 ? '#d8c08a' : k === 2 && i % 2 ? '#ffd257' : '#6a6e78',
    KIND.road,
    0.22,
  )
  yield 'county road'
  lane(
    canal,
    [-4, -2.8, 2.8, 4],
    (k, i) =>
      k === 1 ? pickOf(['#3fa9b8', '#4ab4c0', '#379fb0'], i) : '#e6dfcd',
    KIND.gloss,
    0.3,
  )
  yield 'canal'
  // Crates that wait for the train.
  const t = railway(stage)
  for (let i = 0; i < 9; i++) {
    const px = t.x + TRACK.from + 24 + i * 4.6
    const pz = t.z - 7 - (i % 2) * 3
    const s = land.nearest(px, pz).p.s
    const at: Site = {
      x: px,
      y: land.height(px, pz),
      z: pz,
      yaw: Math.PI,
      s,
      p: stage.sample(s),
    }
    stage.stand(at, (b, far) => {
      const tall = 1 + Math.floor(hash(i * 3.3) * 3)
      for (let y = 0; y < tall; y++) {
        moved(
          b,
          () => crate(b, far, 2.2, y === tall - 1, i + y),
          (v) => v.set(v.x, v.y + y * 1.9, v.z),
        )
      }
      if (i % 3 === 0) heap(b, 2.6, 0, 1.6, 1.6, 1.1, far ? 0.6 : 0.34, i)
    })
  }
}

const tints = new Map<string, T.Color>()
function tint(c: string) {
  let v = tints.get(c)
  if (!v) tints.set(c, (v = ink(c).clone()))
  return v
}

/** A round bale lying on its side, rolled up like a cake. Axle along x. */
function roundBale(b: Bag, far: boolean, r: number, w: number, seed: number) {
  const n = far ? 8 : 22
  b.kind = KIND.straw
  const turns = far ? 1 : 5
  for (let i = 0; i < turns; i++) {
    const [a, z] = [i / turns - 0.5, (i + 1) / turns - 0.5]
    const fat = r * (1 + (hash(seed + i) - 0.5) * 0.05)
    b.tube(pickOf(STRAW, seed + i * 3), a * w, 0, 0, fat, z * w, 0, 0, fat, n)
  }
  if (far) return
  // Two strings, and the end of the roll on both faces.
  b.kind = KIND.plain
  for (const x of [-0.22, 0.22])
    b.tube(
      '#c8502f',
      x * w - 0.04,
      0,
      0,
      r * 1.035,
      x * w + 0.04,
      0,
      0,
      r * 1.035,
      n,
    )
  b.kind = KIND.straw
  for (const e of [-1, 1])
    for (let k = 1; k < 5; k++) {
      const q = (k / 5) * r
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + k
        const m = q + (i / 12) * (r / 5)
        b.box(
          k % 2 ? '#c69a3a' : '#f0d684',
          e * (w / 2 + 0.03),
          Math.cos(a) * m,
          Math.sin(a) * m,
          0.07,
          0.07,
          (Math.PI * 2 * m) / 12 + 0.05,
          { x: a },
        )
      }
    }
  b.kind = KIND.plain
}

/** The hay kart: twelve metres of bales on four rolls, with a straw driver. */
function hayKart(stage: Stage) {
  const at = stage.site(1141, 20.5)
  const bale = (
    b: Bag,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
  ) => {
    b.kind = KIND.straw
    b.box(pickOf(STRAW, x * 3 + y * 7 + z), x, y, z, w, h, d, { y: turn })
    b.kind = KIND.plain
    for (const e of [-0.27, 0.27])
      if (w > d)
        b.box('#c8502f', x + e * w, y, z, 0.07, h + 0.05, d + 0.05, { y: turn })
      else
        b.box('#c8502f', x, y, z + e * d, w + 0.05, h + 0.05, 0.07, { y: turn })
  }
  stage.stand(
    { ...at, yaw: at.yaw - 0.15 },
    (b, far) => {
      // It looks along +z, at whoever comes round the bend.
      for (const [x, z, r] of [
        [-3.3, -2.9, 1.75],
        [3.3, -2.9, 1.75],
        [-3.1, 3.3, 1.4],
        [3.1, 3.3, 1.4],
      ])
        moved(
          b,
          () => roundBale(b, far, r, 1.7, x + z),
          (v) => v.set(v.x + x, v.y + r - 0.12, v.z + z),
        )
      // Floor, nose, sides and the seat.
      for (let i = 0; i < 4; i++)
        bale(b, 0, 1.25, -3.3 + i * 1.75, 4.2, 1.1, 1.66)
      bale(b, 0, 1.4, 4, 3.4, 1.3, 1.6)
      bale(b, 0, 1.2, 5.5, 5.8, 0.8, 1.2)
      for (const e of [-1, 1]) {
        bale(b, e * 1.75, 2.35, -0.4, 1, 1.1, 3.4)
        bale(b, e * 1.1, 2.55, 2.5, 1.9, 1.2, 1.4, e * 0.2)
      }
      bale(b, 0, 2.6, -2.6, 2.8, 1.5, 1.2)
      bale(b, 0, 4.1, -2.9, 2.6, 1.5, 1)
      // Lamps are oranges. What else.
      for (const e of [-1, 1]) {
        b.glow = 0.55
        ball(
          b,
          ORANGE,
          e * 1.15,
          2.45,
          4.9,
          0.52,
          undefined,
          far ? 7 : 16,
          far ? 5 : 11,
        )
        b.glow = 0
        if (!far) ball(b, GREEN, e * 1.15, 2.98, 4.86, 0.17, 0.08, 8, 5)
      }
      b.kind = KIND.wood
      b.tube('#8a5a36', 0, 2.6, 2.1, 0.12, 0, 3.7, 1.35, 0.12, 7)
      b.tube('#8a5a36', -2.2, 1.4, -4.1, 0.09, -2.2, 8, -4.3, 0.07, 6)
      b.kind = KIND.rubber
      b.tube('#2a2730', 0, 3.62, 1.42, 0.8, 0, 3.76, 1.3, 0.8, far ? 8 : 18)
      b.kind = KIND.plain
      // A flag with squares, as at any proper race.
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++)
          b.box(
            (i + k) % 2 ? INK : WHITE,
            -1.85 + i * 0.62,
            7.7 - k * 0.6,
            -4.3 + Math.sin(i * 1.1) * 0.16,
            0.63,
            0.61,
            0.06,
          )
      folk(b, far, {
        y: 2.9,
        z: -1.1,
        seed: 4,
        skin: '#e6c35c',
        shirt: '#d8452f',
        hat: YOLK,
        pose: 'cheer',
        size: 1.9,
        sit: true,
      })
    },
    1.5,
  )
}

/** Between the grove and the canvas: a hayfield, and all that lies about. */
function* hayfield(stage: Stage) {
  hayKart(stage)
  yield 'hay kart'
  // Straw on the road, thicker and thicker.
  for (let i = 0; i < 260; i++) {
    const u = Math.sqrt(hash(i * 3.7))
    const s = 1098 + u * 74
    const w = sampleAt(stage.track, s).leftW - 0.6
    const lat = (hash(i * 9.1) - 0.5) * 2 * w
    stage.close(roadSite(stage, s, lat), (b) => {
      b.kind = KIND.plain
      // Single stalks, as they fall off a wagon: most of them lie along.
      for (let k = 0; k < 14; k++) {
        const [q, r] = [hash(i * 3 + k * 1.7), hash(i + k * 5.3)]
        const long = 0.25 + hash(i * 7 + k) * 0.5
        const a = (hash(i * 5 + k * 2.9) - 0.5) * 2.2
        const [x, z] = [(q - 0.5) * 1.5, (r - 0.5) * 3.4]
        const [dx, dz] = [Math.sin(a) * long, Math.cos(a) * long]
        const [nx, nz] = [Math.cos(a) * 0.035, -Math.sin(a) * 0.035]
        const y = 0.035 + k * 0.003
        const c = ink(pickOf(STRAW, i + k * 3))
        b.quad(
          b.vert(x - dx - nx, y, z + dz - nz, c),
          b.vert(x - dx + nx, y, z + dz + nz, c),
          b.vert(x + dx - nx, y + 0.02, z - dz - nz, c),
          b.vert(x + dx + nx, y + 0.02, z - dz + nz, c),
        )
      }
    })
    if (i % 60 === 59) yield 'straw'
  }
  yield 'straw'
  // Round bales with faces wait along the inside for their turn to roll.
  for (const [s, off, r, k] of [
    [1108, 3.4, 1.3, 1],
    [1116, 3, 1.6, 2],
    [1123, 3.6, 1.2, 3],
    [1131, 3.1, 1.7, 4],
    [1139, 3.3, 1.35, 5],
  ]) {
    const p = sampleAt(stage.track, s)
    const at = stage.site(s, -p.leftW - off)
    stage.stand({ ...at, yaw: at.yaw + 0.5 }, (b, far) => {
      moved(
        b,
        () => {
          roundBale(b, far, r, 1.6, k)
          if (far) return
          for (const e of [-1, 1]) {
            ball(
              b,
              WHITE,
              0.85,
              r * 0.3,
              e * r * 0.36,
              r * 0.25,
              undefined,
              12,
              8,
            )
            ball(
              b,
              INK,
              0.85 + r * 0.18,
              r * 0.3,
              e * r * 0.33,
              r * 0.13,
              undefined,
              10,
              6,
            )
          }
          for (let i = 0; i < 7; i++) {
            const a = (i / 6 - 0.5) * 1.9
            b.box(
              '#7a3a22',
              0.92,
              -Math.cos(a) * r * 0.45 + r * 0.06,
              Math.sin(a) * r * 0.45,
              0.1,
              0.1,
              r * 0.18,
              { x: -a },
            )
          }
        },
        // Faces look along x: turn them to the race.
        (v) => v.set(-v.z, v.y + r - 0.08, v.x),
      )
      if (k % 2)
        folk(b, far, {
          x: 0.1,
          y: r * 2 - 0.1,
          z: -0.2,
          seed: k * 7,
          size: 0.7,
          pose: 'cheer',
          hop: 0.3,
        })
    })
  }
}

export function* hayBounce(stage: Stage) {
  yield* stacks(stage)
  yield* hayfield(stage)
  flowers(stage)
  yield 'sunflowers'
  frames(stage)
  lips(stage)
  railroad(stage)
  yield 'railway'
  yield* below(stage)
  // Straw scarecrows cheer on the bales, and nobody has noticed the last one.
  for (const [s, lat] of [
    [1181, -11.2],
    [1199.4, 11.2],
    [1222.6, -11.2],
    [1238.4, 11.2],
  ]) {
    const at = roadSite(stage, s, lat, 1)
    stage.stand(
      { ...at, yaw: at.yaw - Math.sign(lat) * 1.2 },
      (b, far) => {
        folk(b, far, {
          seed: s,
          skin: '#e6c35c',
          hat: ['#8a5a36', RUST, GREEN, ORANGE][s % 4],
          pose: 'cheer',
          hop: 0.2,
        })
      },
      1.5,
    )
  }
  stage.letter(roadSite(stage, 1166), 'HAY BOUNCE', 7.2, 0.4, 13, 2.4, {
    back: '#c8502f',
    edge: '#ffe9a8',
    ink: '#fffaf0',
    lit: true,
  })
  across(stage, 1166, (b) => {
    b.kind = KIND.straw
    for (const e of [-1, 1])
      for (let y = 0; y < 5; y++)
        b.box(
          pickOf(STRAW, y + e),
          e * (11.6 - y * 0.1),
          0.6 + y * 1.3,
          0,
          2.6,
          1.26,
          2.4,
        )
    b.kind = KIND.wood
    b.box('#8a5a36', 0, 8.6, 0, 24, 0.5, 0.6)
    b.box('#8a5a36', 0, 5.8, 0, 22, 0.4, 0.4)
    b.kind = KIND.plain
  })
  stage.notice(1152, -13, 'NO NAPPING ON THE HAY', 7.4, 1.6, 'warn', 3.6)
  stage.stand(
    stage.site(1160, 19),
    (b, far) => car(b, far, RED, 'pickup'),
    1.2,
    0.6,
  )
  sweep(
    stage,
    1174,
    1244,
    () => [
      [-0.3, 0.04],
      [0.3, 0.04],
    ],
    (s) => (Math.floor(s / 2) % 3 ? null : CREAM),
  )
}
