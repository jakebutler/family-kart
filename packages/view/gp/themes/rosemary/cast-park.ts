import * as T from 'three'
import { colors } from '../../../../contracts'
import { keeperS } from '../../../../gp/loose'
import type { GpGoal } from '../../../../gp/types'
import { type Actor, actor, type Role } from '../../cast'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import {
  abs,
  boing,
  brass,
  type Clay,
  clamp,
  cloth,
  cos,
  fuzz,
  gaze,
  get,
  glow,
  hypot,
  letters,
  limb,
  MAT,
  max,
  min,
  model,
  named,
  paint,
  PI,
  rubber,
  sin,
  split,
  sway,
  toward,
  type Triple,
  wire,
  wood,
} from './critter'
import { dance } from './cast-town'
import { glassy, lurker } from './cast-home'
import { R, ROOM } from './layout'
import { RUN, TOWER } from './playmat'
import { avocado, gopher } from './sports'

/**
 * The ball games: balls, goals and their keeper, the pitching machine, the
 * batter whose bat sends everybody home, and the boards that count.
 */

// ----------------------------------------------------------------- the balls

const PHI = (1 + Math.sqrt(5)) / 2
const MIDS = [1, -1].flatMap((a) =>
  [PHI, -PHI].flatMap((b) => [
    new T.Vector3(0, a, b).normalize(),
    new T.Vector3(a, b, 0).normalize(),
    new T.Vector3(b, 0, a).normalize(),
  ]),
)

/** A match ball of radius 1: twelve patches, and seams that stand out. */
export function soccer(c: Clay, light = '#ffffff', dark = '#20263a') {
  const d = new T.Vector3()
  c.as(MAT.leather, 0.8).ball(
    (x, y, z) => {
      d.set(x, y, z).normalize()
      const near = [...MIDS].sort((a, b) => b.dot(d) - a.dot(d))
      let m = Infinity
      for (let k = 1; k < 6; k++)
        m = min(m, near[0].dot(d) - 1.292 * near[k].dot(d))
      return split(light, dark, m * 9)
    },
    0,
    0,
    0,
    0.985,
    0.985,
    0.985,
    undefined,
    2.2,
  )
  for (let i = 0; i < 12; i++)
    for (let k = i + 1; k < 12; k++) {
      if (MIDS[i].distanceTo(MIDS[k]) > 1.2) continue
      const pts: Triple[] = [0.35, 0.5, 0.65].map((u) => {
        const p = MIDS[i].clone().lerp(MIDS[k], u).setLength(0.985)
        return [p.x, p.y, p.z]
      })
      wire(rubber(c), '#b9bfca', 0.013, pts, 4, 5)
    }
}

/** A hardball of radius 1 with red stitches. */
export function hardball(c: Clay) {
  c.as(MAT.leather, 0.7).ball('#fff8ea', 0, 0, 0, 0.985)
  const seam = (t: number): T.Vector3 => {
    const a = 0.44
    return new T.Vector3(
      cos(t) * (1 - a) + a * cos(3 * t),
      sin(t) * (1 - a) - a * sin(3 * t),
      2 * Math.sqrt(a * (1 - a)) * sin(2 * t),
    ).normalize()
  }
  const pts: Triple[] = []
  for (let k = 0; k <= 80; k++) {
    const p = seam((k / 80) * PI * 2).multiplyScalar(0.985)
    pts.push([p.x, p.y, p.z])
  }
  wire(rubber(c), '#e8d6b8', 0.02, pts, 100, 6)
  const side = new T.Vector3()
  for (let k = 0; k < 56; k++) {
    const t = (k / 56) * PI * 2
    const p = seam(t)
    const q = seam(t + 0.05)
    side.crossVectors(p, q.clone().sub(p)).normalize()
    const on = q.clone().sub(p).normalize()
    for (const s of [-1, 1]) {
      const a = p
        .clone()
        .addScaledVector(side, s * 0.02)
        .setLength(1.0)
      const b = p
        .clone()
        .addScaledVector(side, s * 0.12)
        .addScaledVector(on, 0.05)
        .setLength(0.99)
      cloth(c).rod('#e0243a', [a.x, a.y, a.z], [b.x, b.y, b.z], 0.02, 0.014, 5)
    }
  }
}

/** The loose balls: a match ball, one for the holidays, and a golden one. */
export function looseBall(look?: string) {
  const o = new T.Group()
  limb(o, 0, 0, 0, (c) => {
    if (look === 'holiday') soccer(c, '#ffffff', '#1f9a56')
    else if (look === 'gold') {
      paint(c, 1).ball('#ffb81f', 0, 0, 0, 0.985)
      for (let k = 0; k < 3; k++)
        brass(c).hoop('#fff0b0', 0, 0, 0, 0.985, 0.035, {
          x: k * 1.05,
          z: k * 0.6,
        })
      const star: number[] = []
      for (let k = 0; k < 10; k++)
        star.push(
          sin((k / 5) * PI) * (k % 2 ? 0.16 : 0.38),
          cos((k / 5) * PI) * (k % 2 ? 0.16 : 0.38),
        )
      for (const [y, x] of [
        [0, 0],
        [PI / 2, 0],
        [PI, 0],
        [-PI / 2, 0],
        [0, PI / 2],
        [0, -PI / 2],
      ])
        paint(c).at(0, 0, 0, { x, y }).plate('#ffffff', 0, 0, -0.97, star, 0.06)
    } else soccer(c)
  })
  return o
}

// ----------------------------------------------------------------- the goals

type GoalLook = { frame: string; stripe: string; sign: string; tone: string }
const GOALS: GoalLook[] = [
  { frame: '#ffffff', stripe: '#e0243a', sign: 'GOAL!', tone: '#ffffff' },
  { frame: '#ffc02e', stripe: '#fff0b0', sign: '+5', tone: '#ffd24a' },
  { frame: '#2f7bff', stripe: '#ff7a1f', sign: 'ZOOM!', tone: '#ffab1f' },
]
const DEEP = 3

/** Open in front and at the back below: karts drive through, balls do not. */
const goal = (g: GpGoal) =>
  model(1, (root) => {
    const look = GOALS[g.id % 3]
    const w = g.wide / 2
    const h = g.tall ?? 4
    const frame = named(limb(root, 0, 0, 0), 'frame')
    limb(frame, 0, 0, 0, (c) => {
      const p = paint(c, 0.2)
      const bar = (a: Triple, b: Triple, r = 0.24) => {
        p.rod(look.frame, a, b, r, r, 20)
        const n = 5
        for (let k = 0; k < n; k++) {
          const [u, v] = [(k + 0.25) / n, (k + 0.6) / n]
          const at = (t: number): Triple => [
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
            a[2] + (b[2] - a[2]) * t,
          ]
          p.rod(look.stripe, at(u), at(v), r * 1.03, r * 1.03, 20)
        }
      }
      for (const s of [-1, 1]) {
        bar([s * w, 0, 0], [s * w, h, 0])
        p.ball(look.frame, s * w, h, 0, 0.36)
        p.rod(look.frame, [s * w, h, 0], [s * w, h * 0.96, -DEEP * 0.5], 0.1)
        p.rod(
          look.frame,
          [s * w, h * 0.96, -DEEP * 0.5],
          [s * w, 0, -DEEP],
          0.1,
        )
        rubber(c).lathe('#20242e', s * w, 0, 0, [
          [0.55, 0],
          [0.5, 0.3],
          [0.28, 0.36],
          [0, 0.36],
        ])
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * PI * 2
          fuzz(c, 0.05).ball(
            '#2f8f54',
            s * w + sin(a) * 0.34,
            0.5,
            cos(a) * 0.34,
            0.2,
          )
        }
      }
      bar([-w, h, 0], [w, h, 0])
      p.rod(
        look.frame,
        [-w, h * 0.96, -DEEP * 0.5],
        [w, h * 0.96, -DEEP * 0.5],
        0.08,
      )
      // A sign over the bar that says what it pays.
      const wide = look.sign.length * 1.25 + 0.7
      p.soft('#1c2f6e', 0, h + 1.05, 0, wide, 1.5, 0.3, 0.14)
      p.soft(look.frame, 0, h + 1.05, -0.04, wide + 0.24, 1.74, 0.24, 0.16)
      letters(
        glow(c, 0.42).at(0, h + 0.56, 0.17),
        look.tone,
        look.sign,
        0.98,
        0.12,
      )
      const lamps = Math.round(wide / 0.5)
      for (let k = 0; k <= lamps; k++)
        for (const s of [-1, 1])
          glow(c, 0.6).ball(
            k % 2 ? '#fff3c4' : look.tone,
            -wide / 2 + (k / lamps) * wide,
            h + 1.05 + s * 0.82,
            0.1,
            0.085,
          )
    })
    const net = named(limb(root, 0, h, 0), 'net')
    limb(net, 0, -h, 0, (c) => {
      const cord = cloth(c)
      const line = (pts: Triple[]) =>
        wire(cord, '#f2f6fb', 0.03, pts, pts.length * 2, 4)
      const cols = Math.round(g.wide / 0.7)
      for (let k = 0; k <= cols; k++) {
        const x = -w + (k / cols) * g.wide
        line([
          [x, h, 0],
          [x, h * 0.95, -DEEP * 0.25],
          [x, h * 0.94, -DEEP * 0.5],
          [x, h * 0.72, -DEEP * 0.62],
          [x, h * 0.5, -DEEP * 0.72],
        ])
      }
      for (const [y, z] of [
        [0.95, 0.17],
        [0.94, 0.34],
        [0.92, 0.5],
        [0.78, 0.59],
        [0.64, 0.66],
        [0.5, 0.72],
      ])
        line([
          [-w, h * y, -DEEP * z],
          [0, h * y - 0.12, -DEEP * z - 0.1],
          [w, h * y, -DEEP * z],
        ])
      for (const s of [-1, 1]) {
        for (let k = 1; k < 6; k++) {
          const y = (k / 6) * h
          const back = DEEP * (1 - 0.5 * (k / 6))
          line([
            [s * w, y, 0],
            [s * (w - 0.08), y, -back * 0.5],
            [s * w, y, -back],
          ])
        }
        for (let k = 1; k < 4; k++) {
          const z = (k / 4) * DEEP
          line([
            [s * w, 0, -z],
            [s * w, min(h * 0.96, h * 2 * (1 - k / 4) * 0.98), -z],
          ])
        }
      }
    })
    const siren = named(limb(frame, 0, h + 1.98, 0), 'siren')
    limb(siren, 0, 0, 0, (c) => {
      brass(c).lathe('#d5d8e0', 0, 0, 0, [
        [0.36, 0],
        [0.36, 0.1],
        [0, 0.12],
      ])
      glow(c, 0.5).dome('#ff3030', 0, 0.1, 0, 0.3, 0.44, 0.3, 0)
      glow(c, 1).soft('#ffd0c0', 0, 0.3, 0.2, 0.2, 0.28, 0.14, 0.05)
    })
  })

function playGoal(o: T.Object3D, f: Frame, i: number) {
  const since = min(99, f.scored?.(i) ?? 99)
  const u = clamp(1 - since / 1.6)
  const net = get(o, 'net')
  net.rotation.x =
    -0.02 * sin(f.t * 1.3 + i) - 0.75 * u * u * abs(cos(since * 9))
  net.scale.set(1, 1 + 0.12 * u * sin(since * 20), 1 + 0.5 * u)
  const frame = get(o, 'frame')
  frame.position.y =
    since < 0.6 ? abs(sin(since * 16)) * 0.3 * (1 - since / 0.6) : 0
  frame.rotation.z = 0.03 * u * sin(since * 26)
  const siren = get(o, 'siren')
  siren.rotation.y = since < 4 ? f.t * 14 : f.t * 0.6
  siren.scale.setScalar(since < 4 ? 1.35 + 0.2 * sin(f.t * 20) : 1)
}

// ------------------------------------------------------- the keeper, ripe

const keeper = model(2.35, (root) => {
  const lean = named(limb(root, 0, 0, 0), 'lean')
  avocado(lean, { gloves: '#ff8a1c', mitts: 1.75 })
})

function playKeeper(
  o: T.Object3D,
  f: Frame,
  state: { lat: number; dive: number },
  m: { a: number; b: number; lat: number },
) {
  const v = f.dt > 0 ? (state.lat - m.lat) / max(f.dt, 0.004) : 0
  if (abs(state.lat - m.lat) > 0.01 && state.dive === 0) m.b = Math.sign(v)
  m.lat = state.lat
  const to = state.dive > 0 ? 1.15 : state.dive < 0 ? 1.5 : 0
  m.a += (to - m.a) * min(1, f.dt * (to ? 13 : 4))
  const d = m.a
  const side = m.b || 1
  // Seen from the front he falls to where the ball goes.
  const lean = get(o, 'lean')
  lean.rotation.z = side * d
  lean.position.y = state.dive > 0 ? 0.5 * sin(d) : 0.16 * d
  const hop = abs(sin(f.t * 5.5))
  const body = get(o, 'body')
  body.position.y = 0.42 + hop * 0.1 * (1 - min(1, d))
  body.rotation.z = 0.1 * sin(f.t * 5.5) * (1 - min(1, d))
  body.scale.y = 1 + 0.06 * d - 0.05 * (1 - hop) * (1 - min(1, d))
  for (const s of [1, -1]) {
    const arm = get(o, `arm${s}`)
    arm.rotation.z = s * (1.15 + 0.35 * sin(f.t * 5.5 + s) + d * 1.25)
    const leg = get(o, `leg${s}`)
    leg.rotation.z = s * (0.22 + 0.3 * d)
    leg.rotation.x = 0.7 * d * s
  }
  get(o, 'head').rotation.y = 0.25 * sway(f.t, 3)
  gaze(o, f.t, { shut: 0, x: clamp(v * 0.06, -0.5, 0.5), y: -0.1 })
}

// ----------------------------------------------------------- the big batter

/** Twelve metres of gopher, and a bat of ten. */
const batter = model(
  6.7,
  (root) => {
    const body = gopher(root, {
      shirt: '#ffffff',
      trim: '#d3202f',
      number: '3',
      cap: true,
    })
    for (const s of [1, -1]) get(body, `arm${s}`).rotation.order = 'YXZ'
    const grip = named(limb(body, 0, 0.6, -0.58), 'bat')
    limb(grip, 0, 0, 0, (c) => {
      const w = wood(c, 0.85)
      w.at(0, 0, 0.12, { x: -PI / 2 }).lathe(
        [
          '#b9783c',
          '#23252e',
          '#23252e',
          '#e3b06f',
          '#e9b877',
          '#eec184',
          '#eec184',
          '#eec184',
          '#e9b877',
        ],
        0,
        0,
        0,
        [
          [0, -0.05],
          [0.075, -0.04],
          [0.075, 0.02],
          [0.045, 0.06],
          [0.042, 0.45],
          [0.05, 0.7],
          [0.095, 1.1],
          [0.135, 1.4],
          [0.142, 1.75],
          [0.12, 1.86],
          [0, 1.9],
        ],
      )
      for (let k = 0; k < 9; k++)
        rubber(c).hoop('#3a3f4c', 0, 0, 0.02 - k * 0.042, 0.046, 0.009, {
          x: PI / 2 + 0.25,
        })
      for (const z of [-0.98, -1.58])
        paint(c)
          .at(0, 0, z, { x: PI / 2 })
          .hoop('#d3202f', 0, 0, 0, z < -1.2 ? 0.143 : 0.108, 0.012)
      for (const s of [0, 1])
        letters(
          paint(c)
            .at(0, s ? -0.135 : 0.135, -1.29, {
              x: s ? PI / 2 : -PI / 2,
              z: PI / 2,
            })
            .at(0, -0.06, 0),
          '#7a1f17',
          s ? 'HOLY MOLY' : 'HO HO HO',
          0.105,
          0.03,
        )
    })
  },
  { furry: true, weave: 1.8 },
)

/** How far round he has swung, `b` seconds after a kart stepped to the plate. */
export function swing(b: number) {
  const ease = (a: number, c: number, u: number) => a + (c - a) * u * u
  const REST = 1.15
  if (b < 0.2) return REST + 0.75 * sin((b / 0.2) * PI * 0.5)
  if (b < 0.45) return ease(REST + 0.75, 0, (b - 0.2) / 0.25)
  if (b < 0.72) return -2.4 * ((b - 0.45) / 0.27) ** 0.7
  // Once round on one leg, because it was that good.
  if (b < 1.9) {
    const u = (b - 0.72) / 1.18
    return -2.4 - (PI * 2 - 2.4 - REST) * u * u * (3 - 2 * u)
  }
  return REST
}

function playBatter(o: T.Object3D, f: Frame, m: { a: number }) {
  const b = min(99, f.boarded?.(0) ?? 99)
  const to = swing(b)
  m.a = b < 1.95 ? toward(m.a, to, 40 * max(f.dt, 0.004)) : to
  const body = get(o, 'body')
  const wag = b < 1.9 ? 0 : 1
  body.rotation.set(
    0,
    m.a + wag * 0.05 * sin(f.t * 2.1),
    wag * 0.03 * sin(f.t * 1.7),
  )
  body.position.y =
    0.36 + wag * 0.012 * abs(sin(f.t * 2.1)) + (b > 0.72 && b < 1.9 ? 0.05 : 0)
  // From over his shoulder, down through the plate, and up to the sky.
  const flat = clamp((b - 0.1) / 0.2)
  const up = clamp((b - 0.5) / 0.35)
  const home = clamp((b - 1.2) / 0.6)
  const low = 1.95 + (-0.44 - 1.95) * flat
  const high = low + (1.05 + 0.44) * up
  get(o, 'bat').rotation.set(
    b < 1.9 ? high + (1.95 - high) * home : 1.95 + 0.12 * sin(f.t * 2.6),
    0,
    wag * 0.18 * sin(f.t * 1.3),
  )
  for (const s of [1, -1]) {
    get(o, `arm${s}`).rotation.set(1.42, s * 0.42, 0)
    const leg = get(o, `leg${s}`)
    leg.rotation.set(0, 0, s * 0.24)
    if (b > 0.72 && b < 1.9 && s > 0) leg.rotation.x = 1.0
    else if (wag && s < 0) leg.rotation.x = max(0, sin(f.t * 2.1)) * 0.2
  }
  const head = get(o, 'head')
  head.rotation.set(
    -0.12,
    b < 1.9 ? clamp(-m.a * 0.6, -0.9, 0.9) : 0.35,
    0.05 * sin(f.t),
  )
  gaze(o, f.t, {
    shut: b < 0.5 ? 0.3 : 0.05,
    x: b < 1.9 ? -0.3 : -0.45,
    y: -0.25,
  })
}

// ------------------------------------------------------- the pitching machine

const machine = model(1, (root) => {
  const cart = named(limb(root, 0, 7.6, 0), 'cart')
  limb(cart, 0, 0, 0, (c) => {
    paint(c).soft('#ffc02e', 0, 0.2, 0, 2.6, 0.7, 1.6, 0.16)
    for (const s of [-1, 1])
      for (const x of [-0.9, 0.9])
        rubber(c).disc('#20242e', x, 0.5, s * 0.85, 0.34, 0.2, 'z', 0.05)
    brass(c).rod('#c9ccd4', [0, 0, 0], [0, -1.7, 0], 0.22)
    // A hopper with the next few.
    paint(c).lathe('#2f7bff', 0, 0.5, 0, [
      [0.35, 0],
      [0.5, 0.2],
      [1.25, 1.15],
      [1.33, 1.15],
      [1.33, 1.25],
      [1.2, 1.25],
      [0.4, 0.3],
    ])
    for (let k = 0; k < 7; k++)
      hardball(
        c.at(
          sin(k * 2.2) * (k ? 0.62 : 0),
          1.62 + (k % 2) * 0.12,
          cos(k * 2.2) * (k ? 0.62 : 0),
          { x: k, y: k * 2 },
          0.42,
        ),
      )
  })
  const aim = named(limb(cart, 0, -1.8, 0), 'aim')
  limb(aim, 0, 0, 0, (c) => {
    const p = paint(c, 0.2)
    p.at(0, 0, 0, { x: PI / 2 }).lathe(
      ['#d3202f', '#ffffff', '#d3202f', '#23262f'],
      0,
      0,
      0,
      [
        [0.7, -1.4],
        [0.75, -0.4],
        [0.78, 0.5],
        [0.82, 1.7],
        [1.02, 2.3],
        [0.94, 2.32],
        [0.7, 1.6],
        [0, 1.5],
      ],
    )
    glow(c, 0.5).hoop('#ffd24a', 0, 0, 1.75, 0.87, 0.06, { x: PI / 2 })
    for (const s of [-1, 1]) {
      paint(c).soft('#23262f', s * 0.95, 0, 0.6, 0.2, 0.5, 1.6, 0.08)
      paint(c).ball('#ffffff', s * 0.42, 0.72, 1.4, 0.3)
      paint(c).ball('#1a1a22', s * 0.42, 0.76, 1.64, 0.13, 0.15, 0.08)
      paint(c).soft('#23262f', s * 0.42, 1.04, 1.45, 0.6, 0.12, 0.3, 0.05, {
        z: s * -0.35,
      })
    }
  })
  for (const s of [1, -1])
    named(
      limb(aim, s * 1.15, 0, 0.9, (c) => {
        rubber(c).disc('#20242e', 0, 0, 0, 0.8, 0.5, 'y', 0.12)
        paint(c).disc('#ffc02e', 0, 0, 0, 0.42, 0.56, 'y', 0.05)
        for (let k = 0; k < 6; k++)
          paint(c).ball(
            '#d3202f',
            sin(k * 1.05) * 0.28,
            0.29,
            cos(k * 1.05) * 0.28,
            0.07,
          )
      }),
      `spin${s}`,
    )
})

// ------------------------------------------------------- the board that counts

const TALLY = 6
/** Rows of lamps under the word GOALS: one row for each driver. */
const board = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => {
    paint(c).soft('#14275c', 0, 3.3, 0, 15.4, 6.6, 0.7, 0.3)
    paint(c).soft('#ffc02e', 0, 3.3, -0.12, 15.9, 7.1, 0.6, 0.34)
    letters(glow(c, 0.5).at(0, 5.05, 0.4), '#fff3c4', 'GOALS!', 1.15, 0.14)
    colors.forEach((tone, r) => {
      const y = 4.2 - r * 1.06
      paint(c).soft('#0d1a40', 1.0, y, 0.34, 12.2, 0.92, 0.12, 0.14)
      paint(c, 0.3).ball(tone, -6.4, y, 0.45, 0.42, 0.42, 0.28)
      letters(
        paint(c).at(-6.4, y - 0.24, 0.74),
        '#ffffff',
        String(r + 1),
        0.48,
        0.06,
      )
      for (let k = 0; k < TALLY; k++)
        paint(c).hoop('#33498f', -4.2 + k * 2.05, y, 0.42, 0.38, 0.05, {
          x: PI / 2,
        })
    })
    for (let k = 0; k < 26; k++)
      for (const s of [-1, 1])
        glow(c, 0.6).ball(
          k % 2 ? '#fff3c4' : '#ff8a5c',
          -7.7 + k * 0.616,
          3.3 + s * 3.38,
          0.32,
          0.11,
        )
  })
  colors.forEach((tone, r) => {
    for (let k = 0; k < TALLY; k++)
      named(
        limb(root, -4.2 + k * 2.05, 4.2 - r * 1.06, 0.46, (c) => {
          glow(c, 0.55).ball(
            k === TALLY - 1 ? '#ffe27a' : tone,
            0,
            0,
            0,
            0.34,
            0.34,
            0.2,
          )
          paint(c).ball('#ffffff', -0.1, 0.12, 0.17, 0.07, 0.05, 0.03)
        }),
        `g${r}${k}`,
      )
  })
})

function playBoard(o: T.Object3D, f: Frame) {
  for (let r = 0; r < 4; r++) {
    const n = f.tally?.[r] ?? 0
    for (let k = 0; k < TALLY; k++) {
      const g = get(o, `g${r}${k}`)
      g.visible = k < n
      const full = n >= TALLY
      g.scale.setScalar(full ? 1 + 0.16 * sin(f.t * 9 - k) : 1)
    }
  }
}

/** HOME RUN, letter by letter, for as long as somebody is in the air. */
const homer = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => {
    paint(c).soft('#103a2a', 0, 4.6, 0, 30, 9.2, 0.9, 0.4)
    paint(c).soft('#f5e6c0', 0, 4.6, -0.16, 30.7, 9.9, 0.8, 0.45)
    paint(c).soft('#0b2a1e', 0, 6.0, 0.44, 28.6, 5.3, 0.14, 0.2)
    // The score so far. It is that kind of a game.
    letters(paint(c).at(-9.4, 1.0, 0.5), '#f5e6c0', 'GOPHERS', 1.25, 0.12)
    letters(glow(c, 0.45).at(-1.7, 1.0, 0.5), '#ffd24a', '25', 1.6, 0.12)
    letters(paint(c).at(6.0, 1.0, 0.5), '#f5e6c0', 'AVOCADOS', 1.25, 0.12)
    letters(glow(c, 0.45).at(13.0, 1.0, 0.5), '#ffd24a', '12', 1.6, 0.12)
  })
  ;[...'HOMERUN!'].forEach((t, k) => {
    const x = k < 4 ? -12 + k * 3.35 : 3.0 + (k - 4) * 3.1
    named(
      limb(root, x, 4.2, 0.56, (c) =>
        letters(glow(c, 0.7), k % 2 ? '#ffd24a' : '#ff5a4d', t, 3.5, 0.3),
      ),
      `l${k}`,
    )
  })
})

function playHomer(o: T.Object3D, f: Frame) {
  const b = min(99, f.boarded?.(0) ?? 99)
  for (let k = 0; k < 8; k++) {
    const g = get(o, `l${k}`)
    const on = b > 0.5 && b < 5.4
    // One by one, then all of them, blinking.
    g.visible = on
      ? b - 0.5 > k * 0.12 && (b < 1.9 || floor2(b * 5) % 2 === 0)
      : floor2(f.t * 1.5) % 9 === k
    g.scale.setScalar(on ? 1 + 0.12 * max(0, sin(f.t * 12 - k)) : 1)
  }
}
const floor2 = Math.floor

// ------------------------------------------------------------------ all rolls

const rolling = (c: (pen: Clay) => void, r: number) =>
  model(1, (root) => {
    named(
      limb(root, 0, r, 0, (pen) => c(pen.at(0, 0, 0, {}, r))),
      'ball',
    )
  })

const slider = model(1.55, (root) => {
  const lean = named(limb(root, 0, 0.32, 0), 'lean')
  avocado(lean, { cap: true })
})

/** What the machine knows of the pitch that comes next. */
export const pitch = { lat: 0, warn: 0, since: 9 }

export const PARK: Record<string, Role> = {
  baseball: {
    make: rolling(hardball, 1.2),
    radius: 1.8,
    lens: 3.2,
    reach: 170,
    play(o, p, f, m) {
      if (p.cue) {
        pitch.lat = p.lateral
        pitch.warn = p.warn
        pitch.since = 0
        o.visible = false
        return
      }
      o.visible = true
      // Out of the machine and down to the dirt.
      const fall = clamp(1 - p.u * 14)
      o.position.y += fall * 4.4
      get(o, 'ball').rotation.set(m.far / 1.2, 0, 0.3)
      void f
    },
  },
  popfly: {
    make: rolling(hardball, 1.4),
    radius: 2,
    reach: 150,
    play(o, p, f) {
      get(o, 'ball').rotation.set(f.t * 5, f.t * 2, 0)
      void p
    },
  },
  slider: {
    make: slider,
    radius: 3,
    reach: 130,
    play(o, p, f) {
      // Feet first, on his back, with a wave for the photographers.
      o.rotation.y = -p.yaw + (p.vLat > 0 ? -PI / 2 : PI / 2)
      get(o, 'lean').rotation.set(
        1.22 + 0.04 * sin(f.t * 30),
        0,
        0.06 * sin(f.t * 13),
      )
      get(o, 'lean').position.z = 0.9
      for (const s of [1, -1]) {
        get(o, `leg${s}`).rotation.x = 0.35 + (s > 0 ? 0.35 : -0.1)
        get(o, `arm${s}`).rotation.z = s * (2.2 + 0.4 * sin(f.t * 8 + s))
      }
      get(o, 'head').rotation.x = -0.45
      gaze(o, f.t, { shut: 0.05 })
    },
  },
}

type Fixture = { a: Actor; play(o: T.Object3D, f: Frame): void }

/** Things of the park that stand in one place and move by the clock. */
type Stand = (
  make: (far: boolean) => T.Group,
  radius: number,
  reach: number,
  s: number,
  lat: number,
  up: number,
  turn: number,
  play: Fixture['play'],
) => Actor

/** Marbles that run down the tower in the living room, one after another. */
function runners(stage: Stage, stand: Stand) {
  const far = [0]
  for (let i = 0; i + 1 < RUN.length; i++)
    far.push(far[i] + hypot(...RUN[i].map((v, k) => RUN[i + 1][k] - v)))
  const total = far[far.length - 1]
  // And who watches them from under the sofa.
  const cat: Actor = stand(lurker, 4, 130, 78, 0, 0, 0, (o, f) => {
    o.position.set(26.4, ROOM.y, -78.6)
    o.rotation.set(0, PI - 0.6 + 0.2 * sin(f.t * 0.6), 0)
    get(o, 'head').position.y = 0.8 + 0.03 * sin(f.t * 1.6)
    get(o, 'head').rotation.z = 0.1 * sin(f.t * 0.9)
    gaze(o, f.t, { shut: 0.02, x: sway(f.t, 3) * 0.7 })
    cat.at.copy(o.position)
  })
  const [c, d] = [cos(TOWER.yaw), sin(TOWER.yaw)]
  const HUES: [string, string][] = [
    ['#2f9fe8', '#ffffff'],
    ['#e5382f', '#ffd45c'],
    ['#2fae5e', '#ffffff'],
    ['#8d5be0', '#ff9ad0'],
  ]
  HUES.forEach((hue, n) => {
    const a: Actor = stand(glassy(...hue), 1, 130, 96, 0, 0, 0, (o, f) => {
      // Slow at the top and fast at the bottom, like everybody.
      const u = (f.t / 11 + n / HUES.length) % 1
      const v = total * (0.35 * u + 0.65 * u * u)
      let i = 0
      while (i + 2 < far.length && far[i + 1] < v) i++
      const k = clamp((v - far[i]) / (far[i + 1] - far[i]))
      const [x, y, z] = RUN[i].map((e, j) => mix_(e, RUN[i + 1][j], k))
      o.position.set(
        TOWER.x + x * c - z * d,
        ROOM.y + y + 0.1,
        TOWER.z + x * d + z * c,
      )
      o.rotation.set(-v / 0.72, TOWER.yaw, 0)
      a.at.copy(o.position)
    })
  })
}
const mix_ = (a: number, b: number, u: number) => a + (b - a) * u

export function fixtures(stage: Stage, phone: boolean): Fixture[] {
  const { track } = stage
  const out: Fixture[] = []
  const stand = (
    make: (far: boolean) => T.Group,
    radius: number,
    reach: number,
    s: number,
    lat: number,
    up: number,
    turn: number,
    play: Fixture['play'],
  ) => {
    const q = stage.onRoad(s, lat)
    const a: Actor = { ...actor(make, phone, radius), reach }
    a.rig.root.position.set(q.x, q.y + up, q.z)
    a.rig.root.rotation.set(0, -q.yaw + turn, 0)
    a.at.set(q.x, q.y + up + radius * 0.5, q.z)
    out.push({ a, play })
    return a
  }
  ;(track.goals ?? []).forEach((g, i) => {
    stand(goal(g), 7, 240, g.s, g.lateral, 0, 0, (o, f) => playGoal(o, f, i))
    if (!g.keeper) return
    const m = { a: 0, b: 1, lat: g.lateral }
    const a = stand(keeper, 5, 220, keeperS(g), g.lateral, 0, PI, (o, f) => {
      const state = f.goals?.[i] ?? { lat: g.lateral, dive: 0 }
      const q = stage.onRoad(keeperS(g), state.lat)
      o.position.set(q.x, q.y, q.z)
      a.at.copy(o.position)
      playKeeper(o, f, state, m)
    })
  })
  stand(board, 11, 260, 496.5, 0, 8.6, 0, playBoard)
  const swinging = { a: 1.15 }
  // He faces the plate from the right, and the bat comes from behind.
  stand(batter, 14, 300, R.plate + 1.6, 12.8, 0, PI / 2, (o, f) =>
    playBatter(o, f, swinging),
  )
  const head = { lat: 0, kick: 9 }
  stand(machine, 7, 200, R.machine + 3, 0, 0, 0, (o, f) => {
    pitch.since += f.dt
    head.lat += (pitch.lat - head.lat) * min(1, f.dt * 5)
    get(o, 'cart').position.x = head.lat
    const hot = pitch.since < 0.1 ? pitch.warn : 0
    const kick = pitch.since > 0.03 ? boing(clamp(1 - pitch.since / 0.7)) : 0
    const aim = get(o, 'aim')
    aim.rotation.x = 0.62 - kick * 0.4
    aim.position.z = -max(0, kick) * 1.4 + 0.05 * hot * sin(f.t * 60)
    for (const s of [1, -1])
      get(o, `spin${s}`).rotation.y = s * f.t * (6 + hot * 40)
  })
  stand(homer, 18, 420, R.shot[0] + 46, -26, 9, 0, playHomer)
  runners(stage, stand)
  return out
}

export { dance }
export type { Fixture }

/** The same for a turntable: how each looks at its best. */
export const SHOW: Record<
  string,
  { make: (far: boolean) => T.Group; play?(o: T.Object3D, f: Frame): void }
> = {
  goal: {
    make: goal({ id: 0, s: 0, lateral: 0, wide: 10, tall: 5 }),
    play: (o, f) => playGoal(o, f, 0),
  },
  goalcoins: { make: goal({ id: 1, s: 0, lateral: 0, wide: 8, tall: 4.4 }) },
  goalboost: { make: goal({ id: 2, s: 0, lateral: 0, wide: 7, tall: 4.4 }) },
  keeper: {
    make: keeper,
    play: (o, f) =>
      playKeeper(o, f, { lat: 0, dive: 0 }, { a: 0, b: 1, lat: 0 }),
  },
  dive: {
    make: keeper,
    play: (o, f) =>
      playKeeper(o, f, { lat: 0, dive: 1 }, { a: 1.1, b: 1, lat: 0 }),
  },
  batter: { make: batter, play: (o, f) => playBatter(o, f, { a: 1.15 }) },
  swing: {
    make: batter,
    play: (o, f) => playBatter(o, { ...f, boarded: () => 0.43 }, { a: 0.02 }),
  },
  machine: { make: machine },
  board: {
    make: board,
    play: (o, f) => playBoard(o, { ...f, tally: [3, 1, 6, 0] }),
  },
  homer: {
    make: homer,
    play: (o, f) => playHomer(o, { ...f, boarded: () => 2.05 }),
  },
  football: { make: rolling(soccer, 1.2) },
  golden: { make: () => looseBall('gold') },
  holiday: { make: () => looseBall('holiday') },
}
