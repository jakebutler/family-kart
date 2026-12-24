// Life in the bay, for whoever comes down over it: a whale who blows, dolphins,
// a raft of somebody's birthday, kelp below the surface and wakes behind boats.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { actor, part } from '../../cast'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Show } from './cast'
import { anywhere, C, hull } from './draw'
import { smile } from './things'

const TAU = Math.PI * 2

/** A dark place on the bed of the bay that fades out towards its edge. */
function patch(b: Bag, color: string, r: number, seed: number, n: number) {
  const mid = b.vert(0, 0, 0, ink(color))
  const rims = [0.55, 1].map((k, j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU
      const q = r * k * (0.72 + 0.4 * hash(seed + i * 2.7))
      const c = j
        ? ink('#8fb7a4')
        : ink(color).clone().lerp(ink('#8fb7a4'), 0.3)
      return b.vert(Math.sin(a) * q, 0, Math.cos(a) * q * 1.7, c)
    }),
  )
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    b.tri(mid, rims[0][i], rims[0][j])
    b.quad(rims[0][i], rims[1][i], rims[0][j], rims[1][j])
  }
}

/** Two lines of foam that spread behind a boat which sails towards +z. */
export function wake(b: Bag, far: boolean, long: number, wide: number) {
  b.kind = KIND.foam
  const n = far ? 5 : 16
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const at = (k: number, out: number) => {
        const u = k / n
        const wave = Math.sin(k * 1.7) * 0.25
        const x = s * (0.5 + u * wide + wave + out * (0.25 + u * 0.7))
        return b.vert(x, 0.07, -u * long, ink('#f4fdfb'))
      }
      const v = [at(i, 0), at(i, 1), at(i + 1, 0), at(i + 1, 1)]
      if (s > 0) b.quad(v[0], v[1], v[2], v[3])
      else b.quad(v[1], v[0], v[3], v[2])
    }
  b.kind = KIND.plain
}

/** A flamingo as large as a house, with a party on it that nobody planned. */
export function flamingo(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  const n = far ? 14 : 44
  const ring = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * TAU
    return [Math.cos(a) * 4.4, 0.7, Math.sin(a) * 5] as const
  })
  pipe(b, '#ff7fb0', ring, 1.35, far ? 7 : 16)
  const neck = [
    [0, 1.4, 4.6],
    [0, 4, 6],
    [0, 6.6, 5.6],
    [0, 8, 4.4],
    [0, 8.2, 5.6],
    [0, 7.6, 6.6],
  ] as const
  pipe(b, '#ff8fba', neck, (u) => 0.95 - 0.25 * u, far ? 7 : 16)
  ball(b, '#ff8fba', 0, 7.9, 5.9, 0.95, 0.9, far ? 8 : 20, far ? 6 : 14)
  b.tube('#fffaf0', 0, 7.5, 6.6, 0.62, 0, 6.9, 7.7, 0.34, 12)
  b.tube('#20262f', 0, 6.9, 7.7, 0.35, 0, 6.2, 7.9, 0.1, 12)
  for (const s of [-1, 1]) {
    ball(b, '#fffaf0', s * 0.74, 8.3, 6.3, 0.3, 0.32, 12, 8)
    ball(b, '#20262f', s * 0.9, 8.3, 6.46, 0.17, 0.18, 10, 6)
    // Wings of three feathers.
    for (let i = 0; i < 3; i++)
      b.tube(
        i % 2 ? '#ffb0cf' : '#ff6a9f',
        s * 4.6,
        1.6 + i * 0.5,
        -0.6 - i * 0.5,
        0.7,
        s * (5.4 + i * 0.3),
        2.6 + i * 0.8,
        -3.6 - i * 0.6,
        0.16,
        far ? 6 : 12,
      )
  }
  b.kind = KIND.fabric
  b.box('#ffe9c4', 0, 0.9, 0, 6.4, 0.2, 7.4)
  b.kind = KIND.plain
}

/** The still part: what lies on the water and under it. */
export function* bay(stage: Stage) {
  const put = (
    x: number,
    z: number,
    yaw: number,
    draw: (b: Bag, far: boolean) => void,
    y = 0,
    scale = 1,
  ) =>
    stage.stand(
      { ...anywhere(stage, x, y, z, yaw), s: S.down + 40 },
      draw,
      scale,
    )
  // Kelp and rocks make the water dark in places.
  for (let i = 0; i < 26; i++) {
    const x = -190 + hash(i * 3.7) * 250
    const z = 118 + hash(i * 7.9) * 150
    const r = 5 + hash(i * 5.1) * 9
    put(
      x,
      z,
      hash(i) * TAU,
      (b, far) => {
        b.kind = KIND.sand
        patch(b, i % 3 ? '#3d8286' : '#4a8a6c', r, i, far ? 7 : 15)
      },
      -0.9,
    )
  }
  yield 'kelp'
  put(-62, 172, 2.4, (b, far) => flamingo(b, far))
  for (const [x, z, yaw, long, wide] of [
    [-150, 178, 0.4, 26, 6],
    [-86, 196, 2.4, 30, 7],
    [-20, 190, 1, 24, 6],
    [76, 224, 0.2, 26, 6],
    [-196, 146, 2.9, 24, 6],
  ])
    put(x, z, yaw, (b, far) => wake(b, far, long, wide))
  // Rows of surf that roll toward the beach.
  for (let k = 0; k < 9; k++) {
    const x = -150 + k * 21 + hash(k) * 8
    const z = 106 + hash(k * 3) * 16
    put(x, z, 0.1 + hash(k * 7) * 0.2, (b, far) => {
      b.kind = KIND.foam
      const n = far ? 6 : 22
      const long = 13 + hash(k * 5) * 8
      const c = ink('#f7fffd')
      const at = (i: number, out: number) => {
        const u = i / n - 0.5
        const thin = 1 - (u * 2) ** 2
        return b.vert(
          u * long,
          0.09,
          Math.sin(u * 5 + k) * 1.4 + out * (0.2 + 1.5 * thin),
          c,
        )
      }
      for (let i = 0; i < n; i++)
        b.quad(at(i, 1), at(i + 1, 1), at(i, 0), at(i + 1, 0))
      b.kind = KIND.plain
    })
  }
  yield 'surf'
}

/** A whale of 17 metres, who has seen stranger things than a falling kart. */
export function whale(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const body = joint(root, 0, 0, 0, (b) => {
    b.kind = KIND.wet
    const n = far ? 12 : 30
    hull(
      b,
      [
        [-8, 0.5, 0.45, 0.5],
        [-6, 1.2, 1, 0.3],
        [-3, 2.2, 1.9, 0.1],
        [0.5, 2.9, 2.5, 0],
        [4, 3, 2.6, 0],
        [6.6, 2.4, 2, 0.1],
        [8.2, 1.2, 1.1, 0.3],
        [8.8, 0.2, 0.2, 0.4],
      ],
      n,
      (_ring, a) => (Math.sin(a) < -0.25 ? '#dfeaf0' : '#2f6f9c'),
    )
    for (const s of [-1, 1]) {
      b.tube('#2a628b', s * 2.6, -0.8, 3.4, 0.6, s * 5.6, -1.7, 1.2, 0.18, 10)
      b.tube('#2a628b', s * 2.4, -0.8, 2.6, 0.5, s * 5.6, -1.7, 1, 0.16, 10)
    }
    b.kind = KIND.gloss
    for (const s of [-1, 1]) {
      ball(b, '#ffffff', s * 2.3, 0.5, 6.1, 0.46, 0.5, 16, 10)
      ball(b, '#20262f', s * 2.58, 0.52, 6.34, 0.27, 0.3, 14, 8)
      ball(b, '#ffffff', s * 2.76, 0.66, 6.5, 0.09, 0.09, 8, 6)
    }
    const lips = b.pos.length
    smile(b, 0, 0, 1.6, 0.13)
    b.rework(lips, (v) =>
      v.set(-v.x, v.y - 0.1, 8.5 - v.z - Math.abs(v.x) * 0.5),
    )
  })
  body.name = 'body'
  joint(body, 0, 0.4, -7.8, (b) => {
    b.kind = KIND.wet
    for (const s of [-1, 1]) {
      b.tube('#2f6f9c', 0, 0, 0, 0.55, s * 1.7, 0.2, -1.4, 0.5, 10)
      b.tube('#2f6f9c', s * 1.7, 0.2, -1.4, 0.5, s * 3.1, 0.3, -2.4, 0.08, 10)
    }
  }).name = 'tail'
  joint(body, 0, 2.6, 4.4, (b) => {
    b.kind = KIND.foam
    // A fountain that opens like a palm.
    b.tube('#eefcff', 0, 0, 0, 0.3, 0, 3.4, 0, 0.5, 10)
    for (let i = 0; i < (far ? 5 : 11); i++) {
      const a = (i / (far ? 5 : 11)) * TAU
      const [x, z] = [Math.cos(a), Math.sin(a)]
      pipe(
        b,
        '#eefcff',
        [
          [0, 3.2, 0],
          [x * 0.9, 4.6, z * 0.9],
          [x * 2, 4.4, z * 2],
          [x * 2.7, 2.9, z * 2.7],
        ],
        (u) => 0.4 - 0.22 * u,
        7,
      )
    }
  }).name = 'spout'
  for (let i = 0; i < 3; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.wet
      const at = (z: number, y: number, r: number) => [0, y, z, r] as const
      const row = [
        at(-1.7, 0.2, 0.1),
        at(-0.9, 0.12, 0.3),
        at(0, 0, 0.42),
        at(0.9, 0.1, 0.34),
        at(1.3, 0.2, 0.16),
        at(1.75, 0.22, 0.07),
      ]
      pipe(
        b,
        '#7f97ad',
        row.map(([x, y, z]) => [x, y, z] as const),
        (u) => row[Math.min(5, Math.round(u * 5))][3],
        far ? 6 : 14,
      )
      b.tube('#7f97ad', 0, 0.3, 0.1, 0.22, 0, 0.9, -0.5, 0.03, 8)
      for (const s of [-1, 1]) {
        b.tube('#6f879d', 0, 0.2, -1.6, 0.14, s * 0.6, 0.2, -2.1, 0.03, 8)
        b.tube('#6f879d', s * 0.3, -0.1, 0.5, 0.14, s * 0.9, -0.4, 0, 0.03, 8)
      }
    }).name = `d${i}`
  return root
}

/** Up it comes, blows, and shows its tail; and three dolphins jump round it. */
export function swimmers(stage: Stage, phone: boolean): Show {
  const a = actor(whale, phone, 30)
  const mid = anywhere(stage, -112, 0, 158)
  a.at.set(mid.x, 0, mid.z)
  a.rig.root.position.set(mid.x, 0, mid.z)
  a.rig.root.rotation.y = 1.1
  a.reach = 420
  return {
    a,
    play(f) {
      a.live = true
      const u = (f.t / 13) % 1
      const up = ease(0, 0.22, u) * (1 - ease(0.62, 0.95, u))
      const body = part(a.rig.root, 'body')
      body.position.set(0, -4.6 + 4.4 * up, -6 + 14 * u)
      body.rotation.x = -0.3 * (1 - ease(0, 0.4, u)) + 0.42 * ease(0.55, 0.9, u)
      part(a.rig.root, 'tail').rotation.x = 0.7 * ease(0.55, 0.85, u) - 0.2
      const blow = ease(0.2, 0.28, u) * (1 - ease(0.44, 0.58, u))
      part(a.rig.root, 'spout').scale.set(
        0.6 + 0.4 * blow,
        blow * (0.92 + 0.08 * Math.sin(f.t * 23)) + 1e-4,
        0.6 + 0.4 * blow,
      )
      for (let i = 0; i < 3; i++) {
        const o = part(a.rig.root, `d${i}`)
        const v = (f.t * 0.42 + i * 0.22) % 1
        const w = v * TAU * 0.5
        o.position.set(11 + i * 3.4, Math.sin(w * 2) * 2.6 - 1, -9 + v * 20)
        o.rotation.x = -Math.cos(w * 2) * 0.9
        o.scale.setScalar(1.5)
      }
    },
  }
}
