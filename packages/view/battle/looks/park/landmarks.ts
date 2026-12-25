import type { Block, Room } from '../../../../battle'
import { rimGap } from '../../../../battle/space'
import { bushFor, PLANTS } from '../../../gp/foliage'
import { type Bag, hash, ink, KIND } from '../../../gp/mesh'
import { ball, hang, lathe, pipe } from '../../../gp/shapes'
import {
  card,
  lying,
  type P2,
  rect,
  ring,
  upright,
  type V3,
} from '../fort/card'
import { bunch, CREAM, GOLD, PINK, RED, SKY, TEAL } from './pieces'

/**
 * The few big things on the lawn. What one drives over has a kerb like a candy
 * cane, what stops a kart is as round and as thick as it looks.
 */

export const PINE = '#1d7a4c'
const WARM = ['#ffe2a0', '#ffd27a']
const MERRY = ['#ff5a48', '#ffd23c', '#4fd68a', '#6ab4ff', '#ff8ac8']
const TAU = Math.PI * 2

/** A rounded kerb in stripes of red and cream: it asks to be driven over. */
export function lip(b: Bag, far: boolean, r: number, y: number) {
  b.kind = KIND.gloss
  const n = far ? 28 : 2 * Math.round((TAU * r) / 1.7)
  const line: P2[] = [
    [r, -0.2],
    [r, y * 0.3],
    [r - 0.1, y * 0.66],
    [r - 0.3, y * 0.92],
    [r - 0.6, y],
  ]
  lathe(b, (_, k) => (k % 2 ? RED : CREAM), 0, 0, 0, line, n)
}

/** The floor that turns: a peppermint as wide as a house, a star in it. */
export function peppermint(b: Bag, far: boolean, { r, y1 }: Block) {
  lip(b, far, r, y1)
  const [r0, r1] = [1.5, r - 0.58]
  const arms = 14
  const per = far ? 2 : 6
  const rings = far ? 5 : 20
  b.kind = KIND.gloss
  const at = (i: number, j: number, arm: number) => {
    const u = j / rings
    const a = (i / (arms * per)) * TAU + 1.15 * (1 - u) ** 1.4
    const d = r0 + (r1 - r0) * u
    const c = ink(arm % 2 ? '#d93a3c' : '#fff0da')
    return b.vert(Math.cos(a) * d, y1 - 0.004, Math.sin(a) * d, c)
  }
  for (let i = 0; i < arms * per; i++)
    for (let j = 0; j < rings; j++) {
      const arm = Math.floor(i / per)
      const [p, q] = [at(i, j, arm), at(i + 1, j, arm)]
      b.quad(p, q, at(i, j + 1, arm), at(i + 1, j + 1, arm))
    }
  const middle: P2[] = [
    [r0 + 0.16, y1 - 0.02],
    [r0 + 0.1, y1 + 0.03],
    [r0 - 0.1, y1 + 0.03],
    [0, y1 + 0.032],
  ]
  lathe(b, (i) => (i < 2 ? GOLD : PINE), 0, 0, 0, middle, far ? 16 : 48)
  card(
    b,
    GOLD,
    lying(0, y1 + 0.045, 0),
    ring(0, 0, r0 * 0.8, r0 * 0.8, 10, 0.45),
    { thick: 0.01, flat: true },
  )
  if (far) return
  // Lamps sit in the kerb, flush, so that wheels do not mind them.
  b.kind = KIND.bulb
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU
    b.glow = 0.7
    b.phase = hash(i) * 0.45
    const [x, z] = [Math.cos(a) * (r - 0.62), Math.sin(a) * (r - 0.62)]
    ball(b, WARM[0], x, y1, z, 0.12, 0.05, 8, 4)
  }
  b.glow = b.phase = 0
}

/**
 * A roof of cloth that hangs from balloons, high above the turning floor. It
 * needs no posts, so nothing stands in the way.
 */
export function canopy(b: Bag, far: boolean, y: number, r: number) {
  const n = 24
  b.kind = KIND.fabric
  const top: P2[] = [
    [r, y],
    [r * 0.86, y + 0.42],
    [r * 0.66, y + 0.86],
    [r * 0.44, y + 1.24],
    [r * 0.24, y + 1.66],
    [r * 0.1, y + 2.2],
    [r * 0.04, y + 2.5],
  ]
  lathe(b, (_, k) => (k % 2 ? PINE : CREAM), 0, 0, 0, top, n)
  // Cloth from below, a little lower in the middle of each gore.
  const under: P2[] = [
    [0, y + 1.7],
    [r * 0.5, y + 0.95],
    [r * 0.98, y - 0.02],
  ]
  b.glow = 0.12
  lathe(b, (_, k) => (k % 2 ? '#2f9a62' : '#ffe9c4'), 0, 0, 0, under, n)
  b.glow = 0
  // A hem of half moons.
  const wide = 2 * r * Math.sin(Math.PI / n)
  const moon: P2[] = [
    [0, 0.02],
    ...Array.from({ length: far ? 4 : 9 }, (_, i): P2 => {
      const a = ((i + 1) / (far ? 5 : 10)) * Math.PI
      return [(wide * (1 - Math.cos(a))) / 2, -0.62 * Math.sin(a) ** 0.8]
    }),
    [wide, 0.02],
  ]
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i / n) * TAU, ((i + 1) / n) * TAU]
    const [p, q] = [
      [Math.cos(e) * r, Math.sin(e) * r],
      [Math.cos(a) * r, Math.sin(a) * r],
    ]
    const o: V3 = [p[0], y, p[1]]
    const u: V3 = [(q[0] - p[0]) / wide, 0, (q[1] - p[1]) / wide]
    card(b, i % 2 ? PINE : CREAM, { o, u, v: [0, 1, 0] }, moon, {
      thick: 0.05,
      folded: true,
    })
  }
  b.kind = KIND.gloss
  const hoop = Array.from({ length: 49 }, (_, i): V3 => {
    const a = (i / 48) * TAU
    return [Math.cos(a) * r, y + 0.02, Math.sin(a) * r]
  })
  pipe(b, GOLD, hoop, 0.09, 6)
  ball(b, GOLD, 0, y + 2.6, 0, 0.34)
  // Whoever carries it.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    bunch(b, x, y + 0.05, z, i * 3 + 1, far ? 4 : 7, 1.25)
  }
  if (far) return
  b.kind = KIND.bulb
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU
    b.glow = 0.9
    b.phase = hash(i * 3) * 0.45
    const [x, z] = [Math.cos(a) * (r + 0.1), Math.sin(a) * (r + 0.1)]
    ball(b, WARM[0], x, y - 0.02, z, 0.1, 0.1, 8, 5)
  }
  b.glow = b.phase = 0
}

/** Strings of lights from the roof in the middle to masts behind the wall. */
export function festoons(
  b: Bag,
  far: boolean,
  room: Room,
  mid: { x: number; z: number },
  y: number,
  r: number,
  i: number,
) {
  const a = ((i + 0.5) / 8) * TAU
  const [c, s] = [Math.cos(a), Math.sin(a)]
  let d = r
  while (rimGap(room, mid.x + c * d, mid.z + s * d) > -2.6) d += 0.25
  const [x, z] = [mid.x + c * d, mid.z + s * d]
  const tall = 12.5
  mast(b, far, x, z, tall)
  const from: V3 = [mid.x + c * r, y, mid.z + s * r]
  const n = Math.round(d / (far ? 4 : 1.35))
  const line = hang(from, [x, tall - 0.4, z], 1.7, n)
  b.kind = KIND.rubber
  pipe(b, '#4a3b2c', line, 0.02, 4)
  b.kind = KIND.bulb
  b.glow = 1
  line.slice(1, -1).forEach(([px, py, pz], k) => {
    b.phase = hash(k + i * 31) * 0.45
    const tone = k % 4 ? WARM[k % 2] : MERRY[(k >> 2) % 5]
    if (far) ball(b, tone, px, py - 0.16, pz, 0.2, 0.24, 5, 3)
    else ball(b, tone, px, py - 0.16, pz, 0.12, 0.16, 9, 6)
  })
  b.glow = b.phase = 0
}

/** A pole wound with red, and a star on top. */
function mast(b: Bag, far: boolean, x: number, z: number, tall: number) {
  b.place(x, 0, z, Math.atan2(-x, z))
  b.kind = KIND.gloss
  const n = far ? 5 : 13
  const line: P2[] = Array.from({ length: n + 1 }, (_, k) => [
    0.17,
    (k / n) * tall,
  ])
  lathe(b, (k) => (k % 2 ? RED : CREAM), 0, 0, 0, line, far ? 6 : 14)
  const foot: P2[] = [
    [0.5, -0.1],
    [0.5, 0.3],
    [0.3, 0.5],
    [0.19, 0.9],
  ]
  lathe(b, PINE, 0, 0, 0, foot, far ? 8 : 18)
  b.glow = 0.55
  for (const s of [1, -1])
    card(
      b,
      GOLD,
      upright(0, tall + 0.7, s * 0.05, s > 0 ? 0 : Math.PI),
      ring(0, 0, 0.75, 0.75, 10, 0.45),
      { thick: 0.05, folded: true },
    )
  b.glow = 0
  b.home()
}

/** Leaves of fir in a ring with berries and a bow, looking along +z. */
export function wreath(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const n = far ? 7 : 13
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    b.stamp(bushFor(3), {
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r,
      z,
      size: r * 0.36,
      turn: i * 1.7,
      hues: ['#14532f', '#3f9a55'],
    })
  }
  b.kind = KIND.gloss
  if (!far)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3
      const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r]
      ball(b, i % 3 ? RED : GOLD, px, py, z + r * 0.36, r * 0.13)
    }
  for (const s of [-1, 1]) {
    ball(b, RED, x + s * r * 0.34, y - r, z + r * 0.36, r * 0.34, r * 0.22)
    b.tube(
      RED,
      x + s * r * 0.06,
      y - r,
      z + r * 0.36,
      r * 0.07,
      x + s * r * 0.4,
      y - r * 1.75,
      z + r * 0.3,
      r * 0.13,
      8,
    )
  }
  ball(b, RED, x, y - r, z + r * 0.44, r * 0.17)
}

/** The deck, seen along its length: boards, arches, flowers and garlands. */
export function crossing(b: Bag, far: boolean, blk: Block) {
  const { hx, hz, y0, y1 } = blk
  // Half the width of the way below.
  const gap = hz - 1.5
  b.kind = KIND.wood
  const n = far ? 1 : Math.round((2 * hz) / 0.6)
  for (let i = 0; i < n; i++) {
    b.shade = 0.94 + 0.12 * hash(i * 3)
    const u = ((i + 0.5) / n - 0.5) * 2 * hz
    const wide = (2 * hz) / n - (far ? 0 : 0.04)
    b.box('#d9a565', 0, y1 - 0.08, u, 2 * hx, 0.16, wide)
  }
  b.shade = 1
  // Beams below, and boards between them.
  b.box('#a8733f', 0, y0 + 0.13, 0, 2 * hx - 0.3, 0.2, 2 * hz - 0.1)
  if (!far)
    for (let i = 0; i < 7; i++)
      b.box('#8f5f33', 0, y0 + 0.02, (i / 6 - 0.5) * 2 * gap, 9.9, 0.2, 0.28)
  b.kind = KIND.gloss
  const kerbs = Math.round((2 * hz) / 0.95)
  for (const s of [-1, 1]) {
    for (let i = 0; i < kerbs; i++) {
      const u = ((i + 0.5) / kerbs - 0.5) * 2 * hz
      const x = s * (hx - 0.15)
      const long = (2 * hz) / kerbs
      b.box(i % 2 ? RED : CREAM, x, y1 + 0.03, u, 0.3, 0.13, long)
    }
    const foot = y0 - 0.5
    const line: P2[] = [
      [-hz, y1 - 0.02],
      [-hz, foot],
      ...Array.from({ length: far ? 9 : 25 }, (_, i): P2 => {
        const u = (i / (far ? 4 : 12) - 1) * 1
        return [u * gap, foot + 0.44 * Math.sqrt(Math.max(0, 1 - u * u))]
      }),
      [hz, foot],
      [hz, y1 - 0.02],
    ]
    card(
      b,
      CREAM,
      { o: [s * (hx + 0.06), 0, 0], u: [0, 0, -s], v: [0, 1, 0] },
      line,
      { thick: 0.2, folded: true },
    )
    flowerBoxes(b, far, s, hx + 0.36, y1, gap)
    // Balloons at all four corners show from afar where it is.
    for (const e of [-1, 1])
      bunch(b, s * (hx + 0.3), y1 - 0.3, e * (gap + 0.9), s + e * 2 + 5, 9, 0.9)
  }
}

/** Boxes full of flowers hang outside a rail, with garlands between them. */
function flowerBoxes(
  b: Bag,
  far: boolean,
  s: number,
  x: number,
  y: number,
  half: number,
) {
  const many = 4
  const each = (2 * half) / many
  const long = 2.3
  for (let i = 0; i < many; i++) {
    const z = (i + 0.5) * each - half
    b.kind = KIND.gloss
    b.box(PINE, s * x, y - 0.32, z, 0.46, 0.3, long)
    b.box(GOLD, s * x, y - 0.17, z, 0.52, 0.06, long + 0.06)
    // Bushes in bloom, close together, that hang over the front.
    const bloom = [RED, '#ffffff', '#ff7fae', '#ffffff']
    for (let k = 0; k < (far ? 3 : 7); k++) {
      const u = (k + 0.5) / (far ? 3 : 7) - 0.5
      b.stamp(bushFor(3), {
        x: s * (x + 0.06 + 0.08 * hash(k + i)),
        y: y - 0.06 + 0.07 * hash(k * 3 + i),
        z: z + u * (long - 0.1),
        turn: k * 2.3 + i,
        size: far ? 0.42 : 0.25 + 0.05 * hash(k * 5),
        hues: ['#2c7a36', bloom[(k + i) % 4]],
      })
    }
  }
  if (far) return
  for (let i = 0; i < many - 1; i++) {
    const z = (i + 1) * each - half
    const reach = (each - long) / 2
    const from: V3 = [s * (x - 0.1), y - 0.26, z - reach]
    const to: V3 = [s * (x - 0.1), y - 0.26, z + reach]
    garland(b, from, to, 0.24, i)
  }
}

/** A rope of fir with small lamps in it. */
export function garland(b: Bag, p: V3, q: V3, sag: number, seed: number) {
  const line = hang(p, q, sag, 10)
  b.kind = KIND.hedge
  pipe(b, '#2a6a3a', line, 0.12, 8)
  b.kind = KIND.bulb
  b.glow = 0.9
  line.forEach(([x, y, z], i) => {
    if (i % 2) return
    b.phase = hash(seed + i) * 0.45
    ball(b, MERRY[(i / 2 + seed) % 5], x, y - 0.1, z, 0.07, 0.09, 7, 5)
  })
  b.glow = b.phase = 0
}

/** The end of the ramp below the deck: brick between stone, round corners. */
export function pier(b: Bag, far: boolean, blk: Block) {
  const { hx, hz } = blk
  const s = Math.sign(blk.x)
  const r = 2 * hx
  type Turn = [x: number, z: number, nx: number, nz: number]
  const steps = far ? 3 : 8
  const line: Turn[] = []
  // Round one corner, along the face and round the other.
  for (const e of [-1, 1])
    for (let i = 0; i <= steps; i++) {
      const u = (e < 0 ? i : steps - i) / steps
      const a = (u * Math.PI) / 2
      const [nx, nz] = [-s * Math.sin(a), e * Math.cos(a)]
      line.push([s * hx + nx * r, e * hz + nz * r, nx, nz])
    }
  const stone = '#efe4cb'
  const rows: [number, number, string, number][] = [
    [0.1, -0.3, stone, KIND.concrete],
    [0.1, 0.42, stone, KIND.concrete],
    [0.0, 0.5, stone, KIND.concrete],
    [0.0, 2.08, '#c4745a', KIND.brick],
    [0.1, 2.14, stone, KIND.concrete],
    [0.1, 2.54, stone, KIND.concrete],
  ]
  for (let k = 1; k < rows.length; k++) {
    const [o1, y1, color, kind] = rows[k]
    const [o0, y0] = rows[k - 1]
    b.kind = kind
    const c = ink(color)
    let old: [number, number] | null = null
    for (const [x, z, nx, nz] of line) {
      const now: [number, number] = [
        b.vert(x + nx * o0, y0, z + nz * o0, c),
        b.vert(x + nx * o1, y1, z + nz * o1, c),
      ]
      if (old)
        if (s > 0) b.quad(old[0], now[0], old[1], now[1])
        else b.quad(now[0], old[0], now[1], old[1])
      old = now
    }
  }
  b.place(blk.x - s * (hx + 0.12), 0, blk.z, (s * Math.PI) / 2)
  wreath(b, far, 0, 1.42, 0.1, 0.62)
  if (far) return
  for (const e of [-1, 1]) {
    b.kind = KIND.gloss
    b.tube(GOLD, e * 2.4, 1.95, -0.1, 0.05, e * 2.4, 1.95, 0.3, 0.05, 8)
    b.kind = KIND.bulb
    b.glow = 0.9
    ball(b, WARM[0], e * 2.4, 1.7, 0.3, 0.2)
    b.glow = 0
  }
}

/** A present as big as a garden shed: round, with ribbon and a great bow. */
export function hatbox(b: Bag, far: boolean, blk: Block) {
  const { r, y1: h } = blk
  const lid = h - 1.2
  const n = far ? 20 : 40
  b.kind = KIND.gloss
  const deep = '#c9232e'
  const body: P2[] = [
    [r - 0.2, -0.2],
    [r - 0.04, 0.1],
    [r - 0.04, lid + 0.05],
  ]
  lathe(b, (_, k) => (k % 4 < 2 ? RED : deep), 0, 0, 0, body, n)
  const R = r + 0.14
  const cover: P2[] = [
    [r - 0.05, lid],
    [R - 0.05, lid],
    [R, lid + 0.08],
    [R, h - 0.24],
    [R - 0.08, h - 0.08],
    [R - 0.26, h],
    [0, h + 0.06],
  ]
  lathe(b, PINE, 0, 0, 0, cover, n)
  // Ribbon up all four sides and over the lid.
  const gold = '#ffd45a'
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5
    const [sx, sz] = [Math.sin(a), Math.cos(a)]
    const strip = (q: number, y0: number, y1: number) =>
      card(b, gold, upright(sx * q, y0, sz * q, a), rect(1, y1 - y0, -0.5), {
        thick: 0.12,
        folded: true,
      })
    strip(r + 0.03, 0.04, lid + 0.02)
    strip(R + 0.05, lid - 0.01, h - 0.14)
    const v: V3 = [-sx, 0, -sz]
    const o: V3 = [sx * (R - 0.02), h + 0.03, sz * (R - 0.02)]
    card(b, gold, { o, u: [sz, 0, -sx], v }, rect(1, R, -0.5), {
      thick: 0.09,
      folded: true,
    })
  }
  if (!far)
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996
      const off = ((((a - 0.5) % (TAU / 4)) + TAU / 4) % (TAU / 4)) - TAU / 8
      if (Math.abs(Math.abs(off) - TAU / 8) < 0.22) continue
      // Room for the card.
      const tag = Math.cos(a - 0.5 - TAU / 8) > 0.96
      const y = 0.45 + ((i + 0.5) / 64) * (lid - 0.9)
      if (tag && y > 1.2) continue
      const q = r + 0.012
      card(
        b,
        i % 3 ? CREAM : gold,
        upright(Math.sin(a) * q, y, Math.cos(a) * q, a),
        i % 3 ? ring(0, 0, 0.17, 0.17, 14) : ring(0, 0, 0.32, 0.32, 10, 0.45),
        { thick: 0.02, flat: true },
      )
    }
  knot(b, far, gold, h + 0.06)
  if (far) return
  // A card on a string says whom it is for: everybody.
  b.kind = KIND.gloss
  const t: P2[] = [
    [-0.55, 0],
    [0.55, 0],
    [0.55, 1.1],
    [0, 1.5],
    [-0.55, 1.1],
  ]
  const [a, q] = [0.5 + TAU / 8, r + 0.1]
  const f = upright(Math.sin(a) * q, 1.5, Math.cos(a) * q, a)
  card(b, CREAM, f, t, { thick: 0.05, folded: true })
  b.kind = KIND.gloss
  const up = upright(Math.sin(a) * (q + 0.02), 2, Math.cos(a) * (q + 0.02), a)
  card(b, RED, up, ring(0, 0, 0.34, 0.34, 10, 0.45), {
    thick: 0.02,
    flat: true,
  })
}

/** Six loops of wide ribbon and two tails, on top of the present. */
function knot(b: Bag, far: boolean, color: string, y: number) {
  b.kind = KIND.gloss
  const c = ink(color)
  const n = far ? 6 : 16
  const ribbon = (line: V3[], a: number, wide: number) => {
    const [ux, uz] = [Math.cos(a), Math.sin(a)]
    let old: [number, number] | null = null
    line.forEach(([d, h], i) => {
      const w = wide * (0.35 + 0.65 * Math.sin((i / (line.length - 1)) * 3.14))
      const put = (s: number) =>
        b.vert(ux * d - uz * w * s, y + h, uz * d + ux * w * s, c)
      const now: [number, number] = [put(-1), put(1)]
      if (old) {
        b.sheet(old[0], old[1], now[0])
        b.sheet(old[1], now[1], now[0])
      }
      old = now
    })
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5
    const [long, high] = i % 2 ? [1.7, 1.5] : [2.1, 1.15]
    const loop = Array.from({ length: n + 1 }, (_, k): V3 => {
      const t = (k / n) * TAU
      const d = (long * (1 - Math.cos(t))) / 2
      return [d, high * (0.42 * (d / long) + 0.42 * Math.sin(t) + 0.12), 0]
    })
    ribbon(loop, a, 0.52)
  }
  ball(b, color, 0, y + 0.42, 0, 0.5, 0.42)
}

/** What of the merry-go-round stands still: its painted wall and its step. */
export function roundabout(b: Bag, far: boolean, blk: Block) {
  const { r } = blk
  b.kind = KIND.gloss
  const n = far ? 20 : 40
  const line: P2[] = [
    [r - 0.06, -0.2],
    [r + 0.02, 0.06],
    [r + 0.02, 0.2],
    [r - 0.1, 0.27],
    [r - 0.1, 0.8],
    [r, 0.86],
    [r + 0.02, 0.96],
    [r - 0.08, 1.04],
    [r - 0.36, 1.04],
    [r - 0.4, 0.7],
  ]
  const tones = [GOLD, GOLD, GOLD, '', GOLD, GOLD, GOLD, GOLD, CREAM]
  const panel = (k: number) => (k % 4 < 2 ? RED : CREAM)
  lathe(b, (i, k) => tones[i] || panel(k), 0, 0, 0, line, n)
  if (far) return
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * TAU + TAU / 80
    const q = r - 0.085
    card(
      b,
      i % 2 ? GOLD : TEAL,
      upright(Math.sin(a) * q, 0.54, Math.cos(a) * q, a),
      ring(0, 0, 0.2, 0.2, 10, 0.45),
      { thick: 0.02, flat: true },
    )
  }
}

export const HORSES = 8
/** Its floor, its column of mirrors and its roof. They turn. */
export function whirl(b: Bag, far: boolean, r: number) {
  const n = 24
  b.kind = KIND.wood
  const floor: P2[] = [
    [r - 0.42, 0.6],
    [r - 0.44, 0.78],
    [0, 0.8],
  ]
  lathe(b, (_, k) => (k % 2 ? '#c98f58' : '#dba96c'), 0, 0, 0, floor, n)
  b.kind = KIND.gloss
  const post: P2[] = [
    [1.5, 0.78],
    [1.5, 1.2],
    [1.25, 1.35],
    [1.25, 3.7],
    [1.5, 3.9],
    [1.9, 4.6],
  ]
  const tone = (i: number, k: number) =>
    i === 2 ? (k % 2 ? '#fff6df' : SKY) : i === 1 || i === 3 ? GOLD : RED
  lathe(b, tone, 0, 0, 0, post, 12)
  // A roof in stripes over a painted hoop.
  const wide = r + 0.35
  b.kind = KIND.fabric
  const top: P2[] = [
    [wide, 5.1],
    [wide * 0.72, 5.75],
    [wide * 0.42, 6.3],
    [wide * 0.16, 6.95],
    [wide * 0.05, 7.4],
  ]
  lathe(b, (_, k) => (k % 2 ? RED : CREAM), 0, 0, 0, top, n)
  b.kind = KIND.gloss
  const hoop: P2[] = [
    [wide - 0.1, 4.42],
    [wide + 0.06, 4.46],
    [wide + 0.06, 4.58],
    [wide - 0.02, 4.62],
    [wide - 0.02, 5.02],
    [wide + 0.06, 5.06],
    [wide + 0.04, 5.16],
  ]
  const bands = ['', GOLD, GOLD, '', GOLD, GOLD]
  const oval = (k: number) => (k % 2 ? TEAL : CREAM)
  lathe(b, (i, k) => bands[i] || oval(k), 0, 0, 0, hoop, n)
  b.kind = KIND.wood
  const ceiling: P2[] = [
    [0, 4.75],
    [wide - 0.08, 4.5],
  ]
  lathe(b, (_, k) => (k % 2 ? '#ffe2ae' : '#f6cf92'), 0, 0, 0, ceiling, n)
  b.kind = KIND.gloss
  ball(b, GOLD, 0, 7.5, 0, 0.26)
  b.tube(CREAM, 0, 7.5, 0, 0.05, 0, 8.7, 0, 0.04, 6)
  b.kind = KIND.fabric
  b.sway = 0.3
  const flag: P2[] = [
    [0, 0],
    [1.1, 0.32],
    [0, 0.64],
  ]
  card(b, PINE, upright(0.04, 8, 0), flag, { thick: 0.03, folded: true })
  b.sway = 0
  if (far) return
  b.kind = KIND.bulb
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU
    b.glow = 0.95
    b.phase = hash(i * 7) * 0.45
    const [x, z] = [Math.cos(a) * (wide + 0.08), Math.sin(a) * (wide + 0.08)]
    ball(b, WARM[0], x, 5.1, z, 0.085, 0.085, 7, 5)
    if (i % 2) ball(b, MERRY[(i >> 1) % 5], x, 4.5, z, 0.075, 0.075, 7, 5)
  }
  b.glow = b.phase = 0
}

const COATS: [coat: string, mane: string, saddle: string][] = [
  ['#fff6e8', GOLD, RED],
  ['#8a5230', '#fff1d8', SKY],
  ['#f3b8cc', '#fff6f0', TEAL],
  ['#3d3a4c', '#e8c46a', RED],
]
/** A wooden horse at a gallop on its pole, looking towards -z. */
export function horse(b: Bag, far: boolean, i: number) {
  const [coat, mane, saddle] = COATS[i % COATS.length]
  b.kind = KIND.gloss
  b.tube(GOLD, 0, -2.3, 0, 0.055, 0, 3, 0, 0.055, far ? 5 : 10)
  b.lump(coat, 0, 0, 0.04, 0.33, 0.36, 0.78, 0, 2)
  b.lump(coat, 0, 0.04, -0.46, 0.29, 0.36, 0.34, 0, 2)
  b.tube(coat, 0, 0.12, -0.56, 0.25, 0, 0.78, -0.88, 0.15, 12)
  b.lump(coat, 0, 0.82, -0.94, 0.16, 0.19, 0.24, 0, 2)
  b.tube(coat, 0, 0.8, -0.98, 0.15, 0, 0.6, -1.32, 0.095, 12)
  ball(b, coat, 0, 0.6, -1.32, 0.105)
  if (far) return
  for (const s of [-1, 1]) {
    b.cone(coat, s * 0.085, 0.95, -0.86, 0.06, 0.2, 8)
    ball(b, '#1d1a22', s * 0.14, 0.84, -1.03, 0.035)
    // Legs that reach out in front and behind.
    const leg = (z: number, knee: V3, hoof: V3) => {
      pipe(
        b,
        coat,
        [[s * 0.19, -0.12, z], knee, hoof],
        (u) => 0.13 - 0.07 * u,
        9,
      )
      ball(b, GOLD, hoof[0], hoof[1] - 0.03, hoof[2], 0.075, 0.07)
    }
    leg(-0.5, [s * 0.2, -0.42, -0.86], [s * 0.2, -0.78, -0.72 - s * 0.14])
    leg(0.56, [s * 0.2, -0.44, 0.72], [s * 0.2, -0.76, 1.06 + s * 0.1])
    b.tube(GOLD, s * 0.31, 0.12, 0, 0.02, s * 0.34, -0.3, -0.02, 0.02, 5)
  }
  for (let k = 0; k < 7; k++) {
    const u = k / 6
    const [y, z] = [0.98 - 0.74 * u, -0.78 + 0.42 * u]
    b.lump(mane, (k % 2 ? 0.04 : -0.04) * 1, y, z, 0.075, 0.15, 0.13, k, 1)
  }
  pipe(
    b,
    mane,
    [
      [0, 0.16, 0.78],
      [0, 0.26, 1.02],
      [0, -0.02, 1.24],
      [0, -0.34, 1.22],
    ],
    (u) => 0.1 + 0.07 * Math.sin(u * 3) - 0.06 * u,
    9,
  )
  b.lump(saddle, 0, 0.3, 0.06, 0.27, 0.13, 0.36, 0, 2)
  b.lump(GOLD, 0, 0.4, 0.36, 0.2, 0.12, 0.08, 0, 2)
  pipe(
    b,
    saddle,
    [
      [-0.3, 0.02, -0.42],
      [0, -0.3, -0.62],
      [0.3, 0.02, -0.42],
    ],
    0.035,
    6,
  )
}

/** Water behind a kerb: whoever drives in is in for it. */
export function splash(b: Bag, far: boolean, { r, y1 }: Block) {
  lip(b, far, r, y1)
  b.kind = KIND.wet
  const line: P2[] = [
    [r - 0.58, y1 - 0.01],
    [r - 0.72, y1 - 0.05],
    [r - 1, y1 - 0.045],
    [r * 0.56, y1 - 0.04],
    [r * 0.5, y1 - 0.036],
    [0, y1 - 0.03],
  ]
  const tones = ['#f4ead4', '#c4eef2', '#3fb0cf', '#8edbe6', '#2f9cc0']
  lathe(b, (i) => tones[i] ?? SKY, 0, 0, 0, line, far ? 18 : 56)
}

/** Flowers in the grass. They are light, and nobody minds them. */
export function drift(
  b: Bag,
  y: (x: number, z: number) => number,
  x: number,
  z: number,
  [rx, rz]: P2,
  many: number,
  seed: number,
) {
  const tones = [
    [RED, GOLD],
    ['#ffffff', GOLD],
    [PINK, '#ffffff'],
    [GOLD, RED],
    ['#9a6ae0', '#ffe27a'],
  ]
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996 + seed
    const d = Math.sqrt((i + 0.5) / many) * (0.85 + 0.3 * hash(i + seed * 7))
    const [px, pz] = [x + Math.cos(a) * d * rx, z + Math.sin(a) * d * rz]
    const [petal, eye] = tones[(seed + (hash(i * 3) > 0.72 ? 1 : 0)) % 5]
    b.stamp(PLANTS.flowers, {
      x: px,
      y: y(px, pz) - 0.03,
      z: pz,
      turn: hash(i * 5) * 6,
      size: [0.6, 0.36 + 0.2 * hash(i * 9 + seed), 0.6],
      hues: ['#357a35', '#7cc050', eye, petal],
    })
  }
}

/** The great tree of the fair, with lights, baubles and a star. */
export function greatFir(b: Bag, far: boolean, tall: number) {
  // The model is ten metres high at a size of 1.
  const k = tall / 10
  b.stamp(PLANTS.fir, {
    size: [k * 1.15, k, k * 1.15],
    hues: ['#0f4a2c', '#2f8a4a'],
  })
  const wide = tall * 0.31
  const spot = (u: number, a: number, out = 1): V3 => {
    const r = wide * (1 - u) ** 0.9 * out
    return [Math.cos(a) * r, tall * (0.14 + u * 0.82), Math.sin(a) * r]
  }
  b.kind = KIND.bulb
  b.glow = 1
  const n = far ? 60 : 260
  for (let i = 0; i < n; i++) {
    const u = i / n
    const [x, y, z] = spot(u, Math.sqrt(u) * 62)
    b.phase = hash(i) * 0.9
    const w = tall * (far ? 0.013 : 0.0085)
    ball(b, i % 3 ? WARM[0] : MERRY[((i / 3) % 5) | 0], x, y, z, w, w, 7, 5)
  }
  b.phase = 0
  b.kind = KIND.gloss
  b.glow = 0.06
  for (let i = 0; i < (far ? 16 : 60); i++) {
    const [x, y, z] = spot(hash(i * 3.1) * 0.88, i * 2.4, 1.02)
    const w = tall * 0.021 * (0.8 + hash(i) * 0.5)
    ball(b, [RED, GOLD, CREAM, SKY, PINK][i % 5], x, y, z, w)
  }
  b.glow = 0.9
  for (const t of [0, Math.PI / 2])
    for (const s of [0, Math.PI])
      card(
        b,
        '#ffe04a',
        upright(0, tall * 1.03, 0, t + s),
        ring(0, 0, tall * 0.07, tall * 0.07, 10, 0.45),
        { thick: 0.12, folded: true },
      )
  b.glow = 0
}
