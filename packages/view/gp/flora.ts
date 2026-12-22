import { spanOf } from '../../gp/track'
import type { GpTrack } from '../../gp/types'
import { bankAt, type Land, reach } from './land'
import { type Bag, hash, ink, KIND } from './mesh'
import type { GpCaps } from './quality'
import type { Plot } from './world'

const FIRS = [
  ['#1c5c46', '#22704f', '#2c8558', '#3d9c62'],
  ['#1d6450', '#237a5a', '#2d9066', '#46a873'],
  ['#3a6a38', '#4a8040', '#5f9748', '#7fb052'],
]
const FALL = [
  ['#d9602c', '#f08a35'],
  ['#e0a02e', '#f5c44a'],
  ['#c9452f', '#e56a3c'],
]

function fir(b: Bag, tall: number, wide: number, tone: number, far: boolean) {
  const c = FIRS[tone % FIRS.length]
  b.kind = KIND.wood
  if (!far) b.tube('#6e4630', 0, -0.6, 0, 0.3, 0, tall * 0.3, 0, 0.2, 4, false)
  b.kind = KIND.leaf
  const tiers = far ? 2 : 4
  const sides = far ? 5 : 7
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    b.sway = 0.08 + u * 0.16
    b.cone(
      c[far ? i * 2 : i],
      0,
      tall * (0.17 + u * 0.76),
      0,
      wide * (1 - u * 0.82),
      tall * (far ? 0.6 - u * 0.12 : 0.4 - u * 0.11),
      sides,
      i * 0.9 + b.phase * 6,
    )
  }
  b.sway = 0
}

function maple(b: Bag, tall: number, tone: number, far: boolean, seed: number) {
  const c = FALL[tone % FALL.length]
  b.kind = KIND.wood
  if (!far)
    b.tube('#7a5136', 0, -0.5, 0, 0.26, 0, tall * 0.5, 0, 0.16, 5, false)
  b.kind = KIND.leaf
  b.sway = 0.14
  if (far) {
    // A faceted crown: wide in the middle, dark below.
    const lit = ink(c[1])
    const mid = ink(c[0])
    const top = b.vert(0, tall * 1.02, 0, lit, 1.1)
    const foot = b.vert(0, tall * 0.26, 0, mid, 0.62)
    const ring = [0, 1, 2, 3, 4].map((k) => {
      const a = seed + (k / 5) * Math.PI * 2
      const r = tall * (0.32 + 0.12 * hash(seed + k))
      const y = tall * (0.56 + 0.14 * hash(seed * 2 + k))
      return b.vert(Math.cos(a) * r, y, Math.sin(a) * r, mid, 0.95)
    })
    ring.forEach((v, k) => {
      const w = ring[(k + 1) % 5]
      b.tri(top, w, v)
      b.tri(foot, v, w)
    })
  } else {
    b.lump(
      c[0],
      0,
      tall * 0.62,
      0,
      tall * 0.4,
      tall * 0.34,
      tall * 0.4,
      seed,
      0,
      c[1],
    )
    b.lump(
      c[1],
      tall * 0.22,
      tall * 0.84,
      0.1,
      tall * 0.26,
      tall * 0.22,
      tall * 0.26,
      seed + 3,
    )
  }
  b.sway = 0
}

function cedar(
  b: Bag,
  tall: number,
  thick: number,
  far: boolean,
  seed: number,
) {
  b.kind = KIND.wood
  const n = far ? 5 : 9
  b.tube('#a35f3f', 0, -0.8, 0, thick * 1.5, 0, 2.2, 0, thick, n, false)
  b.tube('#96563a', 0, 2.2, 0, thick, 0, tall * 0.92, 0, thick * 0.36, n, false)
  b.kind = KIND.leaf
  const rows = far ? 3 : 5
  for (let i = 0; i < rows; i++) {
    const u = i / rows
    b.sway = 0.1
    b.cone(
      FIRS[1][Math.min(3, i)],
      0,
      tall * (0.4 + u * 0.5),
      0,
      thick * (4.4 - u * 2.8),
      tall * 0.2,
      far ? 5 : 8,
      seed + i,
      0.55,
    )
  }
  b.sway = 0
}

function fern(b: Bag, size: number, seed: number) {
  b.kind = KIND.leaf
  for (let i = 0; i < 5; i++) {
    const a = seed + i * 1.257
    const x = Math.cos(a) * size
    const z = Math.sin(a) * size
    const c = i % 2 ? '#5cb84a' : '#479c3f'
    b.sway = 0
    const p = b.vert(-z * 0.16, 0, x * 0.16, ink(c), 0.7)
    const q = b.vert(z * 0.16, 0, -x * 0.16, ink(c), 0.7)
    b.sway = 0.12
    const m = b.vert(x * 0.6 - z * 0.2, size * 0.7, z * 0.6 + x * 0.2, ink(c))
    const k = b.vert(x * 0.6 + z * 0.2, size * 0.7, z * 0.6 - x * 0.2, ink(c))
    const tip = b.vert(x * 1.2, size * 0.42, z * 1.2, ink(c), 1.15)
    b.idx.push(p, k, q, p, m, k, m, tip, k, p, q, k, p, k, m, m, k, tip)
  }
  b.sway = 0
}

function flower(b: Bag, seed: number) {
  const tones = ['#ff6f91', '#ffd23f', '#ffffff', '#b78cff', '#ff8a3d']
  b.kind = KIND.plain
  for (let i = 0; i < 4; i++) {
    const x = (hash(seed + i) - 0.5) * 1.9
    const z = (hash(seed + i * 2.3) - 0.5) * 1.9
    b.sway = 0.05
    b.cone(tones[Math.floor(hash(seed) * 5)], x, 0.25, z, 0.17, 0.2, 4, i, 0.9)
  }
  b.sway = 0
}

function weed(b: Bag, tall: number, seed: number) {
  b.kind = KIND.leaf
  b.wet = 1
  for (let i = 0; i < 4; i++) {
    const a = seed + i * 1.6
    const x = Math.cos(a) * 0.5
    const z = Math.sin(a) * 0.5
    const c = ink(i % 2 ? '#3f9c6a' : '#6fbf5a')
    let l = b.vert(x - 0.14, -0.1, z, c, 0.6)
    let r = b.vert(x + 0.14, -0.1, z, c, 0.6)
    for (let k = 1; k <= 3; k++) {
      b.sway = 0.13 * k
      const h = (tall * k) / 3
      const w = k === 3 ? 0.01 : 0.14
      const nl = b.vert(x - w, h, z + k * 0.06, c, 0.7 + k * 0.14)
      const nr = b.vert(x + w, h, z + k * 0.06, c, 0.7 + k * 0.14)
      b.idx.push(l, r, nr, l, nr, nl, l, nr, r, l, nl, nr)
      l = nl
      r = nr
    }
  }
  b.sway = 0
  b.wet = 0
}

type Spot = { s: number; lat: number; r: number }

export function buildFlora(
  track: GpTrack,
  land: Land,
  plot: Plot,
  caps: GpCaps,
  /** Ground kept clear for buildings: station, lateral, radius. */
  clear: readonly Spot[],
) {
  const n = track.samples.length
  const keep = clear.map((c) => {
    const p = track.samples[Math.round(c.s / 2) % n]
    return { x: p.x - p.nx * c.lat, z: p.z - p.nz * c.lat, r: c.r }
  })
  const taken: number[] = []
  const free = (x: number, z: number, gap: number) => {
    for (const k of keep) if (Math.hypot(k.x - x, k.z - z) < k.r) return false
    for (let i = 0; i < taken.length; i += 2)
      if (Math.hypot(taken[i] - x, taken[i + 1] - z) < gap) return false
    return true
  }
  const timber = spanOf(track, 'timber')
  const climb = spanOf(track, 'climb')
  const gorge = spanOf(track, 'gorge')
  const trestle = spanOf(track, 'trestle')

  const tree = (x: number, z: number, seed: number, close: boolean) => {
    const y = land.height(x, z)
    if (y < -5) return
    const hit = land.nearest(x, z)
    const s = hit.p.s
    const wood = s >= timber.s0 && s < trestle.s1
    const autumn = hash(seed * 1.9) < (wood ? 0.12 : 0.2)
    const tall = (autumn ? 6.5 : 9) + hash(seed * 3.3) * (autumn ? 3 : 7)
    const wide = tall * (0.25 + hash(seed * 5.1) * 0.07)
    const tone = Math.floor(hash(seed * 7.7) * 3)
    land.cast(x, z, wide * 1.15, tall * 0.42, 0.42)
    taken.push(x, z)
    plot.at(s).forEach((b, level) => {
      const far = level === 1
      // Every other distant tree is enough to fill a hillside.
      if (far && !close && hash(seed * 9.1) < 0.35) return
      b.phase = hash(seed * 2.1)
      b.place(x, y, z, hash(seed) * 6, 1)
      if (autumn) maple(b, tall, tone, far, seed)
      else fir(b, tall, wide, tone, far)
      b.home()
      b.kind = KIND.plain
    })
  }

  // A line of trees close behind the fences.
  let seed = 1
  for (let i = 0; i < n; i += 5)
    for (const side of [-1, 1]) {
      const p = track.samples[i]
      seed += 1.37
      const dense =
        (p.s >= timber.s0 && p.s < timber.s1) ||
        (p.s >= climb.s0 && p.s < climb.s1)
      if (hash(seed) > (dense ? 0.86 : 0.5) * caps.trees) continue
      if (p.s >= 650 && p.s < gorge.s0) continue
      const drop = bankAt(p, side) - p.y
      const out = drop > 1.4 ? 5 + hash(seed * 3) * 5 : 6 + hash(seed * 3) * 9
      const lat = side * (reach(p, side) + out + (drop < -3 ? 8 : 0))
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 4.5 || !free(x, z, 3.4)) continue
      tree(x, z, seed, true)
    }
  // Woods beyond.
  const want = Math.round(caps.woods * caps.trees)
  for (let k = 0, made = 0; k < want * 9 && made < want; k++) {
    seed += 1.71
    const x = land.x0 - 62 + hash(seed) * (land.x1 - land.x0 + 124)
    const z = land.z0 - 62 + hash(seed * 1.3) * (land.z1 - land.z0 + 124)
    const hit = land.nearest(x, z)
    if (hit.d < 9 || hit.d > 74) continue
    const inside = x > land.x0 && x < land.x1 && z > land.z0 && z < land.z1
    // Meadows inside the loop, thick woods outside it.
    if (inside && hash(seed * 4.7) < 0.62) continue
    if (!free(x, z, 5)) continue
    tree(x, z, seed, false)
    made++
  }

  // The great cedars that split the road, and a few more in the timber.
  for (const b of track.blocks) {
    if (b.look !== 'cedar') continue
    for (let k = 0; k < 4; k++) {
      const s = b.s0 + 9 + (k * (b.s1 - b.s0 - 18)) / 3
      const p = track.samples[Math.round(s / 2)]
      const lat = (b.lat0 + b.lat1) / 2
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      land.cast(x, z, 4.2, 5, 0.3)
      plot.at(s).forEach((bag, level) => {
        bag.phase = k / 4
        bag.place(x, p.y + 0.6, z, k)
        cedar(bag, 30 + (k % 2) * 7, 1.15 + (k % 2) * 0.22, level === 1, k)
        bag.home()
        bag.kind = KIND.plain
      })
    }
  }
  for (const [s, lat] of [
    [182, -17],
    [222, 17],
    [236, -18],
    [308, 17],
    [326, 18],
    [348, -17],
    [536, -17],
  ]) {
    const p = track.samples[s / 2]
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    if (land.nearest(x, z).d < 3) continue
    land.cast(x, z, 5, 8, 0.4)
    plot.at(s).forEach((bag, level) => {
      bag.place(x, land.height(x, z), z, s)
      cedar(bag, 27 + hash(s) * 9, 1.2, level === 1, s)
      bag.home()
      bag.kind = KIND.plain
    })
  }

  // Undergrowth is only worth drawing up close.
  for (let i = 0; i < n; i += 2)
    for (const side of [-1, 1]) {
      const p = track.samples[i]
      seed += 1.93
      if (hash(seed) > 0.62 * caps.plants) continue
      const [near] = plot.at(p.s)
      if (p.level < 0) {
        if (p.s < 712 || p.s > 948) continue
        const lat = side * (reach(p, side) - 0.6 - hash(seed * 3) * 4)
        near.phase = hash(seed * 5)
        near.place(p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat, 0)
        if (hash(seed * 7) < 0.7) weed(near, 1.6 + hash(seed * 9) * 2.6, seed)
        else {
          near.wet = 1
          near.kind = KIND.rock
          near.lump('#8f8a72', 0, 0.2, 0, 1.1, 0.7, 0.9, seed, 0, '#7f9a68')
          near.wet = 0
        }
        near.home()
        near.kind = KIND.plain
        continue
      }
      if (p.s >= 640 && p.s < 700) continue
      if (p.s >= trestle.s0 && p.s < trestle.s1) continue
      const drop = bankAt(p, side) - p.y
      if (drop > 1.4) {
        // Ferns and moss at the foot of a rock face.
        const lat = side * (reach(p, side) - 0.25)
        near.phase = hash(seed * 5)
        near.place(p.x - p.nx * lat, p.y - p.ny * lat, p.z - p.nz * lat)
        fern(near, 0.5 + hash(seed * 3) * 0.4, seed)
        near.home()
        near.kind = KIND.plain
        continue
      }
      const lat = side * (reach(p, side) + 1.4 + hash(seed * 3) * 3.4)
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 0.9) continue
      near.phase = hash(seed * 5)
      near.place(x, p.y - p.ny * lat - 0.2, z)
      const kind = hash(seed * 7)
      if (drop < -1.4 || kind < 0.4) fern(near, 0.55 + kind * 0.6, seed)
      else if (kind < 0.85) flower(near, seed)
      else {
        near.kind = KIND.rock
        near.lump('#8a7d80', 0, 0.1, 0, 0.9, 0.6, 0.8, seed, 0, '#5aa843')
      }
      near.home()
      near.kind = KIND.plain
    }
}
