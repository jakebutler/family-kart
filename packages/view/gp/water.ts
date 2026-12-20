import * as T from 'three'
import type { GpKart, GpTrack } from '../../gp/types'
import type { GpCaps } from './quality'
import {
  Ribbon,
  blankSample,
  canvasTex,
  dummy,
  edge,
  hash,
  lambertD,
  meshOf,
  mix,
  poseAt,
} from './mesh'

const scratch = blankSample()
const L = { x: 0, y: 0, z: 0 }
const R = { x: 0, y: 0, z: 0 }

export type FallsAnchor = {
  x: number
  y: number
  z: number
  yaw: number
  lip: number
}

export function fallsAnchor(track: GpTrack): FallsAnchor {
  mix(track, 714, scratch)
  const x = scratch.x + scratch.nx * 34
  const z = scratch.z + scratch.nz * 34
  return {
    x,
    y: -3.6,
    z,
    yaw: Math.atan2(scratch.x - x, scratch.z - z),
    lip: 26.4,
  }
}

function fallsTex(kind: number) {
  return canvasTex(
    256,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      if (kind === 0) {
        g.addColorStop(0, '#e8f6fb')
        g.addColorStop(0.35, '#6aafc8')
        g.addColorStop(1, '#f2fbff')
      } else if (kind === 1) {
        g.addColorStop(0, '#f4ffff')
        g.addColorStop(0.4, '#8ec8dc')
        g.addColorStop(1, '#ffffff')
      } else {
        g.addColorStop(0, '#ffffff')
        g.addColorStop(0.5, '#d4f0f8')
        g.addColorStop(1, '#ffffff')
      }
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      const streaks = kind === 2 ? 42 : 28
      for (let i = 0; i < streaks; i++) {
        const x = hash(i * 3.1 + kind) * w
        const thick = 3 + hash(i * 5 + kind) * (kind === 2 ? 7 : 12)
        ctx.fillStyle =
          kind === 0
            ? `rgba(255,255,255,${0.38 + hash(i) * 0.5})`
            : `rgba(255,255,255,${0.5 + hash(i * 2) * 0.45})`
        const y0 = hash(i * 7) * h * 0.55
        ctx.fillRect(x, y0, thick, 40 + hash(i * 11) * 160)
        if (hash(i * 13) > 0.35) {
          ctx.fillStyle = 'rgba(70,140,170,0.35)'
          ctx.fillRect(x, hash(i * 17) * h, thick + 2, 18 + hash(i) * 40)
        }
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.15 + hash(i * 9) * 0.4})`
        ctx.fillRect(
          hash(i * 4.2) * w,
          hash(i * 6.6) * h,
          1 + hash(i) * 3,
          18 + hash(i * 2) * 70,
        )
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillRect(0, 0, w, 18)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fillRect(0, h - 28, w, 28)
    },
    true,
  )
}

function foamTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + hash(i) * 0.55})`
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 3) * w,
          hash(i * 5) * h,
          8 + hash(i) * 22,
          4 + hash(i * 2) * 10,
          hash(i) * 3,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    },
    true,
  )
}

function causticTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = '#c8fff4'
      ctx.lineWidth = 2.4
      for (let i = 0; i < 22; i++) {
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 3) * w,
          hash(i * 5) * h,
          16 + hash(i) * 26,
          7 + hash(i * 2) * 12,
          hash(i) * 2,
          0,
          Math.PI * 2,
        )
        ctx.stroke()
      }
    },
    true,
  )
}

function rippleTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#3a8a98')
      g.addColorStop(0.5, '#1e6070')
      g.addColorStop(1, '#2a7888')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(180,240,230,0.45)'
      ctx.lineWidth = 2
      for (let i = 0; i < 16; i++) {
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 3) * w,
          hash(i * 5) * h,
          20 + hash(i) * 30,
          6 + hash(i * 2) * 10,
          hash(i),
          0,
          Math.PI * 2,
        )
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255,255,220,0.12)'
      for (let i = 0; i < 12; i++)
        ctx.fillRect(hash(i * 7) * w, hash(i * 9) * h, 40, 3)
    },
    true,
  )
}

function riverFlowTex() {
  return canvasTex(
    128,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#3aa0b4'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = `rgba(220,250,255,${0.18 + hash(i) * 0.35})`
        ctx.fillRect(hash(i * 3) * w, hash(i * 5) * h, 3, 30 + hash(i) * 50)
      }
    },
    true,
  )
}

function sandTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c4b48a'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 700; i++) {
        const g = 90 + ((hash(i * 1.9) * 70) | 0)
        ctx.fillStyle = `rgba(${g + 20},${g},${g - 20},0.45)`
        ctx.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2, 2)
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(90,80,60,${0.25 + hash(i) * 0.3})`
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 4) * w,
          hash(i * 6) * h,
          3 + hash(i) * 5,
          2 + hash(i * 2) * 3,
          0,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    },
    true,
  )
}

function riverRibbon(
  track: GpTrack,
  y: number,
  half: number,
  flip: boolean,
  color: T.Color,
) {
  const rib = new Ribbon()
  const n = track.samples.length
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]
    if (a.s < 788 || a.s > 918) continue
    const b = track.samples[(i + 1) % n]
    if (b.s < 788 && a.s < 900) continue
    edge(a, -half, 0, L)
    edge(a, half, 0, R)
    const i0 = rib.vert(L.x, y, L.z, color, 0, a.s * 0.04)
    const i1 = rib.vert(R.x, y, R.z, color, 1, a.s * 0.04)
    edge(b, -half, 0, L)
    edge(b, half, 0, R)
    const i2 = rib.vert(L.x, y, L.z, color, 0, b.s * 0.04)
    const i3 = rib.vert(R.x, y, R.z, color, 1, b.s * 0.04)
    if (flip) rib.quad(i1, i0, i3, i2)
    else rib.quad(i0, i1, i2, i3)
  }
  return rib
}

function chip(
  rib: Ribbon,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  c: T.Color,
  yaw: number,
) {
  const g = new T.DodecahedronGeometry(1)
  g.scale(sx, sy, sz)
  g.rotateY(yaw)
  g.translate(x, y, z)
  const p = g.getAttribute('position')
  const idx = g.getIndex()
  const base = rib.pos.length / 3
  for (let i = 0; i < p.count; i++) rib.vert(p.getX(i), p.getY(i), p.getZ(i), c)
  if (idx)
    for (let i = 0; i < idx.count; i += 3)
      rib.idx.push(
        base + idx.getX(i),
        base + idx.getX(i + 1),
        base + idx.getX(i + 2),
      )
  else
    for (let i = 0; i < p.count; i += 3)
      rib.idx.push(base + i, base + i + 1, base + i + 2)
  g.dispose()
}

function curvedSheet(
  a: FallsAnchor,
  fx: number,
  fz: number,
  rx: number,
  rz: number,
  width: number,
  drop: number,
  bulge: number,
  segsU: number,
  segsV: number,
  yLip: number,
  forward: number,
) {
  const rib = new Ribbon()
  const rows: number[][] = []
  const col = new T.Color('#d8f4ff')
  for (let v = 0; v <= segsV; v++) {
    const tv = v / segsV
    const y = yLip - tv * drop
    const out = forward + bulge * Math.sin(tv * Math.PI)
    const w = width * (0.82 + tv * 0.28)
    const row: number[] = []
    for (let u = 0; u <= segsU; u++) {
      const tu = u / segsU
      const lat = (tu - 0.5) * w
      const lipCurve = (1 - tv) * lat * lat * 0.01
      const x = a.x + rx * lat + fx * (out - lipCurve)
      const z = a.z + rz * lat + fz * (out - lipCurve)
      row.push(rib.vert(x, y, z, col, tu * 1.4, tv * 2.6))
    }
    rows.push(row)
  }
  for (let v = 0; v < segsV; v++)
    for (let u = 0; u < segsU; u++)
      rib.quad(rows[v][u], rows[v][u + 1], rows[v + 1][u], rows[v + 1][u + 1])
  return rib.geo(true)
}

function lipRiver(
  a: FallsAnchor,
  fx: number,
  fz: number,
  rx: number,
  rz: number,
) {
  const rib = new Ribbon()
  const water = new T.Color('#4ab0c4')
  const foam = new T.Color('#e8ffff')
  const y = a.lip - 0.12
  for (let i = 0; i < 10; i++) {
    const t0 = i / 10
    const t1 = (i + 1) / 10
    const d0 = 16 - t0 * 16
    const d1 = 16 - t1 * 16
    const w0 = 9.4 + t0 * 3.2
    const w1 = 9.4 + t1 * 3.2
    const c = i > 7 ? foam : water
    const a0 = rib.vert(
      a.x - rx * w0 - fx * d0,
      y,
      a.z - rz * w0 - fz * d0,
      c,
      0,
      t0,
    )
    const a1 = rib.vert(
      a.x + rx * w0 - fx * d0,
      y,
      a.z + rz * w0 - fz * d0,
      c,
      1,
      t0,
    )
    const a2 = rib.vert(
      a.x - rx * w1 - fx * d1,
      y - t1 * 0.08,
      a.z - rz * w1 - fz * d1,
      c,
      0,
      t1,
    )
    const a3 = rib.vert(
      a.x + rx * w1 - fx * d1,
      y - t1 * 0.08,
      a.z + rz * w1 - fz * d1,
      c,
      1,
      t1,
    )
    rib.quad(a0, a1, a2, a3)
  }
  return rib.geo(true)
}

function lipFoam(
  a: FallsAnchor,
  fx: number,
  fz: number,
  rx: number,
  rz: number,
) {
  const rib = new Ribbon()
  const c = new T.Color('#f4ffff')
  const y = a.lip + 0.08
  for (let i = 0; i < 16; i++) {
    const u0 = i / 16
    const u1 = (i + 1) / 16
    const lat0 = (u0 - 0.5) * 22
    const lat1 = (u1 - 0.5) * 22
    const curve0 = lat0 * lat0 * 0.01
    const curve1 = lat1 * lat1 * 0.01
    rib.quad(
      rib.vert(
        a.x + rx * lat0 + fx * (0.4 - curve0),
        y,
        a.z + rz * lat0 + fz * (0.4 - curve0),
        c,
        u0,
        0,
      ),
      rib.vert(
        a.x + rx * lat1 + fx * (0.4 - curve1),
        y,
        a.z + rz * lat1 + fz * (0.4 - curve1),
        c,
        u1,
        0,
      ),
      rib.vert(
        a.x + rx * lat0 + fx * (2.4 - curve0),
        y - 0.35,
        a.z + rz * lat0 + fz * (2.4 - curve0),
        c,
        u0,
        1,
      ),
      rib.vert(
        a.x + rx * lat1 + fx * (2.4 - curve1),
        y - 0.35,
        a.z + rz * lat1 + fz * (2.4 - curve1),
        c,
        u1,
        1,
      ),
    )
  }
  return rib.geo(true)
}

function bulgeStreams(
  a: FallsAnchor,
  fx: number,
  fz: number,
  rx: number,
  rz: number,
) {
  const rib = new Ribbon()
  const white = new T.Color('#f4ffff')
  const pale = new T.Color('#c8eef8')
  const drop = a.lip - a.y
  for (let i = -11; i <= 11; i++) {
    if (hash(i * 4.2) < 0.18) continue
    const lat = i * 1.15
    const w = 0.28 + hash(i * 2) * 0.38
    const segs = 10
    let prev: number[] = []
    for (let v = 0; v <= segs; v++) {
      const tv = v / segs
      const y = a.lip - tv * drop
      const out = 1.15 + 6.6 * Math.sin(tv * Math.PI)
      const x = a.x + rx * lat + fx * out
      const z = a.z + rz * lat + fz * out
      const c = v < 2 || v > 8 ? white : pale
      const row = [
        rib.vert(x - rx * w, y, z - rz * w, c),
        rib.vert(x + rx * w, y, z + rz * w, c),
      ]
      if (prev.length) rib.quad(prev[0], prev[1], row[0], row[1])
      prev = row
    }
  }
  return rib.geo()
}

function lipBanks(
  a: FallsAnchor,
  fx: number,
  fz: number,
  rx: number,
  rz: number,
) {
  const rib = new Ribbon()
  const rock = new T.Color('#2a3034')
  const moss = new T.Color('#2f6a32')
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 8; i++) {
      const d0 = 16 - i * 2
      const d1 = 16 - (i + 1) * 2
      const w = 11.2
      const y = a.lip - 0.05
      const c = i % 2 ? rock : moss
      rib.quad(
        rib.vert(
          a.x + rx * side * w - fx * d0,
          y + 0.7,
          a.z + rz * side * w - fz * d0,
          c,
        ),
        rib.vert(
          a.x + rx * side * (w + 2.4) - fx * d0,
          y + 1.1,
          a.z + rz * side * (w + 2.4) - fz * d0,
          rock,
        ),
        rib.vert(
          a.x + rx * side * w - fx * d1,
          y + 0.7,
          a.z + rz * side * w - fz * d1,
          c,
        ),
        rib.vert(
          a.x + rx * side * (w + 2.4) - fx * d1,
          y + 1.1,
          a.z + rz * side * (w + 2.4) - fz * d1,
          rock,
        ),
      )
    }
  }
  return rib.geo()
}

function poolMesh(a: FallsAnchor, fx: number, fz: number) {
  const rib = new Ribbon()
  const deep = new T.Color('#143e4c')
  const mid = new T.Color('#1e5864')
  const foam = new T.Color('#e8ffff')
  const cx = a.x + fx * 8.5
  const cz = a.z + fz * 8.5
  const rings = [0, 3.4, 7.2, 12.4]
  const cols = [foam, foam, mid, deep]
  const segs = 22
  const idx: number[][] = []
  for (let r = 0; r < rings.length; r++) {
    const row: number[] = []
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2
      const wobble = 1 + 0.08 * Math.sin(ang * 3 + r)
      const rad = rings[r] * wobble
      row.push(
        rib.vert(
          cx + Math.cos(ang) * rad * 1.15,
          a.y + 0.18 + (r === 0 ? 0.08 : 0),
          cz + Math.sin(ang) * rad * 0.82,
          cols[r],
          i / segs,
          r / 3,
        ),
      )
    }
    idx.push(row)
  }
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < segs; i++)
      rib.quad(idx[r][i], idx[r][i + 1], idx[r + 1][i], idx[r + 1][i + 1])
  return rib.geo(true)
}

function buildFallsMesh(track: GpTrack) {
  const a = fallsAnchor(track)
  const g = new T.Group()
  const rock = new Ribbon()
  const wet = new T.Color('#2a3034')
  const wet2 = new T.Color('#3a4044')
  const moss = new T.Color('#2f6a32')
  const moss2 = new T.Color('#3f7a38')
  const fx = Math.sin(a.yaw)
  const fz = Math.cos(a.yaw)
  const rx = Math.cos(a.yaw)
  const rz = -Math.sin(a.yaw)
  for (let i = -7; i <= 7; i++) {
    const h = 18.5 + 4.4 * Math.cos(i * 0.55)
    const side = Math.abs(i) >= 5
    chip(
      rock,
      a.x + rx * i * 2.7 - fx * 3.8,
      a.y + h * 0.5,
      a.z + rz * i * 2.7 - fz * 3.8,
      side ? 4.2 : 3.5,
      h,
      side ? 5.2 : 4.4,
      i % 2 ? wet : wet2,
      a.yaw + i * 0.07,
    )
    chip(
      rock,
      a.x + rx * i * 2.55 - fx * 2.8,
      a.y + h * 1.05,
      a.z + rz * i * 2.55 - fz * 2.8,
      2.6,
      1.05,
      3.0,
      i % 2 ? moss : moss2,
      a.yaw,
    )
    if (side)
      chip(
        rock,
        a.x + rx * i * 2.9 + fx * 1.2,
        a.y + 3.2,
        a.z + rz * i * 2.9 + fz * 1.2,
        2.4,
        3.4,
        2.6,
        wet,
        a.yaw + 0.3,
      )
  }
  for (let i = 0; i < 10; i++) {
    const side = i < 5 ? -1 : 1
    const k = i % 5
    chip(
      rock,
      a.x + rx * side * (12.5 + k * 0.6) + fx * (2 + k),
      a.y + 1.4 + hash(i) * 1.2,
      a.z + rz * side * (12.5 + k * 0.6) + fz * (2 + k),
      1.6,
      1.8 + hash(i * 2),
      1.5,
      hash(i) > 0.5 ? moss : wet2,
      a.yaw + k,
    )
  }
  g.add(meshOf(rock.geo(), lambertD))
  return { group: g, anchor: a, fx, fz, rx, rz }
}

function shaftGeo() {
  const a = new T.PlaneGeometry(0.7, 5.4)
  const b = new T.PlaneGeometry(0.7, 5.4)
  b.rotateY(Math.PI / 2)
  const g = new T.BufferGeometry()
  const merged = [a, b]
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let base = 0
  for (const m of merged) {
    const p = m.getAttribute('position')
    const u = m.getAttribute('uv')
    const ix = m.getIndex()
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i))
      uv.push(u.getX(i), u.getY(i))
    }
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i))
    base += p.count
    m.dispose()
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export function buildWater(track: GpTrack, caps: GpCaps) {
  const root = new T.Group()
  const falls = buildFallsMesh(track)
  root.add(falls.group)
  const a = falls.anchor
  const drop = a.lip - a.y
  const maps = [fallsTex(0), fallsTex(1), fallsTex(2)]
  const speeds = [0.42, 0.62, 0.88]
  const opac = [0.94, 0.62, 0.38]
  const sheets: T.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const mat = new T.MeshBasicMaterial({
      map: maps[i],
      transparent: true,
      opacity: opac[i],
      side: T.DoubleSide,
      depthWrite: false,
      fog: false,
    })
    const mesh = new T.Mesh(
      curvedSheet(
        a,
        falls.fx,
        falls.fz,
        falls.rx,
        falls.rz,
        28 + i * 0.8,
        drop,
        6.8 - i * 0.85,
        16,
        14,
        a.lip,
        0.7 + i * 0.32,
      ),
      mat,
    )
    root.add(mesh)
    sheets.push(mesh)
  }

  const flowMap = riverFlowTex()
  const lip = meshOf(
    lipRiver(a, falls.fx, falls.fz, falls.rx, falls.rz),
    new T.MeshLambertMaterial({
      map: flowMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      side: T.DoubleSide,
    }),
  )
  root.add(lip)
  root.add(
    meshOf(lipBanks(a, falls.fx, falls.fz, falls.rx, falls.rz), lambertD),
  )
  root.add(
    meshOf(
      bulgeStreams(a, falls.fx, falls.fz, falls.rx, falls.rz),
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        side: T.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    ),
  )
  const foamMap = foamTex()
  const lipCap = meshOf(
    lipFoam(a, falls.fx, falls.fz, falls.rx, falls.rz),
    new T.MeshLambertMaterial({
      map: foamMap,
      vertexColors: true,
      transparent: true,
      opacity: caps.foam ? 0.92 : 0.4,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  root.add(lipCap)

  const pool = meshOf(
    poolMesh(a, falls.fx, falls.fz),
    new T.MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
    }),
  )
  root.add(pool)

  const ringMat = new T.MeshBasicMaterial({
    map: foamMap,
    transparent: true,
    opacity: caps.foam ? 0.55 : 0,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const rings: T.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.RingGeometry(3.2 + i * 2.4, 4.4 + i * 2.4, 24),
      ringMat,
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.set(
      a.x + falls.fx * 8.5,
      a.y + 0.28 + i * 0.03,
      a.z + falls.fz * 8.5,
    )
    ring.visible = caps.foam
    root.add(ring)
    rings.push(ring)
  }

  const rainbowCols = [
    '#ff4a4a',
    '#ff9a2a',
    '#ffe14a',
    '#4ad06a',
    '#3aa0ff',
    '#7a5cff',
  ]
  const rainRib = new Ribbon()
  for (let i = 0; i < rainbowCols.length; i++) {
    const c = new T.Color(rainbowCols[i])
    const r0 = 16.8 - i * 0.55
    const r1 = r0 - 0.46
    for (let k = 0; k < 16; k++) {
      const a0 = 0.18 * Math.PI + (k / 16) * 0.64 * Math.PI
      const a1 = 0.18 * Math.PI + ((k + 1) / 16) * 0.64 * Math.PI
      const p = (ang: number, r: number) => {
        const lx = Math.cos(ang) * r
        const ly = Math.sin(ang) * r
        return {
          x: a.x + falls.fx * 8.4 + falls.rx * lx,
          y: a.y + 1.1 + ly,
          z: a.z + falls.fz * 8.4 + falls.rz * lx,
        }
      }
      const p0 = p(a0, r0)
      const p1 = p(a0, r1)
      const p2 = p(a1, r0)
      const p3 = p(a1, r1)
      rainRib.quad(
        rainRib.vert(p0.x, p0.y, p0.z, c),
        rainRib.vert(p1.x, p1.y, p1.z, c),
        rainRib.vert(p2.x, p2.y, p2.z, c),
        rainRib.vert(p3.x, p3.y, p3.z, c),
      )
    }
  }
  const rainbow = meshOf(
    rainRib.geo(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  )
  rainbow.renderOrder = 1
  root.add(rainbow)

  const fernN = 18
  const ferns = new T.InstancedMesh(
    new T.ConeGeometry(0.22, 1.1, 5),
    new T.MeshLambertMaterial({ color: '#2f7a34', flatShading: true }),
    fernN,
  )
  ferns.frustumCulled = false
  for (let i = 0; i < fernN; i++) {
    const side = i < 9 ? -1 : 1
    const k = i % 9
    dummy.position.set(
      a.x +
        falls.rx * side * (11.2 + hash(i) * 2.4) +
        falls.fx * (1.5 + k * 0.7),
      a.y + 0.4,
      a.z +
        falls.rz * side * (11.2 + hash(i) * 2.4) +
        falls.fz * (1.5 + k * 0.7),
    )
    dummy.rotation.set(0.15, hash(i * 3) * 3, side * 0.2)
    dummy.scale.setScalar(0.9 + hash(i * 5) * 0.7)
    dummy.updateMatrix()
    ferns.setMatrixAt(i, dummy.matrix)
  }
  ferns.instanceMatrix.needsUpdate = true
  root.add(ferns)

  const riverMat = new T.MeshLambertMaterial({
    color: '#3aa8b8',
    transparent: true,
    opacity: 0.58,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const river = meshOf(
    riverRibbon(track, 0.16, 18, false, new T.Color('#7ad0d8')).geo(true),
    riverMat,
  )
  root.add(river)

  poseAt(track, 968, 0, scratch)
  const pond = new T.Mesh(
    new T.CircleGeometry(22, 18),
    new T.MeshLambertMaterial({
      color: '#2f8ea0',
      transparent: true,
      opacity: 0.7,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  pond.rotation.x = -Math.PI / 2
  pond.position.set(scratch.x - 16, 0.02, scratch.z + 4)
  root.add(pond)

  const sandMap = sandTex()
  const bed = meshOf(
    riverRibbon(track, -3.68, 14, false, new T.Color('#c4b48a')).geo(true),
    new T.MeshLambertMaterial({
      map: sandMap,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  )
  bed.visible = false
  root.add(bed)

  const underMat = new T.MeshLambertMaterial({
    color: '#7ec8d0',
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const under = meshOf(
    riverRibbon(track, 0.12, 20, true, new T.Color('#9ae0e4')).geo(),
    underMat,
  )
  under.visible = false
  root.add(under)

  const rippleMap = rippleTex()
  poseAt(track, 850, 0, scratch)
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(48, 130),
    new T.MeshLambertMaterial({
      map: rippleMap,
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  ceiling.rotation.x = Math.PI / 2
  ceiling.rotation.z = scratch.yaw
  ceiling.position.set(scratch.x, 0.08, scratch.z)
  ceiling.visible = false
  root.add(ceiling)

  const causticMap = causticTex()
  const causticMat = new T.MeshBasicMaterial({
    map: causticMap,
    transparent: true,
    opacity: caps.caustics ? 0.52 : 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  const caustics = meshOf(
    riverRibbon(track, -3.48, 13, false, new T.Color('#b8fff0')).geo(true),
    causticMat,
  )
  caustics.visible = false
  root.add(caustics)

  const kartGlow = new T.InstancedMesh(
    new T.CircleGeometry(1.6, 12),
    causticMat,
    4,
  )
  kartGlow.frustumCulled = false
  kartGlow.visible = false
  root.add(kartGlow)

  const mistN = caps.mist
  const mist = new T.InstancedMesh(
    new T.PlaneGeometry(2.6, 1.8),
    new T.MeshBasicMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    mistN,
  )
  mist.frustumCulled = false
  mist.renderOrder = 2
  root.add(mist)

  const sprayN = Math.max(16, (caps.mist / 2) | 0)
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(0.18, 5, 4),
    new T.MeshBasicMaterial({
      color: '#f4ffff',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
    sprayN,
  )
  spray.frustumCulled = false
  root.add(spray)

  const bubN = caps.bubbles
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(0.12, 5, 4),
    new T.MeshBasicMaterial({
      color: '#d8ffff',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
    bubN,
  )
  bubbles.frustumCulled = false
  root.add(bubbles)

  const salmonN = 14
  const salmon = new T.InstancedMesh(
    new T.ConeGeometry(0.2, 0.85, 5),
    new T.MeshLambertMaterial({ color: '#e8eef4', flatShading: true }),
    salmonN,
  )
  salmon.frustumCulled = false
  root.add(salmon)

  const kelpN = 28
  const kelp = new T.InstancedMesh(
    new T.ConeGeometry(0.28, 3.4, 4),
    new T.MeshLambertMaterial({ color: '#2a6a38', flatShading: true }),
    kelpN,
  )
  kelp.frustumCulled = false
  kelp.visible = false
  root.add(kelp)
  const kelpPose = new Float32Array(kelpN * 4)
  for (let i = 0; i < kelpN; i++) {
    const station = 808 + hash(i * 3) * 88
    poseAt(track, station, 0, scratch)
    const margin =
      i % 2
        ? scratch.rightW + scratch.rightShoulder
        : scratch.leftW + scratch.leftShoulder
    poseAt(track, station, (i % 2 ? 1 : -1) * (margin + 0.95), scratch)
    kelpPose[i * 4] = scratch.x
    kelpPose[i * 4 + 1] = scratch.y
    kelpPose[i * 4 + 2] = scratch.z
    kelpPose[i * 4 + 3] = scratch.yaw
  }

  const rockN = 16
  const bedRocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.55),
    new T.MeshLambertMaterial({ color: '#6a6458', flatShading: true }),
    rockN,
  )
  bedRocks.frustumCulled = false
  bedRocks.visible = false
  for (let i = 0; i < rockN; i++) {
    const station = 812 + hash(i * 4) * 84
    poseAt(track, station, 0, scratch)
    const margin =
      i % 2
        ? scratch.rightW + scratch.rightShoulder
        : scratch.leftW + scratch.leftShoulder
    poseAt(track, station, (i % 2 ? 1 : -1) * (margin + 0.95), scratch)
    dummy.position.set(scratch.x, scratch.y + 0.2, scratch.z)
    dummy.rotation.set(hash(i) * 2, hash(i * 2) * 3, hash(i * 3))
    dummy.scale.set(1 + hash(i) * 0.8, 0.55 + hash(i * 2) * 0.4, 1)
    dummy.updateMatrix()
    bedRocks.setMatrixAt(i, dummy.matrix)
  }
  bedRocks.instanceMatrix.needsUpdate = true
  root.add(bedRocks)

  const shaftN = Math.max(1, caps.shafts)
  const shafts = new T.InstancedMesh(
    shaftGeo(),
    new T.MeshBasicMaterial({
      color: '#d8fff4',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    shaftN,
  )
  shafts.frustumCulled = false
  shafts.visible = false
  shafts.count = caps.shafts
  for (let i = 0; i < caps.shafts; i++) {
    poseAt(track, 818 + i * 20, i % 2 ? 8.4 : -8.4, scratch)
    dummy.position.set(scratch.x, scratch.y + 2.6, scratch.z)
    dummy.rotation.set(0.18, -scratch.yaw, 0.08, 'YXZ')
    dummy.scale.set(1.4, 1, 1.4)
    dummy.updateMatrix()
    shafts.setMatrixAt(i, dummy.matrix)
  }
  shafts.instanceMatrix.needsUpdate = true
  root.add(shafts)

  const overlay = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: '#1a5a68',
      transparent: true,
      opacity: 0.2,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  )
  overlay.frustumCulled = false
  overlay.renderOrder = 20
  overlay.visible = false
  root.add(overlay)

  const splashN = 32
  const splash = new T.InstancedMesh(
    new T.SphereGeometry(0.16, 5, 4),
    new T.MeshBasicMaterial({
      color: '#e8ffff',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    splashN,
  )
  splash.frustumCulled = false
  splash.visible = false
  root.add(splash)
  const splashLife = new Float32Array(splashN)
  const splashPos = new Float32Array(splashN * 3)
  const splashVel = new Float32Array(splashN * 3)
  let splashI = 0
  const wetWas = [false, false, false, false]

  const mistPos = new Float32Array(mistN * 3)
  for (let i = 0; i < mistN; i++) {
    mistPos[i * 3] = a.x + falls.fx * 6 + (hash(i * 1.3) - 0.5) * 18
    mistPos[i * 3 + 1] = a.y + 0.3 + hash(i * 2.1) * 4.5
    mistPos[i * 3 + 2] = a.z + falls.fz * 6 + (hash(i * 3.7) - 0.5) * 12
  }
  const sprayPos = new Float32Array(sprayN * 3)
  for (let i = 0; i < sprayN; i++) {
    sprayPos[i * 3] = a.x + falls.fx * 7 + (hash(i * 2.2) - 0.5) * 10
    sprayPos[i * 3 + 1] = a.y + 0.4
    sprayPos[i * 3 + 2] = a.z + falls.fz * 7 + (hash(i * 4.4) - 0.5) * 8
  }
  const bubPos = new Float32Array(bubN * 3)
  for (let i = 0; i < bubN; i++) {
    poseAt(track, 810 + hash(i * 4) * 80, (hash(i * 5) - 0.5) * 8, scratch)
    bubPos[i * 3] = scratch.x
    bubPos[i * 3 + 1] = scratch.y + 0.4
    bubPos[i * 3 + 2] = scratch.z
  }

  let underOn = false
  let underAmt = 0

  return {
    root,
    river,
    anchor: a,
    followCam(cam: T.PerspectiveCamera) {
      const dx = cam.position.x - a.x
      const dz = cam.position.z - a.z
      poseAt(track, 850, 0, scratch)
      const rx = cam.position.x - scratch.x
      const rz = cam.position.z - scratch.z
      root.visible =
        underOn ||
        dx * dx + dz * dz < 340 * 340 ||
        rx * rx + rz * rz < 180 * 180
      overlay.visible = underAmt > 0.04
      if (underAmt <= 0.04) return
      const dist = 0.42
      overlay.position.copy(cam.position)
      overlay.quaternion.copy(cam.quaternion)
      overlay.translateZ(-dist)
      const h = 2 * Math.tan((cam.fov * Math.PI) / 360) * dist * 1.2
      overlay.scale.set(h * cam.aspect, h, 1)
      ;(overlay.material as T.MeshBasicMaterial).opacity = 0.08 + underAmt * 0.2
    },
    update(
      t: number,
      lap: number,
      underWater: boolean | number,
      karts?: GpKart[],
    ) {
      underAmt =
        typeof underWater === 'number'
          ? Math.max(0, Math.min(1, underWater))
          : underWater
            ? 1
            : 0
      underOn = underAmt > 0.12
      for (let i = 0; i < 3; i++) maps[i].offset.y = (t * speeds[i]) % 1
      foamMap.offset.x = (t * 0.22) % 1
      foamMap.offset.y = (t * 0.08) % 1
      flowMap.offset.y = (t * 0.35) % 1
      causticMap.offset.x = (t * 0.08) % 1
      causticMap.offset.y = (t * 0.05) % 1
      rippleMap.offset.x = (t * 0.04) % 1
      rippleMap.offset.y = (t * 0.03) % 1
      sandMap.offset.x = 0
      const rainOp = lap >= 3 ? 0.46 : lap === 2 ? 0.16 : 0.24
      ;(rainbow.material as T.MeshBasicMaterial).opacity = rainOp
      river.visible = underAmt < 0.78
      pond.visible = underAmt < 0.78
      under.visible = underAmt > 0.16
      ceiling.visible = underAmt > 0.28
      bed.visible = underAmt > 0.18
      caustics.visible = caps.caustics && underAmt > 0.2
      kartGlow.visible = caps.caustics && underAmt > 0.2
      shafts.visible = underAmt > 0.22 && caps.shafts > 0
      bubbles.visible = underAmt > 0.12
      salmon.visible = underAmt > 0.22
      kelp.visible = underAmt > 0.2
      bedRocks.visible = underAmt > 0.18
      overlay.visible = underAmt > 0.04
      riverMat.opacity = 0.58 * (1 - underAmt * 0.55)
      underMat.opacity = 0.28 + underAmt * 0.22
      causticMat.opacity = caps.caustics ? 0.22 + underAmt * 0.34 : 0
      for (const r of rings) {
        const pulse = 1 + 0.08 * Math.sin(t * 2.4 + r.position.x)
        r.scale.setScalar(pulse)
        r.rotation.z = t * 0.15
      }
      for (let i = 0; i < mistN; i++) {
        const life = (t * 0.18 + hash(i)) % 1
        dummy.position.set(
          mistPos[i * 3] + Math.sin(t * 0.7 + i) * (0.6 + life * 1.4),
          mistPos[i * 3 + 1] + life * 8.5,
          mistPos[i * 3 + 2] + Math.cos(t * 0.5 + i) * (0.4 + life),
        )
        dummy.rotation.set(0, a.yaw, 0)
        dummy.scale.setScalar(1.05 + life * 1.8)
        dummy.updateMatrix()
        mist.setMatrixAt(i, dummy.matrix)
      }
      mist.instanceMatrix.needsUpdate = true
      for (let i = 0; i < sprayN; i++) {
        const life = (t * 0.9 + hash(i * 2)) % 1
        dummy.position.set(
          sprayPos[i * 3] + Math.sin(t * 3 + i) * 0.4,
          sprayPos[i * 3 + 1] + life * 3.6,
          sprayPos[i * 3 + 2],
        )
        dummy.scale.setScalar(0.6 + life * 1.1)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        spray.setMatrixAt(i, dummy.matrix)
      }
      spray.instanceMatrix.needsUpdate = true
      const live = karts ?? []
      let bi = 0
      if (underAmt > 0.12) {
        for (let k = 0; k < live.length && bi < bubN; k++) {
          const kart = live[k]
          if (!kart.inWater) continue
          for (let n = 0; n < 6 && bi < bubN; n++) {
            const life = (t * 1.4 + n * 0.16 + k) % 1
            dummy.position.set(
              kart.x - Math.sin(kart.yaw) * 1.2 + (hash(n + k) - 0.5) * 0.3,
              kart.y + 0.3 + life * 3.2,
              kart.z + Math.cos(kart.yaw) * 1.2,
            )
            dummy.scale.setScalar(0.55 + life * 0.7)
            dummy.rotation.set(0, 0, 0)
            dummy.updateMatrix()
            bubbles.setMatrixAt(bi++, dummy.matrix)
          }
        }
      }
      for (; bi < bubN; bi++) {
        const y = bubPos[bi * 3 + 1] + ((t * 0.8 + bi) % 3.4)
        dummy.position.set(bubPos[bi * 3], y, bubPos[bi * 3 + 2])
        dummy.scale.setScalar(underAmt > 0.12 ? 0.7 + (bi % 3) * 0.3 : 0)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        bubbles.setMatrixAt(bi, dummy.matrix)
      }
      bubbles.instanceMatrix.needsUpdate = true
      for (let i = 0; i < salmonN; i++) {
        const school = (i / 5) | 0
        const s = 818 + school * 22 + ((t * 5 + i * 7) % 18)
        poseAt(
          track,
          s,
          Math.sin(t * 0.8 + i) * 2.2 + (school - 1) * 1.4,
          scratch,
        )
        dummy.position.set(
          scratch.x,
          scratch.y + 0.55 + Math.sin(t * 3 + i) * 0.35,
          scratch.z,
        )
        dummy.rotation.set(Math.PI / 2, -scratch.yaw, 0, 'YXZ')
        dummy.scale.setScalar(1.25)
        dummy.updateMatrix()
        salmon.setMatrixAt(i, dummy.matrix)
      }
      salmon.instanceMatrix.needsUpdate = true
      for (let i = 0; i < kelpN; i++) {
        dummy.position.set(
          kelpPose[i * 4],
          kelpPose[i * 4 + 1] + 1.6,
          kelpPose[i * 4 + 2],
        )
        dummy.rotation.set(
          Math.sin(t * 1.6 + i) * 0.28,
          kelpPose[i * 4 + 3],
          Math.cos(t * 1.3 + i) * 0.18,
        )
        dummy.scale.set(1, 0.8 + hash(i) * 0.5, 1)
        dummy.updateMatrix()
        kelp.setMatrixAt(i, dummy.matrix)
      }
      kelp.instanceMatrix.needsUpdate = true
      for (let i = 0; i < 4; i++) {
        const kart = live[i]
        if (kart && underAmt > 0.2) {
          dummy.position.set(kart.x, kart.y + 0.12, kart.z)
          dummy.rotation.set(-Math.PI / 2, 0, 0)
          dummy.scale.setScalar(1)
        } else dummy.scale.setScalar(0)
        dummy.updateMatrix()
        kartGlow.setMatrixAt(i, dummy.matrix)
      }
      kartGlow.instanceMatrix.needsUpdate = true
      for (let k = 0; k < live.length && k < 4; k++) {
        const kart = live[k]
        const seat = kart.seat & 3
        if (kart.inWater !== wetWas[seat]) {
          for (let n = 0; n < 8; n++) {
            const slot = splashI++ % splashN
            splashLife[slot] = 1
            splashPos[slot * 3] = kart.x + (hash(slot + n) - 0.5) * 1.4
            splashPos[slot * 3 + 1] = 0.18
            splashPos[slot * 3 + 2] =
              kart.z + (hash(slot * 1.7 + n) - 0.5) * 1.4
            splashVel[slot * 3] = (hash(slot * 2.2) - 0.5) * 2.4
            splashVel[slot * 3 + 1] = 2.2 + hash(slot * 3.1) * 2.4
            splashVel[slot * 3 + 2] = (hash(slot * 4.4) - 0.5) * 2.4
          }
        }
        wetWas[seat] = kart.inWater
      }
      let si = 0
      for (let i = 0; i < splashN; i++) {
        if (splashLife[i] <= 0) continue
        splashLife[i] -= 0.038
        splashVel[i * 3 + 1] -= 0.18
        splashPos[i * 3] += splashVel[i * 3] * 0.016
        splashPos[i * 3 + 1] += splashVel[i * 3 + 1] * 0.016
        splashPos[i * 3 + 2] += splashVel[i * 3 + 2] * 0.016
        dummy.position.set(
          splashPos[i * 3],
          splashPos[i * 3 + 1],
          splashPos[i * 3 + 2],
        )
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(0.7 + (1 - splashLife[i]) * 1.3)
        dummy.updateMatrix()
        splash.setMatrixAt(si++, dummy.matrix)
      }
      splash.count = si
      splash.visible = si > 0
      splash.instanceMatrix.needsUpdate = true
    },
  }
}
