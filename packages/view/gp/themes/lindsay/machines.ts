// Machines that move: the packer, the juicer, belts, stamps and canvas.
import type { Role } from '../../cast'
import { part } from '../../cast'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import { orange, TAU } from './actors'
import { folk } from './folk'
import { crate } from './models'
import { INK, ORANGE, RED, RUST, WHITE, YOLK } from './place'
import { PRESS } from './squeezer'
import { duck } from './works'

const PITH = '#fff1cf'
const FLESH = ['#ffa62e', '#ff962a']

/** Half an orange, hollow, open toward +y. Its rim is at y = 0. */
function halfShell(b: Bag, far: boolean, r: number) {
  const n = far ? 12 : 32
  const m = far ? 5 : 9
  const out = Array.from({ length: m + 1 }, (_, i) => {
    const a = (i / m) * (Math.PI / 2)
    return [Math.sin(a) * r, -Math.cos(a) * r] as const
  })
  b.kind = KIND.peel
  lathe(b, (_, k) => (k % 7 ? ORANGE : '#fb7d14'), 0, 0, 0, out, n)
  b.kind = KIND.plain
  lathe(
    b,
    (_, k) => (k % 3 ? PITH : '#ffe3a8'),
    0,
    0,
    0,
    [
      [r, 0],
      [r * 0.86, 0],
      ...[...out].reverse().map(([x, y]) => [x * 0.86, y * 0.86] as const),
    ],
    n,
  )
}

/**
 * Two halves of an orange that clap together round every kart, the arms that
 * drive them, cogs, and the drum that puts the sticker on.
 */
export function packer(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (const e of [-1, 1]) {
    const g = joint(root, e * 5, 2, 0, (b) => {
      const from = b.pos.length
      halfShell(b, far, 2.5)
      b.rework(from, (v) => v.set(-e * v.y, v.x, v.z))
      b.kind = KIND.chrome
      b.tube('#eef4f5', e * 2.3, 0, 0, 0.5, e * 9, 0, 0, 0.5, far ? 6 : 14)
      b.kind = KIND.gloss
      b.tube(RED, e * 2.2, 0, 0, 1.1, e * 3, 0, 0, 0.9, far ? 6 : 14)
      b.tube(RED, e * 5.6, 0, 0, 0.9, e * 9, 0, 0, 0.9, far ? 6 : 14)
      b.kind = KIND.plain
    })
    g.name = e < 0 ? 'left' : 'right'
    joint(root, e * 9.3, 2.7, 10.7, (b) => {
      b.kind = KIND.steel
      b.tube('#e8a02e', 0, 0, -0.2, 1.5, 0, 0, 0.2, 1.5, far ? 8 : 20)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU
        b.box(
          '#e8a02e',
          Math.cos(a) * 1.62,
          Math.sin(a) * 1.62,
          0,
          0.46,
          0.4,
          0.4,
          { z: a },
        )
      }
      b.kind = KIND.gloss
      b.tube(RED, 0, 0, 0.2, 0.5, 0, 0, 0.42, 0.4, 10)
      if (!far)
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU
          b.tube(
            INK,
            Math.cos(a),
            Math.sin(a),
            0.2,
            0.26,
            Math.cos(a),
            Math.sin(a),
            0.24,
            0.26,
            10,
          )
        }
      b.kind = KIND.plain
    }).name = e < 0 ? 'cog0' : 'cog1'
  }
  // The drum carries stickers, and turns as fast as karts come.
  joint(root, 0, 6.4, 10.2, (b) => {
    b.kind = KIND.gloss
    b.tube('#2f86c9', -2.6, 0, 0, 0.95, 2.6, 0, 0, 0.95, far ? 8 : 20)
    b.kind = KIND.plain
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 5; i++) {
        const a = (k / 6) * TAU
        const x = -2 + i
        const [c, s] = [Math.cos(a), Math.sin(a)]
        b.tube(WHITE, x, c * 0.9, s * 0.9, 0.36, x, c * 1, s * 1, 0.36, 12)
        b.tube(
          RED,
          x,
          c * 0.95,
          s * 0.95,
          0.24,
          x,
          c * 1.03,
          s * 1.03,
          0.24,
          10,
        )
      }
  }).name = 'drum'
  return root
}

/** How far the halves are apart, `t` seconds after somebody got in. */
export function clap(t: number) {
  if (t < 0.16) return 0
  if (t < 0.9) {
    const u = (t - 0.16) / 0.74
    return u * u * (3 - 2 * u)
  }
  return 1
}

/** The reamer, ribbed and pointed, and the half that is pressed on it. */
export function reamer(far: boolean) {
  const { r } = PRESS
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    // Twelve ribs that run up to the tip.
    b.kind = KIND.gloss
    const n = far ? 24 : 72
    const rows = far ? 5 : 11
    const grid: number[][] = []
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      const w = r * 0.8 * Math.pow(1 - u, 0.62)
      grid.push(
        Array.from({ length: n + 1 }, (_, k) => {
          const a = (k / n) * TAU
          const rib = Math.cos(a * 12)
          const q = w * (1 + 0.1 * rib * (1 - u * 0.6))
          return b.vert(
            Math.cos(a + u * 0.5) * q,
            u * 8.4,
            Math.sin(a + u * 0.5) * q,
            ink(rib > 0.2 ? '#fff6e2' : '#ffd890'),
            rib > 0.2 ? 1.02 : 0.86,
          )
        }),
      )
    }
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < n; k++)
        b.quad(grid[i][k + 1], grid[i][k], grid[i + 1][k + 1], grid[i + 1][k])
    b.kind = KIND.plain
  }).name = 'reamer'
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 14 : 40
    const from = b.pos.length
    halfShell(b, far, r * 0.93)
    b.rework(from, (v) => v.set(v.x, -v.y, -v.z))
    // Its flesh, around the hole that the reamer has made.
    b.kind = KIND.gloss
    b.glow = 0.16
    for (let k = 0; k < n; k++) {
      const [a0, a1] = [(k / n) * TAU, ((k + 1) / n) * TAU]
      const seg = Math.floor((k / n) * 10)
      const edge = Math.floor(((k + 1) / n) * 10) !== seg
      const c = ink(edge ? PITH : FLESH[seg % 2])
      const at = (a: number, q: number, y: number) =>
        b.vert(Math.cos(a) * r * q, y, Math.sin(a) * r * q, c)
      const v = [
        at(a0, 0.84, 0.02),
        at(a1, 0.84, 0.02),
        at(a0, 0.5, 2.2),
        at(a1, 0.5, 2.2),
      ]
      b.quad(v[0], v[1], v[2], v[3])
    }
    b.glow = 0
    // The claw that holds it.
    b.kind = KIND.chrome
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4
      const at = (q: number, y: number) =>
        [Math.cos(a) * r * q, y, Math.sin(a) * r * q] as const
      pipe(
        b,
        '#e8eef0',
        [
          at(0.12, r * 1.16),
          at(0.5, r * 0.98),
          at(0.86, r * 0.62),
          at(0.99, r * 0.26),
        ],
        0.5,
        far ? 4 : 9,
      )
    }
    b.kind = KIND.gloss
    b.tube(RED, 0, r * 0.98, 0, 2.4, 0, r * 1.2, 0, 2, n)
    b.kind = KIND.chrome
    b.tube('#eef4f5', 0, r * 1.1, 0, 1.1, 0, r * 2.1, 0, 1.1, n)
    b.kind = KIND.plain
  }).name = 'half'
  return root
}

/** Arrows on the belts. Each one is a joint of its own that rides along. */
export const ARROWS = 34
export function arrows(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (const [key, color, edge] of [
    ['e', YOLK, '#ff7a1a'],
    ['n', '#8fc4e6', '#dff0fa'],
  ] as const)
    for (let i = 0; i < ARROWS; i++)
      joint(root, 0, 0, 0, (b) => {
        b.glow = key === 'e' ? 0.35 : 0.1
        b.kind = KIND.rubber
        // A chevron that points up the belt, which is -z.
        for (const s of [-1, 1]) {
          b.box(color, s * 1.25, 0.05, 0.4, 2.9, 0.05, 0.72, { y: -s * 0.62 })
          if (!far)
            b.box(edge, s * 1.25, 0.045, 1.05, 2.9, 0.04, 0.2, { y: -s * 0.62 })
        }
        b.glow = 0
        b.kind = KIND.plain
      }).name = `${key}${i}`
  return root
}

/** Crates of fruit that hang from a chain and ride along the wall. */
export const HOOKS = 14
export function chain(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < HOOKS; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.steel
      b.tube('#5d6875', 0, 1.7, 0, 0.05, 0, 3, 0, 0.05, 4)
      for (const x of [-0.7, 0.7])
        b.tube('#5d6875', 0, 1.8, 0, 0.04, x, 0.8, 0, 0.04, 4)
      b.kind = KIND.plain
      crate(b, far, 1, true, i)
    }).name = `h${i}`
  return root
}

/** Oranges on their way down the tower of chutes. */
export const ROLLERS = 26
export function rollers(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < ROLLERS; i++)
    joint(root, 0, 0, 0, (b) => orange(b, far, 0.62 + hash(i) * 0.3)).name =
      `o${i}`
  return root
}

/** An office stamp as big as a kart, with a wooden handle. */
function stamp(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 10 : 26
    b.kind = KIND.rubber
    b.tube('#d8382e', 0, 0.02, 0, 1.75, 0, 0.3, 0, 1.75, n)
    b.kind = KIND.wood
    lathe(
      b,
      (ring) => (ring === 2 ? YOLK : ring < 2 ? '#c98d52' : '#e2a765'),
      0,
      0.3,
      0,
      [
        [1.95, 0],
        [1.95, 0.55],
        [1.4, 0.8],
        [1.4, 0.95],
        [0.55, 1.35],
        [0.42, 2.2],
        [0.7, 3],
        [0.95, 3.5],
        [0.7, 4.05],
        [0, 4.25],
      ],
      n,
    )
    b.kind = KIND.chrome
    b.tube('#eef4f5', 0, 4.2, 0, 0.42, 0, 10, 0, 0.42, far ? 6 : 14)
    b.kind = KIND.plain
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU
      b.box(
        i % 2 ? YOLK : INK,
        Math.cos(a) * 1.93,
        0.58,
        Math.sin(a) * 1.93,
        0.5,
        0.36,
        0.16,
        { y: -a + Math.PI / 2 },
      )
    }
  }).name = 'head'
  return root
}

function forklift(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const g = joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    b.box(YOLK, 0, 0.75, -0.3, 1.7, 0.8, 2.2)
    b.box('#e8a02e', 0, 1.15, -1.15, 1.7, 0.7, 0.8)
    b.box(INK, 0, 0.42, 0, 1.8, 0.3, 2.6)
    b.kind = KIND.steel
    for (const x of [-0.75, 0.75])
      for (const z of [-0.9, 0.6]) b.box(INK, x, 1.9, z, 0.1, 1.7, 0.1)
    b.kind = KIND.gloss
    b.box(YOLK, 0, 2.8, -0.15, 1.8, 0.12, 1.9)
    for (const x of [-0.55, 0.55]) b.box('#4a525e', x, 1.8, 1.1, 0.16, 3.4, 0.2)
    b.kind = KIND.rubber
    for (const x of [-0.8, 0.8])
      for (const z of [-0.85, 0.8])
        b.tube(
          '#22262e',
          x - 0.16,
          0.42,
          z,
          0.42,
          x + 0.16,
          0.42,
          z,
          0.42,
          far ? 7 : 16,
        )
    b.kind = KIND.plain
    b.glow = 1
    ball(b, '#ff8a1a', 0, 3, -0.6, 0.2, undefined, 8, 5)
    b.glow = 0
    const from = b.pos.length
    folk(b, far, { seed: 12, sit: true, pose: 'hold', hat: ORANGE, size: 0.9 })
    b.rework(from, (v) => v.set(v.x, v.y + 1.15, v.z - 0.35))
  })
  g.name = 'truck'
  joint(g, 0, 0, 0, (b) => {
    b.kind = KIND.steel
    for (const x of [-0.45, 0.45]) b.box('#5d6875', x, 0.3, 2, 0.16, 0.1, 1.7)
    b.kind = KIND.plain
    for (let y = 0; y < 2; y++) {
      const from = b.pos.length
      crate(b, far, 1.25, y === 1, y + 4)
      b.rework(from, (v) => v.set(v.x, v.y + 0.38 + y * 1.1, v.z + 2.1))
    }
  }).name = 'forks'
  return root
}

/** Striped sailcloth on springs. It dips and throws. */
function canvas(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0.42, 0, (b) => {
    const n = far ? 4 : 10
    const w = 2.7
    b.kind = KIND.fabric
    const dip = (u: number, v: number) => -0.7 * (1 - u * u) * (1 - v * v)
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++) {
        const u = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1]
        const v = [(k / n) * 2 - 1, ((k + 1) / n) * 2 - 1]
        const [mu, mv] = [(u[0] + u[1]) / 2, (v[0] + v[1]) / 2]
        const arrow =
          Math.abs(mu) < 0.62 && Math.abs(mv - Math.abs(mu) + 0.35) < 0.28
        const c = ink(
          arrow
            ? WHITE
            : Math.max(Math.abs(mu), Math.abs(mv)) > 0.8
              ? RED
              : (i >> 1) % 2
                ? '#ff9a2a'
                : ORANGE,
        )
        const q = [
          [u[0], v[1]],
          [u[1], v[1]],
          [u[0], v[0]],
          [u[1], v[0]],
        ].map(([a, d]) => b.vert(a * w, dip(a, d), d * w, c))
        b.quad(q[0], q[1], q[2], q[3])
      }
    b.kind = KIND.plain
  }).name = 'cloth'
  joint(root, 0, 0.42, 0, (b) => {
    b.kind = KIND.steel
    for (let i = 0; i < (far ? 0 : 5); i++)
      for (const s of [-1, 1]) {
        const x = -2.2 + i * 1.1
        b.tube('#dfe7ea', x, 0, s * 2.62, 0.06, x, -0.1, s * 2.95, 0.06, 4)
        b.tube('#dfe7ea', s * 2.62, 0, x, 0.06, s * 2.95, -0.1, x, 0.06, 4)
      }
    b.kind = KIND.plain
  })
  return root
}

/** Two tractor tyres and a hat that lights up. */
function tyres(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const lie = (b: Bag, y: number, r: number, c: string) => {
    const from = b.pos.length
    b.kind = KIND.rubber
    hoop(b, '#262b35', 0, 0, 0, r, 0.52, 0.86, far ? 10 : 26)
    if (!far)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU
        b.box(
          '#171b22',
          (i % 2) * 0.3 - 0.15,
          Math.sin(a) * r,
          Math.cos(a) * r,
          0.4,
          0.18,
          0.2,
          { x: -a },
        )
      }
    b.kind = KIND.gloss
    hoop(b, c, 0, 0, 0, r * 0.6, 0.16, 0.9, far ? 8 : 20)
    b.kind = KIND.plain
    b.rework(from, (v) => v.set(v.y, v.x + y, v.z))
  }
  joint(root, 0, 0, 0, (b) => lie(b, 0.45, 1.42, YOLK)).name = 'low'
  const top = joint(root, 0, 0, 0, (b) => lie(b, 1.3, 1.28, RED))
  top.name = 'ring'
  joint(root, 0, 1.75, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (_, k) => (k % 4 < 2 ? ORANGE : WHITE),
      0,
      0,
      0,
      [
        [1.1, 0],
        [0.98, 0.3],
        [0.5, 0.62],
        [0, 0.7],
      ],
      far ? 10 : 24,
    )
    b.kind = KIND.plain
    b.glow = 0.9
    ball(b, '#ffd24a', 0, 0.72, 0, 0.32, undefined, 10, 6)
    b.glow = 0
  }).name = 'cap'
  return root
}

/** A padded post painted like a stick of barley sugar, with an orange on top. */
function post(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 8 : 20
    b.kind = KIND.rubber
    for (let i = 0; i < 6; i++)
      b.tube(
        i % 2 ? WHITE : RUST,
        0,
        i * 0.5,
        0,
        0.74,
        0,
        i * 0.5 + 0.5,
        0,
        0.74,
        n,
      )
    b.kind = KIND.plain
  }).name = 'ring'
  joint(root, 0, 3.5, 0, (b) => orange(b, far, 0.8)).name = 'cap'
  return root
}

/** A bath duck in a swimming ring. It is much too big for any bath. */
function bather(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 12 : 30
    b.kind = KIND.gloss
    for (let i = 0; i < n; i++) {
      const [a, e] = [(i / n) * TAU, ((i + 1.05) / n) * TAU]
      b.tube(
        Math.floor((i / n) * 10) % 2 ? RED : WHITE,
        Math.cos(a) * 0.86,
        0.5,
        Math.sin(a) * 0.86,
        0.36,
        Math.cos(e) * 0.86,
        0.5,
        Math.sin(e) * 0.86,
        0.36,
        far ? 5 : 12,
        false,
      )
    }
    b.kind = KIND.plain
    const top = b.pos.length
    duck(b, far, true)
    // The bath ducks of the works face +z, as this one must.
    b.rework(top, (v) => v.set(v.x * 0.72, v.y * 0.72 + 0.4, v.z * 0.72))
  }).name = 'ring'
  joint(root, 0, 0, 0).name = 'cap'
  return root
}

const boing: Role['play'] = (o, p, f) => {
  const hit = f.struck?.(p.id) ?? 0
  const w = 1 + Math.sin(hit * Math.PI) * 0.32
  part(o, 'ring').scale.set(w, 1 / w, w)
  const cap = part(o, 'cap')
  cap.scale.setScalar(1 + hit * 0.2)
  cap.rotation.y = f.t * 0.6 + p.id
  cap.rotation.z = Math.sin(f.t * 30) * hit * 0.4
}

/** Those that belong to a hazard. */
export const machineRoles: Record<string, Role> = {
  stamp: {
    make: stamp,
    radius: 11,
    reach: 80,
    always: true,
    play(o, p, f, m) {
      // It falls like a stone and rises on its piston.
      if (p.active) m.a = p.y
      else {
        m.a ||= p.y
        m.a += (p.y - m.a) * Math.min(1, f.dt * 3.4)
      }
      o.position.y = m.a
      o.position.x += p.cue ? Math.sin(f.t * 50) * 0.05 : 0
    },
  },
  forklift: {
    make: forklift,
    radius: 4,
    reach: 110,
    always: true,
    play(o, p, f, m) {
      // It drives there and backs up again, beeping.
      o.rotation.y = -p.yaw - Math.PI / 2
      part(o, 'truck').rotation.z = Math.sin(f.t * 11) * 0.012
      part(o, 'forks').position.y = 0.25 + Math.sin(f.t * 0.9) * 0.22
      m.a = p.vLat
    },
  },
  canvas: {
    make: canvas,
    radius: 4,
    reach: 130,
    always: true,
    play(o, p, f) {
      const hit = f.struck?.(p.id) ?? 0
      const cloth = part(o, 'cloth')
      cloth.scale.y =
        1 + Math.sin(f.t * 2 + p.id) * 0.12 - Math.sin(hit * 9) * hit * 2.4
    },
  },
  tyre: { make: tyres, radius: 3, always: true, reach: 170, play: boing },
  duck: {
    make: bather,
    radius: 3,
    always: true,
    reach: 120,
    play(o, p, f, m) {
      boing(o, p, f, m)
      const g = part(o, 'ring')
      g.position.y = Math.sin(f.t * 2.6 + p.id) * 0.12
      g.rotation.set(
        Math.sin(f.t * 1.9 + p.id) * 0.08,
        Math.sin(f.t * 0.7 + p.id) * 0.5,
        Math.cos(f.t * 2.2 + p.id) * 0.08,
      )
    },
  },
  post: { make: post, radius: 4.4, always: true, reach: 170, play: boing },
}
