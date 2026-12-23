import * as T from 'three'
import { SEA0, SEA1 } from '../../../../gp/courses/longbeach'
import { reach } from '../../land'
import { clamp } from '../../mesh'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { wild } from './ground'
import { overlay } from './wave'

/** Side of one square of open sea. */
const CELL = 30
/** Squares round the channel, which draws its own surface: x, then south. */
const HOLE = { x0: 120, x1: 270, z0: -150, z1: 30 }

/**
 * Metres of the channel's own water past the road's edge. Where the bed is
 * shallow this water is one white slab, so it starts from a point and only where
 * the bed lies deep. The open sea fills in beside it.
 */
export function wide(s: number) {
  return s < TAKEN[1][0] - 4 ? open(s) : -narrow(s)
}

function open(s: number) {
  const u = Math.sin(clamp((s - SEA0 - 4) / 18, 0.02, 1) * (Math.PI / 2))
  return 1.6 - 15.2 * (1 - u)
}

/**
 * Where the wave takes the road up, shallow sea would be one white sheet. So
 * the channel's own water ends there, and quick water takes over. The numbers
 * are half the width of the road, less a hand.
 */
const TAKEN = [
  [896, -1.6],
  [900, 12.05],
  [904, 11.35],
  [908, 10.1],
  [912, 9.9],
] as const
const narrow = (s: number) => TAKEN.find((t) => t[0] >= s)?.[1] ?? TAKEN[4][1]

/** The edge of the channel's own water, as `buildWater` lays it. */
function channel({ track }: Stage) {
  const left: T.Vector2[] = []
  const right: T.Vector2[] = []
  const n = track.samples.length
  for (let s = SEA0 - 6; s <= SEA1 + 8; s += 4) {
    const p = track.samples[Math.round(s / 2) % n]
    const at = (lat: number) =>
      new T.Vector2(p.x - p.nx * lat, p.z - p.nz * lat)
    left.push(at(-reach(p, -1) - open(s)))
    right.push(at(reach(p, 1) + open(s)))
  }
  return [...left, ...right.reverse()]
}

function sea(sheet: Sheet, stage: Stage) {
  const add = (x: number, z: number, foam = 0) =>
    sheet.vert(x, 0, z, x, z, FLOW.river, foam)
  // The port's own bank hides what lies behind it.
  for (let bz = -300; bz < 560; bz += CELL * 4)
    for (let bx = -300; bx < 660; bx += CELL * 4) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const x = bx + i * CELL
          const z = bz + j * CELL
          const { x0, x1, z0, z1 } = HOLE
          if (x >= x0 && x < x1 && z >= z0 && z < z1) continue
          const low = Math.min(
            ...[0, 0.5, 1].flatMap((u) =>
              [0, 0.5, 1].map((v) => wild(x + u * CELL, z + v * CELL)),
            ),
          )
          if (low > -0.6) continue
          const v = [
            add(x, z),
            add(x + CELL, z),
            add(x, z + CELL),
            add(x + CELL, z + CELL),
          ]
          sheet.idx.push(v[0], v[2], v[3], v[0], v[3], v[1])
        }
      sheet.cut()
    }
  const { x0, x1, z0, z1 } = HOLE
  const rim: T.Vector2[] = []
  for (let x = x0; x < x1; x += 15) rim.push(new T.Vector2(x, z0))
  for (let z = z0; z < z1; z += 15) rim.push(new T.Vector2(x1, z))
  for (let x = x1; x > x0; x -= 15) rim.push(new T.Vector2(x, z1))
  for (let z = z1; z > z0; z -= 15) rim.push(new T.Vector2(x0, z))
  const hole = channel(stage)
  const faces = T.ShapeUtils.triangulateShape(rim, [hole])
  const all = [...rim, ...hole].map((p) => add(p.x, p.y))
  for (const [a, b, c] of faces) sheet.idx.push(all[a], all[c], all[b])
  sheet.cut()
}

/** Quick water on both sides of the narrow end of the channel. */
function rapid(sheet: Sheet, { track }: Stage) {
  for (const side of [-1, 1])
    sheet.grid(
      TAKEN.map(([s, less]) => {
        const p = track.samples[s / 2]
        const [out, near] = [reach(p, side) + 1.6, reach(p, side) - less]
        const row = [out, (out + near) / 2, near].map((l) => l * side)
        if (side > 0) row.reverse()
        return row.map((lat) =>
          sheet.vert(
            p.x - p.nx * lat,
            0,
            p.z - p.nz * lat,
            -s,
            lat,
            FLOW.creek,
            0.12,
          ),
        )
      }),
    )
  sheet.cut()
}

export function front(sheet: Sheet, stage: Stage) {
  sea(sheet, stage)
  rapid(sheet, stage)
  overlay(sheet, stage)
}

/** Foam where karts splash in, and where the wave takes the water up. */
export const foam = (s: number) =>
  s < SEA0 + 16 ? 0.3 : s > SEA1 - 16 ? 0.24 : 0
