// Under water: kelp, a sunken seaplane and everything that the airport lost.
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { octopus } from './critters'
import { across, anywhere, C, type Corner, loft } from './draw'
import { PAD } from './story'
import { luggage } from './terminal'

/** Giant kelp: long ribbons with leaves and floats, up to the light. */
function kelp(b: Bag, far: boolean, tall: number, seed: number) {
  b.kind = KIND.leaf
  b.wet = 1
  const strands = far ? 2 : 3
  for (let i = 0; i < strands; i++) {
    const a = seed + i * 2.1
    const x = Math.cos(a) * 0.7
    const z = Math.sin(a) * 0.7
    const h = tall * (0.7 + hash(seed + i) * 0.34)
    const n = far ? 3 : 6
    let l = b.vert(x - 0.12, -0.2, z, ink('#5f7d2f'), 0.5)
    let r = b.vert(x + 0.12, -0.2, z, ink('#5f7d2f'), 0.5)
    for (let k = 1; k <= n; k++) {
      const u = k / n
      b.sway = 0.42 * u
      const c = ink(['#7f9c38', '#a9b84a', '#93a83f'][(k + i) % 3])
      const bend = Math.sin(u * 3 + a) * 0.7 * u
      const [px, py, pz] = [x + bend, h * u, z + bend * 0.6]
      const nl = b.vert(px - 0.1, py, pz, c, 0.6 + 0.5 * u)
      const nr = b.vert(px + 0.1, py, pz, c, 0.6 + 0.5 * u)
      b.idx.push(l, r, nr, l, nr, nl)
      b.idx.push(l, nr, r, l, nl, nr)
      ;[l, r] = [nl, nr]
      if (far) continue
      // A leaf to each side in turn, with its little balloon.
      const side = k % 2 ? 1 : -1
      const d = a + k * 1.3
      const [ox, oz] = [Math.cos(d) * side, Math.sin(d) * side]
      const v = [
        b.vert(px, py, pz, c, 0.8),
        b.vert(px + ox * 0.7, py + 0.36, pz + oz * 0.7, c, 1.1),
        b.vert(px + ox * 1.7, py - 0.1, pz + oz * 1.7, c, 1.1),
        b.vert(px + ox * 0.7, py - 0.2, pz + oz * 0.7, c, 0.8),
      ]
      b.idx.push(v[0], v[1], v[2], v[0], v[2], v[3])
      b.idx.push(v[0], v[2], v[1], v[0], v[3], v[2])
    }
  }
  b.sway = 0
  b.wet = 0
  b.kind = KIND.plain
}

/** Coral in the colours of a boarding pass. */
function coral(b: Bag, far: boolean, seed: number) {
  const c = ['#ff6f91', '#ff9a3d', '#a06ad6', '#ffd24a', '#38c2b0'][seed % 5]
  b.wet = 1
  if (seed % 3 === 0) {
    // Fingers: each bends outward, forks once and ends in a pale bud.
    for (let i = 0; i < (far ? 3 : 7); i++) {
      const a = i * 2.4 + seed
      const [cos, sin] = [Math.cos(a), Math.sin(a)]
      const r = 0.2 + i * 0.09
      const h = 1.3 + hash(seed + i) * 1.5
      const arm = (k: number, tall: number, side: number, fat: number) => {
        const [x, z] = [cos * k - sin * side, sin * k + cos * side]
        pipe(
          b,
          c,
          [
            [cos * r, -0.3, sin * r],
            [cos * r * 1.5 + x * 0.2, tall * 0.45, sin * r * 1.5 + z * 0.2],
            [x, tall, z],
          ],
          (u) => fat * (1 - u * 0.35),
          far ? 4 : 6,
        )
        if (!far) b.lump('#fff3dc', x, tall, z, 0.24, 0.26, 0.24, i)
      }
      arm(r * 3 + 0.3, h, 0, 0.3)
      if (!far) arm(r * 2.4 + 0.5, h * 0.66, i % 2 ? 0.6 : -0.6, 0.2)
    }
  } else if (seed % 3 === 1) {
    // A table.
    lathe(
      b,
      c,
      0,
      -0.3,
      0,
      [
        [0.4, 0],
        [0.34, 1.1],
        [1.9, 1.7],
        [2, 1.9],
        [0.02, 2],
      ],
      far ? 6 : 11,
    )
  } else {
    // A brain, thinking.
    ball(b, c, 0, 0.5, 0, 1.3, 1, far ? 6 : 11, far ? 4 : 6)
    if (!far)
      for (let i = 0; i < 4; i++)
        b.box('#ffffff', 0, 0.9 + i * 0.12, 0, 2 - i * 0.4, 0.05, 0.08, {
          y: i,
        })
  }
  b.wet = 0
}

/** The wreck round the fast water, s0 to s1, open on the side of the road. */
function* seaplane(stage: Stage) {
  const c = stage.track.currents[0]
  if (!c) return
  const s0 = c.s0 - 3
  const s1 = c.s1 + 2
  const r = c.radius + 1.1
  const N = 12
  // Skin on the left and overhead; bare ribs towards the road.
  const shape = (inside: boolean) => (): Corner[] =>
    Array.from({ length: N + 1 }, (_, i) => {
      const a = (i / N) * Math.PI * 2 * (inside ? -1 : 1)
      const q = inside ? r - 0.24 : r
      return [c.lateral + Math.cos(a) * q, c.y + Math.sin(a) * q * 0.98]
    })
  const mid = (i: number, inside: boolean) =>
    ((i + 0.5) / N) * Math.PI * 2 * (inside ? -1 : 1)
  for (const inside of [false, true]) {
    loft(
      stage,
      s0,
      s1,
      3.4,
      shape(inside),
      (i, k) => {
        const a = mid(i, inside)
        const [x, y] = [Math.cos(a), Math.sin(a)]
        if (x > 0.3 && y > -0.75) return null
        if (hash(k * 7.1 + i * (inside ? N - 1 - i : i)) > 0.9 && y > -0.5)
          return null
        const window = Math.abs(y - 0.26) < 0.2 && k % 2 === 1
        if (window) return null
        if (y < -0.6) return { color: '#7d8f86', shade: 0.8 }
        if (y > 0.75) return { color: '#ffc42e', shade: inside ? 0.6 : 1 }
        return {
          color: Math.abs(y - 0.26) < 0.5 ? '#e8efe9' : C.orange,
          shade: inside ? 0.62 : 0.95,
        }
      },
      { base: 0 },
    )
    yield 'seaplane skin'
  }
  for (let s = s0; s <= s1 + 0.1; s += 3.4) {
    const at = { ...across(stage, s, c.lateral), y: c.y }
    stage.stand(at, (b, far) => {
      const n = far ? 8 : 16
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2
        const a1 = ((i + 1) / n) * Math.PI * 2
        b.tube(
          i % 5 ? '#c9d6cf' : '#8fa89c',
          Math.cos(a0) * r,
          Math.sin(a0) * r,
          0,
          0.16,
          Math.cos(a1) * r,
          Math.sin(a1) * r,
          0,
          0.16,
          far ? 3 : 4,
          false,
        )
      }
    })
  }
  yield 'seaplane ribs'
  // Wings, floats and a propeller that has become a home.
  const wingAt = { ...across(stage, (s0 + s1) / 2 - 2, c.lateral), y: c.y }
  stage.stand(wingAt, (b, far) => {
    b.wet = 1
    b.box('#ffc42e', -r - 5.4, r * 0.7, 0, 11, 0.5, 4.4, { z: 0.2 })
    b.box(C.orange, -r - 10, r * 0.7 - 1.1, 0, 2.4, 0.54, 4.5, { z: 0.2 })
    b.tube(
      '#8fa89c',
      -r - 5,
      r * 0.3,
      -3.4,
      1,
      -r - 5,
      r * 0.36,
      1,
      0.8,
      far ? 6 : 10,
    )
    b.wet = 0
  })
  const nose = { ...across(stage, s1 + 1.4, c.lateral), y: c.y }
  stage.stand(nose, (b, far) => {
    // The nose ring, painted like the shark that it always wanted to be.
    const n = far ? 8 : 16
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2
      b.box(
        i % 2 ? '#fffaf0' : C.red,
        Math.cos(a) * r,
        Math.sin(a) * r,
        0,
        1.7,
        1,
        0.8,
        { z: a },
      )
    }
  })
  const tail = { ...across(stage, s0 - 1, c.lateral), y: c.y }
  stage.stand(tail, (b, far) => {
    b.box(C.orange, 0, r + 1.5, -1.4, 0.4, 3, 3, { x: 0.3 })
    b.box('#ffc42e', 0, r + 2.7, -1.5, 0.44, 0.7, 2.6, { x: 0.3 })
    b.glow = 0.8
    for (let i = 0; i < (far ? 5 : 10); i++) {
      const a = (i / (far ? 5 : 10)) * Math.PI * 2
      b.lump(
        '#ffe14a',
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.5,
        0.26,
        0.26,
        0.26,
        i,
      )
    }
    b.glow = 0
  })
  for (let s = s0; s < s1; s += 9)
    stage.lamps.add(...spot(stage, s, c.lateral, c.y + 1), '#ffe14a', 9, 1.6)
  yield 'seaplane wings'
  const guard = { ...across(stage, s0 - 3, c.lateral - r - 3.4), y: -7.8 }
  stage.stand(guard, octopus, 0.95)
  const sign = across(stage, s0 - 1.4, c.lateral)
  stage.signs.add(
    'SHORT CUT. MIND THE GAP.',
    { back: '#0f5e63', edge: '#ffe14a', ink: '#ffe14a', lit: true, slim: true },
    sign.x,
    c.y + r + 0.4,
    sign.z,
    sign.yaw,
    6.4,
    1.1,
  )
}

const spot = (stage: Stage, s: number, lat: number, y: number) => {
  const p = across(stage, s, lat)
  return [p.x, y, p.z] as const
}

/** The other end of the baggage system. */
function lostAndFound(stage: Stage) {
  const at = { ...across(stage, 958, 17), y: -8 }
  stage.stand(at, (b, far) => {
    lathe(
      b,
      (j) => ['#8fa89c', '#5b6675', '#1fa7a0', '#157f7a'][j],
      0,
      0,
      0,
      [
        [5, 0],
        [5, 0.9],
        [3, 1.3],
        [1.6, 2.6],
        [0.02, 2.8],
      ],
      far ? 9 : 18,
    )
    b.wet = 1
    for (let i = 0; i < (far ? 5 : 9); i++) {
      const a = (i / (far ? 5 : 9)) * Math.PI * 2
      const from = b.pos.length
      luggage(b, far, i * 5 + 1, 0.9)
      const [c, s] = [Math.cos(a), Math.sin(a)]
      b.rework(from, (v) =>
        v.set(c * 4 + v.x * s, v.y + 1.1, s * 4 - v.x * c + v.z * 0.6),
      )
    }
    b.wet = 0
    ball(b, '#ff6f91', 0, 3.3, 0, 0.8, 0.6, far ? 6 : 10, 5)
  })
  stage.signs.add(
    'CAROUSEL 9: ATLANTIS',
    { back: '#141a24', edge: '#ffb52e', ink: '#ffb52e', lit: true, slim: true },
    at.x,
    -2.9,
    at.z,
    at.yaw,
    7.4,
    1.7,
  )
  stage.stand(at, (b) => {
    for (const x of [-2.6, 2.6])
      b.tube('#5b6675', x, 2, 0, 0.14, x, 4.4, 0, 0.14, 5)
  })
  stage.lamps.add(at.x, -4, at.z, '#ffb52e', 12, 1.6)
  // Cases all over the floor, some with somebody living in them.
  for (let i = 0; i < 26; i++) {
    const s = 836 + hash(i * 3.7) * 160
    const side = i % 2 ? 1 : -1
    const lat = side * (15 + hash(i * 5.1) * 11)
    const p = stage.site(s, lat)
    if (p.y > -4) continue
    stage.stand(
      { ...p, yaw: i },
      (b, far) => {
        b.wet = 1
        luggage(b, far, i * 5 + 3, 1)
        b.wet = 0
      },
      1,
      0.4,
    )
  }
}

/** The platform in the shallows, its red tower and its board. */
function pad(stage: Stage) {
  const at = { ...anywhere(stage, PAD.x, 0, PAD.z, Math.PI * 0.25), s: 1170 }
  stage.stand(at, (b, far) => {
    const n = far ? 5 : 8
    for (const [x, z] of [
      [-7, -7],
      [7, -7],
      [-7, 7],
      [7, 7],
    ])
      b.tube('#dfe6ea', x, -12, z, 1.3, x, 2.6, z, 1.3, n)
    b.box('#9aa7b3', 0, 2.6, 0, 20, 1.4, 20)
    b.box('#5b6675', 0, 3.34, 0, 12, 0.12, 12)
    for (let i = 0; i < 10; i++)
      for (const s of [-1, 1]) {
        b.box(
          i % 2 ? '#ffc42e' : '#262b34',
          -9 + i * 2,
          3.34,
          s * 9.6,
          2,
          0.14,
          0.8,
        )
        b.box(
          i % 2 ? '#ffc42e' : '#262b34',
          s * 9.6,
          3.35,
          -9 + i * 2,
          0.8,
          0.14,
          2,
        )
      }
    // The gantry, with a candy stripe and lamps on every floor.
    for (const x of [6, 9])
      for (const z of [-1.5, 1.5]) b.box(C.red, x, 21, z, 0.4, 36, 0.4)
    for (let k = 0; k < (far ? 6 : 12); k++) {
      const y = 4 + k * (far ? 6 : 3)
      b.box(k % 2 ? '#fffaf0' : C.red, 7.5, y, 0, 3.6, 0.3, 3.6)
      if (!far)
        b.box(C.red, 7.5, y + 1.5, 1.5, 0.24, 4, 0.24, {
          z: k % 2 ? 0.8 : -0.8,
        })
      b.glow = 1
      b.lump('#ffd24a', 9.2, y + 0.5, -1.7, 0.36, 0.36, 0.36, k)
      b.lump('#ffd24a', 5.8, y + 0.5, 1.7, 0.36, 0.36, 0.36, k)
      b.glow = 0
    }
    // Arms reach to where the rocket is, and miss it by a hand.
    for (const y of [14, 24]) b.box('#fffaf0', 4.6, y, 0, 3.2, 0.7, 1.4)
    b.glow = 1
    b.lump('#ff3b2f', 7.5, 39.8, 0, 0.7, 0.7, 0.7, 1)
    b.glow = 0
    // Sacks that did not fit in.
    if (!far)
      for (const [x, z, c] of [
        [-6, 4, C.red],
        [-7.4, 2, '#2fae5e'],
        [-5, 6.4, C.red],
      ] as const) {
        b.lump(c, x, 4.2, z, 1.2, 1.1, 1.2, x)
        b.box(C.yellow, x, 5.3, z, 0.5, 0.2, 0.5)
      }
  })
  for (const [dx, dz] of [
    [-8, -8],
    [8, -8],
    [-8, 8],
    [8, 8],
  ])
    stage.lamps.add(PAD.x + dx, 8, PAD.z + dz, '#ffe0a0', 20, 2)
  // It is read from the beach.
  stage.signs.add(
    "SANTA'S ROCKET. LEAVES ON LAP 3.",
    { back: '#7c1f2b', edge: '#ffd24a', ink: '#fff6e0', lit: true, slim: true },
    PAD.x - 11,
    7.6,
    PAD.z - 5,
    Math.PI / 2 + 0.5,
    17,
    3.2,
  )
}

export function* sea(stage: Stage) {
  let seed = 3
  for (let s = 822; s < 1002; s += 4.6) {
    for (const side of [-1, 1]) {
      seed++
      const lat = side * (14.6 + hash(seed) * 13)
      const p = stage.site(s, lat)
      if (p.y > -3.4) continue
      const tall = -p.y * (0.82 + hash(seed * 3) * 0.26)
      const mine = seed
      if (hash(seed * 1.9) > 0.3)
        stage.stand(p, (b, far) => kelp(b, far, tall, mine))
      const q = stage.site(s + 2, side * (17 + hash(seed * 7) * 5))
      if (q.y < -3) stage.stand(q, (b, far) => coral(b, far, mine))
    }
    if (seed % 20 < 2) yield 'kelp'
  }
  yield* seaplane(stage)
  yield 'seaplane'
  lostAndFound(stage)
  yield 'lostAndFound'
  pad(stage)
  yield 'pad'
}
