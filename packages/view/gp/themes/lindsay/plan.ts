// The map of Lindsay: metres east and north of the start line.
import type { GpTrack } from '../../../../gp/types'
import { reach } from '../../land'
import { ease, hash, noise2 } from '../../mesh'
import type { Stage } from '../../stage'

type Place = [e: number, n: number, face: number]

export const TOWER_AT: Place = [-5, 170, 172]
export const HOUSE: Place = [22, 23, 270]
export const TREE_AT: Place = [-19, -40, 90]
export const OLIVE_AT: Place = [6, -209, 334]
export const WHEEL = { e: 60, n: 26, r: 10.5, face: 300 }

/** The old water pump of the farm inside the olive bend. */
export const PUMP: Place = [22, -128, 140]
/** Wind machines, taller than every tree. */
export const MACHINES: readonly Place[] = [
  [-36, -98, 200],
  [-60, -141, 60],
  [-9, -142, 230],
  [-34, -204, 20],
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

const field = (
  tree: Field['tree'],
  along: number,
  [e, n]: [number, number],
  [long, wide]: [number, number],
  row = 8,
  gap = 5.6,
): Field => ({ tree, along, e, n, long, wide, row, gap })

/** Where two fields meet, the first one in this list has the ground. */
export const FIELDS: readonly Field[] = [
  // Under the flight, down the hill to the town.
  field('orange', 90, [134, 101], [196, 66]),
  field('orange', 90, [146, 60], [170, 18]),
  field('orange', 90, [148, 18], [190, 72]),
  // East of the hill road, up the first slopes.
  field('orange', 4, [292, 96], [230, 60], 9, 6),
  // North of the packing house and of the hill.
  field('orange', 90, [130, 192], [238, 52], 8.5, 6),
  // The grove: its rows run along the road.
  field('orange', 148, [-80, -160], [170, 76], 8, 5.4),
  field('orange', 148, [-22, -126], [110, 26], 8, 5.4),
  // Inside the olive bend, and beside the railway.
  field('orange', 148, [-14, -84], [56, 40], 8, 5.4),
  field('orange', 148, [16, -142], [70, 40], 8, 5.4),
  // Between the canal and the town, and beyond the canal.
  field('orange', 0, [-46, -8], [88, 22]),
  field('orange', 0, [-140, 8], [190, 66]),
  // Olives, all round their bend.
  field('olive', 8, [84, -158], [120, 62], 10.5, 9),
  field('olive', 90, [14, -222], [130, 44], 10.5, 9),
  // And then more orchards, as far as anyone can see.
  field('orange', 90, [146, -60], [200, 70], 10, 7.8),
  field('orange', 0, [186, -200], [128, 230], 10, 7.8),
  field('orange', 90, [40, -282], [360, 64], 10, 7.8),
  field('orange', 0, [-72, 108], [94, 70], 9, 6.8),
  field('orange', 90, [40, 246], [460, 50], 10, 7.8),
  field('orange', 0, [-208, -10], [460, 60], 10, 7.8),
  field('orange', 0, [-140, 160], [110, 66], 10, 7.8),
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
  // The heart of flowers, and the view of it.
  [58, 74, 100, 104],
  // Below the mouth of the flume.
  [48, 52, 92, 76],
  // The farm's water pump and its tank.
  [12, -138, 34, -114],
  // The world's largest olive.
  [-8, -224, 20, -192],
]

export const keptFree = (e: number, n: number) =>
  KEEP.some(([w, s, x, y]) => e > w && e < x && n > s && n < y)

/** Height of open country: a flat valley, one hill, and the first Sierra slopes. */
export function hills(x: number, z: number) {
  const e = x
  const n = -z
  const roll = noise2(x / 46 + 4, z / 46 + 9)
  const flat = 0.2 + roll * 1.1
  // The hill rises from the orchard behind the town to the giant crate.
  const west = ease(84, 214, e)
  const south = ease(-40, 48, n)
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

/** An icicle: where it hangs from, and its length. */
export type Icy = [x: number, y: number, z: number, long: number]
const ice = new WeakMap<GpTrack, Icy[][]>()

/** The icicles of the last lap, in the same groups as the heaters. */
export function frozen(track: GpTrack) {
  let list = ice.get(track)
  if (!list) ice.set(track, (list = [[], [], [], []]))
  return list
}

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
  for (let e = 58; e < 168; e += 9)
    for (const n of [34, 42, 50, 56, 64, 73, 81, 89, 97]) {
      const seed = e * 3.1 + n
      if (hash(seed) < 0.16) continue
      add(4, e + hash(seed * 3) * 2, -n, 0)
    }
  cache.set(track, groups)
  return groups
}
