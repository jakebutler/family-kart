// The bottom of the river. In 1911 the night mail left the rails above the
// falls with three thousand letters to Santa on board. They are still here, and
// a catfish keeps the office open.
import * as T from 'three'
import { PLANTS } from '../../foliage'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import type { Site, Stage } from '../../stage'
import type { Steps } from '../../steps'
import { shopSign } from './parts'
import { engine } from './station'

const MUD = '#6f6a4c'
const STONES = ['#8f8a72', '#7d8a86', '#a08f74', '#6f7a78']
const SLIME = ['#6f9a52', '#86a850', '#5c8a5a']
const WATERWEED = [
  ['#2f6b46', '#a9c95a'],
  ['#4a6b2f', '#d6c04e'],
  ['#2a6a5c', '#7fd08a'],
] as const

/** Where the engine lies, and the mail car that it pulled. */
export const WRECK = { s: 842, lat: 11.6 }
export const MAIL = { s: 858, lat: 12.2 }

/** Ribbons of weed that stand up to the light and sway with the river. */
export function ribbons(b: Bag, high: number, many: number, seed: number) {
  const [low, tip] = WATERWEED[Math.floor(hash(seed) * 3) % 3].map(ink)
  const c = new T.Color()
  b.kind = KIND.foliage
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + seed
    const r = 0.12 + 0.4 * hash(seed + i * 1.7)
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const tall = high * (0.55 + 0.5 * hash(seed * 2 + i))
    const turn = a * 1.7
    const lean = 0.12 + 0.2 * hash(i + seed * 3)
    b.phase = hash(seed + i)
    const steps = 8
    let old: number[] | null = null
    for (let k = 0; k <= steps; k++) {
      const u = k / steps
      // Broad below the middle, a point above, and wrinkled along its edges.
      const w = 0.1 * Math.sin(Math.PI * (0.12 + 0.86 * u) ** 0.8) + 0.01
      const twist = turn + u * 1.6
      const bend = lean * tall * u * u
      const wave = 0.14 * Math.sin(u * 7 + a)
      const px = x + Math.cos(a) * bend + Math.cos(twist) * wave
      const pz = z + Math.sin(a) * bend + Math.sin(twist) * wave
      b.sway = 0.75 * u * u
      c.copy(low).lerp(tip, u * u)
      const row = [-1, 1].map((q) =>
        b.vert(
          px + Math.cos(twist) * w * q,
          tall * u - 0.05,
          pz + Math.sin(twist) * w * q,
          c,
          0.62 + 0.5 * u + 0.08 * q,
        ),
      )
      if (old) {
        b.tri(old[0], old[1], row[1])
        b.tri(old[0], row[1], row[0])
        b.tri(old[0], row[1], old[1])
        b.tri(old[0], row[0], row[1])
      }
      old = row
    }
  }
  b.sway = 0
  b.phase = 0
  b.kind = KIND.plain
}

/** Pads and flowers on the surface, and the stems that hold them. */
function lilies(b: Bag, deep: number, many: number, seed: number) {
  b.kind = KIND.leaf
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + seed
    const r = 0.8 * Math.sqrt(i) + 0.2 * hash(i + seed)
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const w = 0.5 + 0.4 * hash(i * 3 + seed)
    const tone = ink(['#5f9a3c', '#7db548', '#4a8a44'][i % 3])
    const rim = ink('#a9b04e')
    const y = deep + 0.13
    const mid = b.vert(x, y - 0.03, z, tone, 0.85)
    const ring: number[] = []
    // A slice is missing, as in every one of them.
    for (let k = 0; k <= 12; k++) {
      const q = a + 0.25 + (k / 12) * 5.8
      ring.push(
        b.vert(
          x + Math.cos(q) * w,
          y + 0.03 + 0.03 * Math.sin(k * 1.9),
          z + Math.sin(q) * w,
          k % 3 ? tone : rim,
          1.05,
        ),
      )
    }
    for (let k = 0; k < 12; k++) {
      b.tri(mid, ring[k + 1], ring[k])
      b.tri(mid, ring[k], ring[k + 1])
    }
    b.tube('#7a8a3c', x, y - 0.04, z, 0.03, x * 0.5, 0.1, z * 0.5, 0.04, 4)
    if (i % 4 !== 1) continue
    b.kind = KIND.plain
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 8; k++) {
        const q = (k / 8) * 6.283 + row * 0.4
        const [out, up] = [
          [0.26, 0.05],
          [0.18, 0.14],
          [0.09, 0.2],
        ][row]
        b.lump(
          ['#ffb3cf', '#ffd3e2', '#fff0f4'][row],
          x + 0.3 + Math.cos(q) * out,
          y + up + 0.03,
          z + Math.sin(q) * out,
          0.085,
          0.05,
          0.085,
          k,
          0,
        )
      }
    b.lump('#ffcf3a', x + 0.3, y + 0.26, z, 0.08, 0.06, 0.08, 1, 1)
    b.kind = KIND.leaf
  }
  b.kind = KIND.plain
}

/** River stones: round, piled up, and green where the light falls on them. */
function boulders(b: Bag, size: number, seed: number) {
  b.wet = 1
  b.kind = KIND.rock
  for (let i = 0; i < 4; i++) {
    const a = i * 2.2 + seed
    const w = size * [1, 0.62, 0.45, 0.3][i]
    const r = i ? size * (0.85 + 0.2 * hash(i + seed)) : 0
    b.lump(
      STONES[(i + Math.floor(seed)) % 4],
      Math.cos(a) * r,
      w * 0.34,
      Math.sin(a) * r,
      w,
      w * (0.62 + 0.2 * hash(seed + i * 5)),
      w * 0.88,
      seed + i,
      2,
      SLIME[(i + Math.floor(seed)) % 3],
    )
  }
  b.wet = 0
  b.kind = KIND.plain
}

/** An old giant that the river took, roots and all. It lies along +x. */
function drowned(b: Bag, long: number, r: number, seed: number) {
  b.wet = 1
  b.kind = KIND.bark
  const n = 5
  const at = (u: number) =>
    [
      long * (u - 0.5),
      r * 0.55 + 0.9 * u + 0.25 * Math.sin(u * 5 + seed),
      0.5 * Math.sin(u * 3 + seed),
    ] as const
  const thick = (u: number) => r * (1 - 0.5 * u)
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n]
    b.tube('#6b5540', ...at(u), thick(u), ...at(v), thick(v), 14, i === n - 1)
  }
  // Roots at one end, claws of branches along the rest.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + seed
    const [y, z] = [Math.sin(a), Math.cos(a)]
    const l = r * (1.5 + hash(i + seed))
    const [x0, y0, z0] = at(0)
    const mid = [x0 - 0.5, y0 + y * l * 0.7, z0 + z * l * 0.7] as const
    b.tube('#5d4936', x0 + 0.3, y0, z0, r * 0.42, ...mid, r * 0.2, 7, false)
    b.tube(
      '#5d4936',
      ...mid,
      r * 0.2,
      x0 - 0.7 - 0.7 * hash(i),
      y0 + y * l * 1.25,
      z0 + z * l * 1.1,
      0.03,
      6,
      false,
    )
  }
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = at(0.25 + i * 0.13)
    const a = 0.5 + 1.1 * hash(i * 7 + seed)
    const s = i % 2 ? 1 : -1
    const l = 0.8 + 1.5 * hash(i + seed * 5)
    b.tube(
      '#6b5540',
      x,
      y,
      z,
      0.16,
      x + 0.4 * l,
      y + Math.sin(a) * l + r * 0.4,
      z + s * Math.cos(a) * l,
      0.05,
      7,
    )
  }
  b.kind = KIND.leaf
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = at(0.08 + i * 0.1)
    const w = r * (0.55 + 0.35 * hash(i * 3 + seed))
    b.lump(SLIME[i % 3], x, y + r * 0.66, z, w * 1.2, 0.16, w * 0.8, i, 1)
  }
  b.wet = 0
  b.kind = KIND.plain
}

/** Mixes everything drawn since `from` towards rust, silt and moss. */
function age(b: Bag, from: number, seed: number) {
  const rust = ink('#8a5a3c')
  const green = ink('#5f7f56')
  const silt = ink(MUD)
  const c = new T.Color()
  const pos = b.pos.raw
  const col = b.col.raw
  for (let i = from; i < b.pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]
    const n = noise2(x * 0.9 + z * 0.35 + seed, y * 0.8 + z * 0.6)
    const m = noise2(x * 0.5 - z * 0.5, y * 0.4 + seed)
    c.setRGB(col[i], col[i + 1], col[i + 2])
    c.lerp(rust, 0.35 + 0.5 * n)
    c.lerp(m > 0.5 ? green : silt, 0.25 + 0.9 * Math.abs(m - 0.5))
    col[i] = c.r
    col[i + 1] = c.g
    col[i + 2] = c.b
  }
}

/** Letters that never came. Some float, and some lie in the sand. */
function letters(b: Bag, many: number, wide: number, high: number, k: number) {
  for (let i = 0; i < many; i++) {
    const [p, q, r] = [hash(i * 3 + k), hash(i * 5 + k), hash(i * 7 + k)]
    const lies = i % 3 > 0
    const y = lies ? 0.06 + 0.02 * (i % 5) : 0.5 + high * r
    const tilt = lies ? { x: 0.12 * q, y: p * 6 } : { x: p * 2, y: q * 6, z: r }
    const [x, z] = [(p - 0.5) * wide, (q - 0.5) * wide]
    b.sway = lies ? 0 : 0.4
    b.phase = r
    b.box(i % 2 ? '#fff6e4' : '#f3e3c4', x, y, z, 0.62, 0.03, 0.42, tilt)
    // The seals are red and green, as they were that December.
    const seal = i % 4 < 2 ? '#d8322a' : '#2f8f4f'
    b.box(seal, x, y + 0.012, z, 0.13, 0.03, 0.13, tilt)
  }
  b.sway = 0
  b.phase = 0
}

/** The mail car broke open, so one can look inside. */
function mailCar(b: Bag, far: boolean) {
  b.kind = KIND.planks
  const [w, h, l] = [1.55, 3, 4.6]
  const wood = ['#8a4a3a', '#7d4236', '#94523f']
  // Boards one by one. Some are gone.
  for (let i = 0; i < 18; i++) {
    const z = -l + 0.26 + i * 0.52
    for (const s of [-1, 1]) {
      const door = s < 0 && Math.abs(z) < 1.35
      if (door || hash(i * 3 + s) > 0.88) continue
      const top = h * (hash(i * 7 + s) > 0.86 ? 0.62 : 1)
      b.box(wood[i % 3], s * w, 0.7 + top / 2, z, 0.12, top, 0.48)
    }
    if (hash(i * 11) < 0.86)
      b.box(
        wood[(i + 1) % 3],
        0,
        3.86 - 0.02 * (i % 3),
        z,
        w * 2 + 0.5,
        0.12,
        0.5,
        { z: 0.04 * (hash(i) - 0.5) },
      )
  }
  b.box('#5d4030', 0, 0.62, 0, w * 2 + 0.2, 0.2, l * 2)
  for (const z of [-l, l]) b.box('#7d4236', 0, 0.7 + h / 2, z, w * 2, h, 0.12)
  b.kind = KIND.metal
  for (const s of [-1, 1]) {
    b.box('#5a4a40', s * (w + 0.06), 0.8, 0, 0.12, 0.24, l * 2 + 0.1)
    b.box('#5a4a40', s * (w + 0.06), 3.66, 0, 0.12, 0.2, l * 2 + 0.1)
    for (const z of [-3.1, 3.1]) {
      b.tube('#5a4a40', s * 0.9, 0.42, z, 0.56, s * 1.06, 0.42, z, 0.56, 14)
      b.tube('#7a5a44', s * 1.06, 0.42, z, 0.2, s * 1.14, 0.42, z, 0.14, 10)
    }
  }
  if (far) return
  // Pigeonholes and sacks, and a lantern that somebody keeps alight.
  b.kind = KIND.wood
  for (let i = 0; i < 5; i++)
    b.box('#a9744a', w - 0.3, 1 + i * 0.6, 0, 0.5, 0.07, 3.6)
  for (let i = 0; i < 7; i++)
    b.box('#a9744a', w - 0.3, 2.2, -1.8 + i * 0.6, 0.5, 2.4, 0.07)
  b.kind = KIND.plain
  for (let i = 0; i < 18; i++)
    b.box(
      ['#fff6e4', '#f3d9a4', '#ffe9ec'][i % 3],
      w - 0.42,
      1.18 + (i % 4) * 0.6,
      -1.5 + ((i * 7) % 6) * 0.6,
      0.3,
      0.26,
      0.4,
      { x: 0.2 * (hash(i) - 0.5) },
    )
  b.kind = KIND.fabric
  for (const [x, z, k] of [
    [-0.3, 2.4, 0.62],
    [0.4, 2.9, 0.7],
    [-0.2, -2.5, 0.66],
    [-2.6, 2.4, 0.7],
    [-2.9, -2.2, 0.55],
  ]) {
    const y = (x < -1 ? 0 : 0.72) + k * 0.7
    b.lump('#c9b58a', x, y, z, k, k * 0.85, k, x * 7, 2)
    b.tube('#c9b58a', x, y + k * 0.7, z, k * 0.3, x, y + k, z, k * 0.46, 9)
    b.tube(
      '#d8322a',
      x,
      y + k * 0.68,
      z,
      k * 0.36,
      x,
      y + k * 0.76,
      z,
      k * 0.36,
      9,
    )
  }
  b.kind = KIND.bulb
  b.glow = 1
  b.lump('#ffcf6a', -0.5, 2.75, 1, 0.17, 0.22, 0.17, 1, 2)
  b.glow = 0
  b.kind = KIND.metal
  b.tube('#c9a04a', -0.5, 2.95, 1, 0.2, -0.5, 3.1, 1, 0.06, 10)
  b.tube('#c9a04a', -0.5, 2.46, 1, 0.2, -0.5, 2.54, 1, 0.2, 10)
  b.tube('#5a4a40', -0.5, 3.1, 1, 0.02, -0.5, 3.8, 1, 0.02, 4)
  b.kind = KIND.plain
}

/** What is left of the first bridge, and the rails that hang from it. */
function ruin(b: Bag, high: number) {
  b.kind = KIND.wood
  for (const [z, k] of [
    [-4, 1],
    [2, 0.72],
    [8, 0.4],
  ]) {
    const top = high * k
    for (const s of [-1, 1]) {
      const low = s * 2.6
      b.tube('#6b5540', low, -0.3, z, 0.34, s * 1.3, top, z + 0.3 * s, 0.26, 10)
      b.kind = KIND.leaf
      b.lump('#5c8a5a', s * 2.3, high * 0.22, z, 0.5, 0.8, 0.5, z + s, 1)
      b.kind = KIND.wood
    }
    for (let y = 1.4; y < top - 1; y += 2.6)
      b.box('#5d4936', 0, y, z + 0.32, 5 - (y / high) * 2, 0.34, 0.16, {
        z: 0.22 * Math.sign(Math.sin(y * 5)),
      })
    if (k > 0.5)
      b.box('#6b5540', 0, top, z, 3.9, 0.42, 0.5, { z: k < 1 ? 0.2 : 0 })
  }
  // The rails bend down to where the engine lies.
  const sag = (u: number) => high - (high - 0.6) * u ** 2.6
  b.kind = KIND.metal
  for (const s of [-0.9, 0.9]) {
    let old: [number, number, number] = [s, high + 0.3, -8]
    for (let i = 1; i <= 9; i++) {
      const u = i / 9
      const next: typeof old = [
        s + 0.7 * u * u * Math.sin(u * 4 + s),
        sag(u) + 0.3,
        -8 + 19 * u,
      ]
      b.tube('#8a6a54', ...old, 0.1, ...next, 0.1, 6)
      old = next
    }
  }
  b.kind = KIND.wood
  for (let i = 0; i < 7; i++) {
    const u = i / 7
    b.box('#6b5540', 0, sag(u) + 0.12, -7.6 + 19 * u, 2.9, 0.18, 0.34, {
      x: 1.1 * u * u,
      y: 0.12 * Math.sin(i * 3),
    })
  }
  b.kind = KIND.plain
}

/** Staves, iron, and a lid that will not shut any more. */
function chest(b: Bag) {
  b.wet = 1
  b.kind = KIND.wood
  const tones = ['#9c6240', '#8a5232', '#a56b45']
  for (let i = 0; i < 4; i++)
    for (const z of [-0.6, 0.6])
      b.box(tones[i % 3], 0, 0.16 + i * 0.25, z, 1.9, 0.23, 0.12)
  for (const x of [-0.94, 0.94]) b.box('#8a5232', x, 0.53, 0, 0.12, 0.98, 1.2)
  // The lid is half a barrel, thrown back.
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI
    const [y, z] = [1.42 + 0.56 * Math.cos(a), -0.86 - 0.5 * Math.sin(a)]
    b.box(tones[i % 3], 0, y, z, 1.9, 0.3, 0.1, { x: Math.PI / 2 - a })
  }
  b.kind = KIND.metal
  for (const x of [-0.7, 0.7])
    for (const z of [-0.68, 0.68])
      b.box('#5a5c66', x, 0.53, z, 0.16, 1.02, 0.05)
  b.box('#c9a04a', 0, 0.86, 0.7, 0.34, 0.36, 0.08)
  b.wet = 0
  b.glow = 0.55
  b.kind = KIND.plain
  b.lump('#ffc531', 0, 0.98, 0, 0.82, 0.3, 0.46, 3, 2)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const spilt = i > 15
    const r = spilt ? 1 + 0.5 * hash(i) : 0.62 * Math.sqrt(hash(i))
    const x = Math.cos(a) * r
    const y = spilt ? 0.05 : 1.24 - r * 0.2
    const z = spilt ? 0.9 + 0.6 * hash(i * 3) : Math.sin(a) * r * 0.6
    b.tube('#ffd75a', x, y, z, 0.13, x + 0.02, y + 0.04, z + 0.02, 0.13, 10)
  }
  b.lump('#ff5a7a', 0.35, 1.3, 0.1, 0.12, 0.12, 0.12, 2, 0)
  b.lump('#5ad0ff', -0.3, 1.28, 0.16, 0.1, 0.1, 0.1, 4, 0)
  b.glow = 0
}

/** Pebbles in drifts, along the way that everybody takes. */
function pebbles(b: Bag, seed: number) {
  b.wet = 1
  b.kind = KIND.rock
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + seed
    const r = 0.5 * Math.sqrt(i)
    const w = 0.1 + 0.14 * hash(i + seed)
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 1.6]
    b.lump(STONES[i % 4], x, w * 0.2, z, w * 1.3, w * 0.6, w, i, 1)
  }
  b.wet = 0
  b.kind = KIND.plain
}

export function* riverbed(stage: Stage): Steps<void> {
  const { track, plot, caps } = stage
  /** A place on the sand: `lat` to the right, with a turn of its own. */
  const bed = (s: number, lat: number, turn = 0): Site => {
    const o = stage.onRoad(s, lat)
    return { ...o, yaw: o.yaw + turn }
  }
  const near = (at: Site, draw: (b: Bag) => void, scale = 1, tilt = 0) =>
    stage.close(at, draw, scale, 0, tilt)
  const hulk = (
    at: Site,
    draw: (b: Bag, far: boolean) => void,
    tilt: number,
    seed: number,
  ) =>
    plot.at(at.s).forEach((b, level) => {
      b.place(at.x, at.y, at.z, at.yaw, 1, tilt)
      b.wet = 1
      const from = b.pos.length
      draw(b, level === 1)
      age(b, from, seed)
      b.wet = 0
      b.home()
      b.kind = KIND.plain
    })

  // ---- The night mail
  hulk(
    bed(WRECK.s, WRECK.lat, 0.42),
    (b, far) => {
      const from = b.pos.length
      engine(b, far, '#2c6a72', '#b0382f')
      // On its side a little, with its nose in the sand.
      b.rework(from, (v) => {
        v.set(v.x * 0.97 + v.y * 0.24, v.y * 0.97 - v.x * 0.24, v.z)
        v.y -= 0.35 + Math.max(0, v.z) * 0.13
      })
    },
    0,
    3,
  )
  yield 'engine'
  hulk(bed(MAIL.s, MAIL.lat, 0.2), mailCar, -0.07, 8)
  near(bed(MAIL.s - 1, MAIL.lat - 4.4), (b) => letters(b, 34, 6.4, 3, 1))
  near(bed(MAIL.s - 9, MAIL.lat - 2.2), (b) => letters(b, 16, 6, 4, 9))
  const door = bed(MAIL.s, MAIL.lat - 1.72, 0.2 - Math.PI / 2)
  stage.letter(
    door,
    'U.S. MAIL 1911',
    4.35,
    0.1,
    4.2,
    0.72,
    shopSign('#7d2f2a'),
  )
  stage.lamp(bed(MAIL.s, MAIL.lat - 1.6), '#ffc46a', 9, 1.3, 2.4)
  if (!caps.phone)
    stage.stand(bed(WRECK.s - 5, 14.4, 0.32), (b) => {
      b.wet = 1
      ruin(b, 12.4)
      b.wet = 0
    })
  yield 'mail'

  // ---- Signs, for all who can read under water
  const boards: [s: number, lat: number, text: string, back: string][] = [
    [724, 13.4, 'NO WET PAINT', '#2f6f8f'],
    [776, -13.6, 'SALMON CROSSING', '#b0382f'],
    [896, -12.4, 'MIND THE DRAIN', '#2f6f8f'],
    [936, 12.6, 'AIR: NEXT EXIT', '#2f8f4f'],
  ]
  for (const [s, lat, text, back] of boards) {
    const at = bed(s, lat, lat < 0 ? 0.35 : -0.35)
    stage.letter(at, text, 2.35, 0.14, 4.6, 0.95, shopSign(back))
    stage.stand(at, (b) => {
      b.wet = 1
      for (const x of [-1.8, 1.8]) {
        b.kind = KIND.wood
        b.tube('#6b5540', x, -0.4, 0, 0.17, x * 1.03, 3.1, 0, 0.14, 9)
        b.kind = KIND.leaf
        b.lump(SLIME[1], x, 0.2, 0, 0.42, 0.34, 0.42, s + x, 1)
      }
      b.kind = KIND.wood
      b.box('#5d4936', 0, 2.35, 0.03, 4.9, 1.2, 0.12)
      b.wet = 0
    })
  }
  for (const [s, lat] of [
    [778, -12.6],
    [876, 10],
    [918, -10.6],
  ])
    near(bed(s, lat, s), chest, 1.15, 0.07)
  yield 'chests'
  if (!caps.plants) return

  // ---- Trunks, stones and weed, thick at the walls and thin at the road
  for (const [s, lat, turn, long, k] of [
    [716, -13.4, 0.5, 11, 1],
    [752, 13.2, -0.35, 13, 2],
    [830, -11.6, 0.3, 10, 3],
    [904, 12.4, 2.7, 11, 4],
    [944, -11.4, 0.2, 9, 5],
  ])
    near(bed(s, lat, turn + Math.PI / 2), (b) => drowned(b, long, 0.75, k))
  yield 'trunks'
  let n = 0
  for (let s = 710; s < 956; s += 3) {
    const p = track.samples[s >> 1]
    for (const side of [-1, 1]) {
      const wide = reach(p, side)
      const grove = noise2(s / 17 + side * 9, 4.4)
      // Nothing hides the mail.
      const post = side > 0 && s > WRECK.s - 8 && s < MAIL.s + 7
      const busy = post ? 0.12 : 0.35 + 1.3 * Math.max(0, grove - 0.3)
      const depth = (lat: number) => -(p.y - p.ny * lat)
      for (let i = 0; i < 4; i++) {
        n++
        const luck = hash(n * 1.37)
        if (luck > busy) continue
        const lat = side * (wide - 0.3 - 5.2 * hash(n * 2.3) ** 1.6)
        const high = 2.4 + 5 * grove * hash(n * 7)
        near(bed(s + 3 * hash(n * 5.1), lat, luck * 30), (b) =>
          ribbons(b, Math.min(depth(lat) * 0.86, high), i % 2 ? 6 : 9, n),
        )
      }
      if (n % 5 < 2 && busy > 0.2) {
        const lat = side * (wide - 0.4 - 1.6 * hash(n * 3.3))
        near(bed(s, lat, n), (b) => boulders(b, 0.6 + 1.2 * hash(n * 9), n))
      }
      if (hash(n * 4.7) < 0.5)
        near(bed(s, side * wide * (0.28 + 0.5 * hash(n * 6.1)), n), (b) =>
          pebbles(b, n),
        )
      if (hash(n * 8.3) < 0.4)
        near(bed(s, side * (wide - 1 - 3 * hash(n * 2.9)), n), (b) =>
          b.stamp(PLANTS.weed, { turn: n, size: 1 + 1.6 * hash(n) }),
        )
      // Lilies where the river has calmed down.
      if (s > 872 && s % 12 < 3) {
        const lat = side * (wide - 1.4 - 1.6 * hash(n))
        near(bed(s, lat, n), (b) => lilies(b, depth(lat), 5 + (n % 5), n))
      }
    }
    if (s % 24 < 3) yield 'river bed'
  }
}
