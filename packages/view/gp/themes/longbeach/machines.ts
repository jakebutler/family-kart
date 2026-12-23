import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { car } from '../../town'
import {
  BUTTER,
  CHROME,
  CORAL,
  CYAN,
  letters,
  NAVY,
  PINK,
  RED,
  some,
  TURQ,
  WHITE,
} from './kit'
import { carrot, still } from './jojo'
import { gull } from './creatures'
import { pin } from './park'
import { cabin, rim, WHEEL } from './pike'
import { beamAt, hullMid, STEM, STERN } from './ship'
import { record } from './shops'

type P3 = readonly [number, number, number]

/** A lowrider: long, low and polished. Joints: nose, which lifts, and tail. */
export function lowrider(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const tail = joint(root, 0, 0, 1.6)
  tail.name = 'tail'
  joint(tail, 0, 0, -1.6, (b) => {
    car(b, far, '#8a3fd0', 'fifties')
    if (far) return
    // Flames along the wings, and light below the sills.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        b.box(
          i % 2 ? '#ffb03a' : PINK,
          s * 1.02,
          0.86,
          -1.3 + i * 0.5,
          0.03,
          0.2 - i * 0.03,
          0.6,
          { x: 0.12 },
        )
      b.glow = 1
      b.box(CYAN, s * 0.8, 0.2, 0, 0.1, 0.08, 3.4)
      b.glow = 0
    }
    // Furry dice.
    for (const s of [-1, 1])
      b.box(WHITE, s * 0.14, 1.3, -0.5, 0.18, 0.18, 0.18, {
        y: s * 0.4,
        z: 0.3,
      })
  }).name = 'nose'
  return root
}

/** A mattress with a lot of life left in it. Joints: top, coils. */
export function mattress(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    for (const x of [-1.2, 0, 1.2])
      for (const z of [-1.2, 0, 1.2]) {
        if (far && (x || z)) continue
        const n = far ? 4 : 12
        const path = Array.from({ length: n + 1 }, (_, i): P3 => {
          const a = (i / n) * Math.PI * 5
          return [x + Math.cos(a) * 0.34, i / n, z + Math.sin(a) * 0.34]
        })
        pipe(b, CHROME, path, 0.06, 3)
      }
  }).name = 'coils'
  joint(root, 0, 0, 0, (b) => {
    const n = far ? 1 : 7
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? '#ff9ec2' : WHITE,
        n === 1 ? 0 : -1.71 + i * 0.57,
        0.2,
        0,
        4 / n,
        0.42,
        3.9,
      )
    b.box('#ff7ab0', 0, 0.02, 0, 4.1, 0.14, 4)
    if (far) return
    for (const x of [-1, 0, 1])
      for (const z of [-1, 0, 1]) b.box(BUTTER, x, 0.42, z, 0.2, 0.06, 0.2)
  }).name = 'top'
  return root
}

/** The parade balloon. He looks along -z, the way he drifts. */
export function balloon(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    const from = b.pos.length
    still(b, far)
    // A bow tie for the occasion.
    for (const s of [-1, 1])
      plate(
        b,
        RED,
        [
          [0, 2.02],
          [s * 0.7, 2.34],
          [s * 0.7, 1.7],
        ],
        1.24,
        1.44,
      )
    ball(b, BUTTER, 0, 2.02, 1.44, 0.18, 0.18, 6, 4)
    b.rework(from, (v) => v.set(-v.x * 2.1, v.y * 2.1, -v.z * 2.1))
  }).name = 'air'
  // Ropes that nobody holds.
  joint(root, 0, 0.6, 0, (b) => {
    for (const [x, z] of [
      [-2.6, 2],
      [2.6, 2],
      [-2.6, -2],
      [2.6, -2],
    ]) {
      b.tube('#fff4dc', x, 0.6, z, 0.05, x * 1.3, -3.4, z * 1.3, 0.05, 3)
      b.box(CORAL, x * 1.3, -3.5, z * 1.3, 0.3, 0.3, 0.3)
    }
  }).name = 'ropes'
  return root
}

export function bowling(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.7, 0, (b) => {
    ball(
      b,
      (j, k) => (((j + k) >> 1) % 2 ? '#3f2f9e' : '#6a49d8'),
      0,
      0,
      0,
      1.7,
      1.7,
      far ? 9 : 18,
      far ? 6 : 11,
    )
    for (const [x, y] of [
      [-0.34, 0.36],
      [0.34, 0.36],
      [0, -0.3],
    ])
      b.tube(
        '#120d2c',
        x,
        y,
        1.5,
        0.23,
        x * 1.05,
        y * 1.05,
        1.68,
        0.23,
        far ? 5 : 9,
      )
    b.tube(BUTTER, 1.4, 0, 0, 0.7, 1.68, 0, 0, 0.4, far ? 5 : 9)
  }).name = 'ball'
  return root
}

export function disc(far: boolean) {
  const n = far ? 8 : 18
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.tube('#c9432f', 0, 0.02, 0, 1, 0, 0.42, 0, 1, n)
    b.tube(BUTTER, 0, 0.4, 0, 0.78, 0, 0.5, 0, 0.74, n)
    b.tube('#c9432f', 0, 0.5, 0, 0.56, 0, 0.54, 0, 0.52, n)
    if (far) return
    for (const [x, z] of [
      [-0.18, 0],
      [0.18, 0],
    ])
      b.box(WHITE, x, 0.56, z, 0.1, 0.05, 0.5)
  }).name = 'disc'
  return root
}

export function volleyball(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const tones = [WHITE, BUTTER, TURQ, WHITE, CORAL, BUTTER]
  joint(root, 0, 2.3, 0, (b) => {
    const n = far ? 12 : 24
    ball(
      b,
      (j, k) =>
        tones[Math.floor((k / n) * 6 + (j > (far ? 3 : 6) ? 0.5 : 0)) % 6],
      0,
      0,
      0,
      2.3,
      2.3,
      n,
      far ? 7 : 13,
    )
  }).name = 'ball'
  return root
}

export function pinball(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 1.8, 0, (b) => {
    ball(
      b,
      (j) => (j % 4 === 2 ? '#8fa3b8' : '#e4edf4'),
      0,
      0,
      0,
      1.8,
      1.8,
      far ? 9 : 18,
      far ? 7 : 12,
    )
    // A dent, a star and a fingerprint.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      b.box(
        PINK,
        Math.cos(a) * 0.34,
        Math.sin(a) * 0.34,
        1.74,
        0.5,
        0.22,
        0.14,
        { z: a },
      )
    }
  }).name = 'ball'
  return root
}

/** Joints: cap, which jumps, and ring, which flashes. */
export function bumper(far: boolean, i = 0) {
  const c = [PINK, '#ff9a2e', '#7b5cff'][i % 3]
  const n = far ? 8 : 16
  const root = joint(null, 0, 0, 0, (b) => {
    b.tube(WHITE, 0, 0, 0, 1.5, 0, 0.24, 0, 1.4, n)
    b.tube(c, 0, 0.2, 0, 1, 0, 1.5, 0, 1, n, false)
  })
  joint(root, 0, 0, 0, (b) => {
    b.glow = 1
    b.tube('#ffe066', 0, 0.62, 0, 1.28, 0, 0.92, 0, 1.28, n)
    b.glow = 0
  }).name = 'ring'
  joint(root, 0, 1.4, 0, (b) => {
    lathe(
      b,
      (j, k) => (j ? ((k >> 1) % 2 ? c : WHITE) : c),
      0,
      0,
      0,
      [
        [1.56, 0],
        [1.6, 0.28],
        [1.1, 0.62],
        [0, 0.72],
      ],
      n,
    )
    if (far) return
    b.glow = 0.7
    letters(b, '100', NAVY, 0, 0.12, 1.62, 0.5, 0.06)
    b.glow = 0
  }).name = 'cap'
  return root
}

/** A fan big enough to lift a kart, lying on its back. Joint: blades. */
export function bigFan(far: boolean) {
  const n = far ? 12 : 26
  const root = joint(null, 0, 0, 0, (b) => {
    const from = b.pos.length
    hoop(b, TURQ, 0, 0, 0, 4.7, 0.5, 0.24, n)
    b.rework(from, (v) => v.set(v.z, v.x + 0.02, -v.y))
    b.tube('#1d4a5a', 0, -0.2, 0, 4.4, 0, 0.02, 0, 4.4, n)
  })
  joint(root, 0, 0, 0, (b) => {
    for (let k = 0; k < 5; k++) {
      const from = b.pos.length
      plate(
        b,
        k % 2 ? WHITE : BUTTER,
        [
          [-0.3, 0.6],
          [0.3, 0.6],
          [1.5, 3.4],
          [0.6, 4.1],
          [-0.7, 3.8],
        ],
        -0.02,
        0.02,
      )
      const a = (k / 5) * Math.PI * 2
      b.rework(from, (v) => {
        const [x, z] = [v.x, -v.y]
        v.set(
          x * Math.cos(a) - z * Math.sin(a),
          0.07 + v.z,
          x * Math.sin(a) + z * Math.cos(a),
        )
      })
    }
  }).name = 'blades'
  joint(root, 0, 0, 0, (b) => {
    for (let k = 0; k < (far ? 0 : 8); k++)
      b.box(CHROME, 0, 0.13, 0, 9, 0.04, 0.07, { y: (k / 8) * Math.PI })
    b.tube(CORAL, 0, 0.06, 0, 0.9, 0, 0.2, 0, 0.8, far ? 7 : 12)
  })
  return root
}

/** Joints: rim, lampsA, lampsB, and cabins c0 to c15. */
export function ferris(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const wheel = joint(root, 0, 0, 0, (b) => rim(b, far))
  wheel.name = 'rim'
  for (const k of [0, 1])
    joint(wheel, 0, 0, 0, (b) => {
      b.glow = 1
      const n = far ? 8 : 24
      for (let i = 0; i < n; i++) {
        const a = ((i * 2 + k) / (n * 2)) * Math.PI * 2
        for (const x of far ? [0] : [-1.9, 1.9])
          ball(
            b,
            k ? '#ffd23c' : '#ff4fa0',
            x,
            Math.sin(a) * (WHEEL.r + 0.5),
            Math.cos(a) * (WHEEL.r + 0.5),
            0.36,
            0.36,
            4,
            3,
          )
      }
      b.glow = 0
    }).name = k ? 'lampsB' : 'lampsA'
  // Jojo's face at the hub, always upright.
  joint(root, 0, 0, 0, (b) => {
    for (const s of [-1, 1]) {
      b.tube(BUTTER, s * 2.2, 0, 0, 3.4, s * 2.9, 0, 0, 3.2, far ? 8 : 16)
      const from = b.pos.length
      const put = (
        c: string,
        x: number,
        y: number,
        r: number,
        q: number,
        z: number,
      ) => {
        plate(
          b,
          c,
          Array.from({ length: far ? 7 : 12 }, (_, i): [number, number] => {
            const a = (i / (far ? 7 : 12)) * Math.PI * 2
            return [x + Math.cos(a) * r, y + Math.sin(a) * q]
          }),
          z - 0.12,
          z,
        )
      }
      for (const e of [-1, 1]) put('#b98a5e', e * 0.7, 2.4, 0.42, 1.5, 0.1)
      put('#b98a5e', 0, 0, 1.9, 1.5, 0.2)
      for (const e of [-1, 1]) {
        put('#b98a5e', e * 1, -0.6, 1.1, 0.9, 0.24)
        put('#2b1d1a', e * 0.8, 0.24, 0.32, 0.26, 0.36)
      }
      put('#f6e6cd', 0, -0.6, 0.8, 0.6, 0.32)
      put('#e8787a', 0, -0.24, 0.3, 0.2, 0.4)
      b.rework(from, (v) => v.set(s * (2.95 + v.z), v.y, -s * v.x))
    }
  }).name = 'face'
  for (let i = 0; i < 16; i++)
    joint(root, 0, 0, 0, (b) => cabin(b, far, i)).name = `c${i}`
  return root
}

export const TRAINS = 2
export const CARS = 3
/** Coaster trains; every car is a joint `t0c0`, looking along -z. */
export function trains(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let t = 0; t < TRAINS; t++)
    for (let c = 0; c < CARS; c++)
      joint(root, 0, 0, 0, (b) => {
        const tone = t ? TURQ : RED
        b.box(tone, 0, 0.72, 0, 1.9, 0.8, 3)
        b.box(BUTTER, 0, 1.1, 0, 2, 0.12, 3.06)
        b.box(NAVY, 0, 0.28, 0, 1.5, 0.3, 2.6)
        if (!c) {
          // The first car is a rabbit in a hurry.
          b.tube(tone, 0, 0.72, -1.4, 0.72, 0, 0.66, -2.3, 0.3, far ? 5 : 9)
          b.glow = 1
          for (const s of [-1, 1])
            ball(b, '#fff0a0', s * 0.5, 0.9, -1.9, 0.2, 0.2, far ? 4 : 7, 4)
          b.glow = 0
          for (const s of [-1, 1])
            b.box(tone, s * 0.36, 1.7, -1, 0.26, 1.3, 0.16, { x: 0.7 })
        }
        for (const [k, z] of [-0.6, 0.7].entries())
          for (const s of [-1, 1]) {
            const seed = t * 17 + c * 5 + k * 3 + s
            const skin = some(
              ['#f3d2b0', '#c48a62', '#8d5a3c', '#e2b48a'],
              seed,
            )
            b.box(
              some([CORAL, BUTTER, '#4f9ae0', '#6fbf73', PINK], seed * 2),
              s * 0.44,
              1.36,
              z,
              0.5,
              0.62,
              0.4,
            )
            b.box(skin, s * 0.44, 1.84, z, 0.36, 0.38, 0.36)
            if (far) continue
            b.box(
              some(['#3a2618', '#d9b45a', '#1d1a2a', '#a8502c'], seed * 3),
              s * 0.44,
              2.04,
              z + 0.06,
              0.4,
              0.14,
              0.4,
            )
            b.box('#5a2340', s * 0.44, 1.78, z - 0.19, 0.16, 0.12, 0.02)
            for (const h of [-1, 1])
              b.box(
                skin,
                s * 0.44 + h * 0.28,
                2.06,
                z - 0.1,
                0.11,
                0.74,
                0.11,
                { z: -h * 0.3 },
              )
          }
      }).name = `t${t}c${c}`
  return root
}

/** Mounts of the carousel, and boats of the swing. */
export function rides(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const round = joint(root, 0, 0, 0)
  round.name = 'round'
  for (let i = 0; i < 6; i++)
    joint(
      round,
      Math.cos((i / 6) * Math.PI * 2) * 5,
      0,
      Math.sin((i / 6) * Math.PI * 2) * 5,
      (b) => {
        const a = (i / 6) * Math.PI * 2
        const from = b.pos.length
        b.tube(BUTTER, 0, -1.4, 0, 0.08, 0, 3.4, 0, 0.08, 4)
        if (i % 3 === 0) {
          const k = b.pos.length
          still(b, true)
          b.rework(k, (v) => v.set(v.x * 0.5, 0.1 + v.y * 0.5, v.z * 0.5))
        } else if (i % 3 === 1) {
          // A sea horse, which counts.
          pipe(
            b,
            TURQ,
            [
              [0, 0.2, -0.3],
              [0, 0.5, 0.1],
              [0, 1.1, 0.1],
              [0, 1.7, -0.1],
              [0, 2.1, 0.2],
            ],
            (u) => 0.18 + Math.sin(u * 3) * 0.24,
            far ? 5 : 7,
          )
          b.tube(TURQ, 0, 2.1, 0.2, 0.26, 0, 1.9, 0.9, 0.1, 6)
          b.box(BUTTER, 0, 1.6, -0.3, 0.1, 0.8, 0.4)
        } else {
          const k = b.pos.length
          carrot(b, 0, 0, 0, 2)
          b.rework(k, (v) => v.set(v.x * 1.3, 0.8 - v.z * 1.3, v.y - 1.2))
        }
        b.rework(from, (v) => {
          const [c, s] = [Math.cos(a), Math.sin(a)]
          v.set(v.x * c - v.z * s, v.y, v.x * s + v.z * c)
        })
      },
    ).name = `mount${i}`
  const top = joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j, k) => (j ? (k % 2 ? PINK : WHITE) : BUTTER),
      0,
      0,
      0,
      [
        [4.2, 0],
        [4.4, 0.7],
        [2, 1.9],
        [0, 2.4],
      ],
      far ? 8 : 16,
    )
    b.glow = 1
    for (let i = 0; i < (far ? 5 : 14); i++) {
      const a = (i / (far ? 5 : 14)) * Math.PI * 2
      ball(b, CYAN, Math.cos(a) * 4.4, 0.36, Math.sin(a) * 4.4, 0.2, 0.2, 4, 3)
    }
    b.glow = 0
  })
  top.name = 'top'
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const seat = joint(top, Math.cos(a) * 3.9, 0, Math.sin(a) * 3.9, (b) => {
      b.box('#c9d3da', 0, -2.6, 0, 0.06, 5.2, 0.06)
      b.box(some([CORAL, BUTTER, TURQ], i), 0, -5.2, 0, 0.8, 0.2, 0.7)
      b.box(
        some(['#4f9ae0', RED, '#6fbf73'], i * 3),
        0,
        -4.7,
        0,
        0.44,
        0.8,
        0.36,
      )
      b.box(some(['#f3d2b0', '#8d5a3c'], i * 5), 0, -4.1, 0, 0.32, 0.34, 0.32)
    })
    seat.name = `seat${i}`
    seat.rotation.y = -a
  }
  return root
}

/** Ten pins of eight metres. Joints: p0 to p9. */
export const PINS = 10
export function pins(far: boolean) {
  const root = joint(null, 0, 0, 0)
  let i = 0
  for (let row = 0; row < 4; row++)
    for (let k = 0; k <= row; k++)
      joint(root, (k - row / 2) * 4.6, 0, (1.4 - row) * 4, (b) =>
        pin(b, far),
      ).name = `p${i++}`
  return root
}

/** What the picture house shows, lap by lap, and the record next door. */
const SHOWS: readonly (readonly [string, string])[] = [
  ['JOJO', 'THE MOVIE'],
  ['JOJO TWO', 'STILL HUNGRY'],
  ['JOJO THREE', 'NAP OF DOOM'],
]
export function shows(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const board = joint(root, 0, 0, 0)
  board.name = 'board'
  SHOWS.forEach((lines, i) => {
    joint(board, 0, 0, 0, (b) => {
      b.glow = 0.4
      lines.forEach((text, k) => {
        const h = 0.76
        if (far)
          b.box(
            '#a3123f',
            0,
            k ? -0.55 : 0.5,
            0.03,
            text.length * 0.56,
            0.3,
            0.04,
          )
        else
          letters(
            b,
            text,
            k ? NAVY : '#c81e4a',
            0,
            k ? -0.94 : 0.12,
            0.05,
            h,
            0.06,
          )
      })
      b.glow = 0
    }).name = `show${i}`
  })
  joint(root, 0, 0, 0, (b) => record(b, far)).name = 'record'
  return root
}

/** Metres between two crests of the foam that runs past the hull. */
export const CREST = 8

/**
 * Foam along the hull of the ship under way, in metres east and north of the
 * start. Joints: run, which slides back over and over, and bow.
 */
export function wake(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 5 : 7
  joint(root, 0, 0, 0, (b) => {
    for (let x = STERN - 24; x < STEM - 8; x += CREST)
      for (const side of [-1, 1]) {
        const w = Math.max(3, beamAt(Math.max(STERN + 2, x), 0.4))
        const z = -94 + hullMid + side * (w + 0.5)
        ball(b, WHITE, x, 0, z, 1.9, 0.9, n, 4)
        ball(b, '#d6f7f4', x + 2.7, 0, z + side * 0.6, 1.3, 0.55, n, 4)
        if (!far) ball(b, WHITE, x + 5.2, 0, z + side * 1.5, 0.9, 0.34, 6, 3)
      }
  }).name = 'run'
  // The moustache of white water at the bow.
  joint(root, STEM - 1, 0, -94 + hullMid, (b) => {
    for (const side of [-1, 1])
      for (let i = 0; i < (far ? 4 : 9); i++) {
        const u = i / (far ? 4 : 9)
        const [x, z] = [2 - u * 24, side * (0.8 + u * 13)]
        ball(
          b,
          i % 2 ? '#d6f7f4' : WHITE,
          x,
          0,
          z,
          2.3 - u,
          2.9 * (1 - u) + 0.5,
          n,
          4,
        )
      }
  }).name = 'bow'
  return root
}

/** Twelve gulls who live here. Joints: g0 to g11, each with two wings. */
export const GULLS = 12
export function gulls(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < GULLS; i++) {
    const g = gull(far, i % 5 ? 1 : 1.3)
    g.name = `g${i}`
    // Nobody steals chips up here.
    g.getObjectByName('loot')!.visible = false
    root.add(g)
  }
  return root
}
