// Every aircraft of the airport. Each stands on y = 0 with its nose to -z.
import * as T from 'three'
import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { C, fin, hull, type Ring, wing } from './draw'

export type Livery = {
  body: string
  belly: string
  /** The stripe along the windows. */
  line: string
  /** Fin and wing tips. */
  tail: string
  /** A shape on the fin. */
  mark: string
  sign?: 'sun' | 'wave' | 'star' | 'bow' | 'check' | 'heart' | 'fish'
  engine: string
  engines?: 2 | 4
  prop?: boolean
  /** A short upper deck. */
  hump?: boolean
  /** Longer and thinner, or shorter and fatter. */
  fat?: number
}

/** One for each departure. Children pick a favourite, so none is like another. */
export const FLEET: readonly Livery[] = [
  {
    body: '#f7f4ec',
    belly: '#ff7a2f',
    line: '#ff7a2f',
    tail: '#ff7a2f',
    mark: '#ffd24a',
    sign: 'sun',
    engine: '#ff7a2f',
  },
  {
    body: '#eafaf7',
    belly: '#1fa7a0',
    line: '#0f5e63',
    tail: '#1fa7a0',
    mark: '#f7f4ec',
    sign: 'wave',
    engine: '#0f5e63',
    engines: 4,
    hump: true,
  },
  {
    // The parcel plane is wrapped like a present.
    body: '#e5382f',
    belly: '#c22a26',
    line: '#fff3dc',
    tail: '#fff3dc',
    mark: '#2fae5e',
    sign: 'bow',
    engine: '#2fae5e',
    fat: 1.14,
  },
  {
    body: '#ffd9e6',
    belly: '#f7f4ec',
    line: '#ef5f98',
    tail: '#ef5f98',
    mark: '#fff3dc',
    sign: 'heart',
    engine: '#ef5f98',
    engines: 4,
    prop: true,
  },
  {
    body: '#ffc42e',
    belly: '#20262f',
    line: '#20262f',
    tail: '#20262f',
    mark: '#ffc42e',
    sign: 'check',
    engine: '#20262f',
  },
  {
    // A whale with wings.
    body: '#3f86c9',
    belly: '#e8f3f7',
    line: '#2b67a6',
    tail: '#2b67a6',
    mark: '#e8f3f7',
    sign: 'fish',
    engine: '#e8f3f7',
    fat: 1.3,
  },
  {
    body: '#5b4bb0',
    belly: '#3a2f7d',
    line: '#ffd24a',
    tail: '#3a2f7d',
    mark: '#ffd24a',
    sign: 'star',
    engine: '#ffd24a',
  },
  {
    body: '#dff0c8',
    belly: '#4f9a3c',
    line: '#2f6e35',
    tail: '#4f9a3c',
    mark: '#f7f4ec',
    sign: 'wave',
    engine: '#2f6e35',
    prop: true,
    engines: 4,
  },
]

const AXIS = 7.2

function emblem(b: Bag, l: Livery) {
  // Drawn on both faces of the fin, a hand's breadth proud of it.
  const y = 14.2
  const z = 15.4
  const disc = (color: string, r: number, dz = 0, dy = 0, n = 10) =>
    fin(
      b,
      color,
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return [z + dz + Math.cos(a) * r, y + dy + Math.sin(a) * r] as const
      }),
      0.62,
    )
  if (l.sign === 'sun') {
    disc(l.mark, 1.5)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      disc(l.mark, 0.34, Math.cos(a) * 2.1, Math.sin(a) * 2.1, 4)
    }
  } else if (l.sign === 'wave')
    for (const k of [0, 1])
      fin(
        b,
        l.mark,
        [
          [z - 2.8 + k * 0.6, y - 1 + k * 1.9],
          [z - 1, y + 0.2 + k * 1.9],
          [z + 0.8, y - 0.6 + k * 1.9],
          [z + 2.8, y + 0.4 + k * 1.9],
          [z + 2.8, y - 0.3 + k * 1.9],
          [z + 0.8, y - 1.3 + k * 1.9],
          [z - 1, y - 0.5 + k * 1.9],
        ],
        0.62,
      )
  else if (l.sign === 'star')
    fin(
      b,
      l.mark,
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2
        const r = i % 2 ? 0.8 : 1.9
        return [z + Math.cos(a) * r, y + Math.sin(a) * r] as const
      }),
      0.62,
    )
  else if (l.sign === 'heart') {
    disc(l.mark, 0.95, -0.75, 0.5)
    disc(l.mark, 0.95, 0.75, 0.5)
    fin(
      b,
      l.mark,
      [
        [z - 1.6, y + 0.3],
        [z + 1.6, y + 0.3],
        [z, y - 1.7],
      ],
      0.62,
    )
  } else if (l.sign === 'bow') {
    for (const s of [-1, 1])
      fin(
        b,
        l.mark,
        [
          [z, y],
          [z + s * 1.9, y + 1.2],
          [z + s * 1.9, y - 1.2],
        ],
        0.62,
      )
    disc(C.red, 0.6)
  } else if (l.sign === 'check')
    for (let i = 0; i < 9; i++)
      if (i % 2 === 0) {
        const [u, v] = [(i % 3) - 1, Math.floor(i / 3) - 1]
        disc(l.mark, 0.72, u * 1.02, v * 1.02, 4)
      }
  if (l.sign === 'fish') {
    // Flukes instead of an emblem: the fin itself is a tail.
    disc(l.mark, 0.9, 0.6, 1.2)
  }
}

/** Fuselage, wings and fin. The parts that move come separately. */
export function airframe(b: Bag, far: boolean, l: Livery) {
  const f = l.fat ?? 1
  const r = 2.35 * f
  const y = AXIS + (f - 1) * 1.2
  const sides = far ? 8 : 16
  const rings: Ring[] = [
    [-17.4, 0.02, 0.02, y - 0.55],
    [-17, r * 0.36, r * 0.34, y - 0.5],
    [-15.9, r * 0.68, r * 0.66, y - 0.3],
    [-14.2, r * 0.91, r * 0.9, y - 0.1],
    [-12, r, r, y],
    [-4, r, r, y],
    [6, r, r, y],
    [10.5, r * 0.86, r * 0.84, y + 0.25],
    [15, r * 0.5, r * 0.5, y + 0.95],
    [17.6, r * 0.16, r * 0.2, y + 1.4],
    [17.9, 0.02, 0.02, y + 1.45],
  ]
  const list = far ? rings.filter((_, i) => i % 2 === 0 || i > 8) : rings
  const whale = l.sign === 'fish'
  hull(b, list, sides, (j, a) => {
    const up = Math.sin(a)
    if (whale) return up < -0.05 ? l.belly : l.body
    if (l.sign === 'bow' && Math.abs(Math.cos(a)) < 0.24) return l.line
    if (l.sign === 'check' && !far && up > -0.3 && j > 5)
      return Math.floor(a * 2.6 + j) % 2 ? l.body : l.belly
    if (up < -0.32) return l.belly
    if (up < 0.02) return l.line
    return l.body
  })
  // Windows, cockpit and doors.
  for (const s of [-1, 1]) {
    const x = s * r * 0.985
    if (far) b.box('#27405e', x, y + 0.62, -2, 0.12, 0.42, 19)
    else {
      b.glow = 0.35
      for (let i = 0; i < 17; i++)
        b.box(
          '#2d4a6b',
          s * r * 0.965,
          y + 0.62,
          -11.4 + i * 1.18,
          0.16,
          0.56,
          0.46,
        )
      b.glow = 0
      for (const z of [-13.1, 8.9])
        b.box(l.line, s * r * 0.95, y + 0.3, z, 0.14, 1.7, 0.9)
    }
    if (whale) {
      // A kind eye and a long smile.
      b.box('#ffffff', s * r * 0.86, y + 0.35, -14.6, 0.3, 0.9, 0.9)
      b.box('#1d2333', s * r * 0.9, y + 0.35, -14.75, 0.34, 0.5, 0.5)
      b.box('#1d3f66', s * r * 0.9, y - 0.55, -13.2, 0.3, 0.14, 3.4, {
        x: -0.12,
      })
    }
  }
  b.box('#1f2f45', 0, y + r * 0.5, -15, r * 1.12, 0.62, 1.3, { x: 0.62 })
  if (!far) {
    b.box(l.body, 0, y + r * 0.52, -15.04, 0.14, 0.7, 1.36, { x: 0.62 })
    // A smile below the nose.
    for (const s of [-1, 1])
      b.box(l.line, s * 0.45, y - r * 0.44, -16.5, 0.9, 0.12, 0.2, {
        z: s * 0.35,
      })
  }
  if (l.hump) {
    const top: Ring[] = [
      [-14.6, 0.05, 0.05, y + r * 0.7],
      [-13, r * 0.62, r * 0.55, y + r * 0.72],
      [-9, r * 0.68, r * 0.62, y + r * 0.76],
      [-3, r * 0.6, r * 0.5, y + r * 0.7],
      [1, 0.05, 0.05, y + r * 0.7],
    ]
    hull(b, top, far ? 6 : 12, () => l.body)
    if (!far)
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++)
          b.box(
            '#2d4a6b',
            s * r * 0.64,
            y + r * 0.98,
            -11.6 + i * 1.2,
            0.14,
            0.42,
            0.42,
          )
  }

  // Wings sweep back and tip up.
  for (const s of [-1, 1]) {
    wing(
      b,
      [s * r * 0.55, y - 1.15, -4.6, 3.4],
      [s * 17.2, y + 0.9, 4.2, 6.4],
      0.9,
      '#dfe5ea',
      '#b9c3cc',
      '#c4ced6',
    )
    // Coloured winglets.
    fin(
      b,
      l.tail,
      [
        [4.2, y + 0.8],
        [6.5, y + 0.8],
        [8, y + 3.2],
        [6.6, y + 3.2],
      ],
      0.24,
      s * 17.2,
    )
    wing(
      b,
      [s * 0.6, y + 1.5, 13.2, 16.6],
      [s * 6.2, y + 2.1, 16.4, 18],
      0.42,
      l.tail,
      l.tail,
    )
  }
  fin(
    b,
    l.tail,
    [
      [9.4, y + 1.9 * f],
      [12.6, y + 4],
      [15.4, y + 9.4],
      [18.8, y + 9.4],
      [17.4, y + 1.6],
    ],
    0.5,
  )
  if (!far) emblem(b, l)
  // Pods hang ahead of the wing.
  for (const [x, z] of engineSpots(l)) {
    const h = y - 2.1 + Math.abs(x) * 0.1
    b.box(l.body, x, h + 1.05, z + 1.4, 0.3, 1.3, 2.6)
    const e = l.prop ? 0.72 : 1.15
    hull(
      b,
      [
        [z - 1.9, e * 0.86, e * 0.86, h],
        [z - 1.6, e, e, h],
        [z + 0.6, e * 0.98, e * 0.98, h],
        [z + 2.4, e * 0.62, e * 0.62, h],
      ],
      far ? 7 : 12,
      (j) => (j === 0 ? '#e9eef2' : l.engine),
      x,
    )
    b.box('#1b2130', x, h, z - 1.62, e * 1.3, e * 1.3, 0.1)
    b.glow = 0.9
    b.box('#ffb163', x, h, z + 2.36, e * 0.8, e * 0.8, 0.12)
    b.glow = 0
  }
}

function engineSpots(l: Livery): [number, number][] {
  const out: [number, number][] =
    l.engines === 4
      ? [
          [5.4, -3.6],
          [10.6, -0.8],
        ]
      : [[6.2, -3.4]]
  return out.flatMap(([x, z]) => [
    [x, z] as [number, number],
    [-x, z] as [number, number],
  ])
}

/** Wheels and struts, down on the ground. */
export function gear(b: Bag, far: boolean) {
  const leg = (x: number, z: number, high: number, w: number) => {
    b.box('#c4ced6', x, high / 2 + 0.3, z, 0.34, high, 0.34)
    for (const s of [-1, 1])
      b.tube(
        '#20262f',
        x + s * w,
        0.62,
        z,
        0.62,
        x + s * (w + 0.42),
        0.62,
        z,
        0.62,
        far ? 6 : 10,
      )
  }
  leg(0, -11.6, 5, 0.16)
  for (const s of [-1, 1]) {
    leg(s * 2.7, 1.2, 5.6, 0.18)
    if (!far) leg(s * 2.7, 2.7, 5.6, 0.18)
  }
}

/** Lights that blink and shine: red left, green right, white behind. */
function lamps(b: Bag, l: Livery) {
  const y = AXIS + ((l.fat ?? 1) - 1) * 1.2
  b.glow = 1
  b.box('#ff4636', -17.4, y + 0.95, 4.6, 0.5, 0.36, 0.5)
  b.box('#4dff7a', 17.4, y + 0.95, 4.6, 0.5, 0.36, 0.5)
  b.box('#fff6d0', 0, y + 1.5, 18, 0.4, 0.4, 0.3)
  for (const x of [-2.1, 2.1]) b.box('#fff6d0', x, y - 1, -5, 0.6, 0.5, 0.3)
  b.glow = 0
}

function blades(b: Bag, l: Livery) {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    b.box(
      i % 2 ? '#2b3145' : l.mark,
      Math.cos(a) * 0.85,
      Math.sin(a) * 0.85,
      0,
      1.7,
      0.34,
      0.12,
      { z: a },
    )
  }
  b.box(l.mark, 0, 0, -0.2, 0.42, 0.42, 0.5)
}

/** A plane that flies: joints for its wheels, propellers and beacon. */
export function jet(l: Livery) {
  return (far: boolean) => {
    const root = new T.Group()
    const body = joint(root, 0, 0, 0, (b) => {
      airframe(b, far, l)
      lamps(b, l)
    })
    body.name = 'body'
    joint(body, 0, 0, 0, (b) => gear(b, far)).name = 'gear'
    const y = AXIS + ((l.fat ?? 1) - 1) * 1.2
    if (l.prop)
      engineSpots(l).forEach(([x, z], i) => {
        joint(body, x, y - 2.1 + Math.abs(x) * 0.1, z - 2.05, (b) =>
          blades(b, l),
        ).name = `prop${i}`
      })
    joint(body, 0, y + 2.6 * (l.fat ?? 1), 2, (b) => {
      b.glow = 1
      b.box('#ff3b2f', 0, 0, 0, 0.7, 0.5, 0.7)
      b.glow = 0
    }).name = 'beacon'
    return root
  }
}

/** A plane at its gate, for the scenery. */
export function parked(b: Bag, far: boolean, l: Livery) {
  airframe(b, far, l)
  gear(b, far)
  if (l.prop && !far) {
    const y = AXIS + ((l.fat ?? 1) - 1) * 1.2
    for (const [x, z] of engineSpots(l)) {
      const from = b.pos.length
      blades(b, l)
      b.rework(from, (v) => {
        v.x += x
        v.y += y - 2.1 + Math.abs(x) * 0.1
        v.z += z - 2.05
      })
    }
  }
}
