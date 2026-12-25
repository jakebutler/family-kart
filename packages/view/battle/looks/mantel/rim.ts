import * as T from 'three'
import type { Bag } from '../../../gp/mesh'
import type { Site } from '../../site'
import type { V3 } from './kit'
import { topAt, within } from '../../../../battle/space'
import { domeOf } from './shelf'

/**
 * The narrow ground between the rim, which no kart leaves, and the glass that
 * bulges out above it: up to three metres deep, all the way round, and nobody
 * can bump into what stands there. Scenes for it are drawn flat, as seen from
 * the middle of the globe: x runs along the rim to the right, y is up, and
 * minus z goes out towards the glass. `onRim` then bends them round.
 */

const PI = Math.PI
/** Difference of two angles, -PI to PI. */
const apart = (a: number, b: number) =>
  ((((a - b + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI

/** Where something stands as seen from the middle: 0 is -z, clockwise. */
export const bearing = (site: Site, i: number, x: number, z: number) => {
  const { x: rx, z: rz } = site.def.rooms[i]
  return Math.atan2(x - rx, rz - z)
}

/** Metres from the rim to the glass at this height. */
export function depthAt(site: Site, i: number, y: number) {
  const room = site.def.rooms[i]
  const d = domeOf(room)
  const up = y + room.y - d.y
  return Math.sqrt(Math.max(0, d.r * d.r - up * up)) - room.r
}

/** The portals of a globe: their bearing and half their width as an angle. */
export const doorsOf = (site: Site, i: number) =>
  site.def.portals
    .filter((p) => p.room === i)
    .map((p) => ({
      a: bearing(site, i, p.x, p.z),
      half: (p.w / 2 + 1.1) / site.def.rooms[i].r,
    }))

/** How far from the edge of the nearest portal, in radians. */
export const clearOf = (site: Site, i: number, a: number) =>
  Math.min(...doorsOf(site, i).map((d) => Math.abs(apart(a, d.a)) - d.half), PI)

/** The bearing closest to `want` with `wide` metres of rim free of portals. */
export function spotFor(site: Site, i: number, want: number, wide: number) {
  const half = wide / 2 / site.def.rooms[i].r
  for (let k = 0; k <= 90; k++)
    for (const s of [1, -1]) {
      const a = want + (s * k * PI) / 90
      if (clearOf(site, i, a) >= half) return a
    }
  return want
}

/** Turns a flat scene at this bearing into places in the world. */
export function bender(site: Site, i: number, a: number, foot = 0) {
  const room = site.def.rooms[i]
  const r = room.r
  return (x: number, h: number, z: number): V3 => {
    const y = h + foot
    const out =
      z < 0 ? Math.min(-z, Math.max(0, depthAt(site, i, y) - 0.12)) : -z
    const turn = a + x / r
    return [
      room.x + Math.sin(turn) * (r + out),
      room.y + y,
      room.z - Math.cos(turn) * (r + out),
    ]
  }
}

const UP = new T.Vector3(0, 1, 0)
const round = new T.Quaternion()

/** Draws a flat scene into both versions of a globe and bends it round. */
export function onRim(
  site: Site,
  i: number,
  a: number,
  draw: (b: Bag, far: boolean) => void,
  foot = 0,
) {
  const bend = bender(site, i, a, foot)
  site.bags(i).forEach((b, k) => {
    b.home()
    const from = b.pos.length
    const had = b.stamps.length
    draw(b, k === 1)
    b.home()
    // Clones turn as a whole, so that people look at the middle.
    for (const s of b.stamps.slice(had))
      s.turn.premultiply(
        round.setFromAxisAngle(UP, -a - s.at.x / site.def.rooms[i].r),
      )
    b.rework(from, (v) => v.set(...bend(v.x, v.y, v.z)))
  })
}

/** The height of what lies at the rim here: the ground, or a terrace. */
export function footAt(site: Site, i: number, a: number) {
  const { x, z, r } = site.def.rooms[i]
  const [px, pz] = [x + Math.sin(a) * (r - 0.4), z - Math.cos(a) * (r - 0.4)]
  let y = 0
  for (const b of site.def.blocks ?? [])
    if (b.drive && within(b, px, pz)) y = Math.max(y, topAt(b, px, pz))
  return y
}

/** Metres to the nearest thing on the ground, or to water. */
export function free(site: Site, i: number, x: number, z: number) {
  const { def } = site
  const room = def.rooms[i]
  let d = room.r - Math.hypot(x - room.x, z - room.z)
  for (const b of def.blocks) {
    if (b.y0 > 0.6 || b.look === 'gate') continue
    const [p, q] = [x - b.x, z - b.z]
    if (Math.hypot(p, q) > 24) continue
    const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]
    const [u, v] = [p * c + q * s, -p * s + q * c]
    d = Math.min(
      d,
      b.r
        ? Math.hypot(u, v) - b.r
        : Math.hypot(
            Math.max(0, Math.abs(u) - b.hx),
            Math.max(0, Math.abs(v) - b.hz),
          ),
    )
  }
  for (const p of def.patches)
    if (!(p.y && p.y > 0.6))
      d = Math.min(
        d,
        Math.hypot(x - p.x, z - p.z) - (p.r || Math.max(p.hx, p.hz)) - 0.3,
      )
  for (const p of def.springs)
    if (p.y < 0.6) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - p.r - 0.5)
  for (const m of room.mounds)
    if (m.h < 0) {
      const o = Math.hypot((x - m.x) / m.rx, (z - m.z) / m.rz)
      d = Math.min(d, (o - 1) * Math.min(m.rx, m.rz))
    }
  return d
}
