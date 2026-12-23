// Everything that moves by itself. Each group of things is one draw call.
import * as T from 'three'
import { type Actor, actor } from '../../cast'
import { reach } from '../../land'
import { type Bag, hash } from '../../mesh'
import { joint } from '../../rig'
import { lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { along, hauled, logLine } from './bridge'
import { FALLS } from './falls'
import { TRAM } from './gorge'
import { POND } from './ground'
import { CHAIN, CRANE, MILL, SAWS, WHEEL } from './mill'
import { CREAM, GOLD, RED } from './parts'
import { caboose, engine, tender } from './station'
import { COWS, PEN, SAILS } from './valley'

export type Alive = { actors: Actor[]; play(f: Frame): void }

const BEAM = '#7d4d2e'
const TAU = Math.PI * 2
/** A part of 0..1 stretched to 0..1, and held at both ends. */
const part01 = (u: number, a: number, b: number) =>
  Math.max(0, Math.min(1, (u - a) / (b - a)))

/** A trunk that lies along x. */
function trunk(b: Bag, far: boolean, half: number, r: number) {
  const n = far ? 5 : 9
  b.tube('#8f5a38', -half, 0, 0, r, half, 0, 0, r * 0.94, n, false)
  for (const e of [-1, 1]) {
    b.tube('#edc88f', e * half, 0, 0, r, e * (half + 0.03), 0, 0, r, n)
    if (!far)
      b.tube(
        '#b9834f',
        e * (half + 0.03),
        0,
        0,
        r * 0.5,
        e * (half + 0.06),
        0,
        0,
        r * 0.5,
        6,
      )
  }
}

// ---- The log train beside the trestle -----------------------------------------

const CARS = [0, 8.4, 15.2, 22, 28.8, 35.8]

function logTrain(far: boolean) {
  const root = joint(null, 0, 0, 0)
  CARS.forEach((_, i) => {
    joint(root, 0, 0, 0, (b) => {
      if (i === 0) return engine(b, far, '#28507c')
      if (i === 1) return tender(b, far, '#28507c')
      if (i === 5) return caboose(b, far)
      b.box('#2c3346', 0, 0.9, 0, 2.3, 0.3, 6.2)
      for (const z of [-2.2, 2.2])
        for (const x of [-0.95, 0.95])
          b.tube(
            '#23283a',
            x - 0.12,
            0.45,
            z,
            0.45,
            x + 0.12,
            0.45,
            z,
            0.45,
            far ? 5 : 8,
          )
      for (const [x, y] of [
        [-0.72, 1.7],
        [0.72, 1.7],
        [0, 2.9],
      ]) {
        const n = far ? 5 : 8
        b.tube('#8f5a38', x, y, -3.1, 0.7, x, y, 3.1, 0.66, n, false)
        for (const e of [-1, 1])
          b.tube('#edc88f', x, y, e * 3.1, 0.68, x, y, e * 3.13, 0.68, n)
      }
      if (!far)
        for (const z of [-1.8, 1.8])
          b.box('#4a5266', 0, 2.3, z, 2.9, 2.7, 0.1, { z: 0 })
    })
  })
  return root
}

// ---- The pond: salmon that leap over the deck, and a family of ducks -----------

const LEAPS = [
  { s: 455, cue: 0 },
  { s: 471, cue: 2.1 },
  { s: 485, cue: 3.4 },
]

function pondLife(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < LEAPS.length; i++) {
    const fish = joint(root, 0, 0, 0, (b) => {
      b.tube('#e8655a', 0, 0, 0.5, 0.2, 0, 0, -0.35, 0.36, far ? 5 : 8)
      b.tube('#5f8f6a', 0, 0.02, -0.34, 0.36, 0, 0, -0.98, 0.06, far ? 5 : 8)
      b.box('#c9403a', 0, 0.4, 0, 0.06, 0.34, 0.5, { x: 0.3 })
      for (const e of [-1, 1]) {
        b.box('#ffffff', e * 0.25, 0.1, -0.62, 0.06, 0.15, 0.15)
        b.box('#1d2333', e * 0.28, 0.1, -0.64, 0.05, 0.08, 0.08)
      }
    })
    joint(fish, 0, 0, 0.5, (b) => {
      b.tube('#c9403a', 0, 0, 0, 0.2, 0, 0, 0.5, 0.05, far ? 4 : 6)
      for (const e of [-1, 1])
        b.box('#f28a5c', 0, e * 0.2, 0.62, 0.06, 0.5, 0.42, { x: -e * 0.5 })
    })
  }
  for (let i = 0; i < 7; i++)
    joint(root, 0, 0, 0, (b) => {
      const c = i ? '#ffd84a' : '#8a6242'
      b.lump(c, 0, 0.2, 0, 0.5, 0.34, 0.8, 3)
      b.lump(i ? c : '#2f7f5a', 0, 0.86, -0.55, 0.3, 0.32, 0.32, 5)
      b.box('#ff9a2e', 0, 0.82, -0.94, 0.26, 0.1, 0.34)
      if (far) return
      b.box(c, 0, 0.42, 0.72, 0.34, 0.2, 0.4, { x: 0.5 })
      for (const e of [-1, 1])
        b.box('#1d2333', e * 0.24, 0.94, -0.68, 0.06, 0.1, 0.1)
    })
  return root
}

// ---- The mill: blades, trunks on chains, the wheel, the crane ----------------------

function blade(b: Bag, far: boolean, r: number) {
  const teeth = far ? 10 : 22
  const rim: [number, number][] = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU
    rim.push([Math.cos(a) * r, Math.sin(a) * r])
    const c = a + TAU / teeth / 5
    rim.push([Math.cos(c) * r * 0.88, Math.sin(c) * r * 0.88])
  }
  plate(b, '#d5dde6', rim, -0.06, 0.06, '#8d99a8')
  b.tube(RED, 0, 0, -0.1, r * 0.36, 0, 0, 0.1, r * 0.36, far ? 6 : 12)
  b.tube(CREAM, 0, 0, -0.14, r * 0.13, 0, 0, 0.14, r * 0.13, 6)
  // A stripe, so that everyone sees how fast it turns.
  b.box(GOLD, r * 0.6, 0, 0, r * 0.4, 0.22, 0.16)
}

function millWorks(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const hall = joint(root, MILL.x, MILL.y, MILL.z)
  hall.name = 'hall'
  hall.rotation.y = -MILL.yaw
  for (const w of SAWS) {
    joint(hall, w.x, w.y, w.z, (b) => blade(b, far, w.r)).name = 'blade'
    joint(hall, w.x, 1.95, w.z, (b) => trunk(b, far, 2.7, 0.78)).name = 'ride'
  }
  for (let i = 0; i < 6; i++)
    joint(hall, 0, 0, 0, (b) => trunk(b, far, 2.9, 0.62)).name = 'climb'
  joint(hall, WHEEL.x, WHEEL.y, WHEEL.z, (b) => {
    const n = far ? 8 : 14
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const o = { z: a + Math.PI / 2 }
      const long = (WHEEL.r * TAU) / n
      for (const e of [-1, 1])
        b.box('#8a5a34', c * WHEEL.r, s * WHEEL.r, e * 1, long, 0.5, 0.2, o)
      b.box(
        '#a56d41',
        c * (WHEEL.r - 0.5),
        s * (WHEEL.r - 0.5),
        0,
        0.16,
        1,
        2,
        {
          z: a + Math.PI / 2 + 0.5,
        },
      )
      if (i % 2 === 0)
        b.box('#6e4630', c * 2.2, s * 2.2, 1, WHEEL.r, 0.26, 0.2, { z: a })
    }
    b.tube('#54606f', 0, 0, -1.7, 0.4, 0, 0, 1.7, 0.4, 7)
  }).name = 'wheel'
  const crane = joint(root, CRANE.x, CRANE.y + CRANE.high, CRANE.z, (b) => {
    b.box(GOLD, 0, 0.8, 0, 2.6, 2, 2.6)
    b.box('#8fd6ea', 0, 1.1, -1.32, 1.9, 0.9, 0.06)
    b.box(BEAM, 0, 2.2, -CRANE.arm / 2, 0.5, 0.5, CRANE.arm + 2)
    b.box('#5a6678', 0, 1.7, 2.6, 1.6, 1.8, 1.6)
    b.tube('#3a4660', 0, 4.6, 0.3, 0.1, 0, 2.4, -CRANE.arm, 0.07, 4, false)
    b.box(BEAM, 0, 3.2, 0.3, 0.4, 2.8, 0.4)
  })
  crane.name = 'crane'
  joint(crane, 0, 2.2, -CRANE.arm, (b) => {
    for (const e of [-1, 1])
      b.tube('#3a4660', 0, 0, 0, 0.07, e * 2, -5, 0, 0.07, 4, false)
    b.box('#3a4660', 0, 0, 0, 0.6, 0.6, 0.6)
    b.lump('#8f5a38', 0, -5.6, 0, 0.1, 0.1, 0.1, 1)
    const from = b.pos.length
    trunk(b, far, 3.6, 0.8)
    b.rework(from, (v) => v.setY(v.y - 5.6))
  }).name = 'load'
  return root
}

// ---- The farm ------------------------------------------------------------------------

function farmLife(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const cap = joint(root, SAILS.x, SAILS.y + SAILS.high, SAILS.z)
  cap.rotation.y = -SAILS.yaw
  joint(cap, 0, 0, SAILS.out, (b) => {
    b.tube(RED, 0, 0, -0.5, 0.6, 0, 0, 0.5, 0.5, far ? 6 : 10)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const at = (u: number, v: number) =>
        [c * u - s * v, s * u + c * v] as const
      const bar = (
        color: string,
        u: number,
        v: number,
        long: number,
        wide: number,
      ) => {
        const [x, y] = at(u, v)
        b.box(color, x, y, 0.1, long, wide, 0.14, { z: a })
      }
      bar(BEAM, 4.6, 0, 9.2, 0.3)
      bar(k % 2 ? '#fff3dc' : '#ffd8d0', 5.8, 0.95, 6.6, 1.5)
      if (far) continue
      bar(BEAM, 5.8, 1.75, 6.8, 0.14)
      for (let i = 0; i < 5; i++) bar(BEAM, 2.7 + i * 1.55, 0.95, 0.14, 1.7)
    }
  }).name = 'sails'
  // Sheep that count themselves.
  const pen = joint(root, PEN.x, PEN.y, PEN.z)
  pen.name = 'pen'
  pen.rotation.y = -PEN.yaw
  for (let i = 0; i < 5; i++)
    joint(pen, 0, 0, 0, (b) => {
      const wool = i === 3 ? '#4a4450' : '#fff6e8'
      b.lump(wool, 0, 1.05, 0.1, 0.72, 0.62, 0.95, i + 2, far ? 0 : 1)
      b.lump(wool, 0, 1.55, -0.62, 0.36, 0.3, 0.34, 3)
      b.box('#3a3440', 0, 1.32, -0.95, 0.4, 0.46, 0.5)
      for (const x of [-0.3, 0.3])
        for (const z of [-0.42, 0.6])
          b.box('#3a3440', x, 0.3, z, 0.16, 0.66, 0.16)
      if (far) return
      for (const e of [-1, 1]) {
        b.box('#3a3440', e * 0.34, 1.44, -0.8, 0.34, 0.12, 0.18, {
          z: e * -0.4,
        })
        b.box('#ffffff', e * 0.14, 1.42, -1.21, 0.12, 0.14, 0.03)
        b.box('#1d2333', e * 0.14, 1.41, -1.23, 0.06, 0.08, 0.02)
      }
    }).name = `sheep${i}`
  return root
}

function herd(far: boolean) {
  const root = joint(null, 0, 0, 0)
  COWS.forEach((_, i) => {
    const hide = i % 3 === 1 ? '#b0683c' : '#fff8ec'
    const spot = i % 3 === 1 ? '#fff8ec' : '#2f2b38'
    const cow = joint(root, 0, 0, 0, (b) => {
      b.box(hide, 0, 1.55, 0.1, 1.1, 1.1, 2.3)
      b.box(spot, 0.1, 1.72, 0.55, 1.14, 0.8, 0.8)
      b.box(spot, -0.12, 1.5, -0.62, 1.14, 0.7, 0.5)
      b.box('#f5a8b4', 0, 0.94, 0.62, 0.6, 0.3, 0.6)
      for (const x of [-0.38, 0.38])
        for (const z of [-0.8, 1]) b.box(hide, x, 0.5, z, 0.28, 1.1, 0.3)
      if (far) return
      for (const x of [-0.38, 0.38])
        for (const z of [-0.8, 1]) b.box('#3a3440', x, 0.06, z, 0.3, 0.2, 0.32)
    })
    joint(cow, 0, 1.95, -1.05, (b) => {
      b.box(hide, 0, 0.16, -0.42, 0.66, 0.66, 0.8)
      b.box('#f5a8b4', 0, 0, -0.9, 0.62, 0.42, 0.34)
      b.box(spot, e0(i), 0.28, -0.45, 0.36, 0.5, 0.66)
      for (const e of [-1, 1]) {
        b.box(hide, e * 0.5, 0.34, -0.22, 0.44, 0.18, 0.22, { z: e * -0.3 })
        b.tube(
          '#ead6aa',
          e * 0.24,
          0.46,
          -0.2,
          0.08,
          e * 0.36,
          0.78,
          -0.24,
          0.02,
          4,
        )
        if (far) continue
        b.box('#ffffff', e * 0.2, 0.3, -0.83, 0.18, 0.2, 0.04)
        b.box('#1d2333', e * 0.2, 0.28, -0.86, 0.1, 0.12, 0.03)
        b.box('#c4707e', e * 0.16, 0.04, -1.08, 0.1, 0.1, 0.03)
      }
      b.tube(GOLD, 0, -0.5, -0.2, 0.18, 0, -0.2, -0.2, 0.1, far ? 4 : 7)
    }).name = 'head'
    joint(cow, 0, 1.95, 1.25, (b) => {
      b.box(hide, 0, -0.45, 0.06, 0.1, 0.9, 0.1)
      b.box(spot, 0, -0.95, 0.06, 0.2, 0.3, 0.2)
    }).name = 'tail'
  })
  return root
}
/** Which side of its face the patch is on. */
const e0 = (i: number) => (i % 2 ? 0.17 : -0.17)

// ---- The gorge: swallows, and a beaver who takes the short way down ----------------------

const BIRDS = 12

function swallows(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < BIRDS; i++) {
    const bird = joint(root, 0, 0, 0, (b) => {
      b.tube('#2b3a63', 0, 0, 0.5, 0.03, 0, 0, -0.3, 0.2, far ? 3 : 5)
      b.tube('#c9603a', 0, 0, -0.3, 0.2, 0, -0.02, -0.62, 0.02, far ? 3 : 5)
      for (const e of [-1, 1])
        b.box('#2b3a63', e * 0.12, 0, 0.75, 0.06, 0.03, 0.6, { y: e * 0.3 })
    })
    for (const e of [-1, 1])
      joint(bird, e * 0.12, 0.04, -0.1, (b) => {
        const v = [
          b.vert(0, 0, -0.24, wing),
          b.vert(0, 0, 0.24, wing),
          b.vert(e * 0.7, 0.06, 0, wing),
          b.vert(e * 1.35, 0, 0.42, wing),
        ]
        for (const [p, q, r] of [
          [0, 1, 2],
          [1, 3, 2],
        ])
          b.idx.push(v[p], v[q], v[r], v[p], v[r], v[q])
      })
  }
  // The two cabins of the cable car. One passenger is rather tall.
  for (const e of [-1, 1])
    joint(root, 0, 0, 0, (b) => {
      const c = e < 0 ? RED : '#2f7fd0'
      b.tube('#2b3145', 0, 0.2, 0, 0.1, 0, -1.7, 0, 0.1, 4)
      b.box('#2b3145', 0, 0.1, 0, 0.3, 0.3, 1.5)
      b.box(CREAM, 0, -1.8, 0, 2.5, 0.3, 3.5)
      b.box(c, 0, -3.9, 0, 2.5, 1.3, 3.5)
      b.box(CREAM, 0, -3.24, 0, 2.6, 0.16, 3.6)
      for (const x of [-1.1, 1.1])
        for (const z of [-1.6, 1.6]) b.box(c, x, -2.6, z, 0.2, 1.4, 0.2)
      if (far) return
      if (e < 0)
        for (const [z, coat] of [
          [-0.9, '#ffc531'],
          [0, '#36a657'],
          [0.9, '#8f5bb0'],
        ] as const) {
          b.box(coat, 0, -3, z, 0.6, 0.7, 0.5)
          b.lump('#eab98d', 0, -2.4, z, 0.26, 0.3, 0.26, 2)
        }
      else {
        b.lump('#7a5236', 0, -2.9, 0, 0.8, 0.9, 0.7, 3)
        b.lump('#7a5236', 0, -2.2, 0, 0.42, 0.42, 0.42, 5)
        for (const x of [-1, 1]) {
          b.box('#d9a878', x * 0.4, -2.2, 0, 0.1, 0.3, 0.44)
          for (const z of [-0.12, 0.12])
            b.box('#1d2333', x * 0.46, -2.14, z, 0.06, 0.1, 0.08)
        }
      }
    }).name = `cab${e}`
  return root
}
const wing = new T.Color('#3a4c80')

function barrel(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const cask = joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j) => (j === 1 || j === 3 ? '#54606f' : '#a56a3a'),
      0,
      -1.1,
      0,
      [
        [0.8, 0],
        [0.98, 0.4],
        [1.02, 0.6],
        [1.06, 1.3],
        [1.04, 1.5],
        [0.9, 2],
      ],
      far ? 7 : 12,
    )
    // A beaver with goggles, and no second thoughts.
    b.lump('#7a4d2e', 0, 1.3, 0, 0.6, 0.62, 0.56, 4)
    b.box('#c99a6a', 0, 1.2, -0.5, 0.5, 0.36, 0.3)
    b.box('#ffffff', 0, 0.98, -0.62, 0.24, 0.24, 0.08)
    b.box('#1d2333', 0, 1.5, -0.42, 0.98, 0.3, 0.3)
    for (const e of [-1, 1])
      b.box('#8fe0f0', e * 0.24, 1.5, -0.59, 0.36, 0.22, 0.04)
  })
  for (const e of [-1, 1])
    joint(cask, e * 0.7, 0.9, 0, (b) =>
      b.box('#7a4d2e', e * 0.3, 0.5, 0, 0.24, 1.1, 0.24, { z: -e * 0.4 }),
    ).name = `arm${e}`
  return root
}

/** Seconds from one jump of the beaver to the next. */
export const DIVE = { lap: 8.5, slide: 1.8, drop: 1.9 }

export function* alive(stage: Stage, phone: boolean): Steps<Alive> {
  const { track } = stage
  const sample = stage.sample.bind(stage)
  const make = (
    model: (far: boolean) => T.Group,
    radius: number,
    x: number,
    y: number,
    z: number,
    reach?: number,
  ) => {
    const a = actor(model, phone, radius)
    a.at.set(x, y, z)
    a.reach = reach
    return a
  }
  const line = logLine(track)
  const mid = along(line, line.long / 2)
  const pool = sample(800)
  const haul = make(logTrain, 42, mid.x, mid.y + 2, mid.z, 170)
  yield 'haul'
  const pond = make(pondLife, 34, 288, 0, -58, 130)
  yield 'pond'
  const works = make(millWorks, 34, 100, 7, 126, 190)
  yield 'works'
  const farm = make(farmLife, 40, 0, 8, 86, 240)
  yield 'farm'
  const cows = make(herd, 28, 24, 2, 122, 130)
  yield 'cows'
  const birds = make(swallows, 42, pool.x + 10, 14, pool.z - 20, 170)
  yield 'birds'
  const cask = make(barrel, 32, 0, 0, 0, 190)
  yield 'cask'
  // Only joints are left here: the rig has taken what they carried.
  const kids = (a: Actor) => a.rig.root.children

  // ---- Places that never change
  const falls = sample((FALLS.s0 + FALLS.s1) / 2 - 7)
  const out = (lat: number) => ({
    x: falls.x - falls.nx * lat,
    z: falls.z - falls.nz * lat,
  })
  const lip = -reach(falls, -1) - 2.5
  cask.at.set(out(lip).x, 18, out(lip).z)
  COWS.forEach(([x, z, yaw], i) => {
    const o = kids(cows)[i]
    o.position.set(x, stage.land.height(x, z), z)
    o.rotation.y = -yaw
    o.scale.setScalar(1.35)
  })
  const hall = works.rig.root.getObjectByName('hall')!
  const named = (o: T.Object3D, name: string) =>
    o.children.filter((c) => c.name === name)
  const blades = named(hall, 'blade')
  const rides = named(hall, 'ride')
  const climbs = named(hall, 'climb')
  const wheel = named(hall, 'wheel')[0]
  const crane = works.rig.root.getObjectByName('crane')!
  const load = crane.getObjectByName('load')!
  const sails = farm.rig.root.getObjectByName('sails')!
  const pen = farm.rig.root.getObjectByName('pen')!
  const deck = LEAPS.map((l) => sample(l.s))

  return {
    actors: [haul, pond, works, farm, cows, birds, cask],
    play({ t }) {
      for (const a of [haul, pond, works, farm, cows, birds, cask])
        a.live = true
      // The train runs from one tunnel to the other. What is inside is hidden.
      const nose = hauled(line, t)
      CARS.forEach((back, i) => {
        const o = kids(haul)[i]
        const d = nose - back - 4
        o.visible = d > -5 && d < line.long + 5
        const p = along(line, d)
        o.position.set(p.x, p.y + 0.16, p.z)
        o.rotation.set(0, Math.PI - p.yaw, Math.sin(t * 5 + i) * 0.012)
      })
      // Salmon cross high above the deck, one after the other.
      LEAPS.forEach((l, i) => {
        const o = kids(pond)[i]
        const u = ((t + l.cue) % 5.2) / 2.1
        o.visible = u < 1
        if (!o.visible) return
        const p = deck[i]
        const lat = -14.5 + u * 28
        const from = POND.y - 1
        const top = p.y + 9.4
        const k = 4 * u * (1 - u)
        o.position.set(
          p.x - p.nx * lat,
          from + (top - from) * k,
          p.z - p.nz * lat,
        )
        const climb = Math.atan2((top - from) * 4 * (1 - 2 * u), 28)
        o.rotation.set(climb, -p.yaw - Math.PI / 2, 0, 'YXZ')
        o.scale.setScalar(2.3)
        o.children[0].rotation.y = Math.sin(t * 16 + i) * 0.7
      })
      for (let i = 0; i < 7; i++) {
        const o = kids(pond)[LEAPS.length + i]
        const a = -t * 0.13 + (i ? 0.16 + i * 0.105 : 0)
        const r = 10 + (i % 2) * 0.5
        o.position.set(
          298 + Math.cos(a) * r * 1.25,
          POND.y + 0.1 + Math.sin(t * 2.4 + i) * 0.07,
          -80 + Math.sin(a) * r,
        )
        o.rotation.set(0, -a, Math.sin(t * 5 + i) * 0.08)
        o.scale.setScalar(i ? 0.95 : 1.7)
      }
      // ---- Mill
      blades.forEach((o, i) => (o.rotation.z = t * (i ? -19 : 17)))
      rides.forEach((o, i) => {
        const u = Math.sin(t * 0.8 + i * 1.9)
        o.position.x = SAWS[i].x + u * 2.4
        o.position.y = 1.95 + Math.abs(Math.sin(t * 31)) * 0.02
      })
      climbs.forEach((o, i) => {
        const u = (t * 0.085 + i / climbs.length) % 1
        o.position.set(
          CHAIN.x,
          CHAIN.y0 + (CHAIN.y1 - CHAIN.y0) * u + 0.62,
          CHAIN.z0 + (CHAIN.z1 - CHAIN.z0) * u,
        )
        o.rotation.x = Math.sin(t * 3 + i * 2) * 0.05
        o.scale.setScalar(Math.min(1, (1 - u) * 12, 0.4 + u * 12))
      })
      wheel.rotation.z = -t * 0.62
      crane.rotation.y = 0.5 + Math.sin(t * 0.28) * 1.1
      load.rotation.set(
        Math.sin(t * 1.3) * 0.05,
        0.6 + Math.sin(t * 0.5) * 0.3,
        Math.cos(t * 0.28) * 0.12 + Math.sin(t * 1.7) * 0.04,
      )
      // ---- Farm
      sails.rotation.z = t * 0.9
      pen.children.forEach((o, i) => {
        const a = (t * 0.55 + (i / 5) * TAU) % TAU
        // The fence is where the angle is 0.
        const near =
          Math.cos(a) > 0 ? Math.max(0, 1 - Math.abs(Math.sin(a)) * 1.9) : 0
        const hop = near > 0 ? Math.sin((near * Math.PI) / 2) * 2.1 : 0
        const trot = near > 0 ? 0 : Math.abs(Math.sin(t * 7 + i)) * 0.16
        o.position.set(Math.cos(a) * PEN.r, hop + trot, Math.sin(a) * PEN.r)
        o.rotation.set(near > 0 ? -Math.sin(a) * 0.9 : 0, Math.PI - a, 0, 'YXZ')
      })
      COWS.forEach((_, i) => {
        const [head, tail] = kids(cows)[i].children
        // They look up from the grass when somebody drives by.
        const dip = part01(Math.sin(t * 0.35 + i * 1.7), 0.1, 0.5)
        head.rotation.x = -dip * 1.05 + Math.sin(t * 5 + i) * 0.04
        head.rotation.y = (1 - dip) * Math.sin(t * 0.5 + i) * 0.5
        tail.rotation.z = Math.sin(t * 2.2 + i * 2) * 0.6
      })
      // ---- Swallows sweep along the gorge
      kids(birds).forEach((o, i) => {
        if (i >= BIRDS) {
          // One cabin goes up while the other comes down.
          const e = i > BIRDS ? 1 : -1
          const u = 0.5 + 0.47 * Math.sin(t * 0.17) * e
          const { p, q, sag } = TRAM
          o.position.set(
            p[0] + (q[0] - p[0]) * u + e * 1.8,
            p[1] + (q[1] - p[1]) * u - 4 * sag * u * (1 - u),
            p[2] + (q[2] - p[2]) * u - e,
          )
          const swing = Math.sin(t * 1.3 + e) * 0.04
          o.rotation.set(swing, Math.atan2(q[0] - p[0], q[2] - p[2]), swing)
          return
        }
        const h = hash(i * 3.1)
        const w = 0.34 + h * 0.22
        const at = (q: number) => {
          const a = q * w + i * 2.4
          return [
            pool.x + 12 + Math.cos(a) * (24 + h * 10) + Math.sin(a * 2.3) * 5,
            11 + h * 15 + Math.sin(a * 1.7 + i) * 5,
            pool.z - 22 + Math.sin(a) * (15 + h * 8),
          ]
        }
        const [x, y, z] = at(t)
        const [u, v, k] = at(t + 0.12)
        o.position.set(x, y, z)
        o.rotation.set(
          Math.atan2(v - y, Math.hypot(u - x, k - z)),
          Math.atan2(-(u - x), -(k - z)),
          0.4,
          'YXZ',
        )
        o.scale.setScalar(1.7)
        const glide = Math.sin(t * 0.9 + i * 2) > 0.2 ? 0.25 : 1
        const beat = Math.sin(t * 17 + i * 1.3) * 0.75 * glide
        o.children[0].rotation.z = -beat
        o.children[1].rotation.z = beat
      })
      // ---- One beaver, one barrel
      {
        const o = kids(cask)[0]
        const u = t % DIVE.lap
        const slide = part01(u, 0, DIVE.slide)
        const drop = part01(u, DIVE.slide, DIVE.slide + DIVE.drop)
        const float = Math.max(0, u - DIVE.slide - DIVE.drop)
        const lat = lip - 14 * (1 - slide) + drop * 3.4 + float * 1.2
        const p = out(lat)
        const down = drop * drop
        const y = FALLS.top + 0.5 - down * (FALLS.top + 0.2)
        const bob =
          float > 0
            ? Math.sin(float * 4) * 0.35 - Math.exp(-float * 3) * 1.6
            : 0
        o.position.set(
          p.x + falls.tx * float * 4,
          y + bob,
          p.z + falls.tz * float * 4,
        )
        o.rotation.set(
          drop > 0 && !float
            ? -1.1 + Math.sin(t * 6) * 0.2
            : Math.sin(t * 3) * 0.16,
          -falls.yaw + Math.PI / 2,
          Math.sin(t * 4) * 0.16,
        )
        o.scale.setScalar(1.7)
        o.children.forEach((arm, i) => {
          arm.rotation.z = Math.sin(t * 13 + i * 2) * 0.35 * (i ? 1 : -1)
        })
      }
    },
  }
}
