// What lies on the road through the woods: ruts, puddles, needles, roots that
// cross the kerb, and on the bridges boards that somebody has replaced. All of
// it is thinner than a finger, so karts run over it as if it were not there.
import type * as T from 'three'
import { keyed } from '../../../../gp/track'
import { reach } from '../../land'
import { PLANTS } from '../../foliage'
import { type Bag, clamp, hash, ink, KIND, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'

const EARTH = ['#a9764a', '#a27047', '#9a6942', '#92623d']
/** Dry in the sun, and dark where it stays damp. */
export const earth = (s: number) =>
  EARTH[Math.floor(noise2(s / 26, 3.3) * 3.99)]
export const DECK = ['#c98d52', '#b97c44', '#d49a5e']

const MUD = ink('#5f3f28')
const POOL = ink('#64503e')

/** Where the dirt is, and where the boards are. */
const DIRT = [184, 366] as const
const BOARDS = [370, 519] as const

export function* trail(stage: Stage): Steps<void> {
  yield* underside(stage)
  const { track, plot, caps } = stage
  if (caps.phone) return
  const { samples } = track
  const n = samples.length
  const at = (s: number, lat: number, h: number) => {
    const i = Math.floor(s / 2)
    const k = s / 2 - i
    const p = samples[i % n]
    const q = samples[(i + 1) % n]
    const mix = (a: number, b: number) => a + (b - a) * k
    return [
      mix(p.x, q.x) - mix(p.nx, q.nx) * lat,
      mix(p.y, q.y) - mix(p.ny, q.ny) * lat + h,
      mix(p.z, q.z) - mix(p.nz, q.nz) * lat,
    ] as const
  }
  const half = (s: number, side: number) => {
    const p = samples[Math.floor(s / 2) % n]
    return side < 0 ? p.leftW : p.rightW
  }
  const blocked = (s: number, lat: number) =>
    track.blocks.some(
      (b) =>
        s > b.s0 - 1 &&
        s < b.s1 + 1 &&
        lat > b.lat0 - 0.7 &&
        lat < b.lat1 + 0.7,
    )

  /** A stain with a soft rim. `rim` and `heart` are its colours. */
  const stain = (
    b: Bag,
    s: number,
    lat: number,
    long: number,
    wide: number,
    rim: T.Color,
    heart: T.Color,
    k: number,
    wet = 0,
  ) => {
    const sides = 18
    const ring = (u: number, c: T.Color, h: number, w = 0) => {
      b.wet = w
      return Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * Math.PI * 2
        const r =
          u * (0.78 + 0.34 * noise2(Math.cos(a) * 1.6 + k, Math.sin(a) * 1.6))
        return b.vert(
          ...at(s + Math.sin(a) * r * long, lat + Math.cos(a) * r * wide, h),
          c,
        )
      })
    }
    const rows = [
      ring(1, rim, 0.012),
      ring(0.8, rim.clone().lerp(heart, 0.6), 0.022),
      ring(0.68, heart, 0.024, wet),
    ]
    const mid = b.vert(...at(s, lat, 0.024), heart)
    b.wet = 0
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      for (let r = 0; r < 2; r++)
        b.quad(rows[r + 1][i], rows[r][i], rows[r + 1][j], rows[r][j])
      b.tri(mid, rows[2][i], rows[2][j])
    }
  }

  /** Two soft-edged tracks that come and go. */
  const ruts = (
    from: number,
    to: number,
    base: (s: number) => string,
    deep: T.Color,
    much: number,
    kind: number,
  ) => {
    for (const side of [-1, 1])
      for (const share of [0.3, 0.62]) {
        const v = side * 7 + share * 20
        const line = (s: number) =>
          side * half(s, side) * share + 0.5 * (noise2(s / 13, v) - 0.5)
        const dark = (s: number) =>
          s <= from || s >= to
            ? 0
            : much * clamp(noise2(s / 9, v + 3) * 2.4 - 0.75, 0, 1)
        for (let s = from; s < to; s++) {
          if (dark(s) + dark(s + 1) < 0.03 || blocked(s, line(s))) continue
          const [b] = plot.at(s)
          b.kind = kind
          const [a, c] = [s, s + 1].map((t) =>
            [-0.27, -0.12, 0.12, 0.27].map((d, i) => {
              const mid = i === 1 || i === 2
              const tone = ink(base(t)).clone()
              if (mid) tone.lerp(deep, dark(t))
              return b.vert(...at(t, line(t) + d, mid ? 0.02 : 0.008), tone)
            }),
          )
          for (let i = 0; i < 3; i++) b.quad(a[i], a[i + 1], c[i], c[i + 1])
          b.kind = KIND.plain
        }
      }
  }

  // ---- Dirt
  ruts(DIRT[0], DIRT[1], earth, MUD, 0.62, KIND.rock)
  yield 'ruts'
  for (let i = 0, s = DIRT[0] + 5; s < DIRT[1] - 4; i++, s += 7 + 9 * hash(i)) {
    const side = hash(i * 3.3) < 0.5 ? -1 : 1
    const lat = side * half(s, side) * (0.25 + 0.5 * hash(i * 5.1))
    if (blocked(s, lat)) continue
    const [b] = plot.at(s)
    b.kind = KIND.rock
    // Water stands in the dark ones.
    const pool = hash(i * 8.7) < 0.55
    stain(
      b,
      s,
      lat,
      1.5 + 2 * hash(i * 2.2),
      0.75 + 0.8 * hash(i * 4.4),
      ink(earth(s)),
      pool ? POOL : MUD,
      i * 3.7,
      pool ? 1 : 0,
    )
    b.kind = KIND.plain
  }
  yield 'puddles'
  const NEEDLES = ['#a8662c', '#c98a3c', '#7d4a22', '#8f6a2c'].map(ink)
  for (let i = 0, s = DIRT[0]; s < DIRT[1]; i++, s += 1.7) {
    const side = i % 2 ? 1 : -1
    const lat = side * half(s, side) * (1 - 0.5 * hash(i * 1.9) ** 1.6)
    if (hash(i * 6.1) < 0.35 || blocked(s, lat)) continue
    const [b] = plot.at(s)
    b.kind = KIND.plain
    for (let j = 0; j < 22; j++) {
      const r = 0.9 * Math.sqrt(hash(j * 3.1 + i))
      const a = j * 2.4 + i
      const w = hash(j * 7.7 + i) * Math.PI
      const x = s + Math.sin(a) * r
      const l = lat + Math.cos(a) * r
      if (Math.abs(l) > half(x, side) - 0.05) continue
      const [dx, dl] = [Math.sin(w) * 0.085, Math.cos(w) * 0.085]
      const [ex, el] = [Math.cos(w) * 0.011, -Math.sin(w) * 0.011]
      const c = NEEDLES[j % 4]
      const q = [
        [x - dx - ex, l - dl - el],
        [x - dx + ex, l - dl + el],
        [x + dx - ex, l + dl - el],
        [x + dx + ex, l + dl + el],
      ].map(([p, o]) => b.vert(...at(p, o, 0.03), c))
      b.quad(q[1], q[0], q[3], q[2])
    }
    if (i % 30 === 29) yield 'needles'
  }
  yield 'needles'
  for (
    let i = 0, s = DIRT[0] + 3;
    s < DIRT[1] - 3;
    i++, s += 3.1 + 5 * hash(i)
  ) {
    const side = hash(i * 2.7) < 0.5 ? -1 : 1
    const p = stage.sample(s)
    const edge = reach(p, side)
    const [b] = plot.at(s)
    if (hash(i * 9.3) < 0.42) {
      // A root that did not stop for the road.
      b.kind = KIND.bark
      let old: readonly [number, number, number] | null = null
      const inner = half(s, side) - 0.5 - 1.1 * hash(i * 4)
      for (let j = 0; j <= 7; j++) {
        const u = j / 7
        const out = edge + 0.9 + (inner - edge - 0.9) * u
        const r = 0.13 * (1 - u) + 0.02
        const q = at(
          s + 0.45 * Math.sin(u * 5 + i) + u * (hash(i * 7) - 0.5) * 2,
          side * out,
          (out > half(s, side) ? 0.09 : 0.02) - r * 0.35,
        )
        if (old) b.tube('#5d4132', ...old, r + 0.016, ...q, r, 8, false)
        old = q
      }
    } else {
      // Ferns lean over the kerb.
      const [x, y, z] = at(s, side * (edge + 0.25), -0.05)
      b.place(x, y, z, p.yaw)
      b.stamp(i % 3 ? PLANTS.fern : PLANTS.grass, {
        turn: i * 1.9,
        lean: side * 0.16,
        size: 0.55 + 0.45 * hash(i * 5),
      })
      b.home()
    }
    b.kind = KIND.plain
  }
  yield 'roots'

  // ---- Boards
  const deck = (s: number) => DECK[Math.floor(s / 2) % 3]
  const FRESH = ['#e2b67c', '#9a6a42', '#8b7a66', '#dca765', '#a9805a']
  for (
    let i = 0, s = BOARDS[0] + 1;
    s < BOARDS[1] - 2;
    i++, s += 1.5 + 3.4 * hash(i)
  ) {
    // A board that was replaced, from one edge or across.
    const [b] = plot.at(s)
    const w0 = -half(s, -1)
    const w1 = half(s, 1)
    const long = 0.3 * (1 + Math.floor(hash(i * 3) * 3))
    const cut = hash(i * 5.7)
    const l0 = cut < 0.4 ? w0 + (w1 - w0) * hash(i * 7.1) * 0.7 : w0
    const l1 = cut > 0.7 ? w1 - (w1 - l0) * hash(i * 9.1) * 0.7 : w1
    const tone = ink(FRESH[Math.floor(hash(i * 11) * 5)])
    const slab = (
      s0: number,
      s1: number,
      a: number,
      z: number,
      h: number,
      c: T.Color,
    ) => {
      const v = [
        [s0, a],
        [s0, z],
        [s1, a],
        [s1, z],
      ].map(([q, l]) => b.vert(...at(q, l, h), c))
      b.quad(v[0], v[1], v[2], v[3])
    }
    b.kind = KIND.wood
    slab(s, s + long, l0, l1, 0.02, tone)
    b.kind = KIND.plain
    const gap = ink('#2a1b14')
    slab(s - 0.025, s + 0.004, l0, l1, 0.024, gap)
    slab(s + long - 0.004, s + long + 0.02, l0, l1, 0.024, gap)
    b.kind = KIND.metal
    // Big nails, two by two.
    for (let l = l0 + 0.18; l < l1; l += 1.35)
      for (const e of [0.07, long - 0.07]) {
        const q = [0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k / 6) * Math.PI * 2
          return b.vert(
            ...at(s + e + Math.sin(a) * 0.022, l + Math.cos(a) * 0.022, 0.028),
            ink('#59606a'),
          )
        })
        for (let k = 1; k < 5; k++) b.tri(q[0], q[k], q[k + 1])
      }
    b.kind = KIND.plain
    if (i % 12 === 11) yield 'boards'
  }
  // Moss and litter gather where no wheel comes.
  const MOSS = ['#5f7f3a', '#6d8c42', '#4f6d34'].map(ink)
  for (let i = 0, s = BOARDS[0]; s < BOARDS[1]; i++, s += 1.1 + 2 * hash(i)) {
    const side = i % 2 ? 1 : -1
    const [b] = plot.at(s)
    b.kind = KIND.leaf
    stain(
      b,
      s,
      side * (half(s, side) - 0.05),
      0.3 + 0.7 * hash(i * 3),
      0.14 + 0.2 * hash(i * 7),
      ink(deck(s)),
      MOSS[i % 3],
      i * 2.9,
    )
    b.kind = KIND.plain
  }
  yield 'moss'
}

/** What swimmers and hikers see of a raised lane: joists, and boards on them. */
function* underside({ track, plot }: Stage): Steps<void> {
  const { samples } = track
  const n = samples.length
  const TIMBER = ['#8a5c38', '#7b5030', '#96663f']
  for (const d of track.decks) {
    const at = (s: number, lat: number, down: number) => {
      const i = Math.floor(s / 2)
      const k = s / 2 - i
      const p = samples[i % n]
      const q = samples[(i + 1) % n]
      const mix = (a: number, b: number) => a + (b - a) * k
      return [
        mix(p.x, q.x) - mix(p.nx, q.nx) * lat,
        mix(p.y, q.y) + keyed(d.rise, s) - down,
        mix(p.z, q.z) - mix(p.nz, q.nz) * lat,
      ] as const
    }
    for (let s = d.s0; s < d.s1; s += 2) {
      const to = Math.min(d.s1, s + 2)
      if (Math.max(keyed(d.rise, s), keyed(d.rise, to)) < 0.35) continue
      plot.at(s).forEach((b, far) => {
        b.kind = KIND.wood
        const steps = far ? 1 : 5
        for (let i = 0; i < steps; i++) {
          const [a, z] = [i, i + 1].map((k) => s + ((to - s) * k) / steps)
          const c = ink(TIMBER[Math.floor(hash(s * 3.1 + i) * 3)])
          const v = [
            at(a, d.lat1, 0.09),
            at(a, d.lat0, 0.09),
            at(z, d.lat1, 0.09),
            at(z, d.lat0, 0.09),
          ].map((q) => b.vert(...q, c, 0.62))
          b.quad(v[0], v[1], v[2], v[3])
        }
        if (far) return
        // A joist across, and three beams along that carry it.
        b.tube(
          '#6f4729',
          ...at(s + 1, d.lat0 + 0.1, 0.24),
          0.11,
          ...at(s + 1, d.lat1 - 0.1, 0.24),
          0.11,
          4,
          false,
        )
        for (const u of [0.18, 0.5, 0.82]) {
          const lat = d.lat0 + (d.lat1 - d.lat0) * u
          b.tube(
            '#623d23',
            ...at(s, lat, 0.42),
            0.13,
            ...at(to, lat, 0.42),
            0.13,
            4,
            false,
          )
        }
      })
    }
    for (const b of plot.near) b.kind = KIND.plain
    for (const b of plot.far) b.kind = KIND.plain
    yield 'underside'
  }
}
