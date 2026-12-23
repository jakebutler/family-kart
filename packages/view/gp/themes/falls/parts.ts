// Pieces that the buildings of this course are made of.
import type { SignStyle } from '../../signs'
import type { Site, Stage } from '../../stage'
import { streetLamp } from '../../town'
import { type Bag, hash, ink, KIND } from '../../mesh'

export const RED = '#e5382f'
export const CREAM = '#fff3dc'
export const GOLD = '#ffc531'
/** The light of a lamp or a window after dark. */
export const WARM = '#ffd98a'
export const STONE = '#8d857b'
/** Tall letters on a dark board, for the fronts of shops. */
export const shopSign = (back: string, ink = '#fff3dc', edge = '#f0c96a') =>
  ({ back, edge, ink, lit: true }) satisfies SignStyle

/** Long signs share a slot of the sign atlas with one more. */
export const longSign = (back: string, ink = '#ffeccb', edge = '#caa06a') =>
  ({ back, edge, ink, lit: true, slim: true }) satisfies SignStyle
export const WARN_LONG: SignStyle = {
  back: '#ffc531',
  edge: '#1d2333',
  ink: '#1d2333',
  slim: true,
}
export const WOOD_LONG: SignStyle = longSign('#6d4329')

/** Draws something in a frame of its own inside a larger model. */
export function sub(
  b: Bag,
  x: number,
  y: number,
  z: number,
  turn: number,
  draw: () => void,
  scale = 1,
) {
  const from = b.pos.length
  draw()
  const c = Math.cos(turn) * scale
  const s = Math.sin(turn) * scale
  b.rework(from, (v) =>
    v.set(x + v.x * c + v.z * s, y + v.y * scale, z + v.z * c - v.x * s),
  )
}

/** A flat rectangle that faces +z. */
export function card(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  shade = 1,
) {
  const c = ink(color)
  const at = (sx: number, sy: number) =>
    b.vert(x + (sx * w) / 2, y + (sy * h) / 2, z, c, shade)
  b.quad(at(-1, -1), at(1, -1), at(-1, 1), at(1, 1))
}

/** A window with a frame and bars. Its glass glows warm at night. */
export function pane(
  b: Bag,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  { frame = CREAM, bars = 1, glow = WARM } = {},
) {
  if (frame) {
    b.box(frame, x, y, z, w + 0.32, h + 0.32, 0.14)
    b.box(frame, x, y - h / 2 - 0.2, z + 0.08, w + 0.5, 0.12, 0.24)
  }
  const { kind, phase } = b
  b.kind = KIND.glass
  b.phase = hash(seed * 3.7 + x)
  card(b, glow, x, y, z + 0.09, w, h)
  b.kind = kind
  b.phase = phase
  if (!frame) return
  if (bars > 0) card(b, frame, x, y, z + 0.11, 0.08, h)
  if (bars > 1) card(b, frame, x, y + h * 0.12, z + 0.11, w, 0.08)
}

/** Windows side by side. */
export function panes(
  b: Bag,
  x0: number,
  x1: number,
  n: number,
  y: number,
  z: number,
  w: number,
  h: number,
  seed: number,
  far: boolean,
  frame = CREAM,
) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1)
    pane(b, x, y, z, w, h, seed + i * 1.3, {
      frame: far ? '' : frame,
      bars: 2,
    })
  }
}

export function door(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  far: boolean,
  w = 1.2,
  h = 2.3,
  frame = CREAM,
) {
  if (!far) b.box(frame, x, y + h / 2 + 0.06, z, w + 0.36, h + 0.2, 0.14)
  card(b, color, x, y + h / 2, z + 0.09, w, h)
  if (far) return
  b.kind = KIND.glass
  b.phase = 0.4
  card(b, WARM, x, y + h * 0.68, z + 0.11, w * 0.66, h * 0.42)
  b.kind = KIND.plain
  b.phase = 0
  b.box(GOLD, x + w * 0.36, y + h * 0.4, z + 0.14, 0.09, 0.2, 0.08)
}

/** A sloping awning with stripes and a scalloped edge. */
export function awning(
  b: Bag,
  c1: string,
  c2: string,
  x: number,
  y: number,
  z: number,
  w: number,
  deep: number,
  far: boolean,
) {
  const n = far ? 1 : Math.round(w / 0.95)
  for (let i = 0; i < n; i++) {
    const c = ink(i % 2 ? c2 : c1)
    const x0 = x - w / 2 + (w * i) / n
    const x1 = x0 + w / n
    const v = [
      b.vert(x0, y - 0.7, z + deep, c),
      b.vert(x1, y - 0.7, z + deep, c),
      b.vert(x0, y, z, c, 1.08),
      b.vert(x1, y, z, c, 1.08),
    ]
    b.quad(v[0], v[1], v[2], v[3])
    const e = [
      b.vert(x0, y - 0.7, z + deep, c, 0.9),
      b.vert(x1, y - 0.7, z + deep, c, 0.9),
      b.vert((x0 + x1) / 2, y - 1.12, z + deep, c, 0.8),
    ]
    b.idx.push(e[0], e[2], e[1])
    // Seen from below.
    const u = [
      b.vert(x0, y - 0.74, z + deep, c, 0.6),
      b.vert(x1, y - 0.74, z + deep, c, 0.6),
      b.vert(x0, y - 0.06, z, c, 0.6),
      b.vert(x1, y - 0.06, z, c, 0.6),
    ]
    b.quad(u[1], u[0], u[3], u[2])
  }
}

/** A roof that slopes on all four sides and flares at the eaves. */
export function hip(
  b: Bag,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
  { over = 1, flare = 0.22, edge = CREAM, kind = KIND.wood as number } = {},
) {
  const c = ink(color)
  // Half sizes and height of three rings: eave, kink and ridge.
  const run = d / 2 + over
  const k = run * 0.42
  const rings = [
    [w / 2 + over, run, y],
    [w / 2 + over - k, run - k, y + rise * flare],
    [Math.max(0.02, w / 2 + over - run), 0.02, y + rise],
  ]
  b.kind = kind
  for (let j = 0; j < 2; j++)
    for (const [ax, az] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const at = (r: number[], s: number, shade: number) =>
        b.vert(
          ax ? ax * r[0] : s * az * r[0],
          r[2],
          az ? az * r[1] : -s * ax * r[1],
          c,
          shade,
        )
      const [lo, hi] = [rings[j], rings[j + 1]]
      b.quad(
        at(lo, -1, 0.86 + j * 0.1),
        at(lo, 1, 0.86 + j * 0.1),
        at(hi, -1, 1 + j * 0.06),
        at(hi, 1, 1 + j * 0.06),
      )
    }
  b.kind = KIND.plain
  b.box(edge, 0, y - 0.13, 0, w + over * 2 + 0.1, 0.24, d + over * 2 + 0.1)
}

/** A person at work or on a stroll. They hardly move. */
export function folk(
  b: Bag,
  x: number,
  y: number,
  z: number,
  turn: number,
  far: boolean,
  o: {
    top?: string
    legs?: string
    hat?: string
    skin?: string
    size?: number
  },
) {
  const { top = '#2f7fd0', legs = '#33405c', hat, size = 1 } = o
  const skin =
    o.skin ??
    ['#f3d2b0', '#e2b48a', '#c48a62', '#8d5a3c'][
      (Math.abs(x * 7 + z * 3) | 0) % 4
    ]
  sub(
    b,
    x,
    y,
    z,
    turn,
    () => {
      b.box(top, 0, 1.05, 0, 0.52, 0.66, 0.32)
      b.box(skin, 0, 1.58, 0, 0.36, 0.36, 0.34)
      if (far) return
      for (const s of [-1, 1]) {
        b.box(legs, s * 0.14, 0.36, 0, 0.2, 0.74, 0.24)
        b.box(top, s * 0.34, 1.08, 0.08, 0.14, 0.56, 0.18, { x: -0.35 })
        b.box(skin, s * 0.34, 0.82, 0.2, 0.13, 0.14, 0.14)
        b.box('#22283c', s * 0.085, 1.62, 0.175, 0.06, 0.09, 0.02)
      }
      b.box('#b5493c', 0, 1.49, 0.175, 0.14, 0.04, 0.02)
      if (!hat) {
        b.box('#5a3a26', 0, 1.78, -0.03, 0.4, 0.14, 0.38)
        return
      }
      b.tube(hat, 0, 1.74, 0, 0.32, 0, 1.79, 0, 0.32, 8)
      b.tube(hat, 0, 1.78, 0, 0.21, 0, 1.98, 0, 0.17, 7)
    },
    size,
  )
}

/** Any point of the map, tied to the nearest stretch of road. */
export function spot(
  stage: Stage,
  x: number,
  z: number,
  yaw = 0,
  y?: number,
): Site {
  const { p } = stage.land.nearest(x, z)
  return { x, z, yaw, y: y ?? stage.land.height(x, z), s: p.s, p }
}

/** A street lamp with its light, turned to the road. */
export function lampPost(
  stage: Stage,
  s: number,
  lat: number,
  { color = '#2f4a45', high = 5.4, radius = 15, power = 1.1, y = 0.1 } = {},
) {
  const at = stage.onRoad(s, lat)
  const yaw = at.yaw + (lat < 0 ? -Math.PI / 2 : Math.PI / 2)
  const site = { ...at, yaw, y: at.y + y }
  stage.stand(site, (b, far) => streetLamp(b, far, color, high))
  stage.lamp(
    { x: at.x - Math.sin(yaw) * 1.3, y: at.y, z: at.z + Math.cos(yaw) * 1.3 },
    '#ffd08a',
    radius,
    power,
    high - 0.5,
  )
}

/** A foot of rough stone that hides where a slope meets a building. */
export function footing(
  b: Bag,
  w: number,
  d: number,
  deep = 2.6,
  x = 0,
  z = 0,
) {
  b.kind = KIND.rock
  b.box(STONE, x, 0.16 - deep / 2, z, w, deep + 0.32, d)
  b.kind = KIND.plain
}

/** A barrel, tub or pot. */
export function tub(
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  flowers = false,
  seed = 1,
) {
  b.kind = KIND.wood
  b.tube(color, x, y, z, r * 0.86, x, y + h, z, r, 8)
  b.kind = KIND.plain
  if (!flowers) return
  b.kind = KIND.leaf
  b.sway = 0.05
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1
    b.lump(
      '#3f8a3c',
      x + Math.cos(a) * r * 0.5,
      y + h + 0.12,
      z + Math.sin(a) * r * 0.5,
      r * 0.62,
      r * 0.6,
      r * 0.62,
      seed + i,
      0,
      ['#ff5d73', '#ffd23f', '#ff8fc2', '#b57bff'][(seed + i) & 3],
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** Flower boxes and hanging baskets are what make a street friendly. */
export function basket(b: Bag, x: number, y: number, z: number, seed: number) {
  b.tube('#3a4660', x, y, z, 0.02, x, y + 0.7, z, 0.02, 3, false)
  b.kind = KIND.leaf
  b.sway = 0.05
  b.lump(
    '#4f9a3c',
    x,
    y,
    z,
    0.42,
    0.34,
    0.42,
    seed,
    0,
    ['#ff5d73', '#ffd23f', '#ff8fc2', '#b57bff'][seed & 3],
  )
  b.sway = 0
  b.kind = KIND.plain
}
