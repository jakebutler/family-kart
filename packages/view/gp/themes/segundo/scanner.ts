// What the X-ray machine finds in bags: bones and wires of light on its walls,
// suitcases on rollers, and a guard who watches a skeleton in a kart.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { actor, part } from '../../cast'
import { type Bag, KIND } from '../../mesh'
import { figure } from '../../people'
import { joint } from '../../rig'
import { ball, hoop, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Show } from './cast'
import { across, between, C } from './draw'
import { otto } from './things'

export const IN = S.hall + 3
export const OUT = S.xray - 1
/** From the middle of the road to the wall of the tunnel. */
export const halfway = (stage: Stage, s: number) => between(stage, s).rightW + 1

const TAU = Math.PI * 2
const CYAN = '#7fe9ff'
const MINT = '#8dffc4'
const AMBER = '#ffcf7a'
const PINK = '#ff9fcf'
const WHITE = '#e8fbff'

type Pen = {
  /** A line through points in the plane of the picture. */
  line(color: string, r: number, ...p: number[]): void
  /** A bone: a line with a knob at each end. */
  bone(color: string, r: number, ...p: number[]): void
  ring(color: string, r: number, x: number, y: number, wide: number): void
  dot(color: string, x: number, y: number, r: number): void
}

/** Draws with tubes of light, in metres, on the plane at `z`. */
function pen(b: Bag, far: boolean, z = 0.14): Pen {
  const sides = far ? 3 : 6
  const line: Pen['line'] = (color, r, ...p) => {
    const q: [number, number, number][] = []
    for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1], z])
    if (q.length === 2)
      b.tube(color, q[0][0], q[0][1], z, r, q[1][0], q[1][1], z, r, sides)
    else pipe(b, color, q, r, sides)
  }
  const dot: Pen['dot'] = (color, x, y, r) =>
    ball(b, color, x, y, z, r, r, far ? 6 : 12, far ? 4 : 8)
  return {
    line,
    dot,
    bone(color, r, ...p) {
      line(color, r, ...p)
      if (far) return
      const n = p.length
      for (const [x, y, ox, oy] of [
        [p[0], p[1], p[2], p[3]],
        [p[n - 2], p[n - 1], p[n - 4], p[n - 3]],
      ]) {
        const d = Math.hypot(ox - x, oy - y) || 1
        const [sx, sy] = [(-(oy - y) / d) * r * 1.1, ((ox - x) / d) * r * 1.1]
        dot(color, x + sx, y + sy, r * 1.45)
        dot(color, x - sx, y - sy, r * 1.45)
      }
    },
    ring(color, r, x, y, wide) {
      const n = far ? 8 : 22
      const q = Array.from({ length: n + 1 }, (_, i) => [
        x + Math.cos((i / n) * TAU) * wide,
        y + Math.sin((i / n) * TAU) * wide,
      ])
      line(color, r, ...q.flat())
    },
  }
}

/** A skull that looks out of the wall, with ears of its own. */
function skull(p: Pen, c: string, x: number, y: number, k: number) {
  p.ring(c, 0.05 * k, x, y, 0.42 * k)
  p.dot(c, x - 0.16 * k, y + 0.04 * k, 0.1 * k)
  p.dot(c, x + 0.16 * k, y + 0.04 * k, 0.1 * k)
  p.line(c, 0.03 * k, x - 0.2 * k, y - 0.2 * k, x + 0.2 * k, y - 0.2 * k)
  for (const u of [-0.12, 0, 0.12])
    p.line(c, 0.022 * k, x + u * k, y - 0.14 * k, x + u * k, y - 0.27 * k)
}

/** Ribs along a spine from (x, y) downward. */
function ribs(p: Pen, c: string, x: number, y: number, k: number, n = 4) {
  p.line(c, 0.05 * k, x, y, x, y - 0.24 * k * n - 0.1 * k)
  for (let i = 0; i < n; i++) {
    const w = (0.42 - Math.abs(i - 1.2) * 0.07) * k
    const h = y - (0.12 + i * 0.22) * k
    p.line(
      c,
      0.034 * k,
      x - w * 0.8,
      h - 0.14 * k,
      x - w,
      h - 0.02 * k,
      x,
      h + 0.05 * k,
      x + w,
      h - 0.02 * k,
      x + w * 0.8,
      h - 0.14 * k,
    )
  }
}

/** Pictures 4 m wide and 2.6 m high, about their middle. */
const FINDS: ((p: Pen) => void)[] = [
  // A cat, who had only wanted to see what a suitcase is like inside.
  (p) => {
    skull(p, CYAN, -0.9, 0.62, 1.15)
    for (const s of [-1, 1])
      p.line(
        CYAN,
        0.05,
        -0.9 + s * 0.46,
        0.84,
        -0.9 + s * 0.42,
        1.24,
        -0.9 + s * 0.14,
        1.08,
      )
    p.line(CYAN, 0.055, -0.6, 0.3, 0, 0.34, 0.6, 0.24, 1.1, 0.02)
    for (let i = 0; i < 6; i++)
      p.line(
        CYAN,
        0.034,
        -0.36 + i * 0.22,
        0.32,
        -0.42 + i * 0.22,
        -0.06,
        -0.3 + i * 0.22,
        -0.24,
      )
    p.line(CYAN, 0.05, 1.1, 0.02, 1.5, 0.3, 1.62, 0.8, 1.38, 1.1, 1.2, 0.94)
    for (const [x, y] of [
      [-0.46, 0.1],
      [-0.16, 0],
      [0.94, 0],
      [1.2, 0],
    ])
      p.bone(CYAN, 0.05, x, y - 0.1, x - 0.08, -0.62, x - 0.02, -1.06)
  },
  // Somebody packed a fish. It is as surprised as the guard.
  (p) => {
    p.ring(MINT, 0.05, -1.2, 0.2, 0.44)
    p.dot(MINT, -1.3, 0.32, 0.12)
    p.line(MINT, 0.055, -0.76, 0.2, 1.16, 0.2)
    for (let i = 0; i < 7; i++) {
      const h = 0.62 - Math.abs(i - 1.5) * 0.09
      p.line(
        MINT,
        0.04,
        -0.44 + i * 0.22,
        0.2 + h,
        -0.56 + i * 0.22,
        0.2,
        -0.44 + i * 0.22,
        0.2 - h,
      )
    }
    p.line(MINT, 0.05, 1.7, 0.86, 1.16, 0.2, 1.7, -0.46)
    p.line(AMBER, 0.05, -1.5, -0.92, 0.3, -0.92)
    p.line(AMBER, 0.05, -1.4, -0.7, 0.2, -0.7)
    p.line(AMBER, 0.05, 0.8, -1.02, 1.5, -1.02, 1.5, -0.7, 0.8, -0.7)
  },
  // A dinosaur, folded once.
  (p) => {
    p.line(
      AMBER,
      0.07,
      1.6,
      0.2,
      0.6,
      0.5,
      0.3,
      1.06,
      -0.5,
      1.16,
      -1.5,
      0.76,
      -1.6,
      0.44,
      -0.3,
      0.34,
    )
    p.line(AMBER, 0.07, -0.2, 0.2, -1.2, -0.16, -1.5, -0.1, -0.3, 0.34)
    for (let i = 0; i < 6; i++) {
      p.line(AMBER, 0.04, -1.5 + i * 0.2, 0.46, -1.42 + i * 0.2, 0.22)
      p.line(AMBER, 0.04, -1.36 + i * 0.19, -0.1, -1.3 + i * 0.19, 0.12)
    }
    p.dot(AMBER, -0.3, 0.8, 0.13)
    p.line(AMBER, 0.06, 0.6, 0.5, 1.0, -0.2, 1.1, -0.9)
    for (let i = 0; i < 4; i++)
      p.line(
        AMBER,
        0.04,
        0.7 + i * 0.09,
        0.32 - i * 0.24,
        0.36 + i * 0.09,
        0.02 - i * 0.24,
        0.5 + i * 0.09,
        -0.22 - i * 0.2,
      )
    p.bone(AMBER, 0.04, 0.4, -0.2, 0, -0.4, 0.08, -0.6)
  },
  // Rubber duck, trombone, and a banana for the way.
  (p) => {
    p.ring(CYAN, 0.055, -1.1, -0.36, 0.5)
    p.ring(CYAN, 0.055, -0.74, 0.44, 0.32)
    p.dot(CYAN, -0.66, 0.52, 0.08)
    p.line(CYAN, 0.055, -0.44, 0.5, -0.12, 0.38, -0.44, 0.3)
    p.line(AMBER, 0.055, 0.1, 0.9, 1.5, 0.9, 1.72, 0.72, 1.5, 0.54, 0.3, 0.54)
    p.line(AMBER, 0.055, 0.1, 0.9, -0.16, 1.2)
    p.line(AMBER, 0.055, 0.1, 0.9, -0.16, 0.66)
    p.line(PINK, 0.08, 0.2, -0.3, 0.4, -0.76, 0.9, -1, 1.44, -0.88)
    p.line(PINK, 0.05, 0.2, -0.3, 0.6, -0.56, 1, -0.7, 1.44, -0.88)
  },
  // Little brother. He did not want to stay at home.
  (p) => {
    skull(p, WHITE, -0.1, 0.84, 0.95)
    ribs(p, WHITE, -0.1, 0.4, 0.85)
    p.bone(WHITE, 0.055, -0.46, 0.28, -0.96, 0.02)
    p.bone(WHITE, 0.05, -0.96, 0.02, -1.24, 0.74)
    for (let i = 0; i < 4; i++)
      p.line(
        WHITE,
        0.03,
        -1.24,
        0.78,
        -1.44 + i * 0.13,
        1.1 - Math.abs(i - 1.5) * 0.05,
      )
    p.bone(WHITE, 0.055, 0.26, 0.28, 0.6, -0.2)
    p.bone(WHITE, 0.05, 0.6, -0.2, 0.2, -0.36)
    for (const s of [-1, 1]) {
      p.bone(WHITE, 0.06, -0.1 + s * 0.2, -0.56, -0.1 + s * 0.8, -0.44)
      p.bone(WHITE, 0.055, -0.1 + s * 0.8, -0.44, -0.1 + s * 0.56, -1.08)
    }
    p.ring(PINK, 0.05, 1.35, -0.5, 0.4)
    p.line(PINK, 0.05, 1.35, -0.1, 1.35, 0.7)
  },
  // A dog who has eaten three bones and a clock.
  (p) => {
    skull(p, MINT, -1.2, 0.5, 1)
    p.line(MINT, 0.05, -1.56, 0.72, -1.74, 1.16, -1.36, 0.92)
    p.line(MINT, 0.05, -0.84, 0.72, -0.66, 1.16, -1.04, 0.92)
    p.line(MINT, 0.06, -0.86, 0.3, 0, 0.44, 0.9, 0.36, 1.5, 0.94)
    for (let i = 0; i < 5; i++)
      p.line(
        MINT,
        0.035,
        -0.5 + i * 0.3,
        0.42,
        -0.62 + i * 0.3,
        -0.1,
        -0.46 + i * 0.3,
        -0.38,
      )
    p.bone(AMBER, 0.05, -0.3, 0.12, 0.14, 0.02)
    p.bone(AMBER, 0.05, -0.2, -0.16, 0.26, -0.22)
    p.ring(AMBER, 0.04, 0.6, 0, 0.22)
    p.line(AMBER, 0.03, 0.6, 0.14, 0.6, 0, 0.7, -0.06)
    for (const x of [-0.7, -0.4, 0.9, 1.2])
      p.bone(MINT, 0.05, x, 0.02, x + 0.06, -0.56, x - 0.04, -1.08)
  },
  // Grandpa's teeth, both halves, and his alarm clock.
  (p) => {
    for (const s of [-1, 1]) {
      const y = 0.1 + s * 0.42
      p.line(
        PINK,
        0.07,
        -1.7,
        y,
        -1.4,
        y + s * 0.34,
        -0.7,
        y + s * 0.44,
        0,
        y + s * 0.34,
        0.3,
        y,
      )
      for (let i = 0; i < 7; i++) {
        const x = -1.5 + i * 0.27
        p.line(WHITE, 0.09, x, y + s * 0.16, x, y - s * 0.16)
      }
    }
    p.ring(CYAN, 0.055, 1.2, 0, 0.5)
    p.line(CYAN, 0.045, 1.2, 0.34, 1.2, 0, 1.42, -0.12)
    p.line(CYAN, 0.05, 0.84, 0.42, 0.7, 0.66)
    p.line(CYAN, 0.05, 1.56, 0.42, 1.7, 0.66)
    p.dot(CYAN, 0.84, 0.62, 0.14)
    p.dot(CYAN, 1.56, 0.62, 0.14)
  },
  // A snowman, who hopes that this will not take long.
  (p) => {
    p.ring(WHITE, 0.055, -0.4, -0.5, 0.6)
    p.ring(WHITE, 0.055, -0.4, 0.42, 0.4)
    p.ring(WHITE, 0.055, -0.4, 1, 0.26)
    p.line(AMBER, 0.05, -0.36, 1, 0.1, 0.92, -0.36, 0.9)
    for (const y of [-0.6, -0.3, 0.32, 0.52]) p.dot(CYAN, -0.4, y, 0.06)
    p.bone(CYAN, 0.045, -0.76, 0.5, -1.3, 0.9)
    p.bone(CYAN, 0.045, -0.04, 0.5, 0.5, 0.2)
    // The ice packs that he brought.
    for (const [x, y] of [
      [1.1, -0.7],
      [1.1, 0.1],
    ]) {
      p.line(CYAN, 0.045, x - 0.4, y - 0.3, x + 0.4, y - 0.3)
      p.line(CYAN, 0.045, x + 0.4, y - 0.3, x + 0.4, y + 0.3)
      p.line(CYAN, 0.045, x + 0.4, y + 0.3, x - 0.4, y + 0.3)
      p.line(CYAN, 0.045, x - 0.4, y + 0.3, x - 0.4, y - 0.3)
      p.line(WHITE, 0.03, x - 0.2, y, x + 0.2, y)
      p.line(WHITE, 0.03, x, y - 0.2, x, y + 0.2)
    }
  },
]

/** The outline of a suitcase with a handle, about its middle. */
function outline(p: Pen, w: number, h: number, r: number) {
  const q: number[] = []
  const k = Math.min(w, h) * 0.2
  for (const [sx, sy, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (let i = 0; i <= 3; i++) {
      const a = ((a0 + i / 3) * Math.PI) / 2
      q.push(sx * (w / 2 - k) + Math.cos(a) * k)
      q.push(sy * (h / 2 - k) + Math.sin(a) * k)
    }
  p.line('#3fa8d8', r, ...q, q[0], q[1])
  const t = h / 2
  p.line(
    '#3fa8d8',
    r,
    -w * 0.13,
    t,
    -w * 0.11,
    t + h * 0.1,
    w * 0.11,
    t + h * 0.1,
    w * 0.13,
    t,
  )
}

/** Wide screens on both walls: a different bag in every one. */
export function* screens(stage: Stage) {
  let i = 0
  for (let s = IN + 4.5; s < OUT - 2; s += 6, i++) {
    for (const side of [-1, 1]) {
      const n = (i * 2 + (side > 0 ? 1 : 0)) % FINDS.length
      const at = across(stage, s, side * (halfway(stage, s) - 0.06))
      stage.stand(
        at,
        (b, far) => {
          b.kind = KIND.gloss
          b.box('#dfe6ea', 0, 2.42, -0.02, 5.1, 3.72, 0.12)
          b.box(n % 2 ? C.orange : C.teal, 0, 0.44, 0.03, 5.1, 0.2, 0.16)
          b.kind = KIND.plain
          b.glow = 0.5
          b.box('#0a3350', 0, 2.48, 0.05, 4.8, 3.32, 0.06)
          b.glow = 0.9
          const from = b.pos.length
          const p = pen(b, far)
          outline(p, 4.5, 2.9, 0.045)
          FINDS[n](p)
          b.rework(from, (v) => v.set(v.x * 0.98, v.y * 0.94 + 2.34, v.z))
          // Three lamps say what the machine thinks of it.
          for (let k = 0; k < 3; k++)
            ball(
              b,
              ['#4dff7a', '#ffc42e', '#ff4636'][k],
              2.1 - k * 0.3,
              0.44,
              0.13,
              0.09,
              0.09,
              10,
              6,
            )
          b.glow = 0
        },
        1,
        (side * Math.PI) / 2,
      )
    }
    yield 'scans'
  }
  // Rollers along both walls, and lead curtains half-way.
  for (let s = IN + 0.6; s < OUT; s += 4)
    for (const side of [-1, 1])
      stage.stand(
        across(stage, s + 1.6, side * (halfway(stage, s) - 0.62)),
        (b, far) => {
          b.kind = KIND.steel
          b.box('#5b6675', 0, 0.02, 0, 1.24, 0.1, 4)
          for (let k = 0; k < (far ? 3 : 8); k++) {
            const z = -1.8 + k * (far ? 1.6 : 0.5)
            b.tube(
              '#dfe6ea',
              -0.54,
              0.13,
              z,
              0.13,
              0.54,
              0.13,
              z,
              0.13,
              far ? 5 : 12,
            )
          }
          b.kind = KIND.gloss
          for (const e of [-1, 1])
            b.box(C.yellow, e * 0.62, 0.14, 0, 0.1, 0.28, 4)
        },
      )
  for (const s of [IN + 11, IN + 21]) {
    const w = halfway(stage, s)
    stage.stand(across(stage, s, 0), (b, far) => {
      b.kind = KIND.gloss
      b.box(C.yellow, 0, 4.92, 0, w * 2 - 2, 0.22, 0.3)
      const n = far ? 7 : 22
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * (w * 2 - 2.6)
        // Longest at the walls, so that helmets and lenses pass below.
        const long = 0.7 + 1.5 * (Math.abs(x) / w) ** 2
        const wide = (w * 2 - 2.6) / n - 0.08
        b.sway = 0.35
        b.phase = i * 0.37
        b.kind = KIND.rubber
        b.box(
          i % 2 ? '#1c3550' : '#24476a',
          x,
          4.84 - long / 2,
          0,
          wide,
          long,
          0.06,
        )
        b.kind = KIND.plain
        b.glow = 0.8
        b.box(CYAN, x, 4.84 - long, 0, wide, 0.09, 0.08)
        b.glow = 0
      }
      b.sway = 0
    })
  }
  yield 'curtains'
}

/** What the guard sees: somebody in a kart, down to the last bone. */
function racer(p: Pen) {
  const c = WHITE
  // The kart: a frame of pipes, two wheels, a wheel to steer by, an engine.
  for (const x of [-1.5, 1.4]) {
    p.ring(CYAN, 0.07, x, -1, 0.52)
    p.ring(CYAN, 0.04, x, -1, 0.16)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      p.line(
        CYAN,
        0.03,
        x + Math.cos(a) * 0.16,
        -1 + Math.sin(a) * 0.16,
        x + Math.cos(a) * 0.5,
        -1 + Math.sin(a) * 0.5,
      )
    }
  }
  p.line(CYAN, 0.05, -2, -0.6, -1.4, -0.36, 0.2, -0.94, 1.4, -0.4, 2.1, -0.56)
  p.line(CYAN, 0.05, -1.5, -1, 0.2, -1.1, 1.4, -1)
  p.line(CYAN, 0.05, -0.72, -0.76, -0.94, 0.2)
  p.line(CYAN, 0.045, 0.96, -0.56, 0.52, 0.1)
  p.line(CYAN, 0.06, 0.38, -0.12, 0.66, 0.34)
  p.line(PINK, 0.05, -1.9, -0.36, -1.9, 0.02, -1.3, 0.02, -1.3, -0.36)
  // The driver.
  skull(p, c, -0.34, 1.18, 1.25)
  for (const s of [-1, 1]) p.ring(c, 0.05, -0.34 + s * 0.52, 1.62, 0.2)
  ribs(p, c, -0.4, 0.6, 0.86, 4)
  p.bone(c, 0.05, -0.2, 0.44, 0.1, 0)
  p.bone(c, 0.05, 0.1, 0, 0.5, 0.18)
  p.bone(c, 0.06, -0.36, -0.5, 0.4, -0.3)
  p.bone(c, 0.055, 0.4, -0.3, 0.86, -0.8)
  // A rubber duck rides in the boot. Nobody has declared it.
  p.ring(AMBER, 0.045, -1.62, 0.24, 0.24)
  p.ring(AMBER, 0.045, -1.46, 0.62, 0.16)
  p.line(AMBER, 0.045, -1.3, 0.64, -1.12, 0.58, -1.3, 0.54)
}

/** The desk behind the machine, with a screen as big as a garage door. */
export function guard(stage: Stage) {
  const at = across(stage, S.xray + 7, -(halfway(stage, S.xray + 7) + 4.2), 0)
  at.y = stage.sample(S.xray + 7).y
  stage.stand(
    at,
    (b, far) => {
      otto(b, far, 2.7, 0, 2.5, 0.9)
      b.kind = KIND.gloss
      // Desk, legs and the housing of the screen.
      b.box('#f4f6f7', 0, 0.6, 0.2, 7, 1.2, 1.5)
      b.box(C.teal, 0, 1.24, 0.2, 7.2, 0.12, 1.7)
      b.box('#f4f6f7', 0, 3.86, -0.36, 6.4, 5, 0.6)
      b.box(C.orange, 0, 6.5, -0.36, 6.7, 0.36, 0.8)
      b.kind = KIND.plain
      b.glow = 0.45
      b.box('#0a3350', 0, 3.94, -0.04, 5.9, 4.4, 0.06)
      b.glow = 0.95
      const from = b.pos.length
      const p = pen(b, far, 0.1)
      racer(p)
      b.rework(from, (v) => v.set(v.x * 1.18, v.y * 1.18 + 3.84, v.z))
      for (let i = 0; i < 9; i++)
        ball(
          b,
          i % 2 ? '#ffc42e' : '#ff4636',
          -2.8 + i * 0.7,
          6.5,
          0.08,
          0.13,
          0.13,
          10,
          6,
        )
      b.glow = 0
      if (far) return
      b.kind = KIND.gloss
      for (let i = 0; i < 8; i++)
        b.box(
          [C.red, C.yellow, C.teal, '#dfe6ea'][i % 4],
          -2.4 + (i % 4) * 0.3,
          1.34,
          0.5 - Math.floor(i / 4) * 0.3,
          0.2,
          0.1,
          0.2,
        )
      hoop(b, C.red, 2.1, 1.45, 0.5, 0.16, 0.05, 0.05, 16)
      // He points at the screen and cannot believe it.
      figure(b, {
        x: -3.6,
        z: 1.7,
        turn: 0.5,
        size: 1.3,
        hands: [
          [0.5, 1.6, 0.05],
          [-0.12, 1.36, 0.36],
        ],
        hat: 'cap',
        sleeves: 'long',
        legs: 'long',
        top: '#24406b',
        pants: '#1b2c49',
        hair: '#24406b',
        seed: 41,
      })
    },
    1,
    -0.5,
  )
}

/** Bags on the rollers, as bones, and a line of light that looks for them. */
export function finds(stage: Stage, phone: boolean): Show {
  const COUNT = 8
  const mid = between(stage, (IN + OUT) / 2)
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (let i = 0; i < COUNT; i++)
        joint(root, 0, 0, 0, (b) => {
          b.kind = KIND.plain
          b.glow = 0.9
          const from = b.pos.length
          for (const z of [-0.3, 0.3]) outline(pen(b, far, z), 4.5, 2.9, 0.07)
          FINDS[(i * 3 + 2) % FINDS.length](pen(b, far, 0))
          b.rework(from, (v) => v.set(v.x * 0.42, v.y * 0.42 + 0.92, v.z * 1.1))
          b.glow = 0
        }).name = `bag${i}`
      const w = halfway(stage, (IN + OUT) / 2)
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.plain
        b.glow = 1
        for (const s of [-1, 1])
          b.box('#d8fbff', s * (w - 1.36), 2.4, 0, 0.05, 4.8, 0.14)
        b.box('#d8fbff', 0, 4.8, 0, w * 2 - 2.7, 0.05, 0.14)
        b.box('#7fe9ff', 0, 0.045, 0, w * 2 - 2.7, 0.03, 0.2)
        b.glow = 0
      }).name = 'line'
      return root
    },
    phone,
    22,
  )
  a.at.set(mid.x, mid.y, mid.z)
  a.reach = 110
  const long = OUT - IN - 2
  return {
    a,
    play(f) {
      a.live = true
      for (let i = 0; i < COUNT; i++) {
        const side = i % 2 ? 1 : -1
        const d = (f.t * 3.4 + (i * long) / COUNT) % long
        const s = IN + 1 + d
        const p = across(stage, s, side * (halfway(stage, s) - 0.62))
        const o = part(a.rig.root, `bag${i}`)
        o.position.set(p.x, p.y + 0.24, p.z)
        o.rotation.y = -p.yaw - (side * Math.PI) / 2
        o.scale.setScalar(Math.min(1, d, long - d) + 0.001)
      }
      const u = (f.t * 0.42) % 1
      const s = OUT - 0.6 - (OUT - IN - 1.2) * u
      const p = across(stage, s, 0)
      const o = part(a.rig.root, 'line')
      o.position.set(p.x, p.y, p.z)
      o.rotation.y = -p.yaw
    },
  }
}
