import * as T from 'three'
import type { GpTrack } from '../../gp/types'
import { box, batch } from '../geometry'
import { groundY } from './course'
import {
  blankSample,
  canvasTex,
  hash,
  lambert,
  merge,
  meshOf,
  poseAt,
} from './mesh'

const scratch = blankSample()

function sit(g: T.Object3D, track: GpTrack, s: number, lat: number, yOff = 0) {
  poseAt(track, s, lat, scratch)
  g.position.set(scratch.x, scratch.y + yOff, scratch.z)
  g.rotation.y = -scratch.yaw
}

function sitGround(
  g: T.Object3D,
  track: GpTrack,
  s: number,
  lat: number,
  yOff = 0,
) {
  poseAt(track, s, lat, scratch)
  const gy = groundY(track, scratch.x, scratch.z)
  const y = scratch.y - gy < 2.4 ? gy : scratch.y - 0.08
  g.position.set(scratch.x, y + yOff, scratch.z)
  g.rotation.y = -scratch.yaw
}

function foundation(w: number, d: number, h = 0.55) {
  const g = new T.Group()
  box(g, '#6a6258', 0, -h * 0.45, 0, w, h, d)
  box(g, '#5a6a48', 0, 0.04, 0, w + 0.6, 0.1, d + 0.6)
  batch(g)
  return g
}

function depot() {
  const g = new T.Group()
  box(g, '#c45a3a', 0, 2.5, 0, 15.2, 5.0, 8.8)
  box(g, '#8a3a28', 0, 5.2, 0, 16.4, 0.45, 9.8)
  const gableL = box(g, '#8a3a28', -3.9, 6.45, 0, 8.4, 0.28, 9.6)
  gableL.rotation.z = 0.42
  const gableR = box(g, '#8a3a28', 3.9, 6.45, 0, 8.4, 0.28, 9.6)
  gableR.rotation.z = -0.42
  box(g, '#6a2a1c', 0, 7.55, 0, 1.1, 0.28, 9.7)
  box(g, '#f0d8a0', 0, 1.15, 4.55, 15.4, 0.28, 1.8)
  box(g, '#5a2a20', 0, 1.75, 4.5, 2.3, 3.3, 0.2)
  for (const x of [-5.2, -2.6, 2.6, 5.2]) {
    box(g, '#f4e6b8', x, 2.9, 4.48, 1.55, 1.7, 0.12)
    box(g, '#3a2418', x, 2.9, 4.56, 0.12, 1.7, 0.08)
    box(g, '#3a2418', x, 2.9, 4.56, 1.55, 0.12, 0.08)
  }
  box(g, '#d8c49a', 0, 7.15, 0, 3.4, 2.6, 3.4)
  box(g, '#8a3a28', 0, 8.65, 0, 4.0, 0.38, 4.0)
  box(g, '#f0d8a0', 0, 9.35, 0, 0.35, 1.15, 0.35)
  box(g, '#2a1a12', 6.1, 3.7, 4.55, 3.6, 0.72, 0.16)
  box(g, '#f6edd4', 6.1, 3.7, 4.64, 3.2, 0.42, 0.06)
  for (const x of [-7.2, 7.2]) box(g, '#6a4030', x, 2.3, 4.7, 0.28, 4.6, 0.28)
  batch(g)
  return g
}

function shed() {
  const g = new T.Group()
  box(g, '#6a4030', 0, 2.3, 0, 17.2, 4.6, 7.6)
  box(g, '#3d6a48', 0, 4.85, 0, 18.2, 0.42, 8.6)
  const roofL = box(g, '#2f5a38', -4.4, 5.7, 0, 9.2, 0.28, 8.8)
  roofL.rotation.z = 0.28
  const roofR = box(g, '#2f5a38', 4.4, 5.7, 0, 9.2, 0.28, 8.8)
  roofR.rotation.z = -0.28
  for (let i = 0; i < 5; i++) {
    box(g, '#3a2a20', -6.4 + i * 3.2, 1.85, 3.82, 2.5, 3.6, 0.16)
    box(g, '#1a1410', -6.4 + i * 3.2, 1.85, 3.9, 2.15, 3.3, 0.08)
    box(g, '#c4a060', -6.4 + i * 3.2, 3.7, 3.96, 2.4, 0.16, 0.1)
    box(g, '#8a6a40', -6.4 + i * 3.2, 0.22, 4.15, 2.3, 0.18, 0.7)
  }
  box(g, '#3a3020', 0, 0.12, 5.4, 18, 0.12, 2.2)
  box(g, '#d8c49a', 0, 4.15, 3.95, 4.2, 0.55, 0.1)
  box(g, '#2a1a12', 0, 4.15, 4.02, 3.6, 0.32, 0.06)
  batch(g)
  return g
}

function logPile() {
  const g = new T.Group()
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++) {
      const log = new T.Mesh(
        new T.CylinderGeometry(0.42, 0.46, 6.4, 8),
        new T.MeshLambertMaterial({
          color: j % 2 ? '#6a3a24' : '#8a4e2c',
          flatShading: true,
        }),
      )
      log.rotation.z = Math.PI / 2
      log.position.set(1.05 * (i + j * 0.5 - 1.4), 0.46 + j * 0.86, 0)
      g.add(log)
    }
  return g
}

function downtown() {
  const g = new T.Group()
  const fronts = [
    ['#d8b070', 0, 6.2],
    ['#c45a48', 7.4, 5.4],
    ['#6a8aaa', 14.6, 6.6],
    ['#c4a060', 21.6, 5.0],
  ] as const
  for (const [c, x, h] of fronts) {
    box(g, c, x, h * 0.5, 0, 6.6, h, 5.2)
    box(g, '#f0e0b0', x, h + 0.35, 0, 7.1, 0.55, 5.6)
    box(g, '#8a3a28', x, h + 0.85, 0, 7.3, 0.22, 5.8)
    box(g, '#f4e6b8', x, 2.3, 2.65, 1.7, 1.5, 0.1)
    box(g, '#3a2418', x, 1.2, 2.65, 1.35, 2.2, 0.12)
    box(g, '#f4e6b8', x - 1.8, 2.3, 2.65, 1.1, 1.2, 0.1)
    box(g, '#f4e6b8', x + 1.8, 2.3, 2.65, 1.1, 1.2, 0.1)
  }
  box(g, '#e85a78', 7.4, 3.7, 2.8, 2.6, 0.72, 0.12)
  box(g, '#fff4d0', 7.4, 3.7, 2.88, 2.1, 0.38, 0.05)
  batch(g)
  return g
}

function lodge() {
  const g = new T.Group()
  box(g, '#a85a30', 0, 2.7, 0, 13.2, 5.4, 9.4)
  box(g, '#5a3018', 0, 5.7, 0, 14.4, 0.45, 10.4)
  const roofL = box(g, '#2f5a38', -3.5, 7.35, 0, 8.0, 0.38, 10.8)
  roofL.rotation.z = 0.55
  const roofR = box(g, '#2f5a38', 3.5, 7.35, 0, 8.0, 0.38, 10.8)
  roofR.rotation.z = -0.55
  box(g, '#d8c49a', 0, 1.45, 4.85, 13.4, 0.24, 1.9)
  box(g, '#3a2418', 0, 1.85, 4.8, 1.9, 3.3, 0.16)
  for (const x of [-4.0, 4.0]) box(g, '#f4e6b8', x, 3.2, 4.78, 1.9, 1.55, 0.1)
  box(g, '#6a6468', 4.6, 7.6, -1.5, 1.25, 3.6, 1.15)
  box(g, '#c45a28', 0, 6.5, 4.9, 3.4, 0.7, 0.12)
  for (const x of [-5.8, 5.8]) {
    box(g, '#6a4030', x, 2.5, 5.05, 0.32, 5.0, 0.32)
    box(g, '#c45a28', x, 4.6, 5.05, 0.7, 0.7, 0.12)
    box(g, '#2a6a48', x, 3.5, 5.05, 0.55, 0.55, 0.1)
  }
  batch(g)
  return g
}

function mill() {
  const g = new T.Group()
  box(g, '#7a4a30', 0, 2.5, 0, 11, 5.0, 8.4)
  box(g, '#4a3020', 0, 5.25, 0, 12, 0.38, 9.2)
  const roofL = box(g, '#5a3018', -2.8, 6.3, 0, 6.4, 0.28, 9.4)
  roofL.rotation.z = 0.4
  const roofR = box(g, '#5a3018', 2.8, 6.3, 0, 6.4, 0.28, 9.4)
  roofR.rotation.z = -0.4
  box(g, '#c47840', 5.8, 1.7, 0, 1.3, 3.4, 1.3)
  box(g, '#f4e6b8', -2.4, 2.6, 4.25, 1.5, 1.4, 0.1)
  box(g, '#3a2418', 0, 1.5, 4.25, 1.6, 2.8, 0.12)
  const wheel = new T.Mesh(
    new T.TorusGeometry(2.3, 0.24, 6, 12),
    new T.MeshLambertMaterial({ color: '#8a5a34', flatShading: true }),
  )
  wheel.position.set(-6.6, 2.3, 0)
  wheel.rotation.y = Math.PI / 2
  g.add(wheel)
  for (let i = 0; i < 6; i++) {
    const spoke = box(g, '#6a4030', -6.6, 2.3, 0, 0.12, 4.2, 0.12)
    spoke.rotation.z = (i * Math.PI) / 6
  }
  box(g, '#c47840', -5.8, 1.7, 0, 1.3, 3.4, 1.3)
  batch(g)
  g.add(wheel)
  return g
}

function museumCar(color: string) {
  const g = new T.Group()
  box(g, color, 0, 1.35, 0, 2.6, 2.2, 7.4)
  box(g, '#2a2018', 0, 0.35, 0, 2.8, 0.4, 7.6)
  box(g, '#f0d8a0', 0, 2.55, 0, 2.7, 0.2, 7.5)
  for (const z of [-2.2, 0, 2.2])
    box(g, '#9ad4e8', 1.32, 1.6, z, 0.08, 0.9, 1.2)
  batch(g)
  return g
}

function arch() {
  const g = new T.Group()
  box(g, '#6a4030', -6.4, 2.2, 0, 0.55, 4.4, 0.55)
  box(g, '#6a4030', 6.4, 2.2, 0, 0.55, 4.4, 0.55)
  box(g, '#8a4a28', 0, 4.5, 0, 13.6, 0.4, 0.5)
  const banner = canvasTex(512, 96, (ctx, w, h) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#f6f0e4' : '#1a1a1a'
        ctx.fillRect((x * w) / 16, (y * h) / 4, w / 16 + 1, h / 4 + 1)
      }
    ctx.fillStyle = '#1a1208cc'
    ctx.fillRect(70, 18, 372, 60)
    ctx.fillStyle = '#ffe27a'
    ctx.font = 'bold 42px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('FALLS GP', w / 2, 62)
  })
  const flag = new T.Mesh(
    new T.PlaneGeometry(10.4, 1.7),
    new T.MeshLambertMaterial({
      map: banner,
      side: T.DoubleSide,
      transparent: false,
    }),
  )
  flag.position.set(0, 3.55, 0.08)
  g.add(flag)
  batch(g)
  g.add(flag)
  return g
}

function fallsCliff() {
  const g = new T.Group()
  const geos: T.BufferGeometry[] = []
  for (let i = -5; i <= 5; i++) {
    const h = 34 + 7 * Math.cos(i * 0.7)
    const rock = new T.DodecahedronGeometry(1)
    rock.scale(5.1, h * 0.55, 5.6)
    rock.translate(i * 2.7, h * 0.42, -3.2)
    const c = new T.Color(i % 2 ? '#5a585c' : '#6a6468')
    const n = rock.getAttribute('position').count
    const v = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) c.toArray(v, k * 3)
    rock.setAttribute('color', new T.BufferAttribute(v, 3))
    rock.deleteAttribute('uv')
    if (!rock.index) rock.setIndex(Array.from({ length: n }, (_, k) => k))
    geos.push(rock)
    const moss = new T.IcosahedronGeometry(1)
    moss.scale(3.2, 1.1, 3.4)
    moss.translate(i * 2.55, h * 0.92, -2.2)
    const mc = new T.Color('#4f7a38')
    const mn = moss.getAttribute('position').count
    const mv = new Float32Array(mn * 3)
    for (let k = 0; k < mn; k++) mc.toArray(mv, k * 3)
    moss.setAttribute('color', new T.BufferAttribute(mv, 3))
    moss.deleteAttribute('uv')
    if (!moss.index) moss.setIndex(Array.from({ length: mn }, (_, k) => k))
    geos.push(moss)
  }
  g.add(meshOf(merge(geos)))
  return g
}

function truck() {
  const g = new T.Group()
  box(g, '#6a4a28', 0, 0.7, 0, 2.2, 1.1, 5.4)
  box(g, '#4a3820', 0, 1.5, -1.6, 2.1, 1.3, 1.8)
  box(g, '#3a3020', 0, 1.15, 1.1, 2.3, 0.7, 2.6)
  for (const x of [-1.15, 1.15])
    for (const z of [-1.8, 1.6]) {
      const w = new T.Mesh(
        new T.CylinderGeometry(0.42, 0.42, 0.28, 8),
        new T.MeshLambertMaterial({ color: '#1a1a1a', flatShading: true }),
      )
      w.rotation.z = Math.PI / 2
      w.position.set(x, 0.42, z)
      g.add(w)
    }
  batch(g)
  return g
}

function owl() {
  const g = new T.Group()
  box(g, '#6a4a30', 0, 0.4, 0, 0.5, 0.8, 0.4)
  box(g, '#f0d8a0', -0.12, 0.55, 0.18, 0.14, 0.14, 0.08)
  box(g, '#f0d8a0', 0.12, 0.55, 0.18, 0.14, 0.14, 0.08)
  batch(g)
  return g
}

export function buildLandmarks(track: GpTrack) {
  const root = new T.Group()
  const d = depot()
  sitGround(d, track, 22, -24)
  d.rotation.y += Math.PI
  const dPad = foundation(16.4, 10.2, 0.7)
  dPad.position.copy(d.position)
  dPad.rotation.y = d.rotation.y
  root.add(dPad, d)
  const sh = shed()
  sitGround(sh, track, 28, 24)
  const shPad = foundation(18.4, 9.2, 0.7)
  shPad.position.copy(sh.position)
  shPad.rotation.y = sh.rotation.y
  root.add(shPad, sh)
  const logs = logPile()
  sitGround(logs, track, 36, 14.2)
  root.add(logs)
  const town = downtown()
  sitGround(town, track, 168, 22)
  const townPad = foundation(30, 7.4, 0.85)
  townPad.position.copy(town.position)
  townPad.rotation.y = town.rotation.y
  townPad.translateX(10.8)
  root.add(townPad, town)
  const ld = lodge()
  sitGround(ld, track, 618, -22)
  ld.scale.setScalar(1.55)
  const ldPad = foundation(16, 12, 1.1)
  ldPad.position.copy(ld.position)
  ldPad.rotation.y = ld.rotation.y
  ldPad.scale.setScalar(1.55)
  root.add(ldPad, ld)
  const ml = mill()
  sitGround(ml, track, 970, 18)
  const mlPad = foundation(13, 10, 0.8)
  mlPad.position.copy(ml.position)
  mlPad.rotation.y = ml.rotation.y
  root.add(mlPad, ml)
  const cars = new T.Group()
  for (let i = 0; i < 3; i++) {
    const car = museumCar(['#8a3030', '#2a4a78', '#3a5a38'][i])
    car.position.set(0, 0, i * 8.2)
    cars.add(car)
  }
  sitGround(cars, track, 48, 16.4)
  const carPad = foundation(4.2, 26, 0.45)
  carPad.position.copy(cars.position)
  carPad.rotation.y = cars.rotation.y
  carPad.translateZ(8.2)
  root.add(carPad, cars)
  const gate = arch()
  sit(gate, track, 0, 0, 0)
  root.add(gate)
  const sunken = truck()
  poseAt(track, 848, 5.6, scratch)
  sunken.position.set(scratch.x, scratch.y, scratch.z)
  sunken.rotation.y = -scratch.yaw + 0.4
  sunken.rotation.z = 0.08
  root.add(sunken)
  for (let i = 0; i < 5; i++) {
    const log = new T.Mesh(
      new T.CylinderGeometry(0.28, 0.32, 3.4, 7),
      new T.MeshLambertMaterial({
        color: i % 2 ? '#6a3a24' : '#8a4e2c',
        flatShading: true,
      }),
    )
    poseAt(track, 842 + i * 2.4, 3.2 + (i % 2) * 2.4, scratch)
    log.position.set(scratch.x, scratch.y + 0.28, scratch.z)
    log.rotation.set(0.1, -scratch.yaw + 0.6 + i * 0.3, Math.PI / 2, 'YXZ')
    root.add(log)
  }
  const bird = owl()
  sit(bird, track, 334, -11.5, 4.2)
  root.add(bird)
  void hash
  void lambert
  return root
}
