import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { GpSample, GpTrack } from '../../gp/types'

export const lambert = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
})
export const lambertD = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  side: T.DoubleSide,
})
export const lambertMap = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  map: null,
  side: T.DoubleSide,
})

const tmpC = new T.Color()

export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function hex(c: string) {
  tmpC.set(c)
  return tmpC
}

export function paintGeo(geo: T.BufferGeometry, color: string | T.Color) {
  const col = typeof color === 'string' ? hex(color) : color
  const n = geo.getAttribute('position').count
  const v = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) col.toArray(v, i * 3)
  geo.setAttribute('color', new T.BufferAttribute(v, 3))
  geo.deleteAttribute('uv')
  if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i))
  return geo
}

export function paintFn(
  geo: T.BufferGeometry,
  fn: (i: number, x: number, y: number, z: number, c: T.Color) => void,
) {
  const p = geo.getAttribute('position')
  const v = new Float32Array(p.count * 3)
  const c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    fn(i, p.getX(i), p.getY(i), p.getZ(i), c)
    c.toArray(v, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(v, 3))
  if (!geo.index) geo.setIndex(Array.from({ length: p.count }, (_, i) => i))
  return geo
}

export function meshOf(geo: T.BufferGeometry, mat: T.Material = lambert) {
  return new T.Mesh(geo, mat)
}

export function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  wrap = false,
) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!, w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  if (wrap) {
    tex.wrapS = T.RepeatWrapping
    tex.wrapT = T.RepeatWrapping
  }
  return tex
}

export function merge(geos: T.BufferGeometry[]) {
  const live = geos.filter((g) => g.getAttribute('position')?.count)
  if (!live.length) return new T.BufferGeometry()
  const m = mergeGeometries(live, false)
  for (const g of live) g.dispose()
  return m ?? new T.BufferGeometry()
}

export class Ribbon {
  pos: number[] = []
  col: number[] = []
  idx: number[] = []
  uv: number[] = []
  vert(x: number, y: number, z: number, c: T.Color, u = 0, v = 0) {
    const i = this.pos.length / 3
    this.pos.push(x, y, z)
    this.col.push(c.r, c.g, c.b)
    this.uv.push(u, v)
    return i
  }
  quad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, c, b, b, c, d)
  }
  geo(withUv = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    if (withUv) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
}

export function wrapS(s: number, lap: number) {
  return ((s % lap) + lap) % lap
}

export function sampleAt(track: GpTrack, s: number) {
  const n = track.samples.length
  const d = wrapS(s, track.lapLength)
  let i = Math.floor(d / 2)
  if (i >= n) i = n - 1
  return track.samples[i]
}

export function mix(track: GpTrack, s: number, out: GpSample) {
  const n = track.samples.length
  const d = wrapS(s, track.lapLength)
  let i = Math.floor(d / 2)
  if (i >= n) i = n - 1
  const a = track.samples[i]
  const b = track.samples[(i + 1) % n]
  const u = (d - a.s) / 2
  out.i = i
  out.s = d
  out.x = a.x + (b.x - a.x) * u
  out.y = a.y + (b.y - a.y) * u
  out.z = a.z + (b.z - a.z) * u
  out.tx = a.tx + (b.tx - a.tx) * u
  out.ty = a.ty + (b.ty - a.ty) * u
  out.tz = a.tz + (b.tz - a.tz) * u
  const tl = Math.hypot(out.tx, out.ty, out.tz) || 1
  out.tx /= tl
  out.ty /= tl
  out.tz /= tl
  out.nx = a.nx + (b.nx - a.nx) * u
  out.ny = a.ny + (b.ny - a.ny) * u
  out.nz = a.nz + (b.nz - a.nz) * u
  const nl = Math.hypot(out.nx, out.ny, out.nz) || 1
  out.nx /= nl
  out.ny /= nl
  out.nz /= nl
  out.yaw = a.yaw + wrapPi(b.yaw - a.yaw) * u
  out.pitch = a.pitch + (b.pitch - a.pitch) * u
  out.bank = a.bank + (b.bank - a.bank) * u
  out.leftW = a.leftW + (b.leftW - a.leftW) * u
  out.rightW = a.rightW + (b.rightW - a.rightW) * u
  out.leftShoulder = a.leftShoulder + (b.leftShoulder - a.leftShoulder) * u
  out.rightShoulder = a.rightShoulder + (b.rightShoulder - a.rightShoulder) * u
  const hold = u < 0.5 ? a : b
  out.surface = hold.surface
  out.wallL = hold.wallL
  out.wallR = hold.wallR
  out.zones = hold.zones
  out.level = hold.level
  out.line = a.line + (b.line - a.line) * u
  return out
}

export function wrapPi(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

export function blankSample(): GpSample {
  return {
    i: 0,
    s: 0,
    x: 0,
    y: 0,
    z: 0,
    tx: 0,
    ty: 0,
    tz: -1,
    nx: -1,
    ny: 0,
    nz: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    leftW: 8,
    rightW: 8,
    leftShoulder: 1,
    rightShoulder: 1,
    surface: 'road',
    wallL: 'rail',
    wallR: 'rail',
    zones: 0,
    level: 0,
    line: 0,
  }
}

export function edge(
  p: GpSample,
  lat: number,
  yOff: number,
  o: { x: number; y: number; z: number },
) {
  o.x = p.x - p.nx * lat
  o.y = p.y - p.ny * lat + yOff
  o.z = p.z - p.nz * lat
  return o
}

export function poseAt(track: GpTrack, s: number, lat: number, out: GpSample) {
  mix(track, s, out)
  out.x -= out.nx * lat
  out.y -= out.ny * lat
  out.z -= out.nz * lat
  return out
}

export function boxGeo(
  w: number,
  h: number,
  d: number,
  color: string | T.Color,
  x = 0,
  y = 0,
  z = 0,
) {
  const g = new T.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return paintGeo(g, color)
}

export function coneGeo(
  r: number,
  h: number,
  n: number,
  color: string | T.Color,
  x = 0,
  y = 0,
  z = 0,
) {
  const g = new T.ConeGeometry(r, h, n)
  g.translate(x, y, z)
  return paintGeo(g, color)
}

export function cylGeo(
  rt: number,
  rb: number,
  h: number,
  n: number,
  color: string | T.Color,
  x = 0,
  y = 0,
  z = 0,
) {
  const g = new T.CylinderGeometry(rt, rb, h, n)
  g.translate(x, y, z)
  return paintGeo(g, color)
}

export function disposeObject(root: T.Object3D) {
  const geos = new Set<T.BufferGeometry>()
  const mats = new Set<T.Material>()
  const maps = new Set<T.Texture>()
  root.traverse((m) => {
    if (m instanceof T.InstancedMesh) m.dispose()
    if (!(m instanceof T.Mesh) && !(m instanceof T.Points)) return
    geos.add(m.geometry)
    const list = Array.isArray(m.material) ? m.material : [m.material]
    for (const mat of list) {
      mats.add(mat)
      const map = (mat as T.MeshLambertMaterial).map
      if (map) maps.add(map)
    }
  })
  for (const item of [...geos, ...mats, ...maps]) item.dispose()
}

export const dummy = new T.Object3D()
export const mat4 = new T.Matrix4()
export const col = new T.Color()
export const v3 = new T.Vector3()
export const v3b = new T.Vector3()
export const quat = new T.Quaternion()
