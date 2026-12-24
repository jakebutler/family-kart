// What goes on by itself: a plane with a banner, an emergency on the last lap,
// and somebody who is only here at Christmas.
import * as T from 'three'
import { CABLES, SEGUNDO as S } from '../../../../gp/courses/segundo'
import { onLine } from '../../cables'
import { actor, part } from '../../cast'
import { ease, hash, KIND } from '../../mesh'
import { person } from '../../people'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import type { Show } from './cast'
import { between, C, hull } from './draw'
import { letters } from './letters'
import { tank } from './orbit'

/** Along z, nose at -z. */
function biplane(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 12 : 30
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    hull(
      b,
      [
        [-2.7, 0.3, 0.3, 0],
        [-2.55, 0.66, 0.66, 0],
        [-2.1, 0.82, 0.82, 0],
        [-1.2, 0.84, 0.86, 0],
        [0.4, 0.78, 0.84, 0],
        [2, 0.5, 0.6, 0.08],
        [3.7, 0.1, 0.24, 0.2],
      ],
      n,
      (ring) => (ring < 2 ? '#aab4c1' : ring === 3 ? C.red : C.yellow),
    )
    for (const y of [-0.62, 1.5])
      for (const s of [-1, 1]) {
        b.box(C.red, s * 2.6, y, -1, 5.2, 0.16, 1.5, { z: s * 0.03 })
        b.box('#fffaf0', s * 4.1, y + s * 0.045, -1, 0.7, 0.19, 1.54, {
          z: s * 0.03,
        })
      }
    b.kind = KIND.wood
    for (const s of [-1, 1])
      for (const z of [-1.5, -0.5])
        b.tube('#b98a5a', s * 3.6, -0.55, z, 0.06, s * 3.6, 1.5, z, 0.06, 8)
    b.kind = KIND.plain
    if (!far)
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          b.tube(
            '#5b6675',
            s * 0.8,
            0.45 - k,
            -1,
            0.02,
            s * 3.6,
            0.45 + k,
            -1,
            0.02,
            4,
          )
    b.kind = KIND.gloss
    b.box(C.red, 0, 0.3, 3.2, 3.4, 0.12, 0.9)
    b.box(C.red, 0, 0.95, 3.35, 0.14, 1.4, 0.9)
    for (const s of [-1, 1]) {
      b.tube('#39424f', s * 0.5, -0.5, -1.5, 0.07, s * 1.1, -1.5, -1.6, 0.07, 8)
      const from = b.pos.length
      b.kind = KIND.rubber
      hoop(b, '#20262f', 0, 0, 0, 0.36, 0.14, 0.2, far ? 10 : 22)
      b.rework(from, (v) => v.set(v.y + s * 1.2, v.x - 1.6, v.z - 1.6))
      b.kind = KIND.gloss
    }
    b.kind = KIND.plain
    person(b, 71, {
      x: 0,
      y: 0.02,
      z: 0.3,
      turn: Math.PI,
      who: 'dress',
      sits: true,
      shirt: C.teal,
      hair: '#d9b06a',
    })
    b.kind = KIND.fabric
    // Her scarf is longer than the runway allows.
    pipe(
      b,
      C.red,
      [
        [0.1, 1.2, 0.6],
        [0.3, 1.36, 1.3],
        [0.1, 1.2, 2],
        [0.36, 1.4, 2.8],
      ],
      0.11,
      8,
    )
    b.kind = KIND.plain
  }).name = 'body'
  joint(root, 0, 0, -2.86, (b) => {
    b.kind = KIND.wood
    for (const a of [0, Math.PI / 2])
      b.box('#8a5733', 0, 0, 0, 0.22, 3.3, 0.08, { z: a })
    b.kind = KIND.chrome
    ball(b, '#dfe5ec', 0, 0, -0.08, 0.24, 0.24, 14, 8)
    b.kind = KIND.plain
  }).name = 'prop'
  // Nine lengths of cloth, each on a hinge at the one before it.
  let last = joint(root, 0, 0, 7)
  last.name = 'c0'
  const long = 3.2
  for (let i = 0; i < 9; i++) {
    const text = ' GO MARY '[i]
    const next = joint(last, 0, 0, i ? long : 0, (b) => {
      if (!i) {
        b.tube('#5b6675', 0, 0, -3.4, 0.04, 0, 2.2, 0, 0.04, 6)
        b.tube('#5b6675', 0, 0, -3.4, 0.04, 0, -2.2, 0, 0.04, 6)
        b.tube('#b98a5a', 0, -2.3, 0, 0.07, 0, 2.3, 0, 0.07, 8)
      }
      b.kind = KIND.fabric
      b.box('#fffaf0', 0, 0, long / 2, 0.07, 4.3, long + 0.06)
      for (const y of [-2.05, 2.05])
        b.box(C.orange, 0, y, long / 2, 0.1, 0.36, long + 0.06)
      b.kind = KIND.plain
      if (text === ' ') return
      for (const s of [-1, 1]) {
        const from = b.pos.length
        letters(b, text, '#d9551f', 1.7, 0, 0.12)
        b.rework(from, (v) =>
          v.set(s * (0.03 + Math.max(0, v.z) * 0.5), v.y, long / 2 - s * v.x),
        )
      }
    })
    next.name = `c${i + 1}`
    last = next
  }
  return root
}

/** Goes round over the street and the runway, slowly enough to be read. */
export function banner(phone: boolean): Show {
  const a = actor(biplane, phone, 38)
  a.rig.shine.value = 0.4
  const { root } = a.rig
  const [cx, cz, rx, rz] = [-26, -34, 74, 66]
  return {
    a,
    play(f) {
      a.live = true
      const w = -f.t * 0.13
      root.position.set(
        cx + Math.cos(w) * rx,
        45 + Math.sin(w * 3) * 2,
        cz + Math.sin(w) * rz,
      )
      const [vx, vz] = [Math.sin(w) * rx, -Math.cos(w) * rz]
      root.rotation.set(0, Math.atan2(-vx, -vz), 0, 'YXZ')
      part(root, 'body').rotation.z = 0.16
      part(root, 'prop').rotation.z = f.t * 40
      for (let i = 1; i < 10; i++)
        part(root, `c${i}`).rotation.y =
          (i > 1 ? 0.045 : 0) + Math.sin(f.t * 3.4 - i * 0.9) * 0.1
      a.at.copy(root.position)
    },
  }
}

// ---- The emergency ----------------------------------------------------------

/** Stations and sides of the alarm lamps. */
const LAMPS: [number, number][] = [
  [S.up + 16, -1],
  [S.dock - 6, 1],
  [S.gap - 24, -1],
  [S.gap - 4, 1],
  [S.dish - 6, -1],
  [S.dish + 26, 1],
  [S.solar + 4, -1],
  [S.solar + 32, 1],
  [S.lab - 4, -1],
  [S.wheel + 4, 1],
  [S.hatch - 6, -1],
]

function sirens(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 20
  LAMPS.forEach((_, i) => {
    const o = joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.steel
      b.tube('#5b6675', 0, -0.4, 0, 0.16, 0, 2.2, 0, 0.12, n)
      b.tube('#20262f', 0, 2.2, 0, 0.5, 0, 2.44, 0, 0.5, n)
      b.kind = KIND.gloss
      b.glow = 0.9
      ball(b, '#ff2a1a', 0, 2.5, 0, 0.42, 0.62, n, 8)
      b.glow = 0
      b.kind = KIND.plain
    })
    o.name = `lamp${i}`
    joint(o, 0, 2.7, 0, (b) => {
      // Two beams that go round.
      b.glow = 1
      for (const s of [-1, 1]) {
        const from = b.pos.length
        lathe(
          b,
          (j) => ['#ff5a3a', '#a82216'][j],
          0,
          0,
          0,
          [
            [0.12, 0.3],
            [0.34, 1.7],
            [0, 3.6],
          ],
          n,
        )
        b.rework(from, (v) => v.set(s * v.y, v.x, v.z))
      }
      b.glow = 0
    }).name = `beam${i}`
  })
  return root
}

/** Modules, crates and a chair that should all be somewhere else. */
const LOOSE: { s: number; lat: number; up: number; r: number }[] = [
  { s: S.dock + 18, lat: 24, up: 9, r: 3 },
  { s: S.gap - 14, lat: -24, up: 4, r: 2.4 },
  { s: S.dish + 20, lat: 22, up: 11, r: 2.8 },
  { s: S.solar + 28, lat: -25, up: 13, r: 3 },
  { s: S.wheel + 16, lat: 21, up: 7, r: 2.6 },
]

function wreck(far: boolean) {
  const root = joint(null, 0, 0, 0)
  LOOSE.forEach((o, i) => {
    joint(root, 0, 0, 0, (b) => {
      tank(b, far, {
        z0: -o.r * 1.9,
        z1: o.r * 1.9,
        r: o.r,
        stripe: i % 2 ? C.orange : C.teal,
      })
      b.kind = KIND.rock
      b.tube(
        '#20262f',
        0,
        0,
        o.r * 1.86,
        o.r * 0.7,
        0,
        0,
        o.r * 1.95,
        o.r * 0.6,
        far ? 8 : 24,
      )
      b.kind = KIND.plain
      for (let k = 0; k < 5; k++) {
        const a = k * 1.3
        const h = hash(k + i * 7)
        pipe(
          b,
          [C.orange, C.teal, C.yellow, '#39424f', '#e5382f'][k],
          [
            [Math.cos(a) * o.r * 0.4, Math.sin(a) * o.r * 0.4, o.r * 1.8],
            [Math.cos(a) * o.r * 0.7, Math.sin(a) * o.r * 0.6, o.r * 2.4],
            [Math.cos(a + h) * o.r, Math.sin(a + h) * o.r, o.r * (2.6 + h)],
          ],
          0.12,
          7,
        )
      }
      // Whoever lived here had just sat down to breakfast.
      if (i === 1) {
        b.kind = KIND.fabric
        b.box('#e5382f', 5, 1, 2, 1, 0.2, 1, { x: 0.4 })
        b.box('#e5382f', 5, 1.6, 2.6, 1, 1.1, 0.2, { x: 0.4 })
        b.kind = KIND.gloss
        lathe(
          b,
          '#ffffff',
          5,
          3,
          0,
          [
            [0, 0],
            [0.7, 0.16],
            [0.8, 0.26],
            [0, 0.14],
          ],
          far ? 8 : 24,
        )
        ball(b, '#ffc42e', 5, 3.16, 0, 0.26, 0.16, 14, 8)
        b.kind = KIND.plain
      }
    }).name = `loose${i}`
  })
  return root
}

/** Robots that hold a torn cable up: station, and which cable. */
const HOLD = [
  [S.gap - 40, 0],
  [S.gap - 30, 1],
  [S.gap + 4, 0],
  [S.gap + 20, 1],
  [S.gap + 40, 0],
  [S.dish - 30, 1],
  [S.dish - 14, 0],
] as const

/** The two cables of the last lap, in the places of the world. */
function torn(stage: Stage) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    joint(root, 0, 0, 0, (b) => {
      const step = far ? 5 : 1.5
      CABLES.lines.forEach((line, n) => {
        const ends = [
          [line.at[0][0], line.gaps?.[0][0] ?? CABLES.s1],
          ...(line.gaps ? [[line.gaps[0][1], CABLES.s1]] : []),
        ]
        for (const [s0, s1] of ends) {
          const count = Math.ceil((s1 - s0) / step)
          for (let i = 0; i < count; i++) {
            const [p, q] = [i, i + 1].map((k) =>
              onLine(stage.track, line, s0 + ((s1 - s0) * k) / count, 0, -0.06),
            )
            const band = Math.floor((s0 + i * step) / 3) % 3
            b.kind = band ? KIND.rubber : KIND.gloss
            b.glow = band ? 0.12 : 1
            const tone = band ? [C.orange, '#2f8cff'][n] : '#fff6c8'
            const r = band ? 0.2 : 0.24
            b.tube(tone, p.x, p.y, p.z, r, q.x, q.y, q.z, r, far ? 5 : 12)
          }
          b.glow = 0
          // Copper that sticks out where it tore.
          b.kind = KIND.metal
          for (const s of [s0, s1]) {
            const [p, q] = [s, s + (s === s0 ? -0.9 : 0.9)].map((d) =>
              onLine(stage.track, line, d, 0, -0.06),
            )
            for (let k = 0; k < (far ? 2 : 6); k++) {
              const [u, v] = [
                Math.cos(k * 1.05) * 0.4,
                Math.sin(k * 1.05) * 0.4,
              ]
              b.tube(
                '#e08a4a',
                p.x,
                p.y,
                p.z,
                0.07,
                q.x + q.rx * u + q.ux * v,
                q.y + q.ry * u + q.uy * v,
                q.z + q.rz * u + q.uz * v,
                0.03,
                5,
              )
            }
          }
        }
      })
      b.kind = KIND.plain
    })
    HOLD.forEach((_, i) => {
      // A round robot with one eye, a ring to hold on with and two small jets.
      joint(root, 0, 0, 0, (b) => {
        const m = far ? 10 : 24
        b.kind = KIND.gloss
        hoop(b, C.yellow, 0, 0, 0, 0.46, 0.1, m, far ? 5 : 10)
        b.tube('#aab4c1', 0, 0.44, 0, 0.12, 0, 0.9, 0, 0.16, 8)
        ball(b, i % 2 ? '#eef2f6' : C.teal, 0, 1.5, 0, 0.74, 0.7, m, m / 2)
        b.box('#262b34', 0, 1.56, 0.44, 0.9, 0.46, 0.5)
        b.glow = 1
        ball(b, '#8fe9ff', 0, 1.56, 0.68, 0.2, 0.2, 12, 8)
        for (const s of [-1, 1])
          b.cone('#8ab4ff', s * 0.95, 0.4, 0, 0.16, -0.9, far ? 5 : 10)
        b.glow = 0
        b.kind = KIND.metal
        for (const s of [-1, 1])
          b.tube('#8b96a5', s * 0.95, 1, 0, 0.16, s * 0.95, 1.7, 0, 0.24, 10)
        b.kind = KIND.plain
      }).name = `hold${i}`
    })
    return root
  }
}

/** Is the emergency on? */
export const alarmed = (lap: number) => lap >= 3

export function* emergency(
  stage: Stage,
  phone: boolean,
): Generator<string, Show[]> {
  const lamps = actor(sirens, phone, 260)
  yield 'sirens'
  const loose = actor(wreck, phone, 260)
  loose.rig.shine.value = 0.4
  yield 'wreck'
  const cable = actor(torn(stage), phone, 260)
  yield 'cable'
  const mid = between(stage, S.solar)
  for (const a of [lamps, loose, cable]) a.at.set(mid.x, mid.y, mid.z)
  LAMPS.forEach(([s, side], i) => {
    const p = between(stage, s)
    const lat = side * (p.rightW + 0.9)
    part(lamps.rig.root, `lamp${i}`).position.set(
      p.x - p.nx * lat,
      p.y - p.ny * lat,
      p.z - p.nz * lat,
    )
  })
  const spots = LOOSE.map((o) => {
    const p = between(stage, o.s)
    return { x: p.x - p.nx * o.lat, y: p.y + o.up, z: p.z - p.nz * o.lat }
  })
  const held = HOLD.map(([s, n]) => onLine(stage.track, CABLES.lines[n], s))
  return [
    {
      a: cable,
      play(f) {
        cable.live = alarmed(f.lap)
        if (!cable.live) return
        held.forEach((p, i) => {
          const o = part(cable.rig.root, `hold${i}`)
          // It looks at whoever comes, and works hard.
          o.position.set(p.x, p.y + Math.sin(f.t * 9 + i) * 0.03, p.z)
          o.rotation.set(
            0,
            Math.atan2(-p.fx, -p.fz),
            Math.sin(f.t * 2 + i) * 0.1,
          )
        })
      },
    },
    {
      a: lamps,
      play(f) {
        lamps.live = alarmed(f.lap)
        if (!lamps.live) return
        for (let i = 0; i < LAMPS.length; i++) {
          part(lamps.rig.root, `beam${i}`).rotation.y = f.t * 5 + i
          part(lamps.rig.root, `beam${i}`).rotation.z = 0.12
        }
      },
    },
    {
      a: loose,
      play(f) {
        loose.live = alarmed(f.lap)
        if (!loose.live) return
        spots.forEach((p, i) => {
          const o = part(loose.rig.root, `loose${i}`)
          const w = f.t * (0.16 + i * 0.03) + i * 2
          o.position.set(
            p.x + Math.sin(w * 0.7) * 3,
            p.y + Math.sin(w) * 2,
            p.z + Math.cos(w * 0.6) * 3,
          )
          o.rotation.set(w, w * 0.6 + i, w * 0.35)
        })
      },
    },
  ]
}

// ---- Christmas --------------------------------------------------------------

/** A reindeer in a glass helmet, looking towards -z. */
function reindeer(
  far: boolean,
  root: T.Object3D,
  x: number,
  z: number,
  i: number,
) {
  const n = far ? 8 : 20
  const fur = ['#a8764a', '#8f6340', '#b98a5c'][i % 3]
  const o = joint(root, x, 0, z, (b) => {
    b.kind = KIND.fabric
    hull(
      b,
      [
        [-1, 0.2, 0.24, 1.7],
        [-0.8, 0.42, 0.46, 1.6],
        [0, 0.48, 0.5, 1.5],
        [0.8, 0.44, 0.46, 1.52],
        [1.1, 0.16, 0.2, 1.62],
      ],
      n,
      () => fur,
    )
    b.tube(fur, 0, 1.8, -0.8, 0.3, 0, 2.7, -1.3, 0.2, n)
    ball(b, fur, 0, 2.9, -1.5, 0.28, 0.28, n, 8)
    b.tube(fur, 0, 2.86, -1.6, 0.2, 0, 2.7, -2.1, 0.13, n)
    ball(b, '#fffaf0', 0, 1.8, 1.16, 0.16, 0.16, 10, 6)
    b.kind = KIND.gloss
    b.glow = i ? 0 : 1
    ball(b, i ? '#20262f' : '#ff2f24', 0, 2.72, -2.18, 0.12, 0.12, 12, 8)
    b.glow = 0
    for (const s of [-1, 1]) {
      ball(b, '#14181f', s * 0.2, 2.98, -1.68, 0.06, 0.08, 10, 6)
      if (far) continue
      pipe(
        b,
        '#e8d3a8',
        [
          [s * 0.12, 3.1, -1.4],
          [s * 0.4, 3.5, -1.3],
          [s * 0.5, 3.95, -1.45],
        ],
        0.045,
        6,
      )
      pipe(
        b,
        '#e8d3a8',
        [
          [s * 0.4, 3.5, -1.3],
          [s * 0.66, 3.66, -1.5],
        ],
        0.036,
        6,
      )
      pipe(
        b,
        '#e8d3a8',
        [
          [s * 0.46, 3.7, -1.36],
          [s * 0.36, 3.95, -1.6],
        ],
        0.036,
        6,
      )
    }
    // The ring of its helmet. The glass is so clean that one cannot see it.
    b.kind = KIND.chrome
    hoop(b, '#dfe5ec', 0, 2.5, -1.2, 0.36, 0.09, 0.12, n)
    b.kind = KIND.gloss
    b.box('#f2f4f7', 0, 2.05, 0.1, 0.7, 0.5, 0.9)
    b.box(C.red, 0, 1.66, -0.3, 1.02, 0.14, 0.2)
    b.kind = KIND.plain
  })
  for (const [k, lx, lz] of [
    [0, -0.24, -0.6],
    [1, 0.24, -0.6],
    [2, -0.24, 0.7],
    [3, 0.24, 0.7],
  ])
    joint(o, lx, 1.3, lz, (b) => {
      b.kind = KIND.fabric
      b.tube(fur, 0, 0, 0, 0.14, 0, -0.7, 0.06, 0.09, n)
      b.tube(fur, 0, -0.7, 0.06, 0.09, 0, -1.3, 0, 0.07, n)
      b.kind = KIND.gloss
      b.tube('#20262f', 0, -1.3, 0, 0.09, 0, -1.44, 0, 0.11, n)
      b.kind = KIND.plain
    }).name = `leg${i}${k}`
  o.name = `deer${i}`
}

function sleigh(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 10 : 24
  joint(root, 0, 0, 4, (b) => {
    b.kind = KIND.gloss
    hull(
      b,
      [
        [-2.4, 0.7, 0.3, 1.9],
        [-2, 1.1, 0.66, 1.6],
        [-1, 1.3, 0.8, 1.4],
        [1.4, 1.4, 0.9, 1.5],
        [2.2, 1.3, 1.2, 1.9],
      ],
      n,
      (ring, a) =>
        Math.sin(a) > 0.7 ? '#7c1a1a' : ring === 0 ? '#ffd24a' : '#c81f2b',
    )
    b.kind = KIND.chrome
    for (const s of [-1, 1]) {
      pipe(
        b,
        '#ffd24a',
        [
          [s, 0.2, 2.6],
          [s, 0, 0],
          [s, 0.1, -2.6],
          [s, 0.8, -3.4],
          [s, 1.4, -3],
          [s, 1.3, -2.6],
        ],
        0.09,
        8,
      )
      for (const z of [-1.4, 1.2])
        b.tube('#ffd24a', s, 0.1, z, 0.06, s * 0.9, 1, z, 0.06, 8)
    }
    b.kind = KIND.plain
    person(b, 24, {
      x: 0,
      y: 1.72,
      z: -0.5,
      turn: Math.PI,
      sits: true,
      who: 'dad',
      size: 1.35,
      shirt: '#d9202c',
      pants: '#d9202c',
      hair: '#ffffff',
    })
    b.kind = KIND.fabric
    // Beard, hat and a sack that has seen the world.
    ball(b, '#ffffff', 0, 3.1, -0.86, 0.34, 0.36, n, 8)
    b.cone('#d9202c', 0, 3.7, -0.5, 0.36, 0.8, n)
    hoop(b, '#ffffff', 0, 3.72, -0.5, 0.36, 0.14, 0.18, n)
    ball(b, '#ffffff', 0, 4.54, -0.5, 0.14, 0.14, 12, 8)
    b.lump('#8a5a34', 0, 2.9, 1.3, 1.2, 1.3, 1, 3, 3)
    for (let i = 0; i < 7; i++) {
      const c = ['#2f7fd0', '#ffc42e', '#1fa7a0', '#ff6fa0'][i % 4]
      const x = Math.sin(i * 2.2) * 0.8
      const z = 1.3 + Math.cos(i * 2.2) * 0.6
      b.kind = KIND.gloss
      b.box(c, x, 3.9 + hash(i) * 0.5, z, 0.6, 0.6, 0.6, { x: i, z: i * 2 })
      b.box('#fffaf0', x, 3.9 + hash(i) * 0.5, z, 0.14, 0.62, 0.62, {
        x: i,
        z: i * 2,
      })
    }
    b.kind = KIND.plain
  }).name = 'sleigh'
  for (let i = 0; i < 5; i++)
    reindeer(
      far,
      root,
      i ? (i % 2 ? -0.9 : 0.9) : 0,
      i ? -1.4 - Math.ceil(i / 2) * 3.4 : -12,
      i,
    )
  joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.rubber
    for (const s of [-1, 1])
      pipe(
        b,
        '#7a4a2a',
        [
          [s * 0.5, 2.2, 2.6],
          [s * 0.4, 1.9, -4],
          [s * 0.3, 1.8, -8],
          [0, 1.9, -11.6],
        ],
        0.04,
        6,
      )
    b.kind = KIND.plain
  })
  return root
}

/** He crosses in front of the stars, and nobody will believe who saw it. */
/** When somebody last came down through the clouds. Effects say so. */
export const falling = { since: -Infinity }

export function santa(stage: Stage, phone: boolean): Show {
  const a = actor(sleigh, phone, 40)
  a.rig.shine.value = 0.4
  const { root } = a.rig
  const mid = between(stage, S.dish)
  const down = between(stage, S.fall[0] + (S.fall[1] - S.fall[0]) * 0.56)
  const trot = (t: number) => {
    for (let i = 0; i < 5; i++) {
      part(root, `deer${i}`).position.y = Math.sin(t * 7 + i * 1.3) * 0.16
      for (let k = 0; k < 4; k++)
        part(root, `leg${i}${k}`).rotation.x =
          Math.sin(t * 7 + i + (k % 2) * 2 + (k > 1 ? 1.4 : 0)) * 0.7
    }
  }
  return {
    a,
    play(f: Frame) {
      // Whoever falls out of the clouds nearly lands in his sacks.
      const cross = (f.t - falling.since) / 3
      if (cross >= 0 && cross < 1) {
        const lat = (cross - 0.5) * 104
        a.live = true
        root.position.set(
          down.x - down.nx * lat,
          down.y + 6 + Math.sin(cross * Math.PI) * 7,
          down.z - down.nz * lat,
        )
        root.rotation.set(
          Math.cos(cross * Math.PI) * 0.24,
          Math.atan2(down.nx, down.nz),
          -0.16,
          'YXZ',
        )
        root.scale.setScalar(1.9)
        trot(f.t)
        a.at.copy(root.position)
        return
      }
      const u = ((f.t + 6) % 34) / 20
      a.live = u < 1
      if (!a.live) return
      const w = -0.4 - u * 2.6
      const r = 92
      root.position.set(
        mid.x + Math.cos(w) * r,
        mid.y + 20 + Math.sin(u * Math.PI) * 16,
        mid.z + Math.sin(w) * r,
      )
      root.rotation.set(
        Math.cos(u * Math.PI) * 0.2,
        Math.atan2(Math.sin(w), -Math.cos(w)) + Math.PI,
        0.1,
        'YXZ',
      )
      root.scale.setScalar(
        2.1 * ease(0, 0.05, u) * (1 - ease(0.95, 1, u)) + 0.001,
      )
      trot(f.t)
      a.at.copy(root.position)
    },
  }
}
