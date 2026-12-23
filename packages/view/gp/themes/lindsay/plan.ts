// The map of Lindsay: metres east and north of the start line.
import type { GpTrack } from '../../../../gp/types'
import { reach } from '../../land'
import { ease, hash, noise2 } from '../../mesh'
import type { Stage } from '../../stage'

type Place = [e: number, n: number, face: number]

export const TOWER_AT: Place = [-5, 170, 172]
export const HOUSE: Place = [22, 23, 270]
export const TREE_AT: Place = [-19, -40, 90]
export const OLIVE_AT: Place = [22, -156, 190]
export const WHEEL = { e: 60, n: 26, r: 10.5, face: 300 }

/** Wind machines, taller than every tree. */
export const MACHINES: readonly Place[] = [
  [-36, -98, 200],
  [-60, -141, 60],
  [-9, -142, 230],
  [-26, -196, 20],
  [-104, -178, 60],
  [-112, -84, 90],
  [66, -196, 300],
  [128, 84, 200],
]

/** A field of trees in ruler-straight rows. */
export type Field = {
  /** Its middle, and the way that the rows run. */
  e: number
  n: number
  along: number
  long: number
  wide: number
  /** Metres between rows, and between the trees of a row. */
  row: number
  gap: number
  tree: 'orange' | 'olive'
}

export const FIELDS: readonly Field[] = [
  // Under the flight, down the hill to the town.
  {
    e: 134,
    n: 101,
    along: 90,
    long: 196,
    wide: 66,
    row: 8,
    gap: 5.6,
    tree: 'orange',
  },
  {
    e: 146,
    n: 64,
    along: 90,
    long: 170,
    wide: 9,
    row: 8,
    gap: 5.6,
    tree: 'orange',
  },
  {
    e: 148,
    n: 18,
    along: 90,
    long: 190,
    wide: 72,
    row: 8,
    gap: 5.6,
    tree: 'orange',
  },
  // East of the hill road, up the first slopes.
  {
    e: 292,
    n: 96,
    along: 4,
    long: 230,
    wide: 60,
    row: 9,
    gap: 6,
    tree: 'orange',
  },
  // North of the packing house and of the hill.
  {
    e: 96,
    n: 192,
    along: 90,
    long: 170,
    wide: 52,
    row: 8.5,
    gap: 6,
    tree: 'orange',
  },
  {
    e: 226,
    n: 214,
    along: 90,
    long: 110,
    wide: 44,
    row: 9,
    gap: 6,
    tree: 'orange',
  },
  // The grove: its rows run along the road.
  {
    e: -80,
    n: -160,
    along: 148,
    long: 170,
    wide: 76,
    row: 8,
    gap: 5.4,
    tree: 'orange',
  },
  {
    e: -22,
    n: -126,
    along: 148,
    long: 110,
    wide: 26,
    row: 8,
    gap: 5.4,
    tree: 'orange',
  },
  // Between the canal and the town, and beyond the canal.
  {
    e: -46,
    n: -8,
    along: 0,
    long: 88,
    wide: 22,
    row: 8,
    gap: 5.6,
    tree: 'orange',
  },
  {
    e: -140,
    n: 8,
    along: 0,
    long: 190,
    wide: 66,
    row: 9,
    gap: 6,
    tree: 'orange',
  },
  // Olives, all round their bend.
  {
    e: 84,
    n: -158,
    along: 8,
    long: 120,
    wide: 62,
    row: 10.5,
    gap: 9,
    tree: 'olive',
  },
  {
    e: 14,
    n: -222,
    along: 90,
    long: 130,
    wide: 44,
    row: 10.5,
    gap: 9,
    tree: 'olive',
  },
]

/** Is this spot part of a field, and how far into it across the rows? */
export function fieldAt(e: number, n: number, edge = 0) {
  return FIELDS.find((f) => {
    const a = (f.along * Math.PI) / 180
    const de = e - f.e
    const dn = n - f.n
    const u = de * Math.sin(a) + dn * Math.cos(a)
    const v = de * Math.cos(a) - dn * Math.sin(a)
    return Math.abs(u) < f.long / 2 + edge && Math.abs(v) < f.wide / 2 + edge
  })
}

/** Rectangles that trees leave free: [west, south, east, north]. */
export const KEEP: readonly [number, number, number, number][] = [
  // Both sides of the street with their yards.
  [-32, -64, 38, 124],
  [38, 4, 76, 46],
  // The packing house, its yard, and the tower.
  [30, 122, 160, 165],
  [-24, 140, 30, 190],
  // Where the truck has come to grief, and the giant crate.
  [214, 34, 246, 52],
  [172, 46, 214, 82],
  // The world's largest olive.
  [10, -168, 34, -144],
]

/** Height of open country: a flat valley, one hill, and the first Sierra slopes. */
export function hills(x: number, z: number) {
  const e = x
  const n = -z
  const roll = noise2(x / 46 + 4, z / 46 + 9)
  const flat = 0.2 + roll * 1.1
  // The hill rises from the orchard behind the town to the giant crate.
  const west = ease(84, 214, e)
  const south = ease(-70, 44, n)
  const north = 1 - 0.72 * ease(96, 190, n)
  const hill = 24 * west * south * north
  // East of the road it climbs on, golden and round.
  const sierra = ease(262, 430, e) * (22 + 22 * noise2(x / 60 + 2, z / 60 + 5))
  return flat + hill + sierra * (0.35 + 0.65 * ease(-160, 20, n))
}

type Spot = [x: number, y: number, z: number]
const cache = new WeakMap<GpTrack, Spot[][]>()

/** The heaters again, for effects that come after planting. */
export const litHeaters = (track: GpTrack) => cache.get(track) ?? []

/** Where the orchard heaters stand, in groups that lie close together. */
export function heaters(stage: Stage): Spot[][] {
  const { track, land } = stage
  const old = cache.get(track)
  if (old) return old
  const groups: Spot[][] = [[], [], [], [], []]
  const add = (g: number, x: number, z: number, room: number) => {
    if (land.nearest(x, z).d < room) return
    groups[g].push([x, land.height(x, z) + 1.32, z])
  }
  const beside = (
    g: number,
    s0: number,
    s1: number,
    gap: number,
    sides: number[],
    outs: number[],
  ) => {
    for (let s = s0; s < s1; s += gap)
      for (const side of sides)
        outs.forEach((out, k) => {
          const p = stage.sample(s + k * gap * 0.5)
          const lat = side * (reach(p, side) + out)
          add(g, p.x - p.nx * lat, p.z - p.nz * lat, 1.6)
        })
  }
  beside(0, 932, 1044, 9, [-1], [2.6, 10.6])
  beside(1, 932, 1044, 9, [1], [2.6, 10.6, 18.6])
  beside(2, 1048, 1166, 10, [-1, 1], [2.8, 11])
  beside(3, 282, 476, 11, [-1, 1], [2.8])
  // Hundreds of small fires below the flight.
  for (let e = 40; e < 168; e += 8)
    for (const n of [34, 42, 50, 56, 72, 78, 86, 94]) {
      const seed = e * 3.1 + n
      if (hash(seed) < 0.16) continue
      add(4, e + hash(seed * 3) * 2, -n, 0)
    }
  cache.set(track, groups)
  return groups
}
