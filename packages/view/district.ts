import * as T from 'three'
import { pose } from '../sim'
import { isRally } from '../sim/skill'
import { group } from './garage'
import type { Point, RaceRoute } from '../routes'

export function districtOf(r: RaceRoute | null) {
  if (!r) return 'snow'
  if (isRally(r)) return 'forest'
  if (r.name === 'Retro Row' || r.landmarks.some((l) => l.name === 'Retro Row'))
    return 'retro'
  if (
    r.name === 'Jetstream Junction' ||
    r.landmarks.some((l) => l.name === 'Runway 25L')
  )
    return 'airport'
  return 'town'
}

export type District = ReturnType<typeof districtOf>
export type Lots = {
  space(p: Point, r: number): number
  reserve(p: Point, r: number): void
}
export type Model = (model: T.Group) => void
export type DistrictPlan = {
  route: RaceRoute
  lots: Lots
  section(s: number): T.Group
  instance(
    s: number,
    id: string,
    draw: Model,
    p: Point,
    yaw: number,
    sy?: number,
  ): void
  plant(s: number, p: Point, seed: number, h: number, palm: boolean): void
}

export function station(r: RaceRoute, name: string, fraction: number) {
  return r.landmarks.find((l) => l.name === name)?.s ?? r.length * fraction
}

export function beside(
  plan: DistrictPlan,
  s: number,
  side: number,
  offset: number,
  radius: number,
  draw: Model,
) {
  const { route, lots, section } = plan
  for (const shift of [0, 7, -7, 14, -14, 24, -24, 36, -36]) {
    const t = (s + shift + route.length) % route.length
    for (const sign of [side, -side]) {
      const p = pose(t, sign * offset)
      if (lots.space(p, radius) < radius) continue
      lots.reserve(p, radius)
      const g = group(section(t), p.x, 0, p.z)
      g.rotation.y = -p.yaw - (sign * Math.PI) / 2
      draw(g)
      return
    }
  }
}
export function panel(
  g: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
  )
  m.position.set(x, y, z)
  g.add(m)
  return m
}
