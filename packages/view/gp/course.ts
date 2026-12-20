import * as T from 'three'
import { RoadSurface } from './surface'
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

const ASPH = new T.Color('#4a5568')
const ASPH2 = new T.Color('#3e4a5c')
const WEAR = new T.Color('#2e3848')
const LINE = new T.Color('#f6edd4')
const EDGE = new T.Color('#f4ead0')
const CURB_R = new T.Color('#e23b32')
const CURB_W = new T.Color('#f6f0e4')
const GRASS = new T.Color('#2f7a32')
const GRASS2 = new T.Color('#246428')
const DIRT = new T.Color('#9a6840')
const DIRT2 = new T.Color('#7a4e2c')
const DIRTLINE = new T.Color('#c4a070')
const WATERBED = new T.Color('#b8a878')
const WATERBED2 = new T.Color('#9a8a60')
const WET = new T.Color('#4a5558')
const WET2 = new T.Color('#3a4548')
const RAIL = new T.Color('#e2d0a4')
const POST = new T.Color('#6a4030')
const CLIFF = new T.Color('#6a6468')
const STRATA = new T.Color('#5a524c')
const STRATA2 = new T.Color('#7a6e64')
const MOSS = new T.Color('#3f7a34')
const GORGE = new T.Color('#2e383c')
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

// Give the rear axle a full strip under it at the 760 m touchdown.
const landingEdge = 758
function airGap(p: GpSample) {
  return p.s > 668 && p.s < landingEdge && (p.zones & GP_ZONE.glide) !== 0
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
  if (p.s >= 418 && p.s <= 506) {
    if (edgeBand) return WOOD
    return ((p.s / 1.05) | 0) % 2 === 0 ? WOOD : WOOD2
  }
  if (p.s >= 640 && p.s <= 668) {
    if (edgeBand) return new T.Color('#d8f0ff')
    return ((p.i + ((lat * 2) | 0)) & 1) === 0
      ? new T.Color('#2a6aaa')
      : new T.Color('#1e5488')
  }
  if (p.s >= 640 && p.s <= 790) {
    if (edgeBand) return EDGE
    return ((p.i + ((lat * 2) | 0)) & 1) === 0 ? WET : WET2
  }
  if (p.s >= 220 && p.s < 400) {
    if (edgeBand) return DIRTLINE
    const wear = Math.abs(lat) < 1.15
    if (wear) return DIRT2
    return ((p.i + ((lat * 2) | 0)) & 1) === 0 ? DIRT : DIRT2
  }
  if (edgeBand) return EDGE
  const stripe = Math.abs(lat) < 0.18 && ((p.s / 3.2) | 0) % 2 === 0
  if (stripe) return LINE
  if (Math.abs(lat) < 1.05) return WEAR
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
    if (airGap(a) || airGap(b)) continue
    const yLift = 0.1
    const bands = [-1, -0.9, -0.78, 0, 0.78, 0.9, 1]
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
    if (airGap(a) || airGap(b)) continue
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
        // Build the profile from the endpoint sample so neighbours share the
        // same silhouette, including the shoulder seam and the mossy top.
        const profile = (p: GpSample, foot: typeof L) => {
          const rise = 7.2 + hash(p.i * 2) * 2.4
          const point = (distance: number, height: number, color: T.Color) =>
            cliffs.vert(
              foot.x - p.nx * side * distance,
              foot.y + height,
              foot.z - p.nz * side * distance,
              color,
            )
          const row = [point(0, -0.02, GORGE)]
          for (let band = 1; band < 5; band++) {
            const u = band / 5
            const jag = (hash(p.i * 7 + band) - 0.5) * 0.75
            row.push(
              point(
                0.7 + u * 5.4 + jag,
                u * rise - 0.35,
                band % 2 ? STRATA : STRATA2,
              ),
            )
          }
          row.push(
            point(6.4, rise, MOSS),
            point(10, rise - 0.4, CLIFF),
            point(10, -1.8, GORGE),
          )
          return row
        }
        const start = profile(a, L)
        const end = profile(b, L2)
        for (let j = 1; j < start.length; j++) {
          if (side < 0) cliffs.quad(start[j - 1], start[j], end[j - 1], end[j])
          else cliffs.quad(start[j], start[j - 1], end[j], end[j - 1])
        }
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
  const fern = new T.Color('#3f8a38')
  for (let i = 0; i < track.samples.length; i += 1) {
    const p = track.samples[i]
    for (const side of [-1, 1] as const) {
      const wall = side < 0 ? p.wallL : p.wallR
      if (wall !== 'cliff') continue
      const w = side < 0 ? p.leftW : p.rightW
      const sh = side < 0 ? p.leftShoulder : p.rightShoulder
      for (let layer = 0; layer < 2; layer++) {
        edge(
          p,
          side * (w + sh + 3.95 + layer * 1.4 + hash(i + layer) * 0.45),
          0,
          L,
        )
        const h = 2.2 + hash(i * 3 + layer) * 2.4
        const g = new T.IcosahedronGeometry(1, 0)
        g.scale(2.6 + hash(i + layer) * 0.5, h, 3.1 + hash(i * 2 + layer) * 0.4)
        g.rotateY(hash(i * 5 + layer) * 3)
        g.translate(L.x, p.y + h * 0.38 - 0.15, L.z)
        const pos = g.getAttribute('position')
        const base = rib.pos.length / 3
        const c =
          hash(i * 7 + layer) > 0.62
            ? moss
            : hash(i + layer) > 0.5
              ? stone
              : stone2
        for (let k = 0; k < pos.count; k++)
          rib.vert(pos.getX(k), pos.getY(k), pos.getZ(k), c)
        const idx = g.getIndex()
        if (idx)
          for (let k = 0; k < idx.count; k += 3)
            rib.idx.push(
              base + idx.getX(k),
              base + idx.getX(k + 1),
              base + idx.getX(k + 2),
            )
        else
          for (let k = 0; k < pos.count; k += 3)
            rib.idx.push(base + k, base + k + 1, base + k + 2)
        g.dispose()
      }
      if (i % 2 === 0) {
        edge(p, side * (w + sh + 0.7), 0, L)
        const tuft = new T.ConeGeometry(0.28, 0.7, 5)
        tuft.translate(L.x, p.y + 0.28, L.z)
        const pos = tuft.getAttribute('position')
        const base = rib.pos.length / 3
        for (let k = 0; k < pos.count; k++)
          rib.vert(pos.getX(k), pos.getY(k), pos.getZ(k), fern)
        const idx = tuft.getIndex()
        if (idx)
          for (let k = 0; k < idx.count; k += 3)
            rib.idx.push(
              base + idx.getX(k),
              base + idx.getX(k + 1),
              base + idx.getX(k + 2),
            )
        tuft.dispose()
      }
    }
  }
}

function addBridge(track: GpTrack, rib: Ribbon, deck: Ribbon) {
  const stone = new T.Color('#7a746c')
  const stone2 = new T.Color('#5a564e')
  for (const s of [436, 504]) {
    mix(track, s, scratch)
    const p = { ...scratch }
    for (const side of [-1, 1] as const) {
      const w = side < 0 ? p.leftW : p.rightW
      edge(p, side * (w + 0.15), 0.1, L)
      edge(p, side * (w + 1.6), -1.4, R)
      mix(track, s + (s < 460 ? 6 : -6), scratch)
      const w2 = side < 0 ? scratch.leftW : scratch.rightW
      edge(scratch, side * (w2 + 0.15), 0.1, L2)
      edge(scratch, side * (w2 + 1.6), -1.4, R2)
      const a = rib.vert(L.x, L.y, L.z, stone)
      const b = rib.vert(R.x, R.y, R.z, stone2)
      const c = rib.vert(L2.x, L2.y, L2.z, stone)
      const d = rib.vert(R2.x, R2.y, R2.z, stone2)
      if (side < 0) rib.quad(b, a, d, c)
      else rib.quad(a, b, c, d)
    }
    mix(track, s, scratch)
    edge(scratch, -scratch.leftW - 0.4, 0.11, L)
    edge(scratch, scratch.rightW + 0.4, 0.11, R)
    mix(track, s + (s < 460 ? 5.5 : -5.5), scratch)
    edge(scratch, -scratch.leftW - 0.4, 0.11, L2)
    edge(scratch, scratch.rightW + 0.4, 0.11, R2)
    rib.quad(
      rib.vert(L.x, L.y, L.z, WOOD),
      rib.vert(R.x, R.y, R.z, WOOD),
      rib.vert(L2.x, L2.y, L2.z, WOOD2),
      rib.vert(R2.x, R2.y, R2.z, WOOD2),
    )
  }
  for (let s = 418; s <= 506; s += 1.05) {
    mix(track, s, scratch)
    const p = { ...scratch }
    edge(p, -p.leftW - p.leftShoulder - 0.42, 0.11, L)
    edge(p, p.rightW + p.rightShoulder + 0.42, 0.11, R)
    const plank = ((s / 1.05) | 0) % 2 === 0 ? WOOD : WOOD2
    const a = deck.vert(L.x, L.y, L.z, plank)
    const b = deck.vert(R.x, R.y, R.z, plank)
    mix(track, s + 0.98, scratch)
    edge(scratch, -scratch.leftW - scratch.leftShoulder - 0.42, 0.11, L2)
    edge(scratch, scratch.rightW + scratch.rightShoulder + 0.42, 0.11, R2)
    const c = deck.vert(L2.x, L2.y, L2.z, plank)
    const d = deck.vert(R2.x, R2.y, R2.z, plank)
    deck.quad(a, b, c, d)
    if (s >= 436 && ((s / 1.05) | 0) % 3 === 0) {
      for (const side of [-1, 1] as const) {
        const w =
          side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder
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
        const w2 =
          side < 0
            ? scratch.leftW + scratch.leftShoulder
            : scratch.rightW + scratch.rightShoulder
        edge(scratch, side * (w2 + 0.42), 0, L2)
        const wall2 = rib.vert(L2.x, L2.y + 0.2, L2.z, WOOD2)
        const wall3 = rib.vert(L2.x, L2.y + 2.55, L2.z, WOOD)
        if (side < 0) rib.quad(wall0, wall1, wall2, wall3)
        else rib.quad(wall1, wall0, wall3, wall2)
      }
    }
  }
  for (let s = 436; s <= 506; s += 1.6) {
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
}

function addRamp(track: GpTrack, rib: Ribbon) {
  const ramp = new T.Color('#c47840')
  const ramp2 = new T.Color('#8a4a28')
  // End just past the takeoff point. The track profile provides the rise.
  const liftAt = (s: number) => 0.12 + (s - 406) * 0.008
  for (let s = 406; s < 420; s++) {
    mix(track, s, scratch)
    const lift = liftAt(s)
    edge(scratch, -scratch.leftW - scratch.leftShoulder, lift, L)
    edge(scratch, scratch.rightW + scratch.rightShoulder, lift, R)
    mix(track, s + 1, scratch)
    const lift2 = liftAt(s + 1)
    edge(scratch, -scratch.leftW - scratch.leftShoulder, lift2, L2)
    edge(scratch, scratch.rightW + scratch.rightShoulder, lift2, R2)
    const plank = ((s / 1.2) | 0) % 2 === 0 ? ramp : ramp2
    rib.quad(
      rib.vert(L.x, L.y, L.z, plank),
      rib.vert(R.x, R.y, R.z, plank),
      rib.vert(L2.x, L2.y, L2.z, plank),
      rib.vert(R2.x, R2.y, R2.z, plank),
    )
  }
  mix(track, 416, scratch)
  const yel = new T.Color('#ffe14a')
  for (const lat of [-2.2, 2.2]) {
    edge(scratch, lat, liftAt(416) + 0.02, L)
    const a = rib.vert(L.x, L.y, L.z, yel)
    const b = rib.vert(
      L.x + scratch.tx * 1.4,
      L.y + 0.08,
      L.z + scratch.tz * 1.4,
      yel,
    )
    const c = rib.vert(
      L.x - scratch.nx * 0.35,
      L.y,
      L.z - scratch.nz * 0.35,
      yel,
    )
    rib.idx.push(a, b, c)
  }
}

function addLaunchChevrons(track: GpTrack, rib: Ribbon) {
  const blue = new T.Color('#3a8ad4')
  const wing = new T.Color('#e8f6ff')
  const lip = new T.Color('#1e4a78')
  // Paint the launch markings on the sloped surface, sharing its grade and bank.
  const point = (s: number, lat: number) => {
    mix(track, s, scratch)
    edge(scratch, lat, 0.145, L)
    return rib.vert(L.x, L.y, L.z, wing)
  }
  for (let s = 642; s <= 662; s += 5) {
    for (const side of [-1, 1]) {
      rib.quad(
        point(s, side * 2.8),
        point(s + 1.5, 0),
        point(s + 0.7, side * 2.8),
        point(s + 2.2, 0),
      )
    }
  }
  mix(track, 666, scratch)
  edge(scratch, -scratch.leftW, 0.18, L)
  edge(scratch, scratch.rightW, 0.18, R)
  mix(track, 668, scratch)
  edge(scratch, -scratch.leftW, 0.42, L2)
  edge(scratch, scratch.rightW, 0.42, R2)
  rib.quad(
    rib.vert(L.x, L.y, L.z, blue),
    rib.vert(R.x, R.y, R.z, blue),
    rib.vert(L2.x, L2.y, L2.z, lip),
    rib.vert(R2.x, R2.y, R2.z, lip),
  )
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
  mix(track, landingEdge, scratch)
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
  const fx = scratch.x + scratch.nx * 34
  const fz = scratch.z + scratch.nz * 34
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
  const geo = new T.PlaneGeometry(560, 680, 64, 76)
  geo.rotateX(-Math.PI / 2)
  geo.translate(-8, 0, 76)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, groundY(track, pos.getX(i), pos.getZ(i)))
  geo.computeVertexNormals()
  paintFn(geo, (_i, x, y, z, c) => {
    if (y < -4.4) c.set('#1e4a48')
    else if (y > 12) c.set('#2a5e28')
    else if (y > 4)
      c.set(hash(x * 0.17 + z * 0.11) > 0.5 ? '#2f6a2c' : '#245824')
    else c.set(hash(x * 0.2 + z * 0.13) > 0.5 ? '#2f7a32' : '#246428')
  })
  return meshOf(geo)
}

function skirt() {
  const geo = new T.CircleGeometry(520, 40)
  geo.rotateX(-Math.PI / 2)
  geo.translate(-8, -7.2, 76)
  paintFn(geo, (_i, x, _y, z, c) => {
    c.set(hash(x * 0.05 + z * 0.04) > 0.5 ? '#245824' : '#1e4a28')
  })
  return meshOf(geo)
}

export function buildCourse(track: GpTrack) {
  const root = new T.Group()
  root.add(skirt())
  root.add(terrain(track))
  const asphalt = canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8d2c6'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 1400; i++) {
        const g = 90 + ((hash(i * 1.7) * 80) | 0)
        ctx.fillStyle = `rgba(${g},${g - 4},${g - 10},0.42)`
        ctx.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2, 2)
      }
      ctx.fillStyle = 'rgba(40,36,32,0.12)'
      ctx.fillRect(w * 0.42, 0, w * 0.16, h)
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = `rgba(50,46,40,${0.08 + hash(i) * 0.1})`
        ctx.beginPath()
        ctx.moveTo(hash(i * 4) * w, 0)
        ctx.lineTo(hash(i * 6) * w, h)
        ctx.stroke()
      }
    },
    true,
  )
  asphalt.repeat.set(2.4, 2.4)
  const roadMat = lambertMap.clone()
  roadMat.map = asphalt
  const n = track.samples.length
  const surface = new RoadSurface()
  const chunk = Math.ceil(n / 4)
  for (let c = 0; c < 4; c++) {
    const road = new Ribbon()
    const curb = new Ribbon()
    const sh = new Ribbon()
    addRoadStrip(track, c * chunk, Math.min(n, (c + 1) * chunk), road, curb, sh)
    for (const part of [road, curb, sh]) surface.add(part)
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
  const deck = new Ribbon()
  addBridge(track, bridge, deck)
  addRamp(track, deck)
  surface.add(deck)
  root.add(meshOf(deck.geo(), lambertD))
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
    surface,
    setWet(lap: number) {
      wetMat.opacity = lap >= 2 ? 0.18 : 0
    },
  }
}
