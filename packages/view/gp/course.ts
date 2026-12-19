import * as T from 'three'
import { GP_ZONE, type GpSample, type GpTrack } from '../../gp/types'
import {
  Ribbon,
  blankSample,
  canvasTex,
  edge,
  hash,
  lambertD,
  lambertMap,
  meshOf,
  mix,
  paintFn,
} from './mesh'

const ASPH = new T.Color('#31405f')
const ASPH2 = new T.Color('#3d4e70')
const LINE = new T.Color('#f6edd4')
const EDGE = new T.Color('#efe6c8')
const CURB_R = new T.Color('#e23b32')
const CURB_W = new T.Color('#f6f0e4')
const GRASS = new T.Color('#3f8a38')
const GRASS2 = new T.Color('#2f6c30')
const DIRT = new T.Color('#8a5a34')
const DIRT2 = new T.Color('#6e4528')
const WATERBED = new T.Color('#2a6a6e')
const WATERBED2 = new T.Color('#34807a')
const RAIL = new T.Color('#e2d0a4')
const POST = new T.Color('#6a4030')
const CLIFF = new T.Color('#6a6468')
const CLIFF2 = new T.Color('#4e5558')
const MOSS = new T.Color('#4f7a38')
const GORGE = new T.Color('#3a4448')
const WOOD = new T.Color('#c47840')
const WOOD2 = new T.Color('#8a4a28')
const CREEK = new T.Color('#3aa0b8')
const CREEK2 = new T.Color('#2f8498')
const ROOF = new T.Color('#5a3018')
const BANK = new T.Color('#5a6a48')

const scratch = blankSample()
const L = { x: 0, y: 0, z: 0 }
const R = { x: 0, y: 0, z: 0 }
const L2 = { x: 0, y: 0, z: 0 }
const R2 = { x: 0, y: 0, z: 0 }

function airGap(p: GpSample) {
  return p.s > 668 && p.s < 760 && (p.zones & GP_ZONE.glide) !== 0
}

function creekGap(p: GpSample) {
  return p.s >= 418 && p.s <= 434
}

function skipRoad(p: GpSample) {
  return airGap(p) || creekGap(p)
}

function turning(p: GpSample) {
  return (
    Math.abs(p.bank) > 0.035 ||
    (p.s > 118 && p.s < 222) ||
    (p.s > 236 && p.s < 364) ||
    (p.s > 500 && p.s < 642) ||
    (p.s > 1076 && p.s < 1124)
  )
}

function shoulderColor(p: GpSample, side: number) {
  if (p.surface === 'water' || (p.s >= 800 && p.s <= 904))
    return side < 0 ? WATERBED : WATERBED2
  if (p.s >= 220 && p.s < 400) return side < 0 ? DIRT : DIRT2
  if (p.s >= 148 && p.s <= 196 && side < 0) return GRASS2
  return hash(p.i * 3 + side) > 0.5 ? GRASS : GRASS2
}

function roadColor(p: GpSample, lat: number, edgeBand: boolean) {
  if (p.surface === 'water' || (p.s >= 800 && p.s <= 904))
    return ((p.i + ((lat * 2) | 0)) & 1) === 0 ? WATERBED : WATERBED2
  if (edgeBand) return EDGE
  const stripe = Math.abs(lat) < 0.16 && ((p.s / 3.2) | 0) % 2 === 0
  if (stripe) return LINE
  return ((p.i + ((lat * 2) | 0)) & 1) === 0 ? ASPH : ASPH2
}

function addRoadStrip(
  track: GpTrack,
  i0: number,
  i1: number,
  road: Ribbon,
  curb: Ribbon,
  sh: Ribbon,
) {
  const samples = track.samples
  const n = samples.length
  for (let i = i0; i < i1; i++) {
    const a = samples[i]
    const b = samples[(i + 1) % n]
    if (skipRoad(a) || skipRoad(b)) continue
    const yLift = 0.1
    const bands = [-1, -0.92, 0, 0.92, 1]
    const idxA: number[] = []
    const idxB: number[] = []
    for (let k = 0; k < bands.length; k++) {
      const u = bands[k]
      const latA = u < 0 ? u * a.leftW : u * a.rightW
      const latB = u < 0 ? u * b.leftW : u * b.rightW
      const edgeBand = Math.abs(u) > 0.9
      edge(a, latA, yLift, L)
      edge(b, latB, yLift, L2)
      idxA.push(
        road.vert(
          L.x,
          L.y,
          L.z,
          roadColor(a, latA, edgeBand),
          (u + 1) * 0.5,
          a.s * 0.08,
        ),
      )
      idxB.push(
        road.vert(
          L2.x,
          L2.y,
          L2.z,
          roadColor(b, latB, edgeBand),
          (u + 1) * 0.5,
          b.s * 0.08,
        ),
      )
    }
    for (let k = 0; k < bands.length - 1; k++)
      road.quad(idxA[k], idxA[k + 1], idxB[k], idxB[k + 1])

    const curbOn = turning(a) || turning(b)
    for (const side of [-1, 1] as const) {
      const wA = side < 0 ? a.leftW : a.rightW
      const wB = side < 0 ? b.leftW : b.rightW
      const shA = side < 0 ? a.leftShoulder : a.rightShoulder
      const shB = side < 0 ? b.leftShoulder : b.rightShoulder
      edge(a, side * wA, yLift, L)
      edge(a, side * (wA + shA), -0.02, R)
      edge(b, side * wB, yLift, L2)
      edge(b, side * (wB + shB), -0.02, R2)
      const s0 = sh.vert(L.x, L.y, L.z, shoulderColor(a, side))
      const s1 = sh.vert(R.x, R.y, R.z, shoulderColor(a, side))
      const s2 = sh.vert(L2.x, L2.y, L2.z, shoulderColor(b, side))
      const s3 = sh.vert(R2.x, R2.y, R2.z, shoulderColor(b, side))
      if (side < 0) sh.quad(s1, s0, s3, s2)
      else sh.quad(s0, s1, s2, s3)

      if (curbOn && a.surface !== 'water' && a.s < 800) {
        const stripe = ((a.s / 1.6) | 0) % 2 === 0 ? CURB_R : CURB_W
        edge(a, side * wA, yLift + 0.12, L)
        edge(a, side * (wA + 0.52), yLift + 0.12, R)
        edge(b, side * wB, yLift + 0.12, L2)
        edge(b, side * (wB + 0.52), yLift + 0.12, R2)
        const c0 = curb.vert(L.x, L.y, L.z, stripe)
        const c1 = curb.vert(R.x, R.y, R.z, stripe)
        const c2 = curb.vert(L2.x, L2.y, L2.z, stripe)
        const c3 = curb.vert(R2.x, R2.y, R2.z, stripe)
        if (side < 0) curb.quad(c1, c0, c3, c2)
        else curb.quad(c0, c1, c2, c3)
        edge(a, side * (wA + 0.52), yLift + 0.12, L)
        edge(a, side * (wA + 0.52), yLift - 0.02, R)
        edge(b, side * (wB + 0.52), yLift + 0.12, L2)
        edge(b, side * (wB + 0.52), yLift - 0.02, R2)
        const d0 = curb.vert(L.x, L.y, L.z, stripe)
        const d1 = curb.vert(R.x, R.y, R.z, POST)
        const d2 = curb.vert(L2.x, L2.y, L2.z, stripe)
        const d3 = curb.vert(R2.x, R2.y, R2.z, POST)
        if (side < 0) curb.quad(d0, d1, d2, d3)
        else curb.quad(d1, d0, d3, d2)
      }
    }
  }
}

function addWalls(
  track: GpTrack,
  walls: Ribbon,
  cliffs: Ribbon,
  gorge: Ribbon,
) {
  const samples = track.samples
  const n = samples.length
  for (let i = 0; i < n; i++) {
    const a = samples[i]
    const b = samples[(i + 1) % n]
    if (airGap(a) && airGap(b)) continue
    if (skipRoad(a) || skipRoad(b)) continue
    for (const side of [-1, 1] as const) {
      const wall = side < 0 ? a.wallL : a.wallR
      const wA = side < 0 ? a.leftW : a.rightW
      const wB = side < 0 ? b.leftW : b.rightW
      const shA = side < 0 ? a.leftShoulder : a.rightShoulder
      const shB = side < 0 ? b.leftShoulder : b.rightShoulder
      if (wall === 'rail') {
        edge(a, side * (wA + shA + 0.08), 0, L)
        edge(b, side * (wB + shB + 0.08), 0, L2)
        const r0 = walls.vert(L.x, L.y + 0.42, L.z, RAIL)
        const r1 = walls.vert(L.x, L.y + 0.62, L.z, RAIL)
        const r2 = walls.vert(L2.x, L2.y + 0.42, L2.z, RAIL)
        const r3 = walls.vert(L2.x, L2.y + 0.62, L2.z, RAIL)
        walls.quad(r0, r1, r2, r3)
        const t0 = walls.vert(L.x, L.y + 0.86, L.z, RAIL)
        const t1 = walls.vert(L.x, L.y + 1.04, L.z, RAIL)
        const t2 = walls.vert(L2.x, L2.y + 0.86, L2.z, RAIL)
        const t3 = walls.vert(L2.x, L2.y + 1.04, L2.z, RAIL)
        walls.quad(t0, t1, t2, t3)
        if (i % 2 === 0) {
          const px = L.x,
            py = L.y,
            pz = L.z
          const p0 = walls.vert(px, py, pz, POST)
          const p1 = walls.vert(px, py + 1.12, pz, POST)
          const p2 = walls.vert(px + a.tx * 0.16, py, pz + a.tz * 0.16, POST)
          const p3 = walls.vert(
            px + a.tx * 0.16,
            py + 1.12,
            pz + a.tz * 0.16,
            POST,
          )
          walls.quad(p0, p1, p2, p3)
        }
      } else if (wall === 'cliff') {
        edge(a, side * (wA + shA), 0, L)
        edge(b, side * (wB + shB), 0, L2)
        const rise = 3.8 + hash(i * 2) * 1.4
        const out = 5.6
        const ox = -a.nx * side * out
        const oz = -a.nz * side * out
        const ox2 = -b.nx * side * out
        const oz2 = -b.nz * side * out
        const c0 = cliffs.vert(L.x, L.y - 0.2, L.z, CLIFF2)
        const c1 = cliffs.vert(L.x + ox, L.y + rise, L.z + oz, CLIFF)
        const c2 = cliffs.vert(L2.x, L2.y - 0.2, L2.z, CLIFF2)
        const c3 = cliffs.vert(L2.x + ox2, L2.y + rise, L2.z + oz2, CLIFF)
        if (side < 0) cliffs.quad(c0, c1, c2, c3)
        else cliffs.quad(c1, c0, c3, c2)
        const back = 2.2
        const bx = -a.nx * side * (out + back)
        const bz = -a.nz * side * (out + back)
        const bx2 = -b.nx * side * (out + back)
        const bz2 = -b.nz * side * (out + back)
        const t0 = cliffs.vert(L.x + ox, L.y + rise, L.z + oz, MOSS)
        const t1 = cliffs.vert(L.x + bx, L.y + rise - 0.6, L.z + bz, CLIFF)
        const t2 = cliffs.vert(L2.x + ox2, L2.y + rise, L2.z + oz2, MOSS)
        const t3 = cliffs.vert(L2.x + bx2, L2.y + rise - 0.6, L2.z + bz2, CLIFF)
        if (side < 0) cliffs.quad(t0, t1, t2, t3)
        else cliffs.quad(t1, t0, t3, t2)
        const d0 = cliffs.vert(L.x, L.y - 0.2, L.z, CLIFF)
        const d1 = cliffs.vert(L.x, Math.min(L.y - 2.4, -3.6), L.z, GORGE)
        const d2 = cliffs.vert(L2.x, L2.y - 0.2, L2.z, CLIFF)
        const d3 = cliffs.vert(L2.x, Math.min(L2.y - 2.4, -3.6), L2.z, GORGE)
        if (side < 0) cliffs.quad(d1, d0, d3, d2)
        else cliffs.quad(d0, d1, d2, d3)
      } else if (wall === 'fall') {
        edge(a, side * (wA + shA * 0.25), 0, L)
        edge(b, side * (wB + shB * 0.25), 0, L2)
        const ox = -a.nx * side * 2.8
        const oz = -a.nz * side * 2.8
        const g0 = gorge.vert(L.x, L.y, L.z, CLIFF)
        const g1 = gorge.vert(
          L.x + ox,
          Math.min(-4.8, L.y - 12),
          L.z + oz,
          GORGE,
        )
        const g2 = gorge.vert(L2.x, L2.y, L2.z, CLIFF)
        const g3 = gorge.vert(
          L2.x + ox,
          Math.min(-4.8, L2.y - 12),
          L2.z + oz,
          GORGE,
        )
        if (side < 0) gorge.quad(g0, g1, g2, g3)
        else gorge.quad(g1, g0, g3, g2)
      }
    }
  }
}

function addCliffRocks(track: GpTrack, rib: Ribbon) {
  const stone = new T.Color('#5a585c')
  const stone2 = new T.Color('#6a6468')
  const moss = new T.Color('#4f7a38')
  for (let i = 0; i < track.samples.length; i += 3) {
    const p = track.samples[i]
    for (const side of [-1, 1] as const) {
      const wall = side < 0 ? p.wallL : p.wallR
      if (wall !== 'cliff') continue
      const w = side < 0 ? p.leftW : p.rightW
      const sh = side < 0 ? p.leftShoulder : p.rightShoulder
      edge(p, side * (w + sh + 2.4 + hash(i) * 1.2), 0, L)
      const h = 1.6 + hash(i * 3) * 1.8
      const g = new T.DodecahedronGeometry(1)
      g.scale(1.5 + hash(i) * 0.8, h, 1.4 + hash(i * 2) * 0.7)
      g.rotateY(hash(i * 5) * 3)
      g.translate(L.x, p.y + h * 0.45, L.z)
      const pos = g.getAttribute('position')
      const base = rib.pos.length / 3
      const c = hash(i * 7) > 0.55 ? moss : hash(i) > 0.5 ? stone : stone2
      for (let k = 0; k < pos.count; k++)
        rib.vert(pos.getX(k), pos.getY(k), pos.getZ(k), c)
      for (let k = 0; k < pos.count; k += 3)
        rib.idx.push(base + k, base + k + 1, base + k + 2)
      g.dispose()
    }
  }
}

function addBridge(track: GpTrack, rib: Ribbon) {
  for (let s = 438; s <= 502; s += 1.05) {
    mix(track, s, scratch)
    const p = scratch
    edge(p, -p.leftW - 0.2, 0.04, L)
    edge(p, p.rightW + 0.2, 0.04, R)
    const plank = ((s / 1.05) | 0) % 2 === 0 ? WOOD : WOOD2
    const a = rib.vert(L.x, L.y, L.z, plank)
    const b = rib.vert(R.x, R.y, R.z, plank)
    mix(track, s + 0.92, scratch)
    edge(scratch, -scratch.leftW - 0.2, 0.04, L2)
    edge(scratch, scratch.rightW + 0.2, 0.04, R2)
    const c = rib.vert(L2.x, L2.y, L2.z, plank)
    const d = rib.vert(R2.x, R2.y, R2.z, plank)
    rib.quad(a, b, c, d)
    if (((s / 1.05) | 0) % 3 === 0) {
      for (const side of [-1, 1] as const) {
        const w = side < 0 ? p.leftW : p.rightW
        edge(p, side * (w + 0.42), 0, L)
        const post = rib.vert(L.x, L.y - 2.6, L.z, POST)
        const top = rib.vert(L.x, L.y + 3.7, L.z, WOOD)
        const post2 = rib.vert(
          L.x + p.tx * 0.28,
          L.y - 2.6,
          L.z + p.tz * 0.28,
          POST,
        )
        const top2 = rib.vert(
          L.x + p.tx * 0.28,
          L.y + 3.7,
          L.z + p.tz * 0.28,
          WOOD,
        )
        rib.quad(post, top, post2, top2)
        const wall0 = rib.vert(L.x, L.y + 0.2, L.z, WOOD2)
        const wall1 = rib.vert(L.x, L.y + 2.55, L.z, WOOD)
        mix(track, s + 1.05, scratch)
        const w2 = side < 0 ? scratch.leftW : scratch.rightW
        edge(scratch, side * (w2 + 0.42), 0, L2)
        const wall2 = rib.vert(L2.x, L2.y + 0.2, L2.z, WOOD2)
        const wall3 = rib.vert(L2.x, L2.y + 2.55, L2.z, WOOD)
        if (side < 0) rib.quad(wall0, wall1, wall2, wall3)
        else rib.quad(wall1, wall0, wall3, wall2)
      }
    }
  }
  for (let s = 438; s <= 502; s += 1.6) {
    mix(track, s, scratch)
    const peak = 4.55
    edge(scratch, -(scratch.leftW + 1.05), 3.55, L)
    edge(scratch, 0, peak, R)
    mix(track, s + 1.6, scratch)
    edge(scratch, -(scratch.leftW + 1.05), 3.55, L2)
    edge(scratch, 0, peak, R2)
    const roof = ((s / 1.6) | 0) % 2 === 0 ? ROOF : WOOD2
    rib.quad(
      rib.vert(L.x, L.y, L.z, roof),
      rib.vert(R.x, R.y, R.z, roof),
      rib.vert(L2.x, L2.y, L2.z, roof),
      rib.vert(R2.x, R2.y, R2.z, roof),
    )
    mix(track, s, scratch)
    edge(scratch, 0, peak, L)
    edge(scratch, scratch.rightW + 1.05, 3.55, R)
    mix(track, s + 1.6, scratch)
    edge(scratch, 0, peak, L2)
    edge(scratch, scratch.rightW + 1.05, 3.55, R2)
    rib.quad(
      rib.vert(L.x, L.y, L.z, roof),
      rib.vert(R.x, R.y, R.z, roof),
      rib.vert(L2.x, L2.y, L2.z, roof),
      rib.vert(R2.x, R2.y, R2.z, roof),
    )
  }
}

function addCreek(track: GpTrack, rib: Ribbon) {
  mix(track, 426, scratch)
  const p = scratch
  const y = -2.35
  for (let i = 0; i < 14; i++) {
    const lat = -20 + i * 3.0
    edge(p, lat, 0, L)
    const a = rib.vert(
      L.x - p.tx * 12,
      y,
      L.z - p.tz * 12,
      i % 2 ? CREEK : CREEK2,
    )
    const b = rib.vert(
      L.x + p.tx * 12,
      y,
      L.z + p.tz * 12,
      i % 2 ? CREEK : CREEK2,
    )
    edge(p, lat + 3.0, 0, R)
    const c = rib.vert(
      R.x - p.tx * 12,
      y,
      R.z - p.tz * 12,
      i % 2 ? CREEK2 : CREEK,
    )
    const d = rib.vert(
      R.x + p.tx * 12,
      y,
      R.z + p.tz * 12,
      i % 2 ? CREEK2 : CREEK,
    )
    rib.quad(a, c, b, d)
  }
  for (const side of [-1, 1] as const) {
    mix(track, 418, scratch)
    edge(scratch, side * 8.2, -0.2, L)
    mix(track, 434, scratch)
    edge(scratch, side * 8.2, 1.4, L2)
    const b0 = rib.vert(L.x, -2.3, L.z, BANK)
    const b1 = rib.vert(L.x, L.y, L.z, DIRT)
    const b2 = rib.vert(L2.x, -2.3, L2.z, BANK)
    const b3 = rib.vert(L2.x, L2.y, L2.z, DIRT)
    rib.quad(b0, b1, b2, b3)
  }
  for (const s of [408, 412, 416]) {
    mix(track, s, scratch)
    const yel = new T.Color('#ffe14a')
    const wh = new T.Color('#fff8d0')
    for (const lat of [-2.4, 0, 2.4]) {
      edge(scratch, lat, 0.12, L)
      const a = rib.vert(L.x, L.y, L.z, yel)
      const b = rib.vert(
        L.x + scratch.tx * 1.7,
        L.y + 0.35,
        L.z + scratch.tz * 1.7,
        wh,
      )
      const c = rib.vert(
        L.x - scratch.nx * 0.75,
        L.y,
        L.z - scratch.nz * 0.75,
        yel,
      )
      const d = rib.vert(
        L.x + scratch.nx * 0.75,
        L.y,
        L.z + scratch.nz * 0.75,
        yel,
      )
      rib.quad(c, a, d, b)
    }
  }
}

function addLaunchChevrons(track: GpTrack, rib: Ribbon) {
  for (let s = 638; s <= 666; s += 2.8) {
    mix(track, s, scratch)
    const yel = new T.Color('#ffd24a')
    const wh = new T.Color('#fff6d0')
    for (const lat of [-3.4, 0, 3.4]) {
      edge(scratch, lat, 0.13, L)
      const tipx = L.x + scratch.tx * 1.7
      const tipz = L.z + scratch.tz * 1.7
      const ax = L.x - scratch.nx * 0.55
      const az = L.z - scratch.nz * 0.55
      const bx = L.x + scratch.nx * 0.55
      const bz = L.z + scratch.nz * 0.55
      const a = rib.vert(ax, L.y, az, yel)
      const b = rib.vert(bx, L.y, bz, yel)
      const c = rib.vert(tipx, L.y + 0.02, tipz, wh)
      rib.idx.push(a, b, c)
    }
  }
}

function addStartLine(track: GpTrack, rib: Ribbon) {
  mix(track, 0, scratch)
  const p = scratch
  const black = new T.Color('#141414')
  for (let i = 0; i < 12; i++) {
    const lat0 = -p.leftW + (i * (p.leftW + p.rightW)) / 12
    const lat1 = lat0 + (p.leftW + p.rightW) / 12
    const c = i % 2 ? CURB_W : black
    edge(p, lat0, 0.11, L)
    edge(p, lat1, 0.11, R)
    mix(track, 1.8, scratch)
    edge(scratch, lat0, 0.11, L2)
    edge(scratch, lat1, 0.11, R2)
    rib.quad(
      rib.vert(L.x, L.y, L.z, c),
      rib.vert(R.x, R.y, R.z, c),
      rib.vert(L2.x, L2.y, L2.z, c),
      rib.vert(R2.x, R2.y, R2.z, c),
    )
  }
}

function addLipDrop(track: GpTrack, rib: Ribbon) {
  mix(track, 666, scratch)
  const a = scratch
  edge(a, -a.leftW - 1.2, 0, L)
  edge(a, a.rightW + 1.2, 0, R)
  const y0 = a.y
  const i0 = rib.vert(L.x, y0, L.z, CLIFF)
  const i1 = rib.vert(R.x, y0, R.z, CLIFF)
  const i2 = rib.vert(L.x + a.tx * 1.4, -5.4, L.z + a.tz * 1.4, GORGE)
  const i3 = rib.vert(R.x + a.tx * 1.4, -5.4, R.z + a.tz * 1.4, GORGE)
  rib.quad(i0, i1, i2, i3)
  mix(track, 762, scratch)
  const b = scratch
  edge(b, -b.leftW - 1.2, 0, L)
  edge(b, b.rightW + 1.2, 0, R)
  const j0 = rib.vert(L.x, b.y, L.z, CLIFF)
  const j1 = rib.vert(R.x, b.y, R.z, CLIFF)
  const j2 = rib.vert(L.x - b.tx * 1.4, -5.4, L.z - b.tz * 1.4, GORGE)
  const j3 = rib.vert(R.x - b.tx * 1.4, -5.4, R.z - b.tz * 1.4, GORGE)
  rib.quad(j1, j0, j3, j2)
}

function addGorgeFloor(track: GpTrack, rib: Ribbon) {
  const river = new T.Color('#2f8ea0')
  const river2 = new T.Color('#246878')
  const bed = new T.Color('#3a4a40')
  const bands = [-36, -14, 14, 36]
  let prev: number[] = []
  for (let s = 656; s <= 792; s += 2) {
    mix(track, s, scratch)
    const row: number[] = []
    for (let i = 0; i < bands.length; i++) {
      const lat = bands[i]
      edge(scratch, lat, 0, L)
      const col = Math.abs(lat) < 12 ? river : Math.abs(lat) < 22 ? river2 : bed
      const y = Math.abs(lat) < 12 ? -5.15 : -5.45
      row.push(rib.vert(L.x, y, L.z, col))
    }
    if (prev.length)
      for (let i = 0; i < bands.length - 1; i++)
        rib.quad(prev[i], prev[i + 1], row[i], row[i + 1])
    prev = row
  }
}

function nearestRoad(track: GpTrack, x: number, z: number) {
  const samples = track.samples
  let best = 1e9
  let roadY = 0
  let roadS = 0
  let glide = 1e9
  for (let k = 0; k < samples.length; k += 2) {
    const s = samples[k]
    const dx = s.x - x
    const dz = s.z - z
    const d2 = dx * dx + dz * dz
    if (s.s > 668 && s.s < 760) {
      if (d2 < glide) glide = d2
      continue
    }
    if (d2 < best) {
      best = d2
      roadY = s.y
      roadS = s.s
    }
  }
  return { dist: Math.sqrt(best), roadY, roadS, glide: Math.sqrt(glide) }
}

export function groundY(track: GpTrack, x: number, z: number) {
  const hit = nearestRoad(track, x, z)
  let y = -2.6 + hash(x * 0.17 + z * 0.11) * 0.55 + Math.sin(x * 0.04) * 0.35
  const inGorge = hit.glide < 58 && hit.dist > 8
  if (inGorge) {
    const t = Math.min(1, (1 - hit.glide / 58) * 1.15)
    y = y * (1 - t) + -5.6 * t
  }
  mix(track, 714, scratch)
  const fx = scratch.x + scratch.nx * 32
  const fz = scratch.z + scratch.nz * 32
  const fd = Math.hypot(x - fx, z - fz)
  if (fd < 28) {
    const t = 1 - fd / 28
    y = y * (1 - t) + -5.35 * t
  }
  if (hit.roadS >= 800 && hit.roadS <= 904) y = Math.min(y, hit.roadY - 0.85)
  if (!inGorge && fd >= 28 && hit.dist < 38) {
    const t = 1 - hit.dist / 38
    const bed =
      hit.roadS >= 800 && hit.roadS <= 904 ? hit.roadY - 0.9 : hit.roadY - 1.45
    y = y * (1 - t) + bed * t
  }
  if (!inGorge && fd >= 22 && hit.dist < 16) y = Math.min(y, hit.roadY - 1.25)
  if (hit.roadS >= 400 && hit.roadS <= 442 && hit.dist < 26)
    y = Math.min(y, -3.2)
  if (hit.roadS >= 930 && hit.roadS <= 1010 && hit.dist < 22)
    y = Math.min(y, hit.roadY - 1.4)
  return y
}

function terrain(track: GpTrack) {
  const geo = new T.PlaneGeometry(560, 680, 84, 100)
  geo.rotateX(-Math.PI / 2)
  geo.translate(-8, 0, 76)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, groundY(track, pos.getX(i), pos.getZ(i)))
  geo.computeVertexNormals()
  paintFn(geo, (_i, x, y, z, c) => {
    if (y < -4.4) c.set('#245458')
    else if (y > 12) c.set('#3a6832')
    else if (y > 4)
      c.set(hash(x * 0.17 + z * 0.11) > 0.5 ? '#3d7234' : '#2f5e2c')
    else c.set(hash(x * 0.2 + z * 0.13) > 0.5 ? '#3f8a38' : '#347434')
  })
  return meshOf(geo)
}

export function buildCourse(track: GpTrack) {
  const root = new T.Group()
  root.add(terrain(track))
  const asphalt = canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#31405f'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) {
        const g = 36 + ((hash(i * 1.7) * 46) | 0)
        ctx.fillStyle = `rgba(${g},${g + 8},${g + 18},0.35)`
        ctx.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2, 2)
      }
    },
    true,
  )
  const roadMat = lambertMap.clone()
  roadMat.map = asphalt
  const n = track.samples.length
  const chunk = Math.ceil(n / 8)
  for (let c = 0; c < 8; c++) {
    const road = new Ribbon()
    const curb = new Ribbon()
    const sh = new Ribbon()
    addRoadStrip(track, c * chunk, Math.min(n, (c + 1) * chunk), road, curb, sh)
    if (road.idx.length) root.add(meshOf(road.geo(true), roadMat))
    if (sh.idx.length) root.add(meshOf(sh.geo()))
    if (curb.idx.length) root.add(meshOf(curb.geo(), lambertD))
  }
  const walls = new Ribbon()
  const cliffs = new Ribbon()
  const gorge = new Ribbon()
  addWalls(track, walls, cliffs, gorge)
  if (walls.idx.length) root.add(meshOf(walls.geo(), lambertD))
  if (cliffs.idx.length) root.add(meshOf(cliffs.geo(), lambertD))
  const rocks = new Ribbon()
  addCliffRocks(track, rocks)
  if (rocks.idx.length) root.add(meshOf(rocks.geo(), lambertD))
  if (gorge.idx.length) root.add(meshOf(gorge.geo(), lambertD))
  const floor = new Ribbon()
  addGorgeFloor(track, floor)
  addLipDrop(track, floor)
  if (floor.idx.length) root.add(meshOf(floor.geo(), lambertD))
  const bridge = new Ribbon()
  addBridge(track, bridge)
  root.add(meshOf(bridge.geo(), lambertD))
  const creek = new Ribbon()
  addCreek(track, creek)
  addLaunchChevrons(track, creek)
  addStartLine(track, creek)
  root.add(meshOf(creek.geo(), lambertD))

  const wet = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3d4a62'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(180,210,230,${0.04 + hash(i) * 0.08})`
      ctx.fillRect(hash(i * 3) * w, hash(i * 5) * h, 18, 3)
    }
  })
  const wetMat = new T.MeshLambertMaterial({
    map: wet,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })
  const wetMesh = new T.Mesh(new T.PlaneGeometry(1, 1), wetMat)
  wetMesh.visible = false
  root.add(wetMesh)

  return {
    root,
    setWet(lap: number) {
      wetMat.opacity = lap >= 2 ? 0.18 : 0
    },
  }
}
