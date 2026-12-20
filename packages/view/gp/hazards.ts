import * as T from 'three'
import { hazardPoseLap } from '../../gp/hazards'
import type { GpClass, GpHazardPose, GpTrack } from '../../gp/types'
import { box, batch } from '../geometry'
import { groundY } from './course'
import {
  blankSample,
  canvasTex,
  dummy,
  hash,
  lambertD,
  meshOf,
  poseAt,
  Ribbon,
} from './mesh'

const scratch = blankSample()

function loco() {
  const g = new T.Group()
  box(g, '#2a2a32', 0, 1.45, 0, 2.4, 2.2, 6.4)
  box(g, '#8a2020', 0, 2.75, -1.4, 2.2, 1.4, 2.4)
  box(g, '#1a1a1a', 0, 0.55, 0, 2.6, 0.35, 6.6)
  box(g, '#f0d060', 0, 1.75, 3.3, 0.5, 0.5, 0.2)
  box(g, '#c0c4c8', 0, 3.25, 1.6, 0.5, 1.2, 0.5)
  box(g, '#3a3a40', 0, 0.85, 3.35, 2.2, 0.7, 0.35)
  for (const z of [-2.2, -0.6, 1.2, 2.6])
    for (const x of [-1.15, 1.15]) {
      const w = new T.Mesh(
        new T.CylinderGeometry(0.38, 0.38, 0.22, 8),
        new T.MeshLambertMaterial({ color: '#1a1a1a', flatShading: true }),
      )
      w.rotation.z = Math.PI / 2
      w.position.set(x, 0.38, z)
      g.add(w)
    }
  batch(g)
  return g
}

function car(color: string) {
  const g = new T.Group()
  box(g, color, 0, 1.4, 0, 2.3, 2.1, 7.2)
  box(g, '#1a1a1a', 0, 0.5, 0, 2.5, 0.3, 7.4)
  box(g, '#d8c49a', 0, 2.55, 0, 2.4, 0.16, 7.3)
  for (const side of [-1, 1])
    for (const z of [-2, 0, 2])
      box(g, '#9ad4e8', side * 1.18, 1.65, z, 0.08, 0.8, 1.1)
  for (const z of [-2.4, 2.4])
    for (const x of [-1.15, 1.15]) {
      const w = new T.Mesh(
        new T.CylinderGeometry(0.34, 0.34, 0.2, 8),
        new T.MeshLambertMaterial({ color: '#1a1a1a', flatShading: true }),
      )
      w.rotation.z = Math.PI / 2
      w.position.set(x, 0.34, z)
      g.add(w)
    }
  batch(g)
  return g
}

function caboose() {
  return car('#8a2020')
}

function logMesh() {
  const g = new T.Group()
  const m = new T.Mesh(
    new T.CylinderGeometry(1.05, 1.1, 3.4, 8),
    new T.MeshLambertMaterial({ color: '#8a4e2c', flatShading: true }),
  )
  m.rotation.z = Math.PI / 2
  g.add(m)
  const ring = new T.Mesh(
    new T.TorusGeometry(1.12, 0.08, 5, 10),
    new T.MeshLambertMaterial({ color: '#e23b32', flatShading: true }),
  )
  ring.rotation.y = Math.PI / 2
  g.add(ring)
  return g
}

type ElkRig = {
  root: T.Group
  body: T.Group
  head: T.Group
  legs: T.Group[]
  lastX: number
  lastZ: number
  dist: number
}

function elkMesh(bull: boolean): ElkRig {
  const root = new T.Group()
  const body = new T.Group()
  box(body, '#8a5a34', 0, 1.15, 0, 0.72, 0.78, 1.85)
  box(body, '#6a4030', 0, 1.28, 0.72, 0.58, 0.7, 0.7)
  box(body, '#e8d8b8', 0, 1.22, -0.82, 0.62, 0.55, 0.28)
  box(body, '#5a3820', 0, 1.48, 0.55, 0.5, 0.28, 0.55)
  batch(body)
  const head = new T.Group()
  box(head, '#7a4a2c', 0, 0, 0.28, 0.32, 0.34, 0.55)
  box(head, '#c4a070', 0, -0.06, 0.58, 0.22, 0.18, 0.22)
  box(head, '#2a2018', -0.1, 0.06, 0.52, 0.06, 0.06, 0.04)
  box(head, '#2a2018', 0.1, 0.06, 0.52, 0.06, 0.06, 0.04)
  box(head, '#6a4030', -0.16, 0.16, 0.12, 0.08, 0.18, 0.1)
  box(head, '#6a4030', 0.16, 0.16, 0.12, 0.08, 0.18, 0.1)
  if (bull) {
    box(head, '#d8c49a', 0.22, 0.42, 0.05, 0.07, 0.7, 0.07)
    box(head, '#d8c49a', -0.22, 0.42, 0.05, 0.07, 0.7, 0.07)
    box(head, '#d8c49a', 0.38, 0.62, 0.12, 0.28, 0.07, 0.07)
    box(head, '#d8c49a', -0.38, 0.62, 0.12, 0.28, 0.07, 0.07)
    box(head, '#d8c49a', 0.32, 0.78, -0.08, 0.07, 0.28, 0.07)
    box(head, '#d8c49a', -0.32, 0.78, -0.08, 0.07, 0.28, 0.07)
    box(head, '#d8c49a', 0.48, 0.7, 0.22, 0.07, 0.22, 0.07)
    box(head, '#d8c49a', -0.48, 0.7, 0.22, 0.07, 0.22, 0.07)
  }
  batch(head)
  head.position.set(0, 1.62, 0.95)
  const legs: T.Group[] = []
  const hips = [
    [-0.22, 0.62],
    [0.22, 0.62],
    [-0.22, -0.58],
    [0.22, -0.58],
  ]
  for (const [x, z] of hips) {
    const leg = new T.Group()
    box(leg, '#5a3820', 0, -0.28, 0, 0.14, 0.56, 0.14)
    box(leg, '#3a2418', 0, -0.58, 0.04, 0.16, 0.12, 0.22)
    batch(leg)
    leg.position.set(x, 0.78, z)
    legs.push(leg)
    root.add(leg)
  }
  root.add(body, head)
  root.scale.setScalar(1.35)
  return { root, body, head, legs, lastX: 0, lastZ: 0, dist: 0 }
}

type FootRig = {
  root: T.Group
  body: T.Group
  legs: T.Group[]
  arms: T.Group[]
  lastX: number
  lastZ: number
  dist: number
}

function bigfootMesh(): FootRig {
  const root = new T.Group()
  const body = new T.Group()
  box(body, '#3a2a20', 0, 1.45, 0, 1.1, 1.7, 0.7)
  box(body, '#2a1c14', 0, 2.5, 0.05, 0.7, 0.6, 0.6)
  box(body, '#f0d8a0', -0.16, 2.55, 0.32, 0.12, 0.1, 0.08)
  box(body, '#f0d8a0', 0.16, 2.55, 0.32, 0.12, 0.1, 0.08)
  batch(body)
  const legs: T.Group[] = []
  for (const x of [-0.28, 0.28]) {
    const leg = new T.Group()
    box(leg, '#3a2a20', 0, -0.38, 0, 0.32, 0.76, 0.38)
    box(leg, '#2a1c14', 0, -0.78, 0.08, 0.36, 0.14, 0.5)
    batch(leg)
    leg.position.set(x, 0.82, 0)
    legs.push(leg)
    root.add(leg)
  }
  const arms: T.Group[] = []
  for (const x of [-0.7, 0.7]) {
    const arm = new T.Group()
    box(arm, '#3a2a20', 0, -0.55, 0, 0.28, 1.15, 0.28)
    batch(arm)
    arm.position.set(x, 2.05, 0)
    arms.push(arm)
    root.add(arm)
  }
  root.add(body)
  return { root, body, legs, arms, lastX: 0, lastZ: 0, dist: 0 }
}

function eagleMesh() {
  const g = new T.Group()
  box(g, '#3a2a20', 0, 0, 0, 0.4, 0.3, 0.9)
  box(g, '#f0e8d0', 0, 0.05, 0.5, 0.28, 0.22, 0.28)
  box(g, '#5a4030', 1.1, 0.05, 0, 1.8, 0.08, 0.5)
  box(g, '#5a4030', -1.1, 0.05, 0, 1.8, 0.08, 0.5)
  batch(g)
  return g
}

function rangerMesh() {
  const g = new T.Group()
  box(g, '#2a5a38', 0, 0.9, 0, 0.5, 1.1, 0.35)
  box(g, '#f0d8a0', 0, 1.6, 0, 0.32, 0.32, 0.32)
  box(g, '#c45a28', 0, 1.85, 0, 0.42, 0.16, 0.42)
  const disc = new T.Mesh(
    new T.CircleGeometry(0.38, 10),
    new T.MeshLambertMaterial({ color: '#e23b32', side: T.DoubleSide }),
  )
  disc.position.set(0.45, 1.3, 0.2)
  g.add(disc)
  batch(g)
  g.add(disc)
  return g
}

function droneMesh() {
  const g = new T.Group()
  box(g, '#3a4868', 0, 0, 0, 0.6, 0.18, 0.6)
  box(g, '#72ecff', 0, 0.12, 0, 0.2, 0.08, 0.2)
  for (const x of [-0.4, 0.4])
    for (const z of [-0.4, 0.4]) box(g, '#1a1a1a', x, 0.08, z, 0.28, 0.04, 0.08)
  batch(g)
  return g
}

function salmonMesh() {
  const g = new T.Group()
  const m = new T.Mesh(
    new T.ConeGeometry(0.22, 0.9, 6),
    new T.MeshLambertMaterial({ color: '#d0d8e0', flatShading: true }),
  )
  m.rotation.x = Math.PI / 2
  g.add(m)
  return g
}

function curtainMesh(kind: 'mist' | 'falls') {
  const g = new T.Group()
  const falls = kind === 'falls'
  // Fade the spray at the edges so the camera never crosses a visible solid.
  const texture = canvasTex(
    512,
    128,
    (ctx, w, h) => {
      for (let i = 0; i < 340; i++) {
        const x = hash(i * 7.3) * w,
          y = hash(i * 3.7) * h
        const alpha = Math.sin((x / w) * Math.PI) * (0.18 + hash(i) * 0.52)
        const size = 3 + hash(i * 9.5) * 17
        for (const offset of [-h, 0]) {
          const top = y + offset
          const fade = ctx.createLinearGradient(x, top, x, top + size)
          fade.addColorStop(0, 'rgba(190,235,255,0)')
          fade.addColorStop(0.72, `rgba(210,245,255,${alpha})`)
          fade.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = fade
          ctx.fillRect(x, top, 1 + hash(i * 2.1) * 2, size)
        }
      }
    },
    true,
  )
  const sheet = new T.Mesh(
    new T.PlaneGeometry(19, falls ? 3 : 5.8),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: falls ? 0.54 : 0.8,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  sheet.position.y = falls ? 1.55 : 2.95
  sheet.name = 'sheet'
  g.add(sheet)
  if (!falls) {
    // Keep the arch outside the driving corridor and anchored below the grade.
    for (const side of [-1, 1])
      box(g, '#65584b', side * 11.7, 1.8, 0, 1.35, 8.2, 2.4)
    box(g, '#6a6468', 0, 6.3, 0, 24.9, 1.1, 2.6)
    box(g, '#4f7a38', 0, 6.97, 0, 25, 0.3, 2.8)
    batch(g)
  }
  return g
}

function gate() {
  const g = new T.Group()
  box(g, '#d8c49a', 0, 1.4, 0, 0.16, 2.8, 0.16)
  batch(g)
  const arm = new T.Group()
  arm.position.y = 1.35
  for (let i = 0; i < 13; i++)
    box(arm, i % 2 ? '#f6f0e4' : '#e23b32', i + 0.5, 0, 0, 1, 0.23, 0.18)
  batch(arm)
  g.add(arm)
  arm.name = 'arm'
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.16, 6, 5),
    new T.MeshBasicMaterial({ color: '#ff3030' }),
  )
  lamp.position.set(0, 2.9, 0)
  lamp.name = 'lamp'
  g.add(lamp)
  return g
}

function crossbuck() {
  const g = new T.Group()
  box(g, '#d8c49a', 0, 2.1, 0, 0.16, 4.2, 0.16)
  const a = box(g, '#f6f0e4', 0, 3.85, 0, 2.3, 0.28, 0.1)
  a.rotation.z = 0.7
  const b = box(g, '#f6f0e4', 0, 3.85, 0, 2.3, 0.28, 0.1)
  b.rotation.z = -0.7
  box(g, '#1a1a1a', 0, 3.85, 0.06, 0.9, 0.16, 0.03)
  batch(g)
  return g
}

function buildRails(track: GpTrack) {
  const rib = new Ribbon()
  const rail = new T.Color('#8a9098')
  const rail2 = new T.Color('#c0c4c8')
  const tie = new T.Color('#5a3a24')
  const ballast = new T.Color('#6a6258')
  const plank = new T.Color('#c4a070')
  poseAt(track, 78, 0, scratch)
  const lx = -scratch.nx
  const lz = -scratch.nz
  const tx = scratch.tx
  const tz = scratch.tz
  const y0 = scratch.y
  for (let lat = -64; lat <= 64; lat += 0.85) {
    poseAt(track, 78, lat, scratch)
    const y = y0 + 0.05
    const x = scratch.x
    const z = scratch.z
    const a = rib.vert(x - tx * 1.05, y, z - tz * 1.05, tie)
    const b = rib.vert(x + tx * 1.05, y, z + tz * 1.05, tie)
    const c = rib.vert(
      x - tx * 1.05 + lx * 0.16,
      y + 0.04,
      z - tz * 1.05 + lz * 0.16,
      tie,
    )
    const d = rib.vert(
      x + tx * 1.05 + lx * 0.16,
      y + 0.04,
      z + tz * 1.05 + lz * 0.16,
      tie,
    )
    rib.quad(a, b, c, d)
  }
  for (const side of [-1, 1] as const) {
    let prev: number[] = []
    for (let lat = -64; lat <= 64; lat += 1.2) {
      poseAt(track, 78, lat, scratch)
      const y = y0 + 0.16
      const ox = tx * side * 1.15
      const oz = tz * side * 1.15
      const row = [
        rib.vert(
          scratch.x + ox - tx * 0.085,
          y,
          scratch.z + oz - tz * 0.085,
          rail,
        ),
        rib.vert(
          scratch.x + ox + tx * 0.085,
          y + 0.04,
          scratch.z + oz + tz * 0.085,
          rail2,
        ),
      ]
      if (prev.length) {
        rib.quad(prev[0], prev[1], row[0], row[1])
      }
      prev = row
    }
  }
  let prevB: number[] = []
  for (let lat = -64; lat <= 64; lat += 2) {
    poseAt(track, 78, lat, scratch)
    const y = y0 - 0.02
    const base = Math.min(y, groundY(track, scratch.x, scratch.z) - 0.5)
    const row = [
      rib.vert(scratch.x - tx * 1.7, y, scratch.z - tz * 1.7, ballast),
      rib.vert(scratch.x + tx * 1.7, y, scratch.z + tz * 1.7, ballast),
      rib.vert(scratch.x - tx * 2.5, base, scratch.z - tz * 2.5, ballast),
      rib.vert(scratch.x + tx * 2.5, base, scratch.z + tz * 2.5, ballast),
    ]
    if (prevB.length) {
      rib.quad(prevB[0], prevB[1], row[0], row[1])
      rib.quad(prevB[2], prevB[0], row[2], row[0])
      rib.quad(prevB[1], prevB[3], row[1], row[3])
    }
    prevB = row
  }
  for (let lat = -10.6; lat <= 10.6; lat += 0.48) {
    poseAt(track, 78, lat, scratch)
    const y = scratch.y + 0.12
    const a = rib.vert(
      scratch.x - scratch.tx * 0.95,
      y,
      scratch.z - scratch.tz * 0.95,
      plank,
    )
    const b = rib.vert(
      scratch.x + scratch.tx * 0.95,
      y,
      scratch.z + scratch.tz * 0.95,
      plank,
    )
    poseAt(track, 78, lat + 0.36, scratch)
    const c = rib.vert(
      scratch.x - scratch.tx * 0.95,
      scratch.y + 0.12,
      scratch.z - scratch.tz * 0.95,
      plank,
    )
    const d = rib.vert(
      scratch.x + scratch.tx * 0.95,
      scratch.y + 0.12,
      scratch.z + scratch.tz * 0.95,
      plank,
    )
    rib.quad(a, b, c, d)
  }
  return meshOf(rib.geo(), lambertD)
}

export function buildHazards(track: GpTrack) {
  const root = new T.Group()
  const train = new T.Group()
  const engine = loco()
  train.add(engine)
  const cars: T.Group[] = []
  const riders = new T.InstancedMesh(
    new T.BoxGeometry(0.22, 0.55, 0.18),
    new T.MeshLambertMaterial({ color: '#c45a3a', flatShading: true }),
    12,
  )
  riders.frustumCulled = false
  train.add(riders)
  for (let i = 0; i < 6; i++) {
    const c = i === 5 ? caboose() : car(i % 2 ? '#3a4a68' : '#4a3a28')
    cars.push(c)
    train.add(c)
  }
  root.add(train)
  root.add(buildRails(track))

  const gates = [gate(), gate()]
  poseAt(track, 76.45, -13.2, scratch)
  gates[0].position.set(scratch.x, scratch.y, scratch.z)
  gates[0].rotation.y = -scratch.yaw
  poseAt(track, 76.45, 13.2, scratch)
  gates[1].position.set(scratch.x, scratch.y, scratch.z)
  gates[1].rotation.y = -scratch.yaw + Math.PI
  root.add(gates[0], gates[1])
  const signs = [crossbuck(), crossbuck()]
  poseAt(track, 68, -13.6, scratch)
  signs[0].position.set(
    scratch.x,
    groundY(track, scratch.x, scratch.z),
    scratch.z,
  )
  signs[0].rotation.y = -scratch.yaw
  poseAt(track, 88, 13.6, scratch)
  signs[1].position.set(
    scratch.x,
    groundY(track, scratch.x, scratch.z),
    scratch.z,
  )
  signs[1].rotation.y = -scratch.yaw + Math.PI
  root.add(signs[0], signs[1])

  const logs: T.Group[] = []
  for (const hazard of track.hazards) {
    if (hazard.kind !== 'log') continue
    const l = logMesh()
    logs.push(l)
    root.add(l)
  }
  const flumes: T.Group[] = []
  for (const hazard of track.hazards) {
    if (hazard.kind !== 'flume') continue
    const l = logMesh()
    flumes.push(l)
    root.add(l)
  }
  const elkStation = track.hazards.find((h) => h.kind === 'elk')!.s
  const elk: ElkRig[] = []
  for (let i = 0; i < 4; i++) {
    const e = elkMesh(i < 2)
    elk.push(e)
    root.add(e.root)
  }
  const fish: T.Group[] = []
  for (const hazard of track.hazards) {
    if (hazard.kind !== 'salmon') continue
    const f = salmonMesh()
    fish.push(f)
    root.add(f)
  }
  const foot = bigfootMesh()
  root.add(foot.root)
  const eagle = eagleMesh()
  root.add(eagle)
  const ranger = rangerMesh()
  root.add(ranger)
  const drone = droneMesh()
  root.add(drone)
  const curtains = [
    curtainMesh('mist'),
    curtainMesh('mist'),
    curtainMesh('falls'),
  ]
  for (const c of curtains) root.add(c)
  const pine = new T.Group()
  for (let i = 0; i < 3; i++) {
    const cone = new T.Mesh(
      new T.ConeGeometry(0.18, 0.4, 5),
      new T.MeshLambertMaterial({ color: '#6a4a28', flatShading: true }),
    )
    cone.position.set((i - 1) * 0.8, 0, 0)
    pine.add(cone)
  }
  root.add(pine)

  function place(obj: T.Object3D, p: GpHazardPose, yOff = 0) {
    obj.position.set(p.x, p.y + yOff, p.z)
    obj.rotation.y = -p.yaw
    obj.visible = p.active || p.cue
  }

  function strideOf(
    rig: { lastX: number; lastZ: number; dist: number },
    x: number,
    z: number,
  ) {
    const d = Math.hypot(x - rig.lastX, z - rig.lastZ)
    if (d < 8) rig.dist += d
    rig.lastX = x
    rig.lastZ = z
    return rig.dist
  }

  return {
    root,
    update(
      tick: number,
      hazardsOn: boolean,
      leaderLap: number,
      t: number,
      klass: GpClass,
    ) {
      const poses = hazardPoseLap(track, tick, hazardsOn, leaderLap, klass)
      let logI = 0
      let flumeI = 0
      const herdSize = klass === 'picnic' ? 2 : leaderLap >= 3 ? 4 : 3
      let fishI = 0
      let curtI = 0
      let trainPose: GpHazardPose | undefined
      for (let i = 0; i < poses.length; i++) {
        const p = poses[i]
        if (p.kind === 'train') {
          trainPose = p
          train.visible = hazardsOn && (p.cue || p.active)
          train.position.set(p.x, p.y + 0.23, p.z)
          train.rotation.y = Math.PI - p.yaw
          train.translateZ(p.trainOffset ?? 0)
          const carsN = Math.round(p.halfLength / 4) - 1
          engine.position.set(0, 0, p.halfLength - 3.2)
          for (let c = 0; c < cars.length; c++) {
            cars[c].visible = c < carsN
            cars[c].position.set(
              0,
              0,
              p.halfLength - 3.2 - (c + 1) * ((2 * p.halfLength - 6.8) / carsN),
            )
          }
        } else if (p.kind === 'log') {
          const l = logs[logI++]
          if (!l) continue
          place(l, p, p.radius)
          l.rotation.x = p.phase * Math.PI * 8
          l.visible = p.active || p.cue
        } else if (p.kind === 'flume') {
          const l = flumes[flumeI++]
          if (!l) continue
          place(l, p, p.radius)
          l.rotation.x = p.phase * Math.PI * 8
        } else if (p.kind === 'elk') {
          poseAt(track, elkStation, 0, scratch)
          for (let j = 0; j < elk.length; j++) {
            const e = elk[j]
            e.root.visible = j < herdSize && (p.active || p.cue)
            if (!e.root.visible) continue
            const along = (j - (herdSize - 1) / 2) * 1.5
            const x = p.x + scratch.tx * along
            const z = p.z + scratch.tz * along
            e.root.position.set(x, p.y, z)
            e.root.rotation.y = -scratch.yaw + Math.PI / 2
            const dist = strideOf(e, x, z)
            const gait = dist * 2.4 + j * 1.8
            const moving = p.active ? 1 : 0.15
            e.body.position.y = Math.abs(Math.sin(gait)) * 0.08 * moving
            e.head.rotation.x = Math.sin(gait * 2) * 0.08 * moving
            e.legs[0].rotation.x = Math.sin(gait) * 0.7 * moving
            e.legs[1].rotation.x = Math.sin(gait + Math.PI) * 0.7 * moving
            e.legs[2].rotation.x = Math.sin(gait + Math.PI) * 0.65 * moving
            e.legs[3].rotation.x = Math.sin(gait) * 0.65 * moving
          }
        } else if (p.kind === 'salmon') {
          const f = fish[fishI++]
          if (!f) continue
          place(f, p, 0.4 + Math.sin(t * 8 + fishI) * 0.5)
        } else if (p.kind === 'bigfoot') {
          if (leaderLap >= 3) {
            foot.root.position.set(p.x, p.y, p.z)
            foot.root.rotation.y = -p.yaw + Math.PI / 2
            foot.root.visible = p.active || p.cue
            const dist = strideOf(foot, p.x, p.z)
            const gait = dist * 1.8
            const moving = p.active ? 1 : 0.2
            foot.body.position.y = Math.abs(Math.sin(gait)) * 0.06 * moving
            foot.legs[0].rotation.x = Math.sin(gait) * 0.55 * moving
            foot.legs[1].rotation.x = Math.sin(gait + Math.PI) * 0.55 * moving
            foot.arms[0].rotation.x = Math.sin(gait + Math.PI) * 0.4 * moving
            foot.arms[1].rotation.x = Math.sin(gait) * 0.4 * moving
          } else {
            foot.root.visible = false
          }
        } else if (p.kind === 'eagle') {
          place(eagle, p, 6)
          eagle.visible = p.active || p.cue || leaderLap >= 1
          if (!p.active && !p.cue) {
            eagle.position.y = p.y + 10
            eagle.visible = true
          }
        } else if (p.kind === 'ranger') {
          place(ranger, p)
          ranger.visible = true
        } else if (p.kind === 'drone') {
          place(drone, p, 0)
          drone.visible = true
        } else if (p.kind === 'curtain') {
          const c = curtains[curtI++]
          if (!c) continue
          place(c, p)
          c.rotation.y += Math.PI / 2
          c.visible = true
          const sheet = c.getObjectByName('sheet') as T.Mesh | undefined
          if (sheet && sheet.material instanceof T.MeshBasicMaterial) {
            sheet.visible = p.active || p.cue
            const map = sheet.material.map
            if (map) map.offset.y = (t * 0.9 + curtI) % 1
          }
        } else if (p.kind === 'pinecone') {
          place(pine, p, p.active ? 0.2 : 6)
          pine.visible = p.active || p.cue
        }
      }
      const down = !!(trainPose && (trainPose.cue || trainPose.active))
      for (let i = 0; i < 12; i++) {
        const carI = (i / 2) | 0
        const car = cars[carI]
        dummy.position.set(
          0.7,
          1.85,
          (car?.position.z ?? 0) + (i % 2 ? 1.6 : -1.6),
        )
        dummy.rotation.set(0, 0, Math.sin(t * 6 + i) * 0.45)
        dummy.scale.setScalar(car?.visible === false ? 0 : 1)
        dummy.updateMatrix()
        riders.setMatrixAt(i, dummy.matrix)
      }
      riders.instanceMatrix.needsUpdate = true
      riders.visible = train.visible
      const flash = ((tick / 15) | 0) % 2 === 0
      for (const g of gates) {
        const arm = g.getObjectByName('arm')
        const lamp = g.getObjectByName('lamp') as T.Mesh | undefined
        if (arm)
          arm.rotation.z =
            (1 - (down ? (trainPose?.gateClosure ?? 0) : 0)) * 1.44
        if (lamp && lamp.material instanceof T.MeshBasicMaterial)
          lamp.material.color.set(down && flash ? '#ff3030' : '#4a1010')
      }
    },
  }
}
