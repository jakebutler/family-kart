// Runway 25 Left, and what stands at its end: a ramp, two towers of steel and
// a rocket that leaves whenever somebody does.
import * as T from 'three'
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { flightAt, flightPlace } from '../../../../gp/rides/cannon'
import type { GpCannon } from '../../../../gp/rides/types'
import type { GpAtPose } from '../../../../gp/track'
import { actor, part } from '../../cast'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import { person } from '../../people'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { across, between, C, loft } from './draw'
import { FIELD } from './ground'
import { terraces } from './liftoff'
import { truss } from './orbit'
import { FLEET, parked } from './planes'
import { painted, rescue } from './rescue'

const TAU = Math.PI * 2
const START = S.nose + 2
const LIP = S.lip
const RED = '#e5482f'
/** Where the rocket stands: metres right of the road, and its station. */
const PAD = { s: LIP - 16, lat: 33 }

function markings(stage: Stage) {
  const bar = (
    s0: number,
    s1: number,
    a: number,
    b: number,
    color = '#f4f1e6',
    glow = 0,
  ) =>
    loft(
      stage,
      s0,
      s1,
      Math.min(6, s1 - s0),
      [
        [Math.min(a, b), 0.035],
        [Math.max(a, b), 0.035],
      ],
      () => ({ color, glow }),
    )
  // The threshold: piano keys.
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const a = side * (1.6 + i * 1.9)
      bar(START + 4, START + 15, a, a + side * 1.2)
    }
  for (let s = START + 32; s < S.runway - 4; s += 12)
    if (!painted(s, s + 6)) bar(s, s + 6, -0.45, 0.45, '#f4f1e6', 0.3)
  for (const side of [-1, 1])
    bar(START + 2, S.runway, side * 13.1 - 0.25, side * 13.1 + 0.25)
  // Lights set into the road: white, then red before the lip. Two rows of blue
  // draw together like the lines of a comic.
  for (let s = START + 6; s < LIP - 3; s += 4) {
    if (painted(s, s + 1.1)) continue
    const red = s > S.runway - 8 && Math.round(s / 4) % 2
    bar(s, s + 1.1, -0.2, 0.2, red ? '#ff3a24' : '#fff3c8', 1)
  }
  for (let s = START + 20, i = 0; s < LIP - 6; s += 6, i++)
    for (const side of [-1, 1]) {
      const a = side * (11.6 - i * 0.24)
      bar(s, s + 0.8, a - 0.7, a + 0.7, i % 3 ? '#5ab8ff' : '#ffffff', 1)
    }
  for (const side of [-1, 1])
    for (const [s, n] of [
      [START + 50, 3],
      [START + 78, 2],
    ])
      for (let i = 0; i < n; i++) {
        const a = side * (4.4 + i * 1.7)
        bar(s, s + 8, a, a + side * 1.1)
      }
  arrowheads(stage)
  // "25" and "L", read from the slide.
  const digit = (rows: readonly string[], lat: number, u = 0.62) =>
    rows.forEach((row, j) => {
      const s = START + 19
      let from = -1
      for (let i = 0; i <= row.length; i++) {
        const on = row[i] === '#'
        if (on && from < 0) from = i
        if (on || from < 0) continue
        bar(
          s + (6 - j) * 1.05,
          s + (7 - j) * 1.05 + 0.02,
          lat + from * u,
          lat + i * u,
        )
        from = -1
      }
    })
  digit(['####', '   #', '   #', '####', '#   ', '#   ', '####'], -4.6)
  digit(['####', '#   ', '#   ', '####', '   #', '   #', '####'], -1.2)
  digit(['#   ', '#   ', '#   ', '#   ', '#   ', '#   ', '####'], 2.2)
}

/**
 * Arrowheads up the ramp, each a little hotter than the last, with an edge of
 * lamps. They lie on the plates, so they bend with them.
 */
function arrowheads(stage: Stage) {
  const tones = ['#ffc42e', '#ffb02a', '#ff9826', '#ff7a24', '#ff5a24']
  const n = Math.floor((LIP - 4 - S.runway) / 8)
  for (let i = 0; i < n; i++) {
    const s0 = S.runway + 1 + i * 8
    const tone = ink(tones[Math.min(4, Math.floor((i / n) * 5))])
    const lamp = ink('#fff3c8')
    const v = (b: Bag, s: number, lat: number, c: T.Color) => {
      const p = between(stage, s)
      return b.vert(p.x - p.nx * lat, p.y + 0.045, p.z - p.nz * lat, c)
    }
    stage.plot.at(s0).forEach((b, level) => {
      const steps = level ? 2 : 5
      for (const side of [-1, 1])
        for (const [back, deep, color, glow] of [
          [0, 3, tone, 0.12],
          [3.2, 0.34, lamp, 1],
        ] as const) {
          b.glow = glow
          const at = (u: number, k: number) =>
            v(b, s0 + back + k * deep + (1 - u) * 5.4, side * u * 6.9, color)
          for (let j = 0; j < steps; j++) {
            const q = [
              at(j / steps, 1),
              at((j + 1) / steps, 1),
              at(j / steps, 0),
              at((j + 1) / steps, 0),
            ]
            if (side > 0) b.quad(q[2], q[3], q[0], q[1])
            else b.quad(q[3], q[2], q[1], q[0])
          }
        }
      b.glow = 0
    })
  }
}

/** A lamp on the edge of a runway: a stem, a cage and a dome of light. */
function bulb(b: Bag, far: boolean, color: string, r = 0.26) {
  b.kind = KIND.gloss
  b.tube('#ffb01f', 0, 0, 0, r * 1.1, 0, 0.3, 0, r * 0.9, far ? 5 : 12)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, color, 0, 0.36, 0, r, r * 1.2, far ? 6 : 14, far ? 4 : 8)
  b.glow = 0
}

function lights(stage: Stage) {
  for (let s = START + 4, i = 0; s < LIP - 1; s += 7, i++)
    for (const side of [-1, 1]) {
      const p = between(stage, s)
      const color = s > S.runway ? '#ff4a2a' : i % 2 ? '#3f8cff' : '#fff3cc'
      const at = across(stage, s, side * (p.rightW + 1.1))
      stage.stand(at, (b, far) => bulb(b, far, color))
      if (i % 2 === (side < 0 ? 0 : 1)) stage.lamp(at, color, 13, 1.7, 1.4)
      if (s > S.runway - 20) continue
      const out = across(stage, s + 3, side * 30, FIELD - p.y)
      stage.stand(out, (b, far) => bulb(b, far, '#2f6bff', 0.34))
      stage.lamp(out, '#2f6bff', 9, 1, 1.2)
    }
  for (let s = START + 8; s < S.runway; s += 18)
    stage.lamp(across(stage, s, 0), '#c8deff', 15, 0.9, 6)
}

const COUNT = ['5', '4', '3', '2', '1']
const HEAT = ['#7fe0a0', '#d8e05a', '#ffc42e', '#ff8a2e', '#ff4a30']

/** Boards on both sides count down to the end of the road. */
function countdown(stage: Stage) {
  COUNT.forEach((n, i) => {
    const s = START + 26 + i * 23
    const ink = HEAT[i]
    for (const side of [-1, 1]) {
      const at = across(stage, s, side * 19.4, FIELD - between(stage, s).y)
      stage.stand(at, (b, far) => {
        b.kind = KIND.gloss
        b.box('#20262f', 0, 3.9, 0, 5.4, 5.4, 0.7)
        b.box(C.orange, 0, 6.8, 0, 5.8, 0.4, 0.9)
        b.box(C.orange, 0, 1.05, 0, 5.8, 0.4, 0.9)
        b.kind = KIND.steel
        for (const x of [-2, 2]) {
          b.tube('#c4ccd6', x, 0, 0, 0.2, x, 1.2, 0, 0.18, 8)
          b.tube('#c4ccd6', x, 0, -2.2, 0.14, x, 4, -0.3, 0.14, 8)
        }
        b.kind = KIND.plain
        if (far) return
        // A frame of bulbs, more of them lit each time.
        for (let k = 0; k < 24; k++) {
          const e = Math.floor(k / 6)
          const f = ((k % 6) / 6) * 4.9 - 2.45
          const [x, y] = [
            [f, 2.45],
            [2.45, -f],
            [-f, -2.45],
            [-2.45, f],
          ][e]
          const on = k / 24 <= 0.2 + i * 0.2
          b.glow = on ? 1 : 0
          ball(b, on ? ink : '#4a5058', x, 3.9 + y, 0.42, 0.13, 0.13, 8, 5)
          b.glow = 0
        }
      })
      // All five share one picture, each cut out of it.
      stage.signs.picture(
        'countdown',
        1,
        (ctx, w, h) => {
          ctx.fillStyle = '#20262f'
          ctx.fillRect(0, 0, w, h)
          ctx.font = `900 ${h * 1.1}px sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          COUNT.forEach((c, k) => {
            ctx.fillStyle = HEAT[k]
            ctx.fillText(c, ((k + 0.5) / 5) * w, h * 0.56)
          })
        },
        at.x - Math.sin(at.yaw) * 0.42,
        at.y + 3.9,
        at.z + Math.cos(at.yaw) * 0.42,
        at.yaw,
        4.4,
        4.4,
        { lit: true, part: [i / 5 + 0.01, (i + 1) / 5 - 0.01] },
      )
      stage.lamp(at, ink, 12, 1.1, 4)
    }
  })
}

/** Stands an object that was drawn along z on its end, `x` metres aside. */
function upright(b: Bag, from: number, x = 0) {
  b.rework(from, (v) => {
    const { y, z } = v
    v.set(v.x + x, z, -y)
  })
}

/** Two towers of lattice with arms that hold on until the last moment. */
function* gantry(stage: Stage) {
  const p = between(stage, LIP - 12)
  const base = FIELD - p.y
  const at = across(stage, LIP - 12, 0)
  for (const side of [-1, 1]) {
    const x0 = side * 16.4
    stage.stand(at, (b, far) => {
      const from = b.pos.length
      truss(b, far, base, 38, 5, 5, 0, 0, RED)
      upright(b, from, x0)
      b.kind = KIND.steel
      // Landings with handrails, and a lift.
      for (let y = base + 8; y < 36; y += 8) {
        b.box('#8b96a5', x0, y, 0, 7, 0.3, 7)
        if (far) continue
        for (const z of [-3.4, 3.4])
          b.tube(
            C.yellow,
            x0 - 3.4,
            y + 1.1,
            z,
            0.06,
            x0 + 3.4,
            y + 1.1,
            z,
            0.06,
            6,
          )
        for (const x of [x0 - 3.4, x0 + 3.4])
          b.tube(C.yellow, x, y + 1.1, -3.4, 0.06, x, y + 1.1, 3.4, 0.06, 6)
      }
      b.kind = KIND.gloss
      b.box(C.teal, x0, base + 20.4, 0, 3, 3.4, 3)
      b.kind = KIND.concrete
      b.box('#b9bdbd', x0, base + 0.7, 0, 9, 1.4, 9)
      b.kind = KIND.plain
      // A lamp that says so to aircraft.
      b.glow = 1
      ball(b, '#ff4636', x0, 38.8, 0, 0.7, 0.7, 14, 8)
      b.glow = 0
    })
    yield 'tower'
  }
  stage.stand(at, (b, far) => {
    // The bridge between them, with the crane that lifted everything.
    const from = b.pos.length
    truss(b, far, -16, 16, 3, 3, 32, 0, RED)
    b.rework(from, (v) => v.set(v.z, v.y, -v.x))
    b.kind = KIND.steel
    b.tube('#20262f', 5, 30.4, 0, 0.08, 5, 22, 0, 0.08, 5)
    b.kind = KIND.gloss
    b.box(C.yellow, 5, 21.4, 0, 1.4, 1.6, 0.8)
    pipe(
      b,
      '#5b6675',
      [
        [5, 20.6, 0],
        [5, 19.6, 0],
        [5.6, 19.2, 0],
        [5.9, 19.8, 0],
      ],
      0.2,
      8,
    )
    // Flood lamps look down on the ramp.
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = side * (13 - i * 1.4)
        b.kind = KIND.metal
        b.box('#39424f', x, 29.4, 1.8, 1.1, 1.1, 0.8, { x: 0.6 })
        b.kind = KIND.plain
        b.glow = 1
        b.box('#fff6dc', x, 29.2, 2.2, 0.9, 0.9, 0.2, { x: 0.6 })
        b.glow = 0
      }
  })
  stage.over(
    LIP - 26,
    'IGNITION',
    { back: '#a8160e', edge: '#ffc42e', ink: '#fff3c8', lit: true },
    10.8,
    17,
    3.4,
    RED,
  )
  const sign = across(stage, LIP - 26, 0, 7.9)
  stage.signs.add(
    'EXPECT DELAYS IN GRAVITY',
    { slim: true, back: '#20262f', edge: '#20262f', ink: '#ffc42e', lit: true },
    sign.x,
    sign.y,
    sign.z,
    sign.yaw,
    12,
    1.4,
  )
  for (const side of [-1, 1])
    stage.lamp(across(stage, LIP - 12, side * 9), '#ffe0b0', 26, 1.6, 12)
  yield 'bridge'
  // Tanks as round as eggs, with pipes to the pad.
  for (const [ds, lat, r] of [
    [-34, 36, 5],
    [-52, 42, 6],
    [-20, -34, 5.4],
  ]) {
    const s = LIP + ds
    const q = across(stage, s, lat, FIELD - between(stage, s).y)
    stage.stand(q, (b, far) => {
      const n = far ? 14 : 40
      b.kind = KIND.gloss
      ball(b, '#f4f6f8', 0, r + 1.6, 0, r, r, n, far ? 8 : 22)
      hoop(b, C.teal, 0, r + 1.6, 0, r + 0.05, 0.3, 0.7, n)
      b.kind = KIND.steel
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU
        const [x, z] = [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95]
        b.tube('#aab4c1', x, 0, z, 0.24, x, r + 1.6, z, 0.22, far ? 5 : 10)
      }
      pipe(
        b,
        C.yellow,
        [
          [0, 1.2, 0],
          [0, 0.7, 1],
          [0, 0.7, r + 6],
        ],
        0.3,
        8,
      )
      b.kind = KIND.plain
    })
  }
  // The rocket's own pad, with its trench.
  const pad = across(stage, PAD.s, PAD.lat, FIELD - between(stage, PAD.s).y)
  stage.stand(pad, (b, far) => {
    b.kind = KIND.concrete
    lathe(
      b,
      (r) => (r === 1 ? C.yellow : '#a9adad'),
      0,
      -0.4,
      0,
      [
        [9, 0],
        [9, 1.6],
        [8.4, 1.9],
        [4.2, 1.9],
        [3.6, 0.4],
        [0, 0.4],
      ],
      far ? 16 : 48,
    )
    b.kind = KIND.steel
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4
      const [c, n] = [Math.cos(a), Math.sin(a)]
      b.tube(RED, c * 6.6, 1.4, n * 6.6, 0.5, c * 3.2, 7.4, n * 3.2, 0.36, 10)
    }
    const from = b.pos.length
    truss(b, far, 1, 36, 3.6, 3.6, 0, 0, '#c9d1da')
    upright(b, from, 8.6)
    b.kind = KIND.plain
  })
  yield 'pad'
}

function tower(b: Bag, far: boolean) {
  const n = far ? 14 : 40
  b.kind = KIND.plaster
  lathe(
    b,
    (r) => (r === 1 ? C.orange : '#f3efe4'),
    0,
    0,
    0,
    [
      [5, 0],
      [4.2, 2],
      [4, 2.6],
      [2.6, 12],
      [2.3, 24],
      [3.4, 29],
      [6.4, 31.4],
    ],
    n,
  )
  b.kind = KIND.glass
  lathe(
    b,
    '#7fc6dc',
    0,
    31.4,
    0,
    [
      [6.3, 0],
      [7.5, 4.4],
    ],
    n,
  )
  b.kind = KIND.gloss
  lathe(
    b,
    (r) => (r === 0 ? '#ffffff' : r === 2 ? C.teal : '#f7f4ec'),
    0,
    35.8,
    0,
    [
      [7.5, 0],
      [8.6, 0.3],
      [8.6, 0.9],
      [5, 2.2],
      [1.2, 3],
      [0.3, 7],
      [0, 7.4],
    ],
    n,
  )
  b.kind = KIND.steel
  const posts = far ? 6 : 16
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * TAU
    const [c, s] = [Math.cos(a), Math.sin(a)]
    b.tube(
      '#f7f4ec',
      c * 6.35,
      31.4,
      s * 6.35,
      0.14,
      c * 7.55,
      35.8,
      s * 7.55,
      0.14,
      6,
    )
  }
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ff4636', 0, 43.4, 0, 0.5, 0.5, 12, 8)
  b.glow = 0
}

/**
 * What whoever falls from orbit sees first: roofs as big as billboards, with
 * lights and vents between the paint.
 */
function roofArt(
  b: Bag,
  far: boolean,
  tone: string,
  art: number,
  w: number,
  deep: number,
) {
  const from = b.pos.length
  // Drawn flat, about the middle of the roof, and then bent over it.
  const patch = (
    color: string,
    shape: (u: number, a: number) => readonly [number, number],
    along: number,
    out = 3,
    up = 0,
  ) => {
    const c = ink(color)
    const id = (i: number, j: number) => {
      const [x, z] = shape(i / out, j / along)
      return b.vert(x, up, z, c)
    }
    for (let i = 0; i < out; i++)
      for (let j = 0; j < along; j++)
        b.quad(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1))
  }
  const round = far ? 14 : 36
  const spot = (color: string, x: number, z: number, r: number, up = 0) =>
    patch(
      color,
      (u, a) => [
        x + Math.sin(a * Math.PI * 2) * r * u,
        z + Math.cos(a * Math.PI * 2) * r * u,
      ],
      round,
      3,
      up,
    )
  const bow = (
    color: string,
    x: number,
    z: number,
    r0: number,
    r1: number,
    a0: number,
    a1: number,
    up = 0,
  ) =>
    patch(
      color,
      (u, a) => {
        const q = a0 + (a1 - a0) * a
        const r = r0 + (r1 - r0) * u
        return [x + Math.sin(q) * r, z + Math.cos(q) * r]
      },
      round,
      2,
      up,
    )
  b.kind = KIND.gloss
  if (art % 4 === 0) {
    // Somebody who is pleased to see everybody come home.
    for (const s of [-1, 1]) {
      spot('#ffffff', s * 7, -3.4, 5)
      spot('#20262f', s * 6.2, -2.4, 2.5, 0.05)
      spot('#ffffff', s * 6.2 - 0.8, -3.6, 0.8, 0.1)
    }
    bow('#c8332b', 0, 0, 8.4, 11, -1.15, 1.15)
  } else if (art % 4 === 1) {
    // Rays of a sun that wears dark glasses.
    spot('#ffc42e', 0, 0, 8.6)
    for (let i = 0; i < 14; i++)
      bow(
        i % 2 ? '#ff7a2f' : '#ffc42e',
        0,
        0,
        9.8,
        i % 2 ? 13 : 15,
        (i / 14) * Math.PI * 2 - 0.12,
        (i / 14) * Math.PI * 2 + 0.12,
      )
    for (const s of [-1, 1]) spot('#20262f', s * 3.3, -1.6, 2.7, 0.05)
    bow('#20262f', 0, -9, 7.4, 8.6, -0.16, 0.16, 0.05)
    bow('#a8432b', 0, 0, 4.4, 5.5, -0.9, 0.9, 0.05)
  } else if (art % 4 === 2) {
    // A target, for luggage.
    for (const [i, r] of [13, 9.8, 6.6, 3.4].entries())
      spot(i % 2 ? '#fffaf0' : tone, 0, 0, r, i * 0.04)
  } else {
    // Arrows to the beach.
    for (let k = 0; k < 3; k++)
      for (const s of [-1, 1])
        patch(
          k % 2 ? '#fffaf0' : tone,
          (u, a) => [
            s * a * 12,
            10 - k * 8 - a * 7 + (s > 0 ? u : 1 - u) * 3.6,
          ],
          far ? 4 : 10,
          2,
        )
  }
  // Stripes at both ends, lights that show whether somebody is in, and vents.
  if (!far) {
    for (const z of [-15.6, 15.6])
      patch(tone, (u, a) => [(a - 0.5) * 44, z + (u - 0.5) * 1.4], 24, 1)
    b.glow = 0.5
    for (const x of [-16, 16])
      for (let i = 0; i < 6; i++)
        patch(
          '#ffe6b0',
          (u, a) => [x + (a - 0.5) * 2.4, -12.4 + i * 5 + (u - 0.5) * 3.2],
          2,
          2,
        )
    b.glow = 0
    b.kind = KIND.steel
    for (const [x, z] of [
      [-19.6, -8],
      [-19.6, 6],
      [19.6, -2],
      [19.6, 11],
    ]) {
      b.tube('#aab4c1', x, 0, z, 0.9, x, 1.5, z, 0.8, 14)
      b.tube('#dfe5ea', x, 1.5, z, 1.3, x, 1.9, z, 0.5, 14)
    }
  }
  b.rework(from, (v) => {
    const bend = 5 + 13 * Math.sqrt(Math.max(0, 1 - (v.x / w) ** 2))
    v.set(v.x, v.y + bend + 0.32, v.z - deep / 2)
  })
  b.kind = KIND.metal
}

/** A hangar with a round roof and a jet that will not quite fit. */
function hangar(b: Bag, far: boolean, tone: string, art = 0) {
  const w = 24
  const deep = 34
  const n = far ? 8 : 24
  const arc = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / n)
    return [Math.cos(a) * w, 5 + Math.sin(a) * 13] as const
  })
  b.kind = KIND.metal
  const ribs = far ? 2 : 8
  for (let k = 0; k < ribs; k++) {
    const z = -deep + (deep * (k + 0.5)) / ribs
    for (let i = 0; i < n; i++) {
      const [ax, ay] = arc[i]
      const [bx, by] = arc[i + 1]
      const [dx, dy] = [bx - ax, by - ay]
      b.box(
        (k + i) % 2 ? '#dfe5ea' : '#e9edf0',
        (ax + bx) / 2,
        (ay + by) / 2,
        z,
        Math.hypot(dx, dy) + 0.1,
        0.3,
        deep / ribs,
        { z: Math.atan2(dy, dx) },
      )
    }
  }
  for (const s of [-1, 1])
    b.box('#e4e8ea', s * w, 2.6, -deep / 2, 0.5, 5.4, deep)
  roofArt(b, far, tone, art, w, deep)
  // The back wall: corrugated iron with a sunrise painted on it.
  const slats = far ? 12 : 48
  const wide = (w * 2) / slats
  for (let i = 0; i < slats; i++) {
    const x = -w + wide * (i + 0.5)
    const high = 5 + 13 * Math.sqrt(1 - (x / w) ** 2)
    const z = -deep - (i % 2 ? 0.1 : 0)
    b.box(i % 2 ? '#c9d2d9' : '#d6dde2', x, high / 2, z, wide, high, 0.3)
    b.box('#5c6875', x, 0.5, -deep - 0.12, wide, 1, 0.34)
    // Rays behind a round sun, and a stripe on the ground side of them.
    const r = Math.abs(x)
    if (r < 13) {
      const sun = Math.sqrt(Math.max(0, 49 - x * x))
      const ray = Math.sqrt(169 - x * x)
      const at = -deep - (i % 2 ? 0.28 : 0.18)
      if (sun < ray && Math.floor(Math.atan2(9, x) * 7) % 2 === 0)
        b.box('#ffd24a', x, 3 + (sun + ray) / 2, at, wide, ray - sun, 0.06)
      if (sun > 0) b.box(tone, x, 3 + sun / 2, at, wide, sun, 0.08)
    }
    b.box(tone, x, 2.4, -deep - 0.24, wide, 0.9, 0.2)
  }
  if (!far) {
    // Doors for people, a row of lit windows, pipes and a box that hums.
    b.kind = KIND.gloss
    for (const x of [-18, 18]) {
      b.box('#39414d', x, 1.2, -deep - 0.36, 1.5, 2.4, 0.14)
      b.box('#ffc42e', x, 2.7, -deep - 0.5, 1.9, 0.14, 0.5)
      b.glow = 0.7
      for (const d of [-3, 0, 3])
        b.box('#ffe2a8', x + d * 0.9, 5.2, -deep - 0.32, 1.7, 1.2, 0.1)
      b.glow = 0
    }
    b.tube(
      '#aab4c1',
      -21.4,
      0,
      -deep - 0.5,
      0.2,
      -21.4,
      8,
      -deep - 0.5,
      0.2,
      10,
    )
    b.box('#8b96a5', 14.4, 0.9, -deep - 0.9, 1.7, 1.8, 1.2)
  }
  b.kind = KIND.gloss
  pipe(
    b,
    tone,
    arc.map(([x, y]) => [x, y, 0.1] as const),
    0.6,
    far ? 6 : 12,
  )
  for (const s of [-1, 1]) b.box(tone, s * (w + 3), 4.4, 0.2, 7, 8.8, 0.6)
  b.kind = KIND.plain
  b.glow = 0.6
  for (let i = -2; i <= 2; i++)
    b.box('#fff0c4', i * 8, 16.2 - Math.abs(i) * 1.6, -8, 3, 0.2, 0.6)
  b.glow = 0
}

/** The rest of the airport, at a safe distance. */
function* airport(stage: Stage) {
  const low = (s: number, lat: number) =>
    across(stage, s, lat, FIELD - between(stage, s).y)
  const names = [
    "STEVE'S HANGAR",
    "MARY'S RULES",
    'SECOND HAND WINGS',
    'LAYOVER LOUNGE',
  ]
  const spots = [
    [START + 20, 78, 0],
    [START + 80, 78, 2],
    [START + 34, -82, 3],
    [START + 96, -80, 5],
  ]
  for (const [i, [s, lat, plane]] of spots.entries()) {
    const at = low(s, lat)
    // Doors look over the runway.
    const turn = lat > 0 ? Math.PI / 2 : -Math.PI / 2
    const tone = [C.orange, C.teal, C.yellow, C.red][i]
    stage.stand(at, (b, far) => hangar(b, far, tone, i + 2), 1, turn)
    stage.stand(
      low(s - 2, lat - Math.sign(lat) * 19),
      (b, far) => parked(b, far, FLEET[plane]),
      0.86,
      turn + Math.PI + (i % 2 ? 0.2 : -0.24),
    )
    stage.letter({ ...at, yaw: at.yaw - turn }, names[i], 14.4, 1.2, 20, 3, {
      slim: true,
      back: '#f7f4ec',
      edge: C.orange,
      ink: '#20262f',
      lit: true,
    })
    yield 'hangar'
  }
  stage.stand(low(START + 54, 58), tower)
  stage.stand(low(START + 62, -52), (b, far) => {
    // A sock that knows which way the wind blows, and a man who does not.
    b.kind = KIND.gloss
    b.tube('#f7f4ec', 0, 0, 0, 0.2, 0, 7, 0, 0.14, 8)
    b.sway = 0.5
    for (let i = 0; i < 6; i++)
      b.tube(
        i % 2 ? '#ffffff' : C.orange,
        i * 0.9,
        6.8 - i * 0.05,
        0,
        0.8 - i * 0.09,
        i * 0.9 + 0.9,
        6.75 - i * 0.05,
        0,
        0.71 - i * 0.09,
        far ? 7 : 16,
        false,
      )
    b.sway = 0
    b.kind = KIND.plain
    person(b, 77, { x: 1.4, z: 1, who: 'dad', shirt: '#ffc42e' })
  })
  yield 'tower'
  // Plane spotters on small stands, with flasks.
  for (const [s, side] of [
    [START + 16, -1],
    [START + 60, 1],
    [START + 108, -1],
  ])
    stage.stand(
      low(s, side * 33),
      (b, far) => {
        for (let r = 0; r < 3; r++) {
          const y = 0.7 + r * 0.6
          b.kind = KIND.wood
          b.box(r % 2 ? '#c98f56' : '#b97c44', 0, y / 2, -r * 1.1, 13, y, 1.1)
          b.kind = KIND.plain
          for (let i = 0; i < 9; i++) {
            if (hash(r * 9 + i + s) < 0.2) continue
            person(b, s + r * 17 + i * 3, { x: -5.6 + i * 1.4, y, z: -r * 1.1 })
          }
        }
        b.kind = KIND.fabric
        for (const x of [-4, 3]) {
          b.tube('#f7f4ec', x, 0, -3.4, 0.08, x, 5.4, -3.4, 0.08, 6)
          b.cone(x < 0 ? C.teal : C.orange, x, 5, -3.4, 2.6, 1.1, far ? 7 : 14)
        }
        b.kind = KIND.plain
      },
      1,
      side > 0 ? -Math.PI / 2 : Math.PI / 2,
    )
  yield 'spotters'
}

/** The frame under the end of the ramp, and the trench that takes the fire. */
function under(stage: Stage) {
  stage.stand(across(stage, LIP + 0.6, 0), (b, far) => {
    const drop = between(stage, LIP).y - FIELD
    const n = far ? 7 : 14
    b.kind = KIND.steel
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? C.yellow : '#262b34',
        ((i + 0.5) / n - 0.5) * 21,
        -1.1,
        0,
        21 / n + 0.02,
        1.8,
        0.7,
      )
    b.kind = KIND.concrete
    b.box('#8d9394', 0, -1.9 - drop / 2, 0.8, 21, drop, 1)
    b.kind = KIND.steel
    // Clamps as large as karts, swung open.
    for (const s of [-1, 1]) {
      b.tube('#aab4c1', s * 11.4, -1, 0.4, 0.7, s * 12.8, 2.4, 0.4, 0.5, 14)
      b.box(C.yellow, s * 12.6, 3, 0.4, 1.8, 1.4, 1.6, { z: s * 0.5 })
      b.box('#262b34', s * 11.8, 3.4, 0.4, 0.7, 0.9, 1.2, { z: s * 0.5 })
    }
    b.kind = KIND.plain
  })
}

export function* runway(stage: Stage) {
  markings(stage)
  yield 'markings'
  yield* rescue(stage)
  lights(stage)
  yield 'lights'
  countdown(stage)
  yield 'countdown'
  yield* gantry(stage)
  yield* terraces(stage)
  under(stage)
  yield* airport(stage)
}

// ---- The rocket -------------------------------------------------------------

function bell(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  b.kind = KIND.steel
  lathe(
    b,
    (i) => (i > 2 ? '#20262f' : '#aab4c1'),
    x,
    y,
    z,
    [
      [r, 0],
      [r * 0.8, r * 0.6],
      [r * 0.5, r * 1.3],
      [r * 0.4, r * 1.6],
      [0, r * 1.6],
    ],
    far ? 8 : 20,
  )
  b.kind = KIND.plain
}

/** Two stages, thirty metres, and somebody waving at a porthole. */
function model(far: boolean) {
  const n = far ? 16 : 40
  const root = joint(null, 0, 0, 0)
  const lower = ['#5b6675', '#f7f4ec', C.orange, '#f7f4ec', '', '#f7f4ec']
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    lathe(
      b,
      (j, k) =>
        j === 4
          ? Math.floor((k * 8) / n) % 2
            ? '#20262f'
            : '#f7f4ec'
          : j > 5
            ? C.teal
            : lower[j],
      0,
      1.6,
      0,
      [
        [2.2, 0],
        [2.4, 0.4],
        [2.4, 3],
        [2.4, 4.4],
        [2.4, 9],
        [2.4, 11],
        [2.4, 14],
        [2.4, 15],
        [2.2, 15.4],
        [0, 15.5],
      ],
      n,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const from = b.pos.length
      b.kind = KIND.gloss
      b.box(C.orange, 3.4, 3, 0, 2.6, 3.4, 0.3, { z: -0.36 })
      b.box(C.orange, 4.3, 1.4, 0, 1, 2.4, 0.3)
      b.rework(from, (v) => v.set(v.x * c - v.z * s, v.y, v.x * s + v.z * c))
      bell(b, far, c * 1.3, 0, s * 1.3, 0.9)
      if (i % 2) continue
      // A booster on each side, as fat as it is cheerful.
      const [x, z] = [Math.cos(a + 0.8) * 3.7, Math.sin(a + 0.8) * 3.7]
      b.kind = KIND.gloss
      lathe(
        b,
        (j) => (j === 3 ? '#f7f4ec' : j === 0 ? '#5b6675' : C.orange),
        x,
        1,
        z,
        [
          [1.1, 0],
          [1.25, 0.4],
          [1.25, 4],
          [1.25, 5],
          [1.25, 9],
          [0.9, 10.6],
          [0.3, 11.8],
          [0, 12],
        ],
        far ? 10 : 24,
      )
      bell(b, far, x, -0.4, z, 0.9)
    }
    b.kind = KIND.plain
  }).name = 'first'
  joint(root, 0, 17.1, 0, (b) => {
    bell(b, far, 0, -1.6, 0, 1.2)
    b.kind = KIND.gloss
    lathe(
      b,
      (j) =>
        j === 1 ? C.yellow : j === 3 ? C.teal : j > 5 ? C.orange : '#f7f4ec',
      0,
      0,
      0,
      [
        [2.2, 0],
        [2.2, 0.8],
        [2.2, 1.4],
        [2.2, 6],
        [2.2, 6.6],
        [2.1, 9],
        [1.7, 11.4],
        [1, 13.4],
        [0.4, 14.6],
        [0, 15],
      ],
      n,
    )
    b.kind = KIND.steel
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU
      const [x, z] = [Math.cos(a), Math.sin(a)]
      const m = far ? 8 : 20
      b.tube('#aab4c1', x * 1.9, 4, z * 1.9, 1, x * 2.3, 4, z * 2.3, 1, m)
      b.glow = 0.8
      b.tube('#ffe9b0', x * 2, 4, z * 2, 0.76, x * 2.36, 4, z * 2.36, 0.74, m)
      b.glow = 0
    }
    b.kind = KIND.plain
  }).name = 'second'
  return root
}

const spotOf = (): GpAtPose => ({
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
})
const up = new T.Vector3(0, 1, 0)
const way = new T.Vector3()
const here = spotOf()
const next = spotOf()

/** Where its fire is now. Read by fx.ts. */
export const flame = {
  on: 0,
  /** 1 while the fire still reaches the ground. */
  lift: 0,
  at: new T.Vector3(),
  way: new T.Vector3(0, 1, 0),
  stage: 1,
}

/** Seconds until it is out of sight, and until the next one stands ready. */
const GONE = 5.6
const REST = 9
const RISE = 3

/** Flies beside whoever leaves first, and lets go of a stage half way. */
export function rocket(stage: Stage, phone: boolean) {
  const a = actor(model, phone, 40)
  a.rig.shine.value = 0.5
  const { root } = a.rig
  const { track } = stage
  const rides = track.rides ?? []
  const index = rides.findIndex((r) => r.kind === 'cannon')
  const ride = rides[index] as GpCannon
  const home = across(
    stage,
    PAD.s,
    PAD.lat,
    FIELD + 1.2 - between(stage, PAD.s).y,
  )
  const hold = ride.hold ?? 0
  const first = part(root, 'first')
  // One flight at a time: it takes the first who boards.
  let began = -Infinity
  let last = 0
  return {
    a,
    play(f: Frame) {
      const now = f.tick / 60
      if (now < last - 0.5) began = -Infinity
      last = now
      const since = f.boarded?.(index) ?? Infinity
      if (since < 1 && now - began > GONE + REST) began = now - since
      const t = now - began - hold
      first.position.set(0, 0, 0)
      first.rotation.set(0, 0, 0)
      first.visible = true
      root.quaternion.identity()
      a.live = true
      flame.on = flame.lift = 0
      flame.stage = 1
      if (t < 0 || t >= GONE + REST) {
        // It shivers a little just before it goes.
        const shake = t < 0 ? 0.12 : 0
        root.position.set(
          home.x + Math.sin(f.t * 61) * shake,
          home.y,
          home.z + Math.sin(f.t * 53) * shake,
        )
        if (shake) {
          flame.on = 0.6
          flame.lift = 1
        }
      } else if (t > GONE) {
        // The next one comes up from below.
        const k = ease(GONE + REST - RISE, GONE + REST, t)
        a.live = k > 0
        root.position.set(home.x, home.y - 36 * (1 - k), home.z)
      } else {
        const all = ride.seconds
        const lat = 17
        const u = Math.min(1, t / all)
        flightPlace(track, ride, flightAt(ride, u * 0.98), lat, here)
        flightPlace(track, ride, flightAt(ride, u * 0.98 + 0.02), lat, next)
        way.set(next.x - here.x, next.y - here.y, next.z - here.z).normalize()
        const past = Math.max(0, t - all) * 90
        // Straight up from the pad at first, then beside the karts.
        const k = ease(0.1, 1.3, t)
        root.position.set(
          home.x + (here.x - home.x) * k + way.x * past,
          (home.y + 26 * t * t) * (1 - k) +
            (here.y - 8) * k +
            way.y * past +
            past * 0.3,
          home.z + (here.z - home.z) * k + way.z * past,
        )
        way.lerp(up, 1 - k).normalize()
        root.quaternion.setFromUnitVectors(up, way)
        const off = t - all * 0.54
        if (off > 0) {
          // The first stage falls back, end over end.
          first.position.set(-2 * off, -26 * off - 30 * off * off, 3 * off)
          first.rotation.set(off * 1.3, 0, off * 0.8)
          first.visible = off < 1.7
          flame.stage = 2
        }
        flame.on = t < all ? 1 : 0.7
        flame.lift = 1 - ease(0.6, 2, t)
      }
      flame.way.copy(up).applyQuaternion(root.quaternion)
      flame.at
        .copy(root.position)
        .addScaledVector(flame.way, flame.stage === 2 ? 15.4 : -0.4)
      a.at.copy(root.position).addScaledVector(flame.way, 15)
    },
  }
}
