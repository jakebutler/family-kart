import * as T from 'three'
import { type Bag, hash, ink, KIND } from '../gp/mesh'
import { joint } from '../gp/rig'

/** Presents, ribbons and books: what lies about under the tree. */

export const CREAM = '#fff0d6'
export const CRANBERRY = '#c9243a'
export const MARIGOLD = '#ffb21e'
export const OAK = '#b9793f'

type P3 = readonly [number, number, number]

/** A band of cloth along a path. `side` says which way its width goes. */
export function band(
  b: Bag,
  color: string,
  path: readonly P3[],
  wide: number,
  side: P3,
) {
  const c = ink(color)
  let old: [number, number] | null = null
  path.forEach(([x, y, z], i) => {
    const shade = 0.72 + 0.28 * Math.sin((i / (path.length - 1)) * Math.PI)
    const at = (k: number) =>
      b.vert(
        x + side[0] * wide * k,
        y + side[1] * wide * k,
        z + side[2] * wide * k,
        c,
        shade,
      )
    const now: [number, number] = [at(-0.5), at(0.5)]
    if (old) {
      b.sheet(old[0], old[1], now[1])
      b.sheet(old[0], now[1], now[0])
    }
    old = now
  })
}

/** A bow with four pairs of loops and two tails. It stands at y = 0. */
export function bow(b: Bag, color: string, size: number, tails = true) {
  const kind = b.kind
  b.kind = KIND.gloss
  for (const [turn, reach, tall] of [
    [0, 1, 0.62],
    [Math.PI / 2, 0.82, 0.7],
    [Math.PI / 4, 0.62, 0.95],
    [-Math.PI / 4, 0.62, 0.95],
  ])
    for (const s of [-1, 1]) {
      const [cos, sin] = [Math.cos(turn) * s, Math.sin(turn) * s]
      const loop: P3[] = []
      for (let i = 0; i <= 12; i++) {
        const u = i / 12
        const out = Math.sin(u * Math.PI) * reach * size
        const swell = 0.25 - 0.25 * Math.cos(u * 2 * Math.PI)
        const up = (0.04 + tall * swell) * size
        const lean = (u - 0.5) * 0.34 * size * tall
        loop.push([cos * out, up + Math.max(0, lean) + 0.02, sin * out])
      }
      band(b, color, loop, 0.4 * size, [-Math.sin(turn), 0, Math.cos(turn)])
    }
  b.lump(color, 0, 0.16 * size, 0, 0.17 * size, 0.16 * size, 0.17 * size, 0, 1)
  if (tails)
    for (const s of [-1, 1])
      band(
        b,
        color,
        Array.from({ length: 7 }, (_, i): P3 => {
          const u = i / 6
          return [
            s * (0.25 + u * 0.75) * size,
            (0.07 + 0.1 * Math.sin(u * 7)) * size,
            (0.15 + u * 0.8) * size,
          ]
        }),
        0.34 * size,
        [0.7, 0, -0.7 * s],
      )
  b.kind = kind
}

export type Paper = {
  color: string
  other: string
  ribbon: string
  print: 'stripes' | 'dots' | 'plain' | 'checks' | 'stars'
}

/** One printed sheet of paper, upright, facing +z: `w` by `h`, foot at 0. */
export function sheetOf(b: Bag, p: Paper, w: number, h: number, seed = 0) {
  const a = ink(p.color).clone()
  const o = ink(p.other).clone()
  const quad = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    z: number,
    c: T.Color,
  ) => {
    const v = [
      b.vert(x0, y0, z, c),
      b.vert(x1, y0, z, c),
      b.vert(x0, y1, z, c),
      b.vert(x1, y1, z, c),
    ]
    b.quad(v[0], v[1], v[2], v[3])
  }
  if (p.print === 'stripes') {
    const n = Math.max(4, Math.round(w / 0.34)) | 1
    const at = (i: number) => -w / 2 + (w * i) / n
    for (let i = 0; i < n; i++) quad(at(i), 0, at(i + 1), h, 0, i % 2 ? o : a)
    return
  }
  if (p.print === 'checks') {
    const n = Math.max(4, Math.round(w / 0.42))
    const m = Math.max(3, Math.round(h / 0.42))
    const mix = a.clone().lerp(o, 0.45)
    const at = (i: number) => -w / 2 + (w * i) / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const c = i % 2 && j % 2 ? o : i % 2 || j % 2 ? mix : a
        quad(at(i), (h * j) / m, at(i + 1), (h * (j + 1)) / m, 0, c)
      }
    return
  }
  quad(-w / 2, 0, w / 2, h, 0, a)
  if (p.print === 'plain') return
  // Dots and stars lie just above the paper.
  const step = Math.max(0.42, w / 7)
  const star = p.print === 'stars'
  const points = star ? 10 : 14
  for (let j = 0; j * step * 0.86 < h - step * 0.5; j++)
    for (let i = 0; i * step < w - step * 0.4; i++) {
      const x = -w / 2 + step * (0.35 + i + (j % 2) * 0.5)
      const y = step * (0.5 + j * 0.86)
      const r = step * (star ? 0.3 : 0.2)
      if (x + r > w / 2 || y + r > h) continue
      const turn = hash(seed + i * 7 + j * 13) * 6
      const mid = b.vert(x, y, 0.012, o)
      const rim = Array.from({ length: points }, (_, k) => {
        const t = turn + (k / points) * Math.PI * 2
        const q = star && k % 2 ? r * 0.45 : r
        return b.vert(x + Math.cos(t) * q, y + Math.sin(t) * q, 0.012, o)
      })
      rim.forEach((v, k) => b.tri(mid, v, rim[(k + 1) % points]))
    }
}

/** A wrapped present that stays shut. Its foot is at `y`. */
export function parcel(
  b: Bag,
  p: Paper,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw: number,
  knot = true,
) {
  const wide = Math.min(w, d) * 0.17
  for (let s = 0; s < 4; s++) {
    const deep = s % 2 ? w : d
    const a = yaw + (s * Math.PI) / 2
    // Out along the way that this side faces.
    b.place(x - Math.sin(a) * (deep / 2), y, z + Math.cos(a) * (deep / 2), a)
    b.kind = KIND.gloss
    sheetOf(b, p, s % 2 ? d : w, h, s + w * 10)
    b.kind = KIND.gloss
    b.box(p.ribbon, 0, h / 2, 0.01, wide, h, 0.05)
  }
  b.place(x, y, z, yaw)
  b.kind = KIND.gloss
  b.box(p.color, 0, h - 0.02, 0, w, 0.05, d)
  b.kind = KIND.gloss
  b.box(p.ribbon, 0, h + 0.02, 0, wide, 0.05, d + 0.06)
  b.box(p.ribbon, 0, h + 0.02, 0, w + 0.06, 0.05, wide)
  if (knot) {
    b.place(x, y + h + 0.03, z, yaw + 0.4)
    bow(b, p.ribbon, Math.min(w, d) * 0.42)
  }
  b.kind = KIND.plain
  b.home()
}

/** How large the presents are from which the karts jump. */
export const BOX = { wide: 3, tall: 2.55 }

/**
 * A present that opens. Its lid is the joint `lid`, and its sides fall outward
 * from `side0` to `side3`.
 */
export const surprise = (p: Paper) => () => {
  const { wide: w, tall: h } = BOX
  const root = new T.Group()
  for (let s = 0; s < 4; s++) {
    const turn = joint(root, 0, 0, 0)
    turn.rotation.y = (s * Math.PI) / 2
    const flap = joint(turn, 0, 0, w / 2, (b) => {
      b.kind = KIND.gloss
      sheetOf(b, p, w, h, s)
      // The inside is plain.
      const c = ink(CREAM)
      const v = [
        [-w / 2, 0],
        [w / 2, 0],
        [-w / 2, h],
        [w / 2, h],
      ].map(([x, y]) => b.vert(x, y, -0.03, c))
      b.quad(v[1], v[0], v[3], v[2])
      b.kind = KIND.gloss
      b.box(p.ribbon, 0, h / 2, 0.02, 0.5, h, 0.05)
    })
    flap.name = 'side' + s
  }
  const lid = joint(root, 0, h, 0, (b) => {
    b.kind = KIND.gloss
    b.box(p.color, 0, 0.2, 0, w + 0.24, 0.44, w + 0.24)
    b.kind = KIND.gloss
    b.box(p.ribbon, 0, 0.21, 0, 0.52, 0.46, w + 0.3)
    b.box(p.ribbon, 0, 0.21, 0, w + 0.3, 0.46, 0.52)
    b.place(0, 0.42, 0, 0.3)
    bow(b, p.ribbon, 1.15)
    b.home()
  })
  lid.name = 'lid'
  return root
}

/** A big book that lies flat with its spine toward +z. */
export function book(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw = 0,
) {
  b.place(x, y, z, yaw)
  const t = h * 0.1
  b.kind = KIND.plain
  b.box('#f3e6c8', 0, h / 2, -d * 0.02, w - 0.36, h - t * 2, d - 0.36)
  // Pages show as lines.
  for (let i = 1; i < 6; i++)
    for (const s of [-1, 1])
      b.box(
        '#d9c69c',
        s * (w / 2 - 0.17),
        t + ((h - 2 * t) * i) / 6,
        0,
        0.02,
        0.025,
        d - 0.4,
      )
  b.kind = KIND.fabric
  b.box(color, 0, t / 2, 0, w, t, d)
  b.box(color, 0, h - t / 2, 0, w, t, d)
  const old = b.bevel
  b.bevel = h * 0.28
  b.box(color, 0, h / 2, d / 2 - 0.05, w, h, 0.42)
  b.bevel = old
  b.kind = KIND.gloss
  for (const s of [-1, 1])
    for (const k of [0.4, 0.46])
      b.box(MARIGOLD, s * w * k, h / 2, d / 2 + 0.165, 0.09, h * 0.72, 0.03)
  b.kind = KIND.plain
  b.home()
}
