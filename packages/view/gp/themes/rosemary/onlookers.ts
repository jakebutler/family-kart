// Those who only watch, sing, fly or swim along.
import * as T from 'three'
import { type Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import { eyes, type Make, named, root, smile } from './mascots'
import { CHALK, CREAM, GOLD, INK, NAVY, RED, ROYAL, WOOD } from './palette'
import { fanLooks, person } from './people'

/** The umpire stands on second base. Its word is final. */
export const squirrel: Make = (far) => {
  const o = root()
  const n = far ? 6 : 11
  const [fur, light] = ['#b5673a', '#f0d2a8']
  joint(o, 0, 0, 0, (b) => {
    ball(b, fur, 0, 1.3, 0, 0.95, 1.2, n, 7)
    ball(b, NAVY, 0, 1.45, -0.2, 0.92, 0.9, n, 6)
    for (const s of [-1, 1]) b.box(INK, s * 0.4, 0.18, -0.4, 0.5, 0.36, 1)
    pipe(
      b,
      fur,
      [
        [0, 0.5, 0.8],
        [0, 1.2, 1.9],
        [0, 2.8, 2],
        [0, 3.6, 1.2],
      ],
      (u) => 0.45 + Math.sin(u * 3) * 0.42,
      far ? 5 : 9,
    )
  })
  const head = named(
    joint(o, 0, 2.7, -0.1, (b) => {
      ball(b, fur, 0, 0.1, 0, 0.78, 0.7, n, 7)
      ball(b, light, 0, -0.12, -0.56, 0.36, 0.28, n, 5)
      ball(b, INK, 0, 0.02, -0.9, 0.11, undefined, 6, 4)
      eyes(b, far, 0.26, -0.62, 0.28, 0.17)
      for (const s of [-1, 1]) b.cone(fur, s * 0.46, 0.6, 0.1, 0.22, 0.5, 5)
      b.box('#ffffff', 0, -0.4, -0.82, 0.24, 0.24, 0.06)
      // A mask that is a size too big, pushed up.
      lathe(
        b,
        INK,
        0,
        0.56,
        -0.05,
        [
          [0.74, 0],
          [0.5, 0.36],
          [0, 0.46],
        ],
        n,
      )
      b.box(INK, 0, 0.6, -0.84, 0.8, 0.08, 0.6)
    }),
    'head',
  )
  void head
  for (const s of [-1, 1])
    named(
      joint(o, s * 0.8, 1.9, -0.1, (b) => {
        b.tube(NAVY, 0, 0, 0, 0.26, s * 0.8, 0, 0, 0.2, n)
        ball(b, fur, s * 1.05, 0, 0, 0.26, undefined, 7, 5)
      }),
      s < 0 ? 'armL' : 'armR',
    )
  return o
}

/** One row of the crowd's wave: `n` columns, each a joint of its own. */
export const waver =
  (columns: number, seed: number): Make =>
  (far) => {
    const o = root()
    for (let i = 0; i < columns; i++)
      named(
        joint(o, 0, 0, 0, (b) => {
          for (let r = 0; r < 3; r++) {
            const from = b.pos.length
            const k = seed + i * 7 + r * 31
            if (far) {
              const c = fanLooks(k)
              b.box(c.shirt, 0, 0.6, 0, 0.7, 1, 0.5)
              b.box(c.skin!, 0, 1.45, 0, 0.5, 0.5, 0.5)
            } else {
              const looks = { ...fanLooks(k), arms: [2.8, 2.8] as const }
              crowdMan(b, looks, k)
            }
            b.rework(from, (v) =>
              v.set(v.x * 1.5, v.y * 1.5 + r * 1.3, v.z * 1.5 - r * 2),
            )
          }
        }),
        `c${i}`,
      )
    return o
  }

function crowdMan(b: Bag, o: ReturnType<typeof fanLooks>, k: number) {
  lathe(
    b,
    o.shirt,
    0,
    0,
    0,
    [
      [0.3, 0],
      [0.34, 0.6],
      [0.14, 0.95],
    ],
    6,
  )
  ball(b, o.skin!, 0, 1.25, 0, 0.32, undefined, 8, 5)
  lathe(
    b,
    hash(k) > 0.4 ? o.trim! : o.hair!,
    0,
    1.3,
    -0.03,
    [
      [0.34, 0],
      [0.27, 0.2],
      [0, 0.32],
    ],
    7,
  )
  for (const s of [-1, 1]) {
    b.tube(o.skin!, s * 0.3, 0.8, 0, 0.08, s * 0.5, 1.75, 0, 0.09, 4)
    b.box(s > 0 ? GOLD : ROYAL, s * 0.52, 1.9, 0, 0.3, 0.3, 0.3)
  }
}

/** Eight players, four tunes. */
export const band: Make = (far) => {
  const o = root()
  for (let i = 0; i < 8; i++) {
    const one = named(
      joint(o, ((i % 4) - 1.5) * 3.4, 0, Math.floor(i / 4) * 3.6),
      `m${i}`,
    )
    joint(one, 0, 0, 0, (b) => {
      const from = b.pos.length
      person(b, far, {
        ...fanLooks(i + 40),
        shirt: i % 2 ? ROYAL : GOLD,
        legs: '#ffffff',
        style: 'none',
        arms: [1.2, 1.2],
      })
      lathe(
        b,
        i % 2 ? GOLD : ROYAL,
        0,
        1.76,
        0,
        [
          [0.34, 0],
          [0.36, 0.5],
          [0, 0.52],
        ],
        far ? 5 : 9,
      )
      b.cone('#ffffff', 0, 2.26, 0, 0.1, 0.5, 5)
      if (i % 4 === 0) {
        // The big drum.
        b.tube(RED, 0, 0.95, 0.35, 0.62, 0, 0.95, 0.85, 0.62, far ? 7 : 14)
        b.tube(CREAM, 0, 0.95, 0.86, 0.56, 0, 0.95, 0.9, 0.56, far ? 7 : 14)
      } else if (i % 4 === 3) {
        // The sousaphone, too large for its owner.
        hoop(b, '#ffd24a', 0, 1.3, 0, 0.72, 0.16, 0.2, far ? 7 : 14)
        b.tube('#ffd24a', 0, 1.9, -0.2, 0.14, 0, 2.7, -0.1, 0.2, 7)
        b.tube(
          '#ffd24a',
          0,
          2.7,
          -0.1,
          0.2,
          0,
          2.95,
          0.3,
          0.72,
          far ? 7 : 12,
          false,
        )
      } else {
        b.tube('#ffd24a', 0, 1.36, 0.36, 0.05, 0, 1.4, 1, 0.06, 5)
        b.tube('#ffd24a', 0, 1.4, 1, 0.06, 0, 1.42, 1.24, 0.26, 8, false)
      }
      b.rework(from, (v) => v.set(-v.x * 1.7, v.y * 1.7, -v.z * 1.7))
    })
  }
  return o
}

/** Four bars that change places as the drivers do. */
export const ranks =
  (colors: readonly string[]): Make =>
  () => {
    const o = root()
    colors.forEach((c, i) =>
      named(
        joint(o, 0, 0, 0, (b) => {
          b.glow = 0.8
          b.box(c, 4.6, 0, 0, 8.4, 1.9, 0.3)
          b.glow = 0.2
          // A kart, seen from the side.
          b.box('#ffffff', 10.6, -0.3, 0.1, 2.6, 0.6, 0.3)
          b.box('#ffffff', 10.2, 0.4, 0.1, 0.9, 0.9, 0.3)
          for (const x of [9.8, 11.4]) b.box(INK, x, -0.7, 0.3, 0.7, 0.7, 0.2)
          // Marks for those who see no colours.
          for (let k = 0; k <= i; k++)
            b.box('#ffffff', 1.4 + k * 0.9, 0, 0.16, 0.44, 1, 0.2)
          b.glow = 0
        }),
        `r${i}`,
      ),
    )
    return o
  }

/** Hot-air balloons with nothing on their minds. */
export const balloons =
  (draw: (b: Bag, far: boolean, n: number) => void): Make =>
  (far) => {
    const o = root()
    for (let i = 0; i < 4; i++)
      named(
        joint(o, 0, 0, 0, (b) => draw(b, far, i)),
        `b${i}`,
      )
    return o
  }

/** Goldfish that somebody set free. They did well. */
export const shoal: Make = (far) => {
  const o = root()
  for (let i = 0; i < 9; i++)
    named(
      joint(o, 0, 0, 0, (b) => {
        const c = ['#ff8a1e', '#ffb42e', '#ff6a3a'][i % 3]
        ball(b, c, 0, 0, 0, 0.34, 0.42, far ? 5 : 8, far ? 3 : 6)
        b.tube(c, 0, 0, 0.1, 0.36, 0, 0, 0.8, 0.06, far ? 4 : 7)
        // A veil of a tail, upright, and a fin on top.
        const from = b.pos.length
        plate(
          b,
          '#ffd48a',
          [
            [0.6, 0],
            [1.4, 0.55],
            [1.2, 0],
            [1.4, -0.55],
          ],
          -0.03,
          0.03,
        )
        plate(
          b,
          '#ffd48a',
          [
            [-0.2, 0.36],
            [0.4, 0.7],
            [0.5, 0.2],
          ],
          -0.03,
          0.03,
        )
        b.rework(from, (v) => v.set(-v.z, v.y, v.x))
        if (!far) eyes(b, false, 0.1, -0.24, 0.2, 0.1)
      }),
      `f${i}`,
    )
  return o
}

/** Koi as long as a kart. They keep pace with whoever dives in. */
export const KOI = 5
export const koi: Make = (far) => {
  const o = root()
  const n = far ? 6 : 12
  for (let i = 0; i < KOI; i++) {
    const [c, spot] = [
      ['#ff7a1e', '#ffffff'],
      ['#fff4e0', '#ff5a1e'],
      ['#ffc531', '#ff7a1e'],
      ['#ff4f7b', '#ffffff'],
      ['#fff4e0', '#2f3a66'],
    ][i]
    const fish = named(joint(o, 0, 0, 0), `k${i}`)
    joint(fish, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      ball(b, c, 0, 0, -0.5, 0.72, 0.8, n, far ? 4 : 8)
      b.tube(c, 0, 0, -0.5, 0.78, 0, 0, 1, 0.5, n)
      ball(b, spot, 0.12, 0.42, 0, 0.56, 0.46, n, 5)
      ball(b, spot, -0.1, 0.3, -0.95, 0.4, 0.36, n, 5)
      eyes(b, far, 0.2, -1, 0.42, 0.2)
      // Whiskers, and a mouth that says "oh".
      for (const s of [-1, 1])
        b.tube(c, s * 0.2, -0.24, -1.2, 0.05, s * 0.6, -0.6, -1.3, 0.02, 3)
      b.tube('#8f2f2a', 0, -0.08, -1.18, 0.16, 0, -0.08, -1.27, 0.16, 7)
      const from = b.pos.length
      plate(
        b,
        spot,
        [
          [-0.7, 0.7],
          [0.7, 0.4],
          [0.5, 1.2],
          [-0.1, 1.3],
        ],
        -0.04,
        0.04,
      )
      b.rework(from, (v) => v.set(-v.z, v.y, v.x))
      for (const s of [-1, 1])
        b.box(spot, s * 1, -0.3, -0.3, 0.9, 0.07, 0.6, {
          z: -s * 0.5,
          y: s * 0.5,
        })
    })
    named(
      joint(fish, 0, 0, 1, (b) => {
        b.kind = KIND.gloss
        b.tube(c, 0, 0, 0, 0.5, 0, 0, 0.9, 0.16, n)
        const from = b.pos.length
        plate(
          b,
          spot,
          [
            [0.7, 0],
            [2, 0.9],
            [1.7, 0],
            [2, -0.9],
          ],
          -0.05,
          0.05,
        )
        b.rework(from, (v) => v.set(-v.z, v.y, v.x))
      }),
      'tail',
    )
  }
  return o
}

/** The head of grass. His mower draws circles that can be seen from the moon. */
export const mower: Make = (far) => {
  const o = root()
  const n = far ? 6 : 12
  joint(o, 0, 0, 0, (b) => {
    b.kind = KIND.gloss
    b.box(RED, 0, 1.1, -1.1, 1.7, 0.9, 2)
    b.box(GOLD, 0, 1.15, -2.14, 1.3, 0.5, 0.1)
    b.box(RED, 0, 0.9, 1, 2.1, 0.5, 2.2)
    b.box(INK, 0, 1.5, 1.4, 1.2, 0.3, 1)
    b.box(INK, 0, 2.1, 1.95, 1.2, 1.2, 0.24)
    b.box(GOLD, 0, 0.42, 0, 3.4, 0.34, 1.3)
    for (const [x, z, r] of [
      [-0.95, -1.5, 0.55],
      [0.95, -1.5, 0.55],
      [-1.15, 1.3, 0.8],
      [1.15, 1.3, 0.8],
    ]) {
      const s = Math.sign(x)
      b.tube(INK, x - s * 0.2, r, z, r, x + s * 0.2, r, z, r, n)
      b.tube(GOLD, x, r, z, r * 0.5, x + s * 0.24, r, z, r * 0.5, n)
    }
    b.kind = KIND.plain
    b.tube(INK, 0, 1.5, -0.3, 0.07, 0, 2.3, 0.3, 0.07, 5)
    hoop(b, INK, 0, 2.3, 0.3, 0.4, 0.07, 0.1, 9)
    const from = b.pos.length
    person(b, far, {
      ...fanLooks(8),
      shirt: '#2fae5e',
      style: 'none',
      arms: [0.9, 0.9],
    })
    lathe(
      b,
      '#f0cf6a',
      0,
      1.72,
      0,
      [
        [0.7, 0],
        [0.34, 0.06],
        [0.28, 0.32],
        [0, 0.36],
      ],
      n,
    )
    b.rework(from, (v) => v.set(-v.x * 1.5, v.y * 1.5 + 0.8, -v.z * 1.5 + 1.2))
    // A mat of steel behind it draws the pattern.
    b.box('#8f9aa6', 0, 0.16, 3.9, 3.8, 0.14, 2)
    for (const s of [-1, 1])
      b.tube('#5b6470', s * 0.6, 0.6, 2.1, 0.05, s * 1.6, 0.2, 3, 0.05, 4)
  })
  return o
}
