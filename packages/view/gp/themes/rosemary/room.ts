// The living room on Christmas morning, twelve times as large as it is.
// `y` counts from the floor; everything faces +z.
import { type Bag, hash, ink, KIND } from '../../mesh'
import type { Model } from '../../clones'
import { PLANTS } from '../../foliage'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { TABLE_TOP } from '../../../../gp/courses/rosemary'
import { type Draw } from '../../stage'
import { face, halo, patch as patch_, prop, runner, sheet } from './draw'
import { R, ROOM, roomSpot } from './layout'
import { strokes, width } from './letters'
import { CHALK, CREAM, DARK_WOOD, GOLD, INK, RED, ROYAL, WOOD } from './palette'
import { drawing, portrait, telly } from './pictures'
import { toybox } from './playmat'

const { x0: X0, x1: X1, z0: Z0, z1: Z1, y: F } = ROOM
const H = ROOM.top - F
const { sin, cos, PI, max, min, hypot } = Math

const PINE = '#2f8f54'
const FELT = '#c8262f'
const BRASS = '#d9a441'
const WALL = '#f3dfb8'
const WAINSCOT = '#fbf4e4'
const OAK = ['#c98f55', '#c1864c', '#d19a60', '#b97f48', '#cd9359']
const PAPER = ['#e0263a', '#2f9f5b', '#2f6fe0', '#ffc531', '#8d5be0', '#ff7ac4']
const NAMES = ['JED', 'THERESA', 'EMERSON', 'ELIZA', 'EVERLYN']

/** Stands something on the floor of the living room. */
export function inRoom(
  stage: Stage,
  x: number,
  z: number,
  yaw: number,
  draw: Draw,
  scale = 1,
  y = 0,
) {
  prop(stage, roomSpot(stage.track, x, z), x, F + y, z, yaw, draw, scale)
}

/** Block letters that stand on local z, `size` metres for each of 5 rows. */
export function lettering(
  b: Bag,
  text: string,
  x: number,
  y: number,
  z: number,
  size: number,
  color: string,
  deep = 0.1,
) {
  const w = width(text) * size
  strokes(text, (col, row, run) =>
    b.box(
      color,
      x - w / 2 + (col + run / 2) * size,
      y + (4.5 - row) * size,
      z,
      run * size * 0.98,
      size * 1.02,
      deep,
    ),
  )
}

/** The same, `high` metres from top to bottom. */
export const words = (
  b: Bag,
  text: string,
  x: number,
  y: number,
  z: number,
  high: number,
  color: string,
  deep = 0.1,
) => lettering(b, text, x, y, z, high / 5, color, deep)

// ---- The box ----------------------------------------------------------------

/** Boards three metres wide. Their joints are staggered, their grain differs. */
function floor(stage: Stage) {
  const y = F - 0.12
  let k = 0
  for (let x = X0; x < X1; x += 3.1) {
    const w = min(3.1, X1 - x)
    let z = Z0 - hash(k * 3) * 14
    while (z < Z1) {
      const end = z + 16 + hash(k++ * 7) * 12
      const [a, c] = [max(z, Z0), min(end, Z1)]
      if (c > a) {
        const s = roomSpot(stage.track, x + w / 2, (a + c) / 2)
        for (const b of stage.plot.at(s)) {
          b.kind = KIND.wood
          const tone = OAK[Math.floor(hash(k * 5) * 5)]
          sheet(
            b,
            tone,
            [x + 0.05, y, a + 0.05],
            [w - 0.1, 0, 0],
            [0, 0, c - a - 0.1],
            [0, 1, 0],
            0.92 + hash(k) * 0.16,
          )
          b.kind = KIND.plain
          sheet(
            b,
            '#4a2f1c',
            [x, y - 0.06, a],
            [w, 0, 0],
            [0, 0, c - a],
            [0, 1, 0],
          )
        }
      }
      z = end
    }
  }
}

type Hole = readonly [u0: number, u1: number, v0: number, v1: number]
type Side = 'n' | 's' | 'w' | 'e'

/** Local metres along a wall, from its left as seen from inside. */
const wallAt = (side: Side, u: number): [number, number] =>
  side === 'n'
    ? [X0 + u, Z0]
    : side === 's'
      ? [X1 - u, Z1]
      : side === 'e'
        ? [X1, Z0 + u]
        : [X0, Z1 - u]
const wallYaw = { n: 0, s: PI, w: -PI / 2, e: PI / 2 }
const wallLong = { n: X1 - X0, s: X1 - X0, w: Z1 - Z0, e: Z1 - Z0 }

/** Draws on a wall. Local x runs to the right, z into the room. */
function onWall(stage: Stage, side: Side, u: number, draw: Draw) {
  const [x, z] = wallAt(side, u)
  inRoom(stage, x, z, wallYaw[side], draw)
}

const PIECE = 13

function wall(stage: Stage, side: Side, holes: readonly Hole[]) {
  const long = wallLong[side]
  const cuts = new Set([0, long])
  for (const [a, c] of holes) cuts.add(a).add(c)
  for (let u = PIECE; u < long; u += PIECE)
    if (![...cuts].some((c) => Math.abs(c - u) < 3)) cuts.add(u)
  const us = [...cuts].sort((a, c) => a - c)
  for (let i = 0; i + 1 < us.length; i++) {
    const [a, c] = [us[i], us[i + 1]]
    const mid = (a + c) / 2
    const open = holes.filter((h) => h[0] <= mid && h[1] >= mid)
    onWall(stage, side, mid, (b, far) => {
      const w = c - a
      let v = 0
      const fill = (to: number) => {
        // Panels below, then paper with broad stripes.
        const rail = 5.4
        if (v < rail && to > v) {
          b.kind = KIND.planks
          sheet(
            b,
            WAINSCOT,
            [-w / 2, v, 0],
            [w, 0, 0],
            [0, min(to, rail) - v, 0],
            [0, 0, 1],
          )
        }
        const low = max(v, rail)
        if (to > low) {
          b.kind = KIND.plaster
          const n = far ? 1 : max(1, Math.round(w / 2.2))
          for (let k = 0; k < n; k++)
            sheet(
              b,
              far ? WALL : k % 2 ? '#f6e5c4' : '#eed5a6',
              [-w / 2 + (w * k) / n, low, 0],
              [w / n, 0, 0],
              [0, to - low, 0],
              [0, 0, 1],
            )
        }
      }
      for (const h of [...open].sort((p, q) => p[2] - q[2])) {
        fill(h[2])
        v = h[3]
      }
      fill(H)
      b.kind = KIND.plain
      const solid = (y: number) => !open.some((h) => y > h[2] && y < h[3])
      if (solid(0.8)) {
        b.box(WAINSCOT, 0, 0.8, 0.14, w, 1.6, 0.34)
        b.box('#e6dcc6', 0, 1.66, 0.12, w, 0.18, 0.44)
      }
      if (solid(5.4)) b.box(WAINSCOT, 0, 5.4, 0.12, w, 0.34, 0.5)
      b.box(WAINSCOT, 0, H - 0.7, 0.3, w, 1.4, 0.8)
    })
  }
}

/** A window with a real sky behind it. */
function window_(stage: Stage, side: Side, [a, c, v0, v1]: Hole) {
  const w = c - a
  const h = v1 - v0
  onWall(stage, side, (a + c) / 2, (b, far) => {
    b.kind = KIND.gloss
    const white = '#fffdf6'
    // Reveals, frame and glazing bars.
    b.box(white, 0, v0 - 0.3, -0.5, w + 2.4, 0.7, 3.4)
    b.box(white, 0, v1 + 0.4, -0.7, w + 1.6, 0.9, 2.2)
    for (const s of [-1, 1])
      b.box(white, (s * (w + 0.7)) / 2, v0 + h / 2, -0.7, 0.8, h + 0.4, 2.2)
    for (const k of [-1, 0, 1])
      b.box(white, (k * w) / 3.6, v0 + h / 2, -1.3, k ? 0.28 : 0.7, h, 0.4)
    for (const k of [1, 2])
      b.box(white, 0, v0 + (h * k) / 3, -1.3, w, 0.28, 0.4)
    b.kind = KIND.fabric
    // Curtains hang in folds.
    b.tube(
      BRASS,
      -w / 2 - 4,
      v1 + 1.6,
      1.3,
      0.24,
      w / 2 + 4,
      v1 + 1.6,
      1.3,
      0.24,
      far ? 5 : 9,
    )
    for (const s of [-1, 1]) {
      const n = far ? 4 : 8
      for (let i = 0; i < n; i++) {
        const x = s * (w / 2 - 0.6 + (i / n) * 4.4)
        b.tube(
          i % 2 ? '#b3202e' : FELT,
          x,
          v1 + 1.5,
          1.3 + (i % 2) * 0.3,
          0.42,
          x + s * 0.2,
          0.5,
          1.2 + (i % 2) * 0.5,
          0.52,
          far ? 4 : 7,
        )
      }
      b.kind = KIND.plain
      b.box(GOLD, s * (w / 2 + 1.7), v0 + h * 0.3, 1.4, 5, 0.5, 1.7)
      b.kind = KIND.fabric
    }
    b.kind = KIND.plain
  })
}

/** What one sees outside: hills, a palm, the neighbour's lights. */
function outside(stage: Stage) {
  const hill = (x: number, z: number, r: number, h: number, c: string) =>
    inRoom(stage, x, z, 0, (b) => {
      b.kind = KIND.leaf
      b.lump(c, 0, 0, 0, r, h, r * 0.5, x, 2)
    })
  hill(8, Z0 - 70, 46, 15, '#c9a650')
  hill(44, Z0 - 84, 50, 21, '#bd9846')
  hill(26, Z0 - 40, 30, 11.5, '#7f9c48')
  hill(X1 + 80, -30, 30, 19, '#c9a650')
  hill(X1 + 60, 6, 26, 12, '#7f9c48')
  inRoom(stage, 30, Z0 - 30, 0, (b) => b.stamp(PLANTS.palm, { size: 2.2 }))
  inRoom(stage, X1 + 40, -20, 0, (b) => b.stamp(PLANTS.oak, { size: 2.4 }))
}

function ceiling(stage: Stage) {
  for (let x = X0; x < X1; x += 25)
    for (let z = Z0; z < Z1; z += 22) {
      const [w, d] = [min(25, X1 - x), min(22, Z1 - z)]
      inRoom(stage, x + w / 2, z + d / 2, 0, (b, far) => {
        b.kind = KIND.plaster
        sheet(
          b,
          '#fbf3e2',
          [-w / 2, H, -d / 2],
          [w, 0, 0],
          [0, 0, d],
          [0, -1, 0],
        )
        b.kind = KIND.wood
        b.box(DARK_WOOD, 0, H - 0.8, 0, w, 1.6, 1.8)
        if (!far) b.kind = KIND.plain
      })
    }
  // Stars and paper balls on threads.
  const hung: [number, number, number, number][] = [
    [2, -14, 15, 0],
    [-9, -40, 18, 1],
    [10, -66, 17, 2],
    [44, -68, 16, 0],
    [60, -50, 18, 1],
    [50, -14, 19, 2],
    [36, 14, 16, 0],
    [14, 22, 18, 1],
  ]
  for (const [x, z, y, k] of hung)
    inRoom(stage, x, z, hash(x) * 3, (b, far) => {
      b.tube('#e9e0cc', 0, y, 0, 0.05, 0, H, 0, 0.05, 3, false)
      if (k === 1) {
        b.kind = KIND.foil
        ball(
          b,
          (_r, s) => PAPER[s % 6],
          0,
          y - 1.6,
          0,
          1.7,
          undefined,
          far ? 8 : 18,
          far ? 5 : 10,
        )
        b.kind = KIND.plain
        return
      }
      star(b, 0, y - 2, 0, 2.2, k ? '#ffffff' : GOLD, 0.3)
    })
  // A model aeroplane that Jed swears will fly.
  inRoom(stage, -3, -52, 0.7, (b, far) => {
    for (const s of [-1, 1])
      b.tube('#e9e0cc', s * 4, 20.4, 0, 0.05, 0, H, 0, 0.05, 3, false)
    b.kind = KIND.gloss
    b.tube(RED, 0, 19, -5.4, 0.5, 0, 19, 3.4, 1.2, far ? 6 : 14)
    ball(b, RED, 0, 19, 3.4, 1.2, 1.2, far ? 6 : 14, 8)
    b.box(GOLD, 0, 20.4, 1, 17, 0.28, 3)
    b.box(GOLD, 0, 18.2, 1, 15, 0.28, 3)
    for (const s of [-1, 1])
      b.tube(CREAM, s * 6, 18.3, 1, 0.12, s * 6, 20.3, 1, 0.12, 5)
    b.box(GOLD, 0, 19.2, -5, 6, 0.24, 1.8)
    b.box(RED, 0, 20.4, -5.2, 0.24, 2.6, 1.7)
    b.box(WOOD, 0, 19, 4.8, 0.5, 5, 0.24, { z: 0.6 })
    b.kind = KIND.plain
  })
}

export function star(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string,
  deep: number,
) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = PI / 2 + (i * PI) / 5
    const q = i % 2 ? r * 0.42 : r
    return [x + cos(a) * q, y + sin(a) * q] as const
  })
  plate(b, color, pts, z - deep, z + deep)
}

// ---- The tree -----------------------------------------------------------------

export const TREE = { x: 28, z: -32, tall: 25 }

/** A twig of the tree, five metres long, along +x, every needle in place. */
const TWIG: Model = {
  key: 'twig of a christmas tree',
  size: 5,
  hues: ['#1f6f45', '#7fcf7c', '#6e4a30', '#ffffff'],
  reach: [26, 60, Infinity],
  draw(b, level) {
    b.kind = KIND.foliage
    const spine = (u: number): [number, number, number] => [
      u * 5,
      0.5 * sin(u * 2.4) - 0.9 * u * u,
      0,
    ]
    const needles = (
      at: (u: number) => [number, number, number],
      long: number,
      n: number,
      len: number,
      seed: number,
    ) => {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n
        const [x, y, z] = at(u)
        const [x1, y1, z1] = at(min(1, u + 0.08))
        const [dx, dy, dz] = [x1 - x, y1 - y, z1 - z]
        const d = hypot(dx, dy, dz) || 1
        for (const s of [-1, 0, 1]) {
          const q = len * (0.8 + 0.4 * hash(i * 3 + s + seed)) * (1 - 0.35 * u)
          // Out to the side, forward and a little up.
          const ox = (dx / d) * 0.62 - (dz / d) * s * 0.8
          const oz = (dz / d) * 0.62 + (dx / d) * s * 0.8
          const up = s ? 0.16 : 0.75
          const w = long * (level ? 0.05 : 0.026)
          b.sway = 0.02 + 0.03 * u
          b.slot = 1.05 + 0.2 * hash(i + seed)
          const foot = [
            b.put(
              x - (dx / d) * w,
              y,
              z - (dz / d) * w,
              0,
              1,
              0,
              0,
              white,
              0.6,
            ),
            b.put(
              x + (dx / d) * w,
              y,
              z + (dz / d) * w,
              0,
              1,
              0,
              0,
              white,
              0.6,
            ),
          ]
          b.slot = 1.55 + 0.4 * u
          const tip = b.put(
            x + ox * q,
            y + (dy / d) * 0.3 * q + up * q * 0.6,
            z + oz * q,
            0,
            1,
            0,
            0,
            white,
            1.06,
          )
          b.both(foot[0], foot[1], tip)
        }
      }
    }
    if (level > 1) {
      b.slot = 1.4
      const mat = (z: number, reach: number) => {
        const v = [
          [0, 0, 0],
          [reach * 0.6, 0.2, z],
          [reach * 0.6, 0.3, -z],
          [reach, -0.35, 0],
        ].map(([x, y, w], i) => b.put(x, y, w, 0, 1, 0, 0, white, i ? 1 : 0.6))
        b.both(v[0], v[1], v[2])
        b.both(v[1], v[3], v[2])
      }
      mat(1.5, 5)
    } else {
      const n = level ? 13 : 24
      needles(spine, 5, n, level ? 1.1 : 0.9, 1)
      for (const [u, s] of [
        [0.18, 1],
        [0.32, -1],
        [0.46, 1],
        [0.6, -1],
        [0.74, 1],
      ]) {
        const [x, y] = spine(u)
        const long = 2.6 * (1.15 - u)
        needles(
          (v) => [x + v * long * 0.75, y - 0.3 * v * v, s * v * long * 0.72],
          long,
          level ? 6 : 11,
          level ? 0.95 : 0.78,
          u * 50,
        )
      }
      b.slot = 3
      b.sway = 0
      b.kind = KIND.bark
      if (!level)
        pipe(
          b,
          white,
          [0, 0.35, 0.7, 1].map(spine),
          (u) => 0.13 * (1 - u * 0.7),
          5,
        )
    }
    b.slot = 0
    b.sway = 0
    b.kind = KIND.plain
  },
}
const white = ink('#ffffff')

/** Metres that the boughs reach at a share of the height. */
const wide = (u: number) => 11.4 * (1 - u) ** 0.82 + 0.5

/** Places at the tips of boughs, from the lowest to the top. */
export function tips(
  n: number,
  out = 1,
  from = 0,
): [number, number, number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const u = from + (1 - from) * ((i + 0.5) / n) ** 1.25 * 0.92
    const a = i * 2.39996 + 0.5
    const r = wide(u) * out
    return [cos(a) * r, 3.4 + u * (TREE.tall - 3.6) - 0.9, sin(a) * r, a]
  })
}

function tree(stage: Stage) {
  inRoom(stage, TREE.x, TREE.z, 0, (b, far) => {
    b.kind = KIND.bark
    b.tube(
      '#6b4a30',
      0,
      0,
      0,
      1.1,
      0,
      TREE.tall * 0.9,
      0,
      0.2,
      far ? 6 : 14,
      false,
    )
    // The dark inside, so that no light shows through.
    b.kind = KIND.leaf
    for (let i = 0; i < 6; i++) {
      const u = i / 6
      b.cone(
        '#174c34',
        0,
        2.6 + u * (TREE.tall - 4),
        0,
        wide(u) * 0.72,
        5.6 - u * 1.6,
        far ? 8 : 16,
        i,
        0.55,
      )
    }
    b.kind = KIND.plain
    const tiers = 13
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers
      const r = wide(u)
      const n = max(6, Math.round(r * 1.75))
      for (let k = 0; k < n; k++) {
        const a = i * 0.77 + ((k + 0.3 * hash(k + i * 9)) / n) * PI * 2
        const size = max(0.35, (r * (0.92 + 0.16 * hash(k * 3 + i))) / 7.4)
        const from = max(0, r - size * 5)
        b.stamp(TWIG, {
          x: cos(a) * from,
          y: 3 + u * (TREE.tall - 3.4),
          z: sin(a) * from,
          turn: -a,
          lean: 0.12 - 0.22 * (1 - u),
          size,
          phase: hash(k * 7 + i),
        })
      }
    }
    // The star, and it shines.
    b.glow = 0.9
    star(b, 0, TREE.tall + 1.3, 0, 2.6, '#ffd23c', 0.34)
    b.glow = 0
    b.kind = KIND.carpet
    lathe(
      b,
      (j) => (j < 2 ? '#fff8ec' : FELT),
      0,
      0.02,
      0,
      [
        [9.6, 0],
        [9.4, 0.5],
        [8.6, 0.55],
        [2, 1.5],
        [1, 2],
      ],
      far ? 12 : 30,
    )
    b.kind = KIND.plain
    if (!far) cat(b)
  })
  inRoom(stage, TREE.x, TREE.z, 0, (b, far) => {
    // Lamps on a wire, round and round.
    const n = far ? 44 : 110
    for (let i = 0; i < n; i++) {
      const u = i / n
      const a = u ** 0.8 * 44
      const r = wide(u * 0.94) * 0.97
      const y = 3 + u * 0.94 * (TREE.tall - 3.4) - 0.6
      const c = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4'][i % 5]
      b.kind = KIND.bulb
      b.phase = hash(i) * 0.49
      b.glow = 0.9
      ball(b, c, cos(a) * r, y, sin(a) * r, 0.3, 0.42, 7, 5)
      b.glow = 0
      b.kind = KIND.plain
      if (!far)
        b.tube(
          PINE,
          cos(a) * r,
          y + 0.3,
          sin(a) * r,
          0.16,
          cos(a) * r,
          y + 0.7,
          sin(a) * r,
          0.13,
          6,
        )
    }
    b.phase = 0
    const tone = [RED, GOLD, '#fff6e6', ROYAL, '#2fae5e', '#ff7fb0']
    tips(far ? 24 : 46, 1.02).forEach(([x, y, z, a], i) => {
      const r = 0.95 - 0.35 * (i / 46)
      const c = tone[i % 6]
      b.kind = i % 3 ? KIND.gloss : KIND.foil
      if (i % 7 === 3) {
        // A gingerbread man instead.
        b.kind = KIND.plain
        const from = b.pos.length
        gingerbread(b, 1.5)
        b.rework(from, (v) => {
          const [px, pz] = [v.x, v.z]
          v.set(
            x + px * -sin(a) + pz * cos(a),
            y - 2.6 + v.y,
            z + px * cos(a) + pz * sin(a),
          )
        })
        return
      }
      const two = tone[(i + 2) % 6]
      ball(
        b,
        i % 4 ? c : (ring) => (ring === 3 || ring === 5 ? two : c),
        x,
        y - r - 0.5,
        z,
        r,
        undefined,
        far ? 8 : 20,
        far ? 5 : 9,
      )
      if (far) return
      b.kind = KIND.steel
      b.tube(BRASS, x, y - 0.55, z, 0.26, x, y - 0.2, z, 0.24, 8)
      b.kind = KIND.plain
    })
    b.kind = KIND.plain
  })
}

function gingerbread(b: Bag, k: number) {
  const c = '#b8713a'
  b.kind = KIND.dirt
  const slab = (x: number, y: number, r: number) =>
    b.tube(c, x, y, -0.14 * k, r * k, x, y, 0.14 * k, r * k, 14)
  slab(0, 1.9 * k, 0.42)
  slab(0, 1.05 * k, 0.5)
  for (const s of [-1, 1]) {
    slab(s * 0.62 * k, 1.28 * k, 0.24)
    slab(s * 0.42 * k, 1.2 * k, 0.24)
    slab(s * 0.32 * k, 0.5 * k, 0.27)
    slab(s * 0.36 * k, 0.24 * k, 0.27)
  }
  b.kind = KIND.plain
  for (const s of [-1, 1])
    ball(b, INK, s * 0.15 * k, 1.98 * k, 0.15 * k, 0.05 * k, undefined, 6, 4)
  for (const y of [0.85, 1.1, 1.35])
    ball(b, RED, 0, y * k, 0.15 * k, 0.07 * k, undefined, 6, 4)
}

/** Up the tree again. */
function cat(b: Bag) {
  const from = b.pos.length
  const c = '#e08a3a'
  b.kind = KIND.carpet
  ball(b, (_r, s) => (s % 4 === 1 ? '#c26f28' : c), 0, 0, 0, 1.9, 1.7, 20, 12)
  for (const s of [-1, 1]) {
    b.cone(c, s * 1.05, 1.1, 0.1, 0.72, 1.4, 6, 0.4)
    ball(b, '#fff3dc', s * 0.5, -0.7, 1.5, 0.62, 0.5, 10, 7)
    b.tube(c, s * 1.6, -1.9, 0.9, 0.62, s * 1.8, -2.2, 2.5, 0.6, 10)
  }
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    b.glow = 0.3
    ball(b, '#b9e04a', s * 0.72, 0.28, 1.56, 0.44, 0.5, 12, 8)
    b.glow = 0
    ball(b, INK, s * 0.72, 0.28, 1.86, 0.16, 0.4, 8, 6)
  }
  ball(b, '#ff8f9c', 0, -0.36, 1.98, 0.2, 0.15, 8, 5)
  b.kind = KIND.plain
  for (const s of [-1, 1])
    for (const k of [-1, 0, 1])
      b.tube(
        '#fffaf0',
        s * 0.6,
        -0.55,
        1.9,
        0.03,
        s * 2.7,
        -0.5 + k * 0.4,
        2,
        0.01,
        3,
        false,
      )
  // Looks at whoever comes along the start.
  b.rework(from, (v) => {
    const a = -2.3
    v.set(
      v.x * cos(a) + v.z * sin(a) - 6.6,
      v.y + 14.6,
      -v.x * sin(a) + v.z * cos(a) + 3.6,
    )
  })
}

// ---- Presents -----------------------------------------------------------------

/** A box in printed paper with a satin ribbon and a proper bow. */
export function gift(
  b: Bag,
  far: boolean,
  w: number,
  h: number,
  d: number,
  seed: number,
) {
  const c = PAPER[seed % 6]
  const two = seed % 6 === 3 ? RED : seed % 6 === 0 ? GOLD : CHALK
  const kind = seed % 3
  const tint = ink(two)
  b.kind = seed % 4 === 1 ? KIND.foil : KIND.cardboard
  b.box(c, 0, h / 2, 0, w, h, d)
  b.kind = KIND.plain
  // Print: dots, stripes or stars, on the sides that people see.
  if (!far)
    for (const side of [0, 1, 2, 3]) {
      const long = side % 2 ? d : w
      const out = (side % 2 ? w : d) / 2 + 0.02
      const from = b.pos.length
      const nx = max(2, Math.round(long / 1.5))
      const ny = max(2, Math.round(h / 1.5))
      if (kind === 1)
        for (let i = 0; i < nx; i++) {
          const x = ((i + 0.5) / nx - 0.5) * long
          face(
            b,
            two,
            [x - 0.2, 0, out],
            [x + 0.2, 0, out],
            [x - 0.2, h, out],
            [x + 0.2, h, out],
          )
        }
      else
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const x = ((i + 0.5 + (j % 2) * 0.4) / nx - 0.5) * long
            const y = ((j + 0.5) / ny) * h
            if (Math.abs(x) > long / 2 - 0.3) continue
            const r = kind ? 0.34 : 0.26
            const n = kind ? 10 : 8
            const hub = b.vert(x, y, out, tint)
            const rim = Array.from({ length: n }, (_, k) => {
              const a = (k / n) * PI * 2 + PI / 2
              const q = kind && k % 2 ? r * 0.42 : r
              return b.vert(x + cos(a) * q, y + sin(a) * q, out, tint)
            })
            rim.forEach((v, k) => b.tri(hub, v, rim[(k + 1) % n]))
          }
      const a = (side * PI) / 2
      b.rework(from, (v) =>
        v.set(v.x * cos(a) + v.z * sin(a), v.y, -v.x * sin(a) + v.z * cos(a)),
      )
    }
  b.kind = KIND.fabric
  const band = max(0.5, w * 0.13)
  const satin = seed % 2 ? '#fff3c8' : GOLD
  b.box(satin, 0, h / 2, 0, w + 0.14, h + 0.12, band)
  b.box(satin, 0, h / 2, 0, band, h + 0.12, d + 0.14)
  // Loops of the bow, and two tails.
  const r = w * 0.2
  const loops = far ? 4 : 6
  for (let i = 0; i < loops; i++) {
    const a = (i / loops) * PI * 2 + 0.4
    const path = Array.from({ length: far ? 5 : 9 }, (_, k) => {
      const t = (k / (far ? 4 : 8)) * PI
      const out = sin(t) * r * 1.5
      return [
        cos(a) * out,
        h + 0.1 + (1 - cos(t)) * r * 0.42 + sin(t) * r * 0.2,
        sin(a) * out,
      ] as const
    })
    pipe(b, satin, path, r * 0.17, far ? 3 : 5)
  }
  ball(b, satin, 0, h + r * 0.3, 0, r * 0.32, undefined, far ? 6 : 10, 6)
  b.kind = KIND.plain
}

function gifts(stage: Stage) {
  // x, z, width, height, depth, turn
  const heap: [number, number, number, number, number, number][] = [
    [16.4, -25, 6, 5, 6, 0.2],
    [17.2, -34, 5, 7.4, 5, 0.5],
    [20, -43, 7, 4.4, 5.4, -0.3],
    [28.6, -46.4, 6, 6, 6, 0.1],
    [37, -43, 5.4, 8, 5.4, 0.7],
    [41, -34, 6.4, 5, 6, 0],
    [39.6, -24.4, 5, 6.4, 5, 0.4],
    [31.5, -19.6, 8, 4, 5.4, -0.2],
    [22.4, -19.4, 5, 5.4, 5, 0.6],
    [21, -26, 4, 9, 4, 0.1],
    [35, -27, 4.4, 3.4, 4.4, 0.9],
  ]
  heap.forEach(([x, z, w, h, d, turn], i) => {
    inRoom(stage, x, z, turn, (b, far) => gift(b, far, w, h, d, i))
    if (i % 3 === 0)
      inRoom(
        stage,
        x,
        z,
        turn + 0.3,
        (b, far) => gift(b, far, w * 0.6, w * 0.4, d * 0.6, i + 2),
        1,
        h,
      )
  })
  // More stand about where children left them.
  const more: [number, number, number, number, number, number][] = [
    [-15.6, -60, 5.4, 6, 5, 4],
    [-14.6, -53, 4, 4, 4, 1],
    [70.6, -68, 6, 7, 6, 2],
    [66, -74, 5, 4, 5, 5],
    [17, 8, 5, 6.4, 5, 3],
    [38, 30, 6, 5, 6, 0],
  ]
  for (const [x, z, w, h, d, k] of more)
    inRoom(stage, x, z, x * 0.7, (b, far) => gift(b, far, w, h, d, k))
}

/** Rolls of paper, torn sheets and curls of ribbon. */
function wrapping(stage: Stage) {
  const roll = (
    x: number,
    z: number,
    turn: number,
    long: number,
    c: string,
    d: string,
  ) =>
    inRoom(stage, x, z, turn, (b, far) => {
      const n = far ? 8 : 20
      b.kind = KIND.cardboard
      for (let i = 0; i < 12; i++)
        b.tube(
          i % 2 ? c : d,
          -long / 2 + (long * i) / 12,
          1.1,
          0,
          1.1,
          -long / 2 + (long * (i + 1)) / 12,
          1.1,
          0,
          1.1,
          n,
          i === 0 || i === 11,
        )
      for (const s of [-1, 1])
        b.tube(
          '#7a5a3a',
          (s * long) / 2,
          1.1,
          0,
          0.6,
          s * (long / 2 + 0.04),
          1.1,
          0,
          0.6,
          n,
        )
      // Its loose end lies on the floor in a curl.
      const from = b.pos.length
      for (let i = 0; i < 12; i++) {
        const [z0, z1] = [1 + i * 0.7, 1 + (i + 1) * 0.7]
        const up = (q: number) =>
          0.06 + max(0, sin((q - 1) * 0.9)) * 0.5 * (q / 9)
        sheet(
          b,
          i % 2 ? c : d,
          [-long / 2, up(z0), z0],
          [long, 0, 0],
          [0, up(z1) - up(z0), 0.7],
          [0, 1, 0],
        )
      }
      void from
      b.kind = KIND.plain
    })
  roll(-16.4, 14, 1.4, 9, RED, '#fff3dc')
  roll(34, 7, 0.4, 10, '#2f9f5b', GOLD)
  roll(12, -78, -0.2, 9, ROYAL, '#ffffff')
  const crumple = (x: number, z: number, r: number, c: string) =>
    inRoom(stage, x, z, x, (b, far) => {
      b.kind = KIND.foil
      b.lump(c, 0, r * 0.7, 0, r, r * 0.8, r, x, far ? 1 : 2)
      b.kind = KIND.plain
    })
  crumple(-14.4, 6, 1.7, GOLD)
  crumple(14.6, -8, 1.5, RED)
  crumple(15.4, -4.4, 1.1, ROYAL)
  crumple(70, -44, 1.6, '#2f9f5b')
  crumple(38, -14, 1.5, '#ff7ac4')
  crumple(-15.4, -68, 1.8, RED)
  crumple(58, -76, 1.4, GOLD)
}

// ---- Furniture ------------------------------------------------------------------

function couch(b: Bag, far: boolean, w: number, c: string, light: string) {
  const legs = w / 2 - 1.2
  for (const x of [-legs, legs])
    for (const z of [-4.4, 4.2])
      b.tube(DARK_WOOD, x, 0, z, 0.4, x, 1.4, z, 0.6, far ? 5 : 10)
  b.kind = KIND.fabric
  b.box(c, 0, 2.6, 0, w, 2.6, 11)
  b.bevel = 0.8
  b.box(c, 0, 7.6, -4.3, w, 8.6, 2.4)
  for (const s of [-1, 1]) {
    b.box(c, s * (w / 2 - 1.3), 4.6, 0.2, 2.6, 6, 11.4)
    b.tube(
      light,
      s * (w / 2 - 1.3),
      7.6,
      -5,
      1.6,
      s * (w / 2 - 1.3),
      7.6,
      6,
      1.6,
      far ? 8 : 20,
    )
  }
  const n = max(1, Math.round((w - 5) / 8.6))
  const each = (w - 5.4) / n
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 2.7 + each * (i + 0.5)
    b.box(light, x, 4.8, 1, each - 0.2, 2.2, 9.2)
    b.box(light, x, 8.8, -2.5, each - 0.3, 6.6, 1.9, { x: -0.16 })
  }
  b.bevel = undefined
  b.kind = KIND.plain
}

function cushion(
  b: Bag,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  tilt: number,
) {
  b.kind = KIND.carpet
  b.bevel = 0.7
  b.box(c, x, y, z, w, w, 1.7, { x: -0.3, z: tilt })
  b.bevel = undefined
  b.kind = KIND.plain
}

/** A bear who has seen every race. */
export function teddy(b: Bag, far: boolean) {
  const [c, l] = ['#c08044', '#e8ba82']
  const [n, m] = far ? [8, 5] : [22, 14]
  b.kind = KIND.carpet
  ball(b, c, 0, 2.2, 0, 2.1, 2.3, n, m)
  ball(b, l, 0, 2, 0.8, 1.5, 1.7, n, m)
  ball(b, c, 0, 5.5, 0.1, 1.8, 1.6, n, m)
  for (const s of [-1, 1]) {
    ball(b, c, s * 1.4, 6.8, 0, 0.7, undefined, far ? 5 : 12, far ? 3 : 7)
    b.tube(c, s * 1.5, 3.4, 0.3, 0.75, s * 2.6, 1.9, 1.6, 0.7, far ? 5 : 12)
    b.tube(c, s * 1, 0.8, 0.6, 0.95, s * 1.6, 0.8, 3, 0.9, far ? 5 : 12)
    b.tube(l, s * 1.6, 0.8, 3, 0.7, s * 1.62, 0.8, 3.1, 0.6, 9)
    ball(b, l, s * 1.4, 6.8, 0.42, 0.42, undefined, 9, 5)
  }
  ball(b, l, 0, 5.1, 1.5, 0.8, 0.62, far ? 6 : 14, far ? 3 : 8)
  b.kind = KIND.gloss
  for (const s of [-1, 1]) ball(b, INK, s * 0.62, 5.8, 1.62, 0.2, 0.26, 9, 6)
  ball(b, INK, 0, 5.45, 2.2, 0.28, 0.2, 9, 6)
  b.kind = KIND.fabric
  for (const s of [-1, 1])
    b.box(RED, s * 0.8, 3.95, 1.65, 1.2, 0.9, 0.4, { z: s * 0.3 })
  b.box('#b82a22', 0, 3.95, 1.8, 0.5, 0.5, 0.5)
  b.kind = KIND.plain
}

/** Jed. He built toys until five, and the last step is upside down. */
function jed(b: Bag, far: boolean) {
  const n = far ? 8 : 18
  couch(b, far, 17, '#3f8f86', '#4ba69c')
  b.kind = KIND.fabric
  // Pyjamas with stripes.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const c = i % 2 ? '#f4efe6' : '#c8262f'
      const z = 0 + i * 1.05
      b.tube(c, s * 2.1, 7, z, 1.55, s * 2.1, 7, z + 1.05, 1.5, n, i === 6)
      if (i < 5)
        b.tube(
          c,
          s * 2.1,
          6.6 - i * 0.98,
          7.2,
          1.42,
          s * 2.1,
          5.62 - i * 0.98,
          7.3,
          1.36,
          n,
        )
    }
    // Rabbits on his feet.
    b.kind = KIND.carpet
    ball(b, '#ff9ec4', s * 2.2, 1.1, 8.9, 1.5, 1.1, n, 10)
    ball(b, '#ffb8d4', s * 2.2, 1, 10.4, 1.2, 0.95, n, 10)
    for (const e of [-1, 1])
      b.tube(
        '#ff9ec4',
        s * 2.2 + e * 0.5,
        1.7,
        9.8,
        0.34,
        s * 2.2 + e * 0.9,
        3.4,
        8.8,
        0.24,
        8,
      )
    b.kind = KIND.gloss
    for (const e of [-1, 1])
      ball(b, INK, s * 2.2 + e * 0.42, 1.5, 11.2, 0.16, undefined, 6, 5)
    b.kind = KIND.fabric
  }
  for (let i = 0; i < 6; i++)
    b.tube(
      i % 2 ? '#f4efe6' : '#c8262f',
      0,
      6 + i * 1.1,
      -1.6 - i * 0.12,
      3.2 - i * 0.12,
      0,
      7.1 + i * 1.1,
      -1.72 - i * 0.12,
      3.1 - i * 0.12,
      n,
    )
  // Arms hold up the instructions, and those hide the snoring.
  for (const s of [-1, 1]) {
    b.tube('#c8262f', s * 3, 11.6, -2, 1.1, s * 4.6, 9.4, 1.6, 1, n)
    b.tube('#c8262f', s * 4.6, 9.4, 1.6, 1, s * 4, 11.6, 4, 0.85, n)
    b.kind = KIND.plain
    ball(b, '#e8b893', s * 3.9, 12, 4.4, 0.95, 0.9, 10, 7)
    b.kind = KIND.fabric
  }
  b.kind = KIND.plain
  ball(b, '#e8b893', 0, 15.6, -2, 2.1, 2.5, n, 12)
  ball(b, '#6a4328', 0, 16.6, -2.4, 2.2, 1.9, n, 12)
  // A nightcap, because of the season.
  b.kind = KIND.carpet
  b.tube('#f4efe6', 0, 16.9, -2.1, 2.3, 0, 17.6, -2.2, 2.3, n)
  b.cone(FELT, 0, 17.5, -2.2, 2.1, 3.6, n)
  ball(b, '#ffffff', 0, 21, -2.2, 0.7, undefined, 10, 7)
  b.kind = KIND.plain
  b.box('#fffdf5', 0, 13, 4.6, 8, 6.4, 0.16, { x: -0.1 })
  lettering(b, 'STEP 1', 0, 14, 4.62, 0.24, '#2f68dc', 0.14)
  lettering(b, 'OF 312', 0, 12.4, 4.78, 0.2, RED, 0.14)
}

function lamp(b: Bag, far: boolean, shade = '#ffd28a') {
  const n = far ? 8 : 24
  b.kind = KIND.steel
  lathe(
    b,
    BRASS,
    0,
    0,
    0,
    [
      [2.4, 0],
      [2.4, 0.3],
      [0.6, 0.9],
      [0.26, 1.4],
      [0.22, 17],
    ],
    n,
  )
  b.kind = KIND.fabric
  b.glow = 0.55
  lathe(
    b,
    shade,
    0,
    15,
    0,
    [
      [4, 0],
      [2.5, 5.4],
    ],
    n,
  )
  lathe(
    b,
    '#fff3cf',
    0,
    15,
    0,
    [
      [2.4, 5.4],
      [3.9, 0],
    ],
    n,
  )
  b.glow = 1
  ball(b, '#fff3cf', 0, 17, 0, 0.9, undefined, 8, 6)
  b.glow = 0
  b.kind = KIND.plain
}

const SPINES = [
  '#c9402f',
  '#2f7fd0',
  '#e8a92a',
  '#2f8f5e',
  '#7d5bc0',
  '#e9ddc4',
  '#e8674a',
  '#2b3a63',
]

/** Shelves up to the ceiling. */
function shelves(b: Bag, far: boolean) {
  const w = 27
  b.kind = KIND.wood
  for (const x of [-w / 2, 0, w / 2]) b.box('#8a5a34', x, 11.5, 1.8, 0.7, 23, 4)
  b.box('#6d4426', 0, 11.5, 0, w, 23, 0.4)
  const rows = 5
  for (let r = 0; r <= rows; r++)
    b.box('#9a6438', 0, 0.4 + r * 4.5, 1.9, w + 0.8, 0.6, 4.2)
  for (let r = 0; r < rows; r++) {
    let x = -w / 2 + 0.6
    const y = 0.7 + r * 4.5
    for (let k = 0; x < w / 2 - 1.2; k++) {
      const seed = r * 31 + k * 7
      if (Math.abs(x) < 0.9) {
        x = 0.9
        continue
      }
      if (hash(seed * 11) > 0.86 && w / 2 - x > 4.4) {
        // A treasure between the books.
        ornament(b, far, x + 1.8, y, 2.4, seed)
        x += 3.8
        continue
      }
      const t = far ? 1.6 : 0.6 + hash(seed) * 0.8
      const h = 2.8 + hash(seed * 3) * 1
      b.kind = KIND.fabric
      const c = SPINES[Math.floor(hash(seed * 5) * 8)]
      b.box(c, x + t / 2, y + h / 2, 2, t - 0.06, h, 2.8)
      b.kind = KIND.plain
      if (!far)
        b.box(
          k % 2 ? GOLD : CREAM,
          x + t / 2,
          y + h * 0.74,
          3.41,
          t * 0.7,
          0.22,
          0.04,
        )
      x += t
    }
  }
}

function ornament(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  seed: number,
) {
  const n = far ? 8 : 20
  if (seed % 2 < 1) {
    // A globe.
    b.kind = KIND.steel
    lathe(
      b,
      BRASS,
      x,
      y,
      z,
      [
        [1, 0],
        [0.3, 0.4],
        [0.16, 0.9],
      ],
      n,
    )
    b.kind = KIND.gloss
    ball(
      b,
      (r, s) => ((r * 3 + s * 2) % 7 < 3 ? '#5db85a' : '#3a9be8'),
      x,
      y + 2,
      z,
      1.25,
      undefined,
      24,
      12,
    )
  } else {
    // Snow, as shaken in a ball. The only snow in Murrieta.
    b.kind = KIND.wood
    b.tube(DARK_WOOD, x, y, z, 1.2, x, y + 0.6, z, 1.05, n)
    b.kind = KIND.gloss
    ball(b, '#d6ecf7', x, y + 1.8, z, 1.35, undefined, n, 10)
    b.kind = KIND.plain
  }
}

function television(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#8f5a33', 0, 2.9, 2.4, 30, 4.2, 4.8)
  for (const x of [-10, 0, 10]) b.box('#a56c3e', x, 2.9, 4.86, 9.2, 3.4, 0.2)
  for (const x of [-13.6, 13.6])
    b.tube(DARK_WOOD, x, 0, 3, 0.5, x, 1, 3, 0.6, 8)
  b.kind = KIND.steel
  if (!far) for (const x of [-10, 0, 10]) b.box(BRASS, x, 4, 5.1, 2, 0.24, 0.3)
  b.kind = KIND.gloss
  b.box('#14161c', 0, 5.4, 2.2, 9, 0.6, 3)
  b.box('#14161c', 0, 13, 2, 25, 13.4, 1)
  // A game box, two pads, and nobody plays.
  b.box('#f4f4f6', 11, 5.8, 3, 4.4, 1.4, 3.4)
  b.kind = KIND.plain
}

const socks = (b: Bag, far: boolean) => {
  NAMES.forEach((name, i) => {
    const x = -9.2 + i * 4.6
    const from = b.pos.length
    const c = [RED, '#2f9f5b', ROYAL, '#ff7fb0', '#8d6be0'][i]
    b.kind = KIND.carpet
    plate(
      b,
      c,
      [
        [-1, 0],
        [-1, -4],
        [-0.8, -5],
        [0.2, -5.6],
        [1.7, -5.7],
        [2.2, -5.1],
        [2, -4.4],
        [1, -3.8],
        [1, 0],
      ],
      -0.5,
      0.5,
    )
    b.box('#ffffff', 0, 0.1, 0, 2.5, 1.5, 1.5)
    b.box('#ffffff', 1.9, -5, 0, 0.8, 1.1, 1.14)
    b.kind = KIND.plain
    if (!far)
      lettering(b, name, 0, -0.3, 0.8, 0.44 / name.length + 0.012 * 5, c, 0.12)
    // What sticks out of the top.
    if (i % 2) b.tube(CHALK, 0.5, 0.6, 0, 0.22, 0.8, 2, 0, 0.22, 7)
    else ball(b, GOLD, 0.2, 1.1, 0, 0.6, undefined, 9, 6)
    b.rework(from, (v) => {
      v.x += x
    })
  })
}

/** Out of here come the karts, as somebody else did last night. */
function fireplace(b: Bag, far: boolean) {
  const [half, high] = [10.6, 13]
  b.kind = KIND.brick
  const c = '#b5553a'
  for (const s of [-1, 1]) {
    b.box(c, s * (half + 2.4), high / 2, 1.6, 4.8, high, 3.2)
    // The sides of the opening go right through the wall.
    b.box('#5b4038', s * (half + 0.3), high / 2, -2, 0.8, high, 8)
  }
  b.box(c, 0, high + 1.5, 1.6, half * 2 + 9.6, 3, 3.2)
  b.box('#a84c33', 0, high + 9.5, 0.6, half * 2, 13, 1.6)
  if (!far) {
    b.kind = KIND.rock
    // An arch of pale stones, and the one in the middle.
    for (let i = -6; i <= 6; i++)
      b.box(
        i ? '#e3d3b4' : '#f4e7cb',
        i * 1.66,
        high + 0.6,
        3.3,
        1.56,
        i ? 1.7 : 2.3,
        0.5,
      )
  }
  b.kind = KIND.wood
  b.box('#8a5a34', 0, high + 3.6, 2.6, half * 2 + 13, 1.1, 5.6)
  b.box('#75492a', 0, high + 2.8, 2.4, half * 2 + 11.4, 0.6, 4.6)
  b.kind = KIND.plain
  const from = b.pos.length
  socks(b, far)
  b.rework(from, (v) => {
    v.y += high + 2.4
    v.z += 5
    v.x *= 1.12
  })
  // A garland with lamps along the shelf.
  const top = high + 4.4
  const bows = [-half - 5, -half * 0.5, half * 0.5, half + 5]
  for (let i = 0; i < 3; i++) {
    const path = hang(
      [bows[i], top, 5.2],
      [bows[i + 1], top, 5.2],
      1.4,
      far ? 6 : 14,
    )
    b.kind = KIND.foliage
    path.forEach(([x, y, z], k) => {
      if (far) return
      for (let q = 0; q < 4; q++)
        b.stamp(TWIG, {
          x,
          y,
          z,
          size: 0.36,
          turn: q * 1.6 + k,
          lean: hash(k + q) - 0.5,
        })
    })
    b.kind = KIND.leaf
    pipe(b, PINE, path, 0.5, far ? 4 : 7)
    path.forEach(([x, y, z], k) => {
      b.kind = KIND.bulb
      b.glow = 0.9
      b.phase = hash(k) * 0.49
      ball(
        b,
        ['#ff4438', '#ffd23c', '#4aa3ff', '#31d67b'][k % 4],
        x,
        y + 0.2,
        z + 0.7,
        0.28,
        undefined,
        7,
        5,
      )
      b.glow = 0
      b.phase = 0
    })
  }
  b.kind = KIND.fabric
  for (const x of bows) {
    for (const s of [-1, 1]) {
      b.box(RED, x + s * 0.9, top, 6, 1.6, 1.1, 0.5, { z: s * 0.3 })
      b.box(RED, x + s * 0.4, top - 1.6, 6, 0.6, 2.6, 0.3, { z: s * 0.16 })
    }
    b.box('#a5202c', x, top, 6.1, 0.7, 0.7, 0.7)
  }
  b.kind = KIND.plain
  // Candles, a clock that knows what time it is, and a plate for him.
  for (const x of [-half - 3, half + 3]) {
    b.kind = KIND.steel
    lathe(
      b,
      BRASS,
      x,
      high + 4.1,
      2.4,
      [
        [1.2, 0],
        [0.4, 0.5],
        [0.3, 2],
        [0.7, 2.3],
      ],
      far ? 6 : 14,
    )
    b.kind = KIND.plain
    b.tube('#fff6e4', x, high + 6.4, 2.4, 0.42, x, high + 9.4, 2.4, 0.4, 9)
    b.glow = 1
    b.cone('#ffb02e', x, high + 9.6, 2.4, 0.3, 1.2, 7)
    b.glow = 0
  }
}

/** The hearth: a slope of warm tiles between two low walls. */
function hearth(stage: Stage) {
  for (const side of [-1, 1])
    inRoom(stage, side * 10.7, 32.5, 0, (b, far) => {
      b.kind = KIND.brick
      b.box('#b5553a', 0, 1, 0, 1.6, 2, 17)
      b.kind = KIND.rock
      b.box('#e3d3b4', 0, 2.2, 0, 2.2, 0.5, 17.6)
      b.kind = KIND.plain
      if (far) return
      // Andirons, tongs, and logs with a week to go.
      b.kind = KIND.bark
      for (let i = 0; i < 3; i++)
        b.tube(
          '#7a5236',
          side * (3.4 + (i % 2)),
          1.1 + (i > 1 ? 1.9 : 0),
          -6 + i * 0.4,
          1.05,
          side * (3.6 + i * 0.6),
          1.1 + (i > 1 ? 1.9 : 0),
          3,
          1,
          10,
        )
      b.kind = KIND.plain
    })
}

function clockCase(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#7a4a2a', 0, 1, 1.6, 6, 2, 4)
  b.box('#8a5632', 0, 8.6, 1.6, 4.4, 13.4, 3)
  b.box('#7a4a2a', 0, 18, 1.6, 6, 6, 4)
  plate(
    b,
    '#7a4a2a',
    [
      [-3, 21],
      [3, 21],
      [0, 23.4],
    ],
    0,
    3.4,
  )
  b.kind = KIND.gloss
  b.box('#20262e', 0, 9, 3.14, 3, 9.6, 0.1)
  b.kind = KIND.steel
  b.tube(BRASS, 0, 14, 3.3, 0.1, 0.4, 7, 3.3, 0.1, 5)
  b.tube(BRASS, 0.4, 6.6, 3.2, 1, 0.4, 6.6, 3.5, 1, far ? 8 : 18)
  b.kind = KIND.plain
  b.tube('#fffaf0', 0, 18, 3.5, 2.4, 0, 18, 3.7, 2.4, far ? 10 : 28)
  if (far) return
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    b.box(INK, sin(a) * 1.9, 18 + cos(a) * 1.9, 3.74, 0.18, 0.44, 0.06, {
      z: -a,
    })
  }
  // Six in the morning.
  b.box(INK, 0, 17.4, 3.8, 0.24, 1.3, 0.06)
  b.box(INK, 0, 18.8, 3.82, 0.16, 1.8, 0.06)
}

function door(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#fbf4e4', 0, 11.6, 0.4, 13, 23.2, 1)
  b.box('#3b7a6c', 0, 11, 0.9, 11, 22, 0.4)
  for (const x of [-2.6, 2.6])
    for (const [y, h] of [
      [5, 7],
      [15, 9],
    ])
      b.box('#448a7a', x, y, 1.2, 4, h, 0.2)
  b.kind = KIND.steel
  ball(b, BRASS, 4.4, 10, 1.8, 0.6, undefined, far ? 6 : 14, 8)
  b.kind = KIND.plain
}

function wreath(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const n = far ? 0 : 26
  b.kind = KIND.leaf
  halo(b, PINE, x, y, z, r, 0.5, 0.5, far ? 10 : 24)
  b.kind = KIND.plain
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2
    b.stamp(TWIG, {
      x: x + cos(a) * r,
      y: y + sin(a) * r,
      z: z + 0.2,
      size: 0.34,
      turn: hash(i) * 6,
      lean: a,
    })
    if (i % 4 === 0)
      ball(
        b,
        RED,
        x + cos(a) * r,
        y + sin(a) * r,
        z + 0.8,
        0.3,
        undefined,
        8,
        6,
      )
  }
  b.kind = KIND.fabric
  for (const s of [-1, 1])
    b.box(RED, x + s * 0.8, y - r, z + 0.8, 1.5, 1, 0.4, { z: s * 0.35 })
  b.kind = KIND.plain
}

// ---- The coffee table -------------------------------------------------------------

const MARGIN = { x0: 43.4, x1: 69.4, z0: -27.6, z1: -2.4 }

function coffee(stage: Stage) {
  const { x0, x1, z0, z1 } = MARGIN
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const top = TABLE_TOP
  // Under the deck stands a row of picture books, back to back.
  let z = z0 + 1.4
  for (let k = 0; z < z1 - 1.6; k++) {
    const t = 0.7 + hash(k * 3) * 0.7
    const h = 3 + hash(k * 5) * 0.8
    inRoom(stage, 58.6, z + t / 2, PI / 2, (b, far) => {
      b.kind = KIND.fabric
      b.box(SPINES[k % 8], 0, h / 2, 0, t - 0.06, h, 3)
      b.kind = KIND.plain
      if (!far)
        b.box(k % 2 ? GOLD : CREAM, 0, h * 0.7, 1.52, t * 0.6, 0.3, 0.04)
    })
    z += t
  }
  inRoom(stage, cx, cz, 0, (b, far) => {
    const [w, d] = [x1 - x0, z1 - z0]
    b.kind = KIND.wood
    const planks = far ? 3 : 7
    for (let i = 0; i < planks; i++) {
      const pw = w / planks
      b.box(
        ['#a9693a', '#9f6135', '#b27141'][i % 3],
        -w / 2 + pw * (i + 0.5),
        top - 0.42,
        0,
        pw - 0.06,
        0.8,
        d,
      )
    }
    b.box('#8a522c', 0, top - 1.2, -d / 2 + 1, w - 2.4, 0.9, 0.7)
    b.box('#8a522c', 0, top - 1.2, d / 2 - 1, w - 2.4, 0.9, 0.7)
    for (const x of [-w / 2 + 0.5, w / 2 - 0.5])
      for (const q of [-d / 2 + 1, d / 2 - 1])
        lathe(
          b,
          '#8a522c',
          x,
          0,
          q,
          [
            [0.55, 0],
            [0.8, 0.5],
            [0.55, 1],
            [0.9, 2.4],
            [0.6, 3.6],
            [0.9, 4.2],
          ],
          far ? 6 : 14,
        )
    b.kind = KIND.plain
  })
  // What grown-ups leave there. The lane is on the other half.
  inRoom(stage, 49.4, -20.6, 0.3, gingerbreadHouse, 1, top)
  inRoom(stage, 50, -10.4, -0.4, cookies, 1, top)
  inRoom(stage, 53.4, -5.6, 0, milk, 1, top)
  inRoom(stage, 46.4, -5.4, 0.5, candle, 1, top)
  // A runner of linen, with a red hem, shows the way.
  runner(
    stage,
    126,
    149,
    -11.4,
    -1,
    (s) => (Math.floor(s / 2) % 2 ? '#fff7e6' : '#f6e8cc'),
    { kind: KIND.fabric },
  )
  for (const lat of [-11, -1.4])
    runner(stage, 126, 149, lat - 0.24, lat + 0.24, () => RED, {
      kind: KIND.fabric,
      lift: 0.09,
    })
  // Books lead up, each on top of the last.
  const books = ['THE NIGHT BEFORE', 'KARTS FOR DOGS', 'BIG BOOK OF NAPS']
  runner(
    stage,
    R.books[0],
    121,
    -11.6,
    -0.8,
    (s) => (s < 113.6 ? GOLD : ROYAL),
    { kind: KIND.fabric, deep: 1.2, side: '#fff7e6' },
  )
  runner(stage, 121, 126.4, -11.6, -0.8, () => FELT, {
    kind: KIND.fabric,
    deep: 2.4,
    side: '#fff7e6',
  })
  void books
  // Down on a tray with roses.
  runner(
    stage,
    148.6,
    R.tray[1],
    -11.6,
    -0.8,
    (s) => (Math.floor(s / 2) % 2 ? '#e24a3c' : '#d83f33'),
    { kind: KIND.gloss, deep: 0.5, side: BRASS },
  )
  for (const lat of [-11.3, -1.1])
    runner(stage, 148.6, R.tray[1], lat - 0.3, lat + 0.3, () => BRASS, {
      kind: KIND.steel,
      lift: 0.3,
      deep: 0.4,
    })
  mugs(stage)
}

function mugs(stage: Stage) {
  const at = stage.onRoad(R.mugs)
  NAMES.forEach((_, i) => {
    const lat = -10.6 + i * 2.2
    const x = at.x + cos(at.yaw) * lat
    const z = at.z + sin(at.yaw) * lat
    const c = [RED, '#2f9f5b', ROYAL, '#ff7fb0', '#8d6be0'][i]
    inRoom(
      stage,
      x,
      z,
      0.5 + i,
      (b, far) => {
        const n = far ? 8 : 22
        b.kind = KIND.gloss
        lathe(
          b,
          (j) => (j === 2 ? '#fffaf0' : c),
          0,
          0,
          0,
          [
            [0.76, 0],
            [0.9, 0.1],
            [0.92, 0.46],
            [0.92, 0.72],
            [0.94, 1.14],
            [0.82, 1.16],
            [0.8, 0.94],
          ],
          n,
        )
        pipe(
          b,
          c,
          [
            [0.88, 0.94, 0],
            [1.34, 0.86, 0],
            [1.38, 0.42, 0],
            [0.9, 0.26, 0],
          ],
          0.12,
          7,
        )
        b.kind = KIND.wet
        b.tube('#6b3a20', 0, 0.9, 0, 0.82, 0, 0.98, 0, 0.8, n)
        b.kind = KIND.plain
        for (let k = 0; k < 4; k++)
          b.box(
            k % 2 ? '#ffffff' : '#ffe3ec',
            cos(k * 1.7) * 0.36,
            1.04,
            sin(k * 1.7) * 0.36,
            0.34,
            0.26,
            0.34,
            { y: k },
          )
      },
      1,
      TABLE_TOP + 0.06,
    )
  })
}

function gingerbreadHouse(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  b.box('#dfe9ee', 0, 0.12, 0, 9.4, 0.24, 9)
  b.kind = KIND.dirt
  const c = '#b8713a'
  b.box(c, 0, 1.9, 0, 5.4, 3.4, 5)
  plate(
    b,
    c,
    [
      [-2.7, 3.5],
      [2.7, 3.5],
      [0, 6.4],
    ],
    -2.5,
    2.5,
  )
  b.kind = KIND.snow
  for (const s of [-1, 1])
    b.box('#fffdf8', s * 1.6, 5.2, 0, 4.6, 0.42, 6, { z: -s * 0.82 })
  const ICING = '#fffdf8'
  const line = (path: [number, number, number][], r = 0.09) => {
    if (!far) pipe(b, ICING, path, r, 7)
  }
  // The back is as sweet as the front: the road sees that first.
  for (const f of [1, -1]) {
    const z = f * 2.56
    b.kind = KIND.gloss
    b.box('#6b3a20', 0, 1.3, z, 1.5, 2.3, 0.14)
    ball(b, GOLD, 0.5, 1.3, z + f * 0.12, 0.1, undefined, 9, 6)
    line([
      [-0.86, 0.2, z],
      [-0.86, 2.2, z],
      [-0.6, 2.56, z],
      [0, 2.7, z],
      [0.6, 2.56, z],
      [0.86, 2.2, z],
      [0.86, 0.2, z],
    ])
    for (const s of [-1, 1]) {
      b.glow = 0.7
      b.box('#ffd36b', s * 1.8, 2, z, 1, 1.1, 0.12)
      b.glow = 0
      const [l, r] = [s * 1.8 - 0.56, s * 1.8 + 0.56]
      line(
        [
          [l, 1.4, z],
          [r, 1.4, z],
          [r, 2.6, z],
          [l, 2.6, z],
          [l, 1.4, z],
        ],
        0.08,
      )
      line(
        [
          [l, 2, z],
          [r, 2, z],
        ],
        0.045,
      )
      line(
        [
          [s * 1.8, 1.4, z],
          [s * 1.8, 2.6, z],
        ],
        0.045,
      )
      if (far) continue
      // Gumdrops up the gable, and round the garden.
      for (let i = 0; i < 6; i++) {
        const u = i / 5
        ball(
          b,
          PAPER[i % 6],
          s * (2.95 - u * 2.7),
          3.7 + u * 2.9,
          f * 3,
          0.34,
          undefined,
          12,
          8,
        )
      }
      // Scallops of icing under the slope of the roof.
      const drip: [number, number, number][] = []
      for (let i = 0; i <= 30; i++) {
        const u = i / 30
        drip.push([
          s * (2.6 - u * 2.55),
          3.35 + u * 2.55 - 0.16 * Math.abs(sin(u * PI * 5)),
          z + f * 0.02,
        ])
      }
      line(drip, 0.11)
      const x = s * 2.75
      b.tube(ICING, x, 0.2, z + f * 0.1, 0.22, x, 3.5, z + f * 0.1, 0.22, 12)
      for (let k = 0; k < 5; k++)
        b.tube(
          RED,
          x,
          0.4 + k * 0.64,
          z + f * 0.1,
          0.235,
          x,
          0.7 + k * 0.64,
          z + f * 0.1,
          0.235,
          12,
          false,
        )
    }
    // A heart where a clock would be.
    b.kind = KIND.gloss
    for (const s of [-1, 1]) ball(b, RED, s * 0.2, 4.5, z, 0.3, 0.3, 14, 9)
    b.box(RED, 0, 4.32, z, 0.42, 0.42, 0.28, { z: PI / 4 })
  }
  for (const s of [-1, 1]) {
    b.kind = KIND.gloss
    for (const z of [-1.2, 1.2]) {
      b.glow = 0.7
      b.box('#ffd36b', s * 2.72, 2, z, 0.12, 1.1, 1)
      b.glow = 0
      line(
        [
          [s * 2.76, 1.4, z - 0.56],
          [s * 2.76, 1.4, z + 0.56],
          [s * 2.76, 2.6, z + 0.56],
          [s * 2.76, 2.6, z - 0.56],
          [s * 2.76, 1.4, z - 0.56],
        ],
        0.08,
      )
    }
    if (far) continue
    for (let i = 0; i < 6; i++)
      ball(b, PAPER[(i + 2) % 6], s * 4, 0.5, -3.4 + i * 1.36, 0.42, 0.5, 12, 8)
    // Buttons of chocolate for tiles.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const u = 0.8 + j * 1.25
        ball(
          b,
          PAPER[(i + j * 2) % 6],
          s * (3.15 - u * 0.68 - 0.02),
          3.75 + u * 0.73 + 0.3,
          -2.4 + i * 0.96,
          0.2,
          undefined,
          9,
          6,
        )
      }
  }
  b.kind = KIND.plain
}

function cookies(b: Bag, far: boolean) {
  const n = far ? 10 : 30
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 1 ? RED : '#ffffff'),
    0,
    0,
    0,
    [
      [2, 0],
      [3.3, 0.5],
      [3.6, 0.62],
      [3.3, 0.66],
      [0, 0.3],
    ],
    n,
  )
  b.kind = KIND.dirt
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = [
      cos(i * 1.3) * (i > 4 ? 0.7 : 1.7),
      0.4 + (i > 4 ? 0.5 : 0) + i * 0.04,
      sin(i * 1.3) * (i > 4 ? 0.7 : 1.7),
    ]
    lathe(
      b,
      '#c98645',
      x,
      y,
      z,
      [
        [0.9, 0],
        [1.02, 0.16],
        [0.84, 0.4],
        [0, 0.46],
      ],
      far ? 7 : 16,
    )
    if (!far)
      for (let k = 0; k < 6; k++)
        ball(
          b,
          '#4a2c1f',
          x + cos(k * 1.3) * 0.5,
          y + 0.42,
          z + sin(k * 1.3) * 0.5,
          0.13,
          undefined,
          6,
          4,
        )
  }
  b.kind = KIND.plain
}

function milk(b: Bag, far: boolean) {
  const n = far ? 8 : 24
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j < 2 ? '#ffffff' : '#d5eef5'),
    0,
    0,
    0,
    [
      [0.8, 0],
      [0.95, 1.2],
      [0.98, 1.3],
      [1.08, 2.4],
      [1, 2.4],
    ],
    n,
  )
  b.kind = KIND.plain
  // For Santa. He was here.
  b.box('#fffdf5', 2.6, 1, 0.4, 2.8, 1.9, 0.08, { x: -0.3 })
  lettering(b, 'HO HO', 2.6, 0.6, 0.62, 0.07, RED, 0.06)
}

function candle(b: Bag, far: boolean) {
  b.tube('#b3202e', 0, 0, 0, 0.8, 0, 2.6, 0, 0.78, far ? 7 : 18)
  b.glow = 1
  b.cone('#ffb02e', 0, 2.8, 0, 0.26, 0.9, 7)
  b.glow = 0
}

// ---- On the floor -----------------------------------------------------------------

/** Building blocks with letters: a castle for whoever is home first. */
function blocks(stage: Stage) {
  const cube = (
    b: Bag,
    far: boolean,
    x: number,
    y: number,
    z: number,
    s: number,
    k: number,
    letter: string,
  ) => {
    const c = [RED, ROYAL, GOLD, '#2fae5e', '#ff8a3d', '#8d6be0', '#ff7fb0'][
      k % 7
    ]
    b.kind = KIND.wood
    b.box('#ecc995', x, y + s / 2, z, s, s, s)
    b.kind = KIND.gloss
    b.box(c, x, y + s / 2, z, s * 0.8, s * 0.8, s + 0.08)
    b.box(c, x, y + s / 2, z, s + 0.08, s * 0.8, s * 0.8)
    b.kind = KIND.plain
    if (!far && letter)
      lettering(
        b,
        letter,
        x,
        y + s * 0.2,
        z + s / 2 + 0.06,
        s * 0.12,
        CHALK,
        0.08,
      )
  }
  inRoom(stage, 29, 10, PI - 0.25, (b, far) => {
    const s = 3.6
    ;[...'ELIZA'].forEach((l, i) =>
      cube(b, far, -8.4 + i * 4.1, 0, 0.3 * sin(i * 2), s, i, l),
    )
    ;[...'EMI'].forEach((l, i) =>
      cube(b, far, -4.6 + i * 4.3, s, 0.2 * cos(i * 3), s, i + 3, l),
    )
    cube(b, far, -2.4, s * 2, 0, s, 1, 'E')
    cube(b, far, 2, s * 2, 0.2, s, 5, 'E')
    b.kind = KIND.gloss
    b.cone(RED, -2.4, s * 3, 0, 2.6, 4, 4, PI / 4, 1)
    b.cone(ROYAL, 2, s * 3, 0.2, 2.6, 4, 4, PI / 4, 1)
    b.kind = KIND.plain
    b.box(DARK_WOOD, -2.4, s * 3 + 5, 0, 0.16, 3, 0.16)
    b.box(GOLD, -1.4, s * 3 + 5.9, 0, 2, 1.2, 0.1)
  })
  // Strays by the road, each as big as a van.
  const strays: [number, number, number, string][] = [
    [-14, -26, 0.4, 'A'],
    [69.4, -52, 1.1, 'B'],
    [40, 0.6, 0.7, 'C'],
    [8, -76, 0.2, 'K'],
  ]
  strays.forEach(([x, z, turn, l], i) =>
    inRoom(stage, x, z, turn, (b, far) => cube(b, far, 0, 0, 0, 3, i * 2, l)),
  )
}

/** A robot, wound up and waiting for its big day. */
function robot(b: Bag, far: boolean) {
  const n = far ? 7 : 16
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    b.box('#c23a33', s * 1.5, 0.7, 0.5, 2, 1.4, 3.4)
    b.tube('#9fb2bd', s * 1.5, 1.4, 0, 0.7, s * 1.5, 4, 0, 0.7, n)
    b.tube('#9fb2bd', s * 3.1, 8.2, 0, 0.6, s * 4, 5, 1, 0.6, n)
    b.tube('#c23a33', s * 4, 5, 1, 0.9, s * 4.1, 4, 1.3, 0.9, n)
    b.tube(GOLD, s * 1.9, 12, 0, 0.5, s * 2.7, 12, 0, 0.5, n)
  }
  b.box('#3f8fc4', 0, 6.6, 0, 5, 5.4, 3.4)
  b.box('#e8edf0', 0, 7.2, 1.8, 3.4, 2.6, 0.2)
  b.box('#3f8fc4', 0, 11.8, 0, 3.8, 3.4, 3)
  b.glow = 0.8
  for (const s of [-1, 1])
    ball(b, '#ffe04a', s * 0.9, 12.2, 1.5, 0.6, undefined, n, 8)
  for (const k of [-1, 0, 1])
    ball(
      b,
      [RED, GOLD, '#2fae5e'][k + 1],
      k * 1,
      6.8,
      1.95,
      0.36,
      undefined,
      9,
      6,
    )
  b.glow = 0
  if (!far)
    for (let i = 0; i < 5; i++)
      b.box(INK, -1 + i * 0.5, 10.8, 1.54, 0.2, 0.7, 0.1)
  b.tube(RED, 0, 13.4, 0, 0.1, 0, 15, 0, 0.1, 5)
  ball(b, RED, 0, 15.2, 0, 0.44, undefined, 9, 6)
  // The key in its back turns, but that is a secret.
  b.box(BRASS, 0, 7, -2.4, 0.5, 0.5, 1.6)
  b.box(BRASS, 0, 7, -3.4, 3, 1.8, 0.3)
  b.kind = KIND.plain
}

function dollhouse(b: Bag, far: boolean) {
  b.kind = KIND.wood
  b.box('#ff9ec4', 0, 5, 0, 13, 10, 6)
  plate(
    b,
    '#ff9ec4',
    [
      [-6.5, 10],
      [6.5, 10],
      [0, 15],
    ],
    -3,
    3,
  )
  b.kind = KIND.roof
  for (const s of [-1, 1])
    b.box('#8d6be0', s * 3.5, 12.9, 0, 9.2, 0.6, 7.4, { z: -s * 0.655 })
  b.kind = KIND.glass
  for (let i = 0; i < 6; i++) {
    b.phase = hash(i)
    b.box('#bfe6f7', -4 + (i % 3) * 4, i < 3 ? 7.4 : 2.8, 3.04, 1.9, 2.2, 0.1)
  }
  b.phase = 0
  b.kind = KIND.gloss
  if (!far)
    for (let i = 0; i < 6; i++) {
      const [x, y] = [-4 + (i % 3) * 4, i < 3 ? 7.4 : 2.8]
      for (const s of [-1, 1]) b.box(CHALK, x + s * 1.3, y, 3.1, 0.7, 2.4, 0.16)
      b.box(CHALK, x, y - 1.3, 3.2, 2.2, 0.3, 0.6)
    }
  b.box(ROYAL, 0, 1.6, 3.1, 2, 3.2, 0.2)
  b.kind = KIND.plain
}

/** The toy train's rails, from one tunnel to the other. */
function rails(stage: Stage) {
  const z = -R.tracks
  for (let x = -16; x < 18; x += 6)
    inRoom(stage, x + 3, z, 0, (b, far) => {
      b.kind = KIND.steel
      for (const k of [-1, 1])
        b.box('#d5dce2', 0, 0.1, k * 0.95, 6.02, 0.2, 0.2)
      b.kind = KIND.wood
      if (!far)
        for (let i = 0; i < 4; i++)
          b.box('#9a6438', -2.2 + i * 1.5, 0.03, 0, 0.6, 0.1, 3)
      b.kind = KIND.plain
    })
  for (const s of [-1, 1])
    inRoom(
      stage,
      s < 0 ? -14.4 : 14.4,
      z,
      s < 0 ? -PI / 2 : PI / 2,
      (b, far) => {
        // A shoebox with a hole, by an engineer of six.
        b.kind = KIND.cardboard
        plate(
          b,
          s < 0 ? '#c89a62' : '#d1a56d',
          [
            [-4, 0],
            [-2.3, 0],
            [-2.3, 3.4],
            [-1.4, 4.8],
            [1.4, 4.8],
            [2.3, 3.4],
            [2.3, 0],
            [4, 0],
            [4, 6.6],
            [-4, 6.6],
          ],
          -0.2,
          0.2,
        )
        b.box('#b98a54', -3.9, 3.3, -3, 0.3, 6.6, 6)
        b.box('#b98a54', 3.9, 3.3, -3, 0.3, 6.6, 6)
        b.box('#c89a62', 0, 6.6, -3, 8.2, 0.3, 6)
        b.kind = KIND.plain
        b.box('#17120e', 0, 2.6, -5.6, 7.6, 5.2, 0.2)
        if (far) return
        lettering(b, 'CHOO!', 0, 5.1, 0.3, 0.2, RED, 0.08)
      },
    )
}

/** What keeps karts on the floor: crayons, dominoes and garlands of beads. */
function edges(stage: Stage) {
  const CRAYON = [
    RED,
    GOLD,
    '#2fae5e',
    '#1f8bd6',
    '#8d6be0',
    '#ff8a3d',
    '#ff7fb0',
  ]
  let k = 0
  const row = (
    s0: number,
    s1: number,
    step: number,
    side: number,
    draw: (b: Bag, far: boolean, k: number) => void,
  ) => {
    for (let s = s0; s < s1; s += step) {
      const m = (s + step / 2 + 1442) % 1442
      const p = stage.sample(m)
      const lat = side * ((side < 0 ? p.leftW : p.rightW) + 0.9)
      const at = stage.onRoad(m, lat)
      const n = k++
      prop(stage, m, at.x, at.y, at.z, at.yaw, (b, far) => draw(b, far, n))
    }
  }
  const crayon = (b: Bag, far: boolean, n: number) => {
    const c = CRAYON[n % 7]
    const q = far ? 5 : 12
    const r = 0.62
    b.kind = KIND.cardboard
    b.tube(c, 0, r, 3.3, r, 0, r, -2.2, r, q)
    b.kind = KIND.rubber
    b.tube(c, 0, r, -2.2, r * 0.84, 0, r, -2.6, r * 0.8, q)
    b.tube(c, 0, r, -2.6, r * 0.7, 0, r, -3.4, r * 0.2, q)
    b.kind = KIND.plain
    if (far) return
    for (const z of [2.7, -1.6])
      b.tube(INK, 0, r, z, r + 0.02, 0, r, z - 0.24, r + 0.02, q, false)
    b.tube(CHALK, 0, r, 1.6, r + 0.02, 0, r, -0.6, r + 0.02, q, false)
  }
  for (const side of [-1, 1]) {
    row(-22, 17, 7, side, crayon)
    row(26, 40, 7, side, crayon)
  }
  // Dominoes round the outside of the tree, one push from disaster.
  row(40, 111, 2.4, -1, (b, far, n) => {
    const from = b.pos.length
    b.kind = KIND.gloss
    b.box(n % 2 ? '#1d2333' : '#fffaf0', 0, 1.5, 0, 1.5, 3, 0.5)
    if (!far) {
      const dots = n % 2 ? '#fffaf0' : '#1d2333'
      b.box(dots, 0, 1.5, 0.27, 1.2, 0.1, 0.04)
      for (let i = 0; i < 1 + (n % 3); i++)
        for (const y of [2.2, 0.8])
          b.tube(
            dots,
            -0.35 + i * 0.35,
            y + (i % 2) * 0.3,
            0.25,
            0.13,
            -0.35 + i * 0.35,
            y + (i % 2) * 0.3,
            0.29,
            0.13,
            8,
          )
    }
    // Where the cat reaches through, three of them have had their push.
    if (n > 29 && n < 33)
      b.rework(from, (v) => v.set(v.x, 0.26 - v.z, v.y - 1.5))
    b.kind = KIND.plain
  })
  // Beads on a string round the tree.
  row(40, 118, 1.7, 1, (b, far, n) => {
    b.kind = KIND.gloss
    ball(
      b,
      [RED, GOLD, '#fff6e6'][n % 3],
      0,
      0.72,
      0,
      0.72,
      undefined,
      far ? 6 : 14,
      far ? 4 : 9,
    )
    b.kind = KIND.plain
  })
  row(120, 168, 8, 1, (b, far, n) => {
    // Pencils and rulers beside the table.
    if (n % 2) {
      b.kind = KIND.wood
      b.box(GOLD, 0, 0.5, 0, 0.24, 1, 8, { z: 0.1 })
      b.kind = KIND.plain
      if (!far)
        for (let i = 0; i < 16; i++)
          b.box(
            INK,
            -0.14,
            0.8 - (i % 4 ? 0 : 0.1),
            -3.8 + i * 0.5,
            0.06,
            i % 4 ? 0.24 : 0.44,
            0.06,
          )
      return
    }
    b.tube('#2fa05a', 0, 0.55, 3.4, 0.55, 0, 0.55, -2.4, 0.55, 6)
    b.tube('#ecc995', 0, 0.55, -2.4, 0.55, 0, 0.55, -3.6, 0.14, 6)
    b.tube('#ff8fb0', 0, 0.55, 4, 0.5, 0, 0.55, 3.4, 0.55, 6)
  })
  row(168, 192, 4, -1, crumbs)
  row(168, 192, 4, 1, crumbs)
}

/** Dog biscuits, laid out by someone who hopes for a sequel. */
function crumbs(b: Bag, far: boolean, n: number) {
  b.kind = KIND.dirt
  const c = n % 2 ? '#c98645' : '#b8713a'
  const q = far ? 5 : 10
  b.tube(c, 0, 0.5, 1.2, 0.42, 0, 0.5, -1.2, 0.42, q)
  for (const z of [-1.3, 1.3])
    for (const x of [-0.42, 0.42])
      ball(b, c, x, 0.55, z, 0.58, undefined, q, far ? 4 : 7)
  b.kind = KIND.plain
}

/** The way out, sized for a dog. */
function petDoor(stage: Stage) {
  const u = R.petdoor
  const p = stage.sample(u)
  const w = 9.4
  prop(stage, u - 1, X1, p.y, 28, PI / 2, (b, far) => {
    b.kind = KIND.gloss
    for (const s of [-1, 1])
      b.box('#fbf4e4', s * (w + 0.8), 4.6, 0.3, 1.8, 9.8, 1.8)
    b.box('#fbf4e4', 0, 9.9, 0.3, w * 2 + 3.4, 1.9, 1.8)
    b.box('#d5c9ae', 0, -0.3, 0.2, w * 2 + 3, 0.5, 2)
    // The flap is up: somebody has just gone out.
    b.kind = KIND.rubber
    b.box('#3f6f8a', 0, 8.4, 3.2, w * 2 - 0.6, 0.3, 6.4, { x: 0.12 })
    b.kind = KIND.plain
    if (!far) lettering(b, 'WOOF', 0, 9.3, 1.3, 0.24, '#3b7a6c', 0.16)
  })
}

/** Sunlight that falls through the windows and lies on the floor. */
function sunshine(stage: Stage) {
  const patch = (x: number, z: number, w: number, d: number, slant: number) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const cx = x + (i + 0.5) * (w / 4)
        const cz = z + (j + 0.5) * (d / 3)
        inRoom(stage, cx, cz, 0, (b) => {
          b.kind = KIND.wood
          b.glow = 0.12
          const [a, c] = [w / 8 - 0.2, d / 6 - 0.2]
          face(
            b,
            '#ffdf9a',
            [-a, -0.09, c],
            [a, -0.09, c + slant],
            [-a, -0.09, -c],
            [a, -0.09, -c + slant],
          )
          b.glow = 0
        })
      }
  }
  patch(-19, -6, 26, 14, 1)
  patch(38, 4, 20, 16, 1)
}

function rug(stage: Stage) {
  // Round and braided, like the one at everybody's grandmother.
  const bands = [
    '#fff3dc',
    '#c8262f',
    '#fff3dc',
    '#2f7f52',
    '#e8c05a',
    '#c8262f',
    '#fff3dc',
  ]
  inRoom(stage, TREE.x, TREE.z, 0, (b, far) => {
    b.kind = KIND.carpet
    const n = far ? 20 : 56
    bands.forEach((c, i) => {
      const [r, q] = [16.4 - i * 1.6, 16.4 - (i + 1) * 1.6]
      for (let k = 0; k < n; k++) {
        const [a, e] = [(k / n) * PI * 2, ((k + 1) / n) * PI * 2]
        face(
          b,
          c,
          [cos(a) * r, 0.06, sin(a) * r],
          [cos(e) * r, 0.06, sin(e) * r],
          [cos(a) * q, 0.12, sin(a) * q],
          [cos(e) * q, 0.12, sin(e) * q],
          k % 2 ? 1 : 0.92,
        )
      }
    })
    b.kind = KIND.plain
  })
}

export function* room(stage: Stage): Generator<string, void> {
  floor(stage)
  rug(stage)
  // A crossing, for ducks with somewhere to be.
  for (let i = 0; i < 9; i++)
    patch_(stage, 97.6, 102.4, -11.4 + i * 2.5, -10.1 + i * 2.5, '#fffdf4', {
      kind: KIND.carpet,
      lift: 0.05,
    })
  yield 'floor'
  const north: Hole = [8 - X0, 38 - X0, 13.4, 25.4]
  const east: Hole = [-28 - Z0, -2 - Z0, 10, 24]
  const flap: Hole = [18.4 - Z0, 37.6 - Z0, 0, 10.4]
  const grate: Hole = [X1 - 10.4, X1 + 10.4, 0, 13]
  wall(stage, 'n', [north])
  wall(stage, 'e', [east, flap])
  wall(stage, 'w', [])
  wall(stage, 's', [grate])
  yield 'walls'
  window_(stage, 'n', north)
  window_(stage, 'e', east)
  outside(stage)
  ceiling(stage)
  yield 'windows'
  tree(stage)
  yield 'tree'
  gifts(stage)
  wrapping(stage)
  yield 'gifts'
  inRoom(
    stage,
    23,
    Z0 + 6.4,
    0,
    (b, far) => {
      couch(b, far, 34, '#c25a3c', '#d06a4a')
      // It stands on tall legs, and below it is where things go to be forgotten.
      b.kind = KIND.wood
      for (const x of [-15.6, 15.6])
        for (const z of [-4.4, 4.2])
          b.tube(DARK_WOOD, x, -2.6, z, 0.5, x, 0.1, z, 0.62, far ? 5 : 12)
      b.kind = KIND.fabric
      b.box('#1a1418', 0, -0.6, -4.8, 33, 4, 0.3)
      b.kind = KIND.plain
      cushion(b, GOLD, -11, 8, 0, 5, 0.2)
      cushion(b, '#2f7f8a', 11.4, 8, 0, 5, -0.2)
      cushion(b, CREAM, 7, 7.8, 0.6, 4.4, 0.3)
      b.kind = KIND.carpet
      // A blanket that somebody knitted for a giant.
      for (let i = 0; i < (far ? 4 : 10); i++) {
        const c = [CREAM, '#2f7f52', FELT][i % 3]
        const w = far ? 2.2 : 0.88
        const x = -3.6 + i * w
        b.box(c, x, 12.2, -4.2, w, 0.5, 3)
        b.box(c, x, 9.4, -1.2, w, 5.6, 0.5, { x: -0.16 })
        b.box(c, x, 6.1, 1.6, w, 0.44, 7.6)
        b.box(c, x, 3.9, 5.9, w, 4.6, 0.44)
      }
      b.kind = KIND.plain
    },
    1,
    2.6,
  )
  inRoom(stage, 35, Z0 + 7.4, -0.2, teddy, 1.2, 8.5)
  inRoom(stage, -14.6, -82, 0, lamp)
  inRoom(stage, 65, -78, 0.75, jed)
  inRoom(stage, 74, -86, 0, (b, far) => lamp(b, far, '#ffb98a'))
  inRoom(stage, X0 + 0.4, -34, -PI / 2, television)
  stage.signs.picture('telly', 2, telly, X0 + 3, F + 13, -34, -PI / 2, 24, 12, {
    lit: true,
  })
  yield 'furniture'
  inRoom(stage, X1 - 0.4, -48, PI / 2, shelves)
  inRoom(stage, 0, Z1, PI, fireplace)
  hearth(stage)
  inRoom(stage, 22.6, Z1 - 0.4, PI, clockCase)
  inRoom(stage, 38, Z1 - 0.2, PI, (b, far) => {
    door(b, far)
    wreath(b, far, 0, 16, 1.8, 2.6)
  })
  const picture = (
    key: string,
    draw: typeof portrait,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
  ) => {
    stage.signs.picture(key, 2, draw, x, F + y, z, yaw, w, w / 2)
    inRoom(stage, x + sin(yaw) * 0.3, z - cos(yaw) * 0.3, yaw, (b) => {
      b.kind = KIND.wood
      b.box(BRASS, 0, y, 0, w + 1.6, w / 2 + 1.6, 0.5)
      b.kind = KIND.plain
    })
  }
  picture('portrait', portrait, 0, 23.4, Z1 - 2.2, PI, 13)
  picture('drawing0', drawing(0), X0 + 0.6, 17, 12, -PI / 2, 9)
  picture('drawing1', drawing(1), X0 + 0.6, 15, 26, -PI / 2, 9)
  yield 'fireplace'
  coffee(stage)
  yield 'table'
  blocks(stage)
  rails(stage)
  edges(stage)
  yield 'toys'
  yield* toybox(stage)
  inRoom(stage, 42.6, 18, PI - 0.7, robot)
  inRoom(stage, 17.4, 24, PI - 0.4, dollhouse)
  inRoom(stage, 72.4, 9, PI / 2 + 0.3, teddy, 1.5)
  petDoor(stage)
  sunshine(stage)
  yield 'pet door'
  // Lamps: warm, and strong enough to read a map by.
  const light = (
    x: number,
    y: number,
    z: number,
    r: number,
    power: number,
    color = '#ffce8a',
  ) => stage.lamps.add(x, F + y, z, color, r, power)
  light(-14.6, 16, -82, 30, 1.2)
  light(74, 16, -86, 30, 1.2)
  light(TREE.x - 13, 8, TREE.z, 18, 0.8, '#ffb46a')
  light(TREE.x + 13, 8, TREE.z, 18, 0.8, '#ffb46a')
  light(TREE.x, 8, TREE.z - 13, 18, 0.8, '#ff9a7a')
  light(0, 14, 10, 30, 1)
  light(0, 14, -40, 30, 1)
  light(56, 16, -46, 30, 1)
  light(56, 14, 14, 30, 1)
  light(24, 16, 14, 30, 0.9)
  // Every bulb of the tree falls on the mat in its own colour.
  const HUES = [
    '#ffd9a0',
    '#ffb0a0',
    '#ffe6b0',
    '#bfe6ff',
    '#ffd9a0',
    '#c8ffc0',
  ]
  for (let s = 28, k = 0; s < 124; s += 9, k++)
    for (const side of [-1, 1]) {
      const at = stage.onRoad(s, side * 6.5)
      stage.lamps.add(
        at.x,
        F + 12,
        at.z,
        HUES[(k + (side > 0 ? 3 : 0)) % 6],
        15,
        1.15,
      )
    }
}
