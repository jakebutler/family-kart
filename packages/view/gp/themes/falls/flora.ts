import { spanOf } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { PLANTS } from '../../foliage'
import { type Bag, hash, KIND, noise2 } from '../../mesh'
import { flower, weed } from '../../plants'
import { Grove, type Stage } from '../../stage'
import type { Steps } from '../../steps'
import {
  inField,
  isOpen,
  ledges,
  pathAt,
  POND,
  turfAt,
  wooded,
  zoneOf,
} from './ground'
import { CLEARINGS } from './props'
import { FALLS_ALL } from './cascade'
import {
  birch,
  bush,
  giant,
  maple,
  mossRock,
  nurseLog,
  roots,
  spruce,
  stump,
  swordFern,
  toadstools,
} from './trees'

/** Where turf comes down from a rock to the road. */
const BANKS: [s0: number, s1: number, side: number][] = [
  [506, 530, -1],
  [330, 366, 1],
  [172, 192, 1],
]
/** Metres between trees in the deep woods. */
const GAP = 6.4

export function* plant(stage: Stage): Steps<void> {
  const { track, land, plot, caps } = stage
  plot.turf.tip = '#a3b25c'
  plot.turf.height = 1.2
  plot.turf.flowers = ['#8d7be0', '#fff8ea', '#ff7a4a', '#ffd23f']
  const grove = new Grove(stage, CLEARINGS)
  const timber = spanOf(track, 'timber')
  const climb = spanOf(track, 'climb')
  const trestle = spanOf(track, 'trestle')
  const inTimber = (s: number) => s >= timber.s0 + 4 && s < timber.s1

  /**
   * `fine` 2 stands by the road, 0 on a distant hill. The tree takes its place
   * at once, and is drawn when its turn comes.
   */
  const waiting: (() => void)[] = []
  const tree = (x: number, z: number, seed: number, fine: 0 | 1 | 2) => {
    const y = land.height(x, z)
    if (y < POND.y + 0.8 || isOpen(x, z)) return
    const hit = land.nearest(x, z)
    const { s } = hit.p
    const w = wooded(x, z)
    const dice = hash(seed * 1.9)
    const town = s > 1100 || s < 170
    const golden = w < 0.5 && dice < (fine ? 0.34 : 0.16)
    const red = !golden && dice > (town ? 0.72 : 0.88) && fine > 0
    const tone = Math.floor(hash(seed * 7.7) * 4)
    const tall = red
      ? 6.5 + hash(seed * 3.3) * 3
      : golden
        ? 7.5 + hash(seed * 3.3) * 4
        : 8.5 + hash(seed * 3.3) * 8.5 + (inTimber(s) ? 3 : 0)
    const wide = tall * (0.23 + hash(seed * 5.1) * 0.07)
    land.cast(x, z, wide * 1.15, tall * 0.42, 0.42)
    grove.take(x, z)
    const draw = (b: Bag, f: 0 | 1 | 2) => {
      b.phase = hash(seed * 2.1)
      b.place(x, y, z, hash(seed) * 6, 1)
      if (golden) birch(b, tall, f, seed)
      else if (red) maple(b, tall, tone, f, seed)
      else spruce(b, tall, wide, tone, fine, seed)
      b.home()
    }
    const [near, far] = plot.at(s)
    waiting.push(() => {
      draw(near, fine)
      // From afar only the first row keeps its branches.
      if (fine > 1 || hash(seed * 9.1) < 0.45) draw(far, hit.d < 12 ? 1 : 0)
    })
  }
  function* raise(name: string): Steps<void> {
    for (const [i, draw] of waiting.entries()) {
      draw()
      if (i % 12 === 11) yield name
    }
    waiting.length = 0
    yield name
  }

  const old = (
    x: number,
    z: number,
    y: number,
    s: number,
    tall: number,
    r: number,
    seed: number,
  ) => {
    land.cast(x, z, 5, 8, 0.4)
    grove.take(x, z)
    plot.at(s).forEach((bag, level) => {
      bag.phase = hash(seed)
      bag.place(x, y, z, seed)
      giant(bag, tall, r, level === 1, seed)
      bag.home()
    })
  }

  // The great cedars that split the road.
  for (const b of track.blocks) {
    if (b.look !== 'cedar') continue
    for (let k = 0; k < 4; k++) {
      const s = b.s0 + 9 + (k * (b.s1 - b.s0 - 18)) / 3
      const p = stage.sample(s)
      const lat = (b.lat0 + b.lat1) / 2
      old(
        p.x - p.nx * lat,
        p.z - p.nz * lat,
        p.y + 0.7,
        s,
        33 + (k % 2) * 6,
        1.12 + (k % 2) * 0.1,
        k * 1.7 + 1,
      )
      if (k === 3) continue
      const q = stage.sample(s + 7)
      const [near] = plot.at(s)
      near.place(q.x, q.y + 0.75, q.z, q.yaw + 1.4)
      if (k === 1) toadstools(near, 0, 0, 0, 5, 3)
      else swordFern(near, 1.2, k + 2)
      near.home()
    }
    yield 'cedars'
  }
  // Old growth on both rims of the timber run, and by the climb.
  for (let i = 0; i < 40; i++) {
    const s = i < 34 ? 180 + i * 5.1 : 524 + (i - 34) * 18
    const side = i % 2 ? 1 : -1
    if (i >= 34 && side > 0) continue
    const p = stage.sample(s)
    const lat = side * (reach(p, side) + 7.5 + hash(i * 3.7) * 8)
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    if (land.nearest(x, z).d < 6.4 || !grove.free(x, z, 5)) continue
    old(
      x,
      z,
      land.height(x, z),
      p.s,
      27 + hash(i) * 12,
      1 + hash(i * 5) * 0.5,
      i * 1.3 + 0.4,
    )
    if (i % 4 === 3) yield 'old trees'
  }

  // A line of trees close behind the fences.
  const drop = (p: GpSample, side: number) => land.bank(p, side) - p.y
  let seed = grove.line({
    density(p, side) {
      if (p.s >= 640 && p.s < 700 && side > 0) return 0
      // The town and the mill yard have better things to show.
      if (p.s < 168 || p.s > 1150 || (p.s > 960 && p.s < 1070)) return 0.12
      if (p.s >= trestle.s0 && p.s < trestle.s1 - 20) return 0.2
      if (inTimber(p.s) || (p.s >= climb.s0 && p.s < climb.s1)) return 0.95
      return 0.55
    },
    out(p, side, seed) {
      const d = drop(p, side)
      const wall = zoneOf(p, side)
      return d > 1.4
        ? (wall === 'gorge' || wall === 'climb' ? 9.5 : 6.4) +
            hash(seed * 3) * 4
        : 6 + hash(seed * 3) * 9 + (d < -3 ? 8 : 0)
    },
    tree: (x, z, seed) => tree(x, z, seed, 2),
  })
  yield 'places by the road'
  yield* raise('trees by the road')

  // The woods beyond: thick on the hills, in groves inside the loop.
  const m = 150
  const step = caps.phone ? GAP * 1.6 : GAP / Math.sqrt(caps.trees)
  for (let gz = land.z0 - m; gz < land.z1 + m; gz += step) {
    for (let gx = land.x0 - m; gx < land.x1 + m; gx += step) {
      seed += 1.71
      const x = gx + (hash(seed) - 0.5) * step * 0.9
      const z = gz + (hash(seed * 1.3) - 0.5) * step * 0.9
      const { d, p } = land.nearest(x, z)
      if (d < 9 || d > 160 || inField(x, z)) continue
      const inside = x > land.x0 && x < land.x1 && z > land.z0 && z < land.z1
      const deep = inside && inTimber(p.s) && d < 34
      // From afar a few taller trees do for many.
      if (d > 90 && hash(seed * 2.9) < 0.45) continue
      if (!deep && wooded(x, z) < (inside ? 0.545 : 0.43)) continue
      if (!grove.free(x, z, 3.2)) continue
      tree(x, z, seed, d < 26 ? 2 : d < 66 ? 1 : 0)
    }
    yield* raise('woods')
  }

  yield* undergrowth(stage)
  yield* meadows(stage)
}

const TUFT = ['#6d8a42', '#cfcf86', '#7d9849', '#7d9849']
/** Lupins, daisies, paintbrush and buttercups, each kind in its own drift. */
const BLOOMS: [petal: string, heart: string][] = [
  ['#8d7be0', '#e8e0ff'],
  ['#fff8ea', '#ffc93a'],
  ['#ff6a45', '#ffd23f'],
  ['#ffd23f', '#8a4a1e'],
]

/** Grass in clumps, flowers in drifts and stones in small companies. */
function* meadows({ track, land, plot, caps }: Stage): Steps<void> {
  if (!caps.plants) return
  let seed = 40
  for (let s = 352, n = 0; s < 1152; s += 2.4, n++) {
    if (n % 24 === 23) yield 'meadows'
    if ((s > 412 && s < 512) || (s > 640 && s < 968)) continue
    const p = track.samples[Math.floor(s / 2)]
    for (const side of [-1, 1]) {
      seed += 3.17
      if (zoneOf(p, side) || hash(seed) > caps.plants) continue
      if (Math.abs(land.bank(p, side) - p.y + p.ny * side * reach(p, side)) > 6)
        continue
      const out = 1.4 + 17 * hash(seed * 1.9) ** 1.5
      const path = pathAt(p.s, side)
      const lat = side * (reach(p, side) + out)
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 1.2 || inField(x, z)) continue
      const [near] = plot.at(p.s)
      const put = (dx: number, dz: number, draw: () => void) => {
        const q = { x: x + dx, z: z + dz }
        const { d } = land.nearest(q.x, q.z)
        if (d < 1 || (path && Math.abs(d - path) < 0.9)) return
        const foot = p.y - p.ny * side * reach(p, side)
        const u = Math.min(1, d / 7)
        const high = land.height(q.x, q.z)
        const y = foot + (high - foot) * u * u * (3 - 2 * u)
        near.phase = hash(seed + dx * 7)
        near.place(q.x, y - 0.05, q.z, 0)
        draw()
        near.home()
      }
      const ring = (many: number, wide: number, draw: (i: number) => void) => {
        for (let i = 0; i < many; i++) {
          const a = i * 2.4 + seed
          const r = wide * Math.sqrt((i + 0.3) / many)
          put(Math.cos(a) * r, Math.sin(a) * r, () => draw(i))
        }
      }
      const luck = hash(seed * 4.3)
      const drift = noise2(x / 13 + 3, z / 13)
      if (drift > 0.56) {
        const kind = Math.floor(noise2(x / 41, z / 41 + 9) * 3.99)
        const [petal, heart] = BLOOMS[kind]
        ring(9, 1.9, (i) =>
          near.stamp(PLANTS.flowers, {
            turn: i + seed,
            size: 0.85 + 0.5 * hash(i + seed),
            hues: [undefined, undefined, heart, petal],
          }),
        )
      } else if (luck < 0.62)
        ring(7, 1.1, (i) =>
          near.stamp(PLANTS.grass, {
            turn: i * 1.7 + seed,
            size: (i ? 0.55 : 0.95) + 0.35 * hash(i * 3 + seed),
            hues: TUFT,
          }),
        )
      else if (luck < 0.78)
        ring(4, 0.9, (i) => mossRock(near, i ? 0.16 + 0.1 * (i % 2) : 0.42, i))
      near.kind = KIND.plain
      near.phase = 0
    }
  }
  yield 'meadows'
}

/** What only shows up close: ferns, flowers, mushrooms, logs and weeds. */
function* undergrowth(stage: Stage): Steps<void> {
  const { track, land, plot, caps } = stage
  if (!caps.plants) return
  let seed = 900
  const put = (
    s: number,
    o: { x: number; y: number; z: number },
    draw: (b: Bag) => void,
    turn = 0,
  ) => {
    const [near] = plot.at(s)
    near.phase = hash(seed * 5)
    near.place(o.x, o.y, o.z, turn)
    draw(near)
    near.home()
    near.kind = KIND.plain
    near.phase = 0
  }
  // Ferns, lupins and berries climb the banks at the end of a rock.
  for (const [s0, s1, side] of BANKS)
    for (let s = s0; s < s1; s += 0.62) {
      seed += 1.37
      if (hash(seed) > caps.plants) continue
      const p = track.samples[Math.round(s / 2)]
      const out = 1 + hash(seed * 3) ** 1.3 * 9
      const y = turfAt(p, side, out, land)
      if (y === null) continue
      const lat = side * (reach(p, side) + out)
      const o = { x: p.x - p.nx * lat, y: y - 0.06, z: p.z - p.nz * lat }
      const dice = hash(seed * 7)
      put(p.s, o, (b) => {
        if (dice < 0.42) swordFern(b, 0.75 + dice, seed)
        else if (dice < 0.6)
          bush(b, 0.5 + dice * 0.6, seed, dice > 0.52 ? '#d8342c' : undefined)
        else if (dice < 0.68) mossRock(b, dice, s)
        else flower(b, seed)
      })
    }
  yield 'banks'
  for (const [i, p] of track.samples.entries()) {
    if (i % 8 === 7) yield 'undergrowth'
    for (const side of [-1, 1]) {
      seed += 1.93
      if (hash(seed) > caps.plants) continue
      const zone = zoneOf(p, side)
      const dice = hash(seed * 7)
      if (
        FALLS_ALL.some(
          (f) => f.side === side && p.s > f.s0 - 3 && p.s < f.s1 + 3,
        )
      )
        continue
      if (zone && zone !== 'town') {
        const spots = ledges(p, side, land)
        spots.forEach((o, k) => {
          const pick = hash(seed * 3 + k * 7.7)
          const turn = p.yaw + (side < 0 ? 0 : Math.PI)
          if (zone === 'timber' && k === 0) {
            if (i % 13 === 4)
              put(
                p.s,
                { ...o, y: o.y - 0.15 },
                (b) => nurseLog(b, 6 + pick * 2, 0.5 + pick * 0.2, i),
                p.yaw + Math.PI / 2 + 0.1,
              )
            else if (i % 13 === 9)
              put(p.s, o, (b) => toadstools(b, 0, 0, 0, 4, i))
            else if (pick < 0.62)
              put(p.s, o, (b) => swordFern(b, 0.8 + pick, i))
            else if (pick < 0.8)
              put(p.s, o, (b) => mossRock(b, 0.6 + pick * 0.4, i))
            else put(p.s, o, (b) => bush(b, 0.8, i, '#d8342c'))
            return
          }
          if (o.wide < 0.55 || i % 2) return
          if (p.level < 0 && k === 0) {
            if (pick < 0.4)
              put(p.s, o, (b) => mossRock(b, 0.8 + pick, i, '#6b6a62'))
            else if (pick < 0.7) put(p.s, o, (b) => swordFern(b, 1, i))
            return
          }
          if (pick < 0.34) put(p.s, o, (b) => swordFern(b, 1 + pick, i))
          else if (pick < 0.52) put(p.s, o, (b) => bush(b, 0.9 + pick * 0.6, i))
          else if (pick < 0.72 && o.wide > 1)
            put(p.s, o, (b) => spruce(b, 2.6 + pick * 4, 1.2, i, 1, i))
          else if (pick < 0.8)
            put(p.s, o, (b) => mossRock(b, 0.8, i, '#a08d79'))
          else if (pick < 0.88)
            put(
              p.s,
              { ...o, y: o.y + 0.1 },
              (b) => roots(b, 3.4 + pick * 2, i),
              turn,
            )
        })
        continue
      }
      if (zone === 'town' || (p.s >= 640 && p.s < 700)) continue
      if (p.s >= 418 && p.s < 508) continue
      const lat = side * (reach(p, side) + 1.6 + hash(seed * 3) * 4.4)
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 1.1) continue
      const o = { x, y: p.y - p.ny * lat - 0.15, z }
      const wild = p.s > 350 && p.s < 660
      if (dice < (wild ? 0.34 : 0.14))
        put(p.s, o, (b) => swordFern(b, 0.7 + dice, seed))
      else if (dice < 0.5) put(p.s, o, (b) => flower(b, seed))
      else if (dice < 0.62)
        put(p.s, o, (b) =>
          bush(b, 0.55 + dice * 0.4, seed, dice > 0.57 ? '#4b57b8' : undefined),
        )
      else if (dice < 0.7)
        put(p.s, { ...o, y: o.y - 0.1 }, (b) =>
          mossRock(b, 0.6 + dice * 0.5, i),
        )
      else if (wild && dice < 0.74) put(p.s, o, (b) => stump(b, 0.8, i))
    }
  }
  yield 'undergrowth'
}
