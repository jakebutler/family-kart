import * as T from 'three'
import { hazardPoseLap } from '../../gp/hazards'
import type { GpHazardPose, GpTrack } from '../../gp/types'
import { box, batch } from '../geometry'
import { blankSample, dummy, poseAt } from './mesh'

const scratch = blankSample()

function loco() {
  const g = new T.Group()
  box(g, '#2a2a32', 0, 1.3, 0, 2.4, 2.2, 6.4)
  box(g, '#8a2020', 0, 2.6, -1.4, 2.2, 1.4, 2.4)
  box(g, '#1a1a1a', 0, 0.4, 0, 2.6, 0.4, 6.6)
  box(g, '#f0d060', 0, 1.6, 3.3, 0.5, 0.5, 0.2)
  box(g, '#c0c4c8', 0, 3.1, 1.6, 0.5, 1.2, 0.5)
  batch(g)
  return g
}

function car(color: string) {
  const g = new T.Group()
  box(g, color, 0, 1.25, 0, 2.3, 2.1, 7.2)
  box(g, '#1a1a1a', 0, 0.35, 0, 2.5, 0.35, 7.4)
  box(g, '#d8c49a', 0, 2.4, 0, 2.4, 0.16, 7.3)
  for (const z of [-2, 0, 2]) box(g, '#9ad4e8', 1.18, 1.5, z, 0.08, 0.8, 1.1)
  batch(g)
  return g
}

function caboose() {
  const g = car('#8a2020')
  return g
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

function elkMesh() {
  const g = new T.Group()
  box(g, '#8a5a34', 0, 1.1, 0, 0.7, 0.8, 1.8)
  box(g, '#6a4030', 0, 1.7, 0.9, 0.4, 0.5, 0.6)
  box(g, '#d8c49a', 0.28, 2.2, 0.9, 0.08, 0.7, 0.08)
  box(g, '#d8c49a', -0.28, 2.2, 0.9, 0.08, 0.7, 0.08)
  for (const x of [-0.22, 0.22])
    for (const z of [-0.55, 0.55]) box(g, '#5a3820', x, 0.4, z, 0.16, 0.8, 0.16)
  batch(g)
  return g
}

function bigfootMesh() {
  const g = new T.Group()
  box(g, '#3a2a20', 0, 1.3, 0, 1.1, 1.8, 0.7)
  box(g, '#2a1c14', 0, 2.4, 0.05, 0.7, 0.6, 0.6)
  box(g, '#f0d8a0', -0.16, 2.45, 0.32, 0.12, 0.1, 0.08)
  box(g, '#f0d8a0', 0.16, 2.45, 0.32, 0.12, 0.1, 0.08)
  box(g, '#3a2a20', -0.7, 1.3, 0, 0.3, 1.2, 0.3)
  box(g, '#3a2a20', 0.7, 1.3, 0, 0.3, 1.2, 0.3)
  box(g, '#3a2a20', -0.28, 0.35, 0, 0.32, 0.7, 0.4)
  box(g, '#3a2a20', 0.28, 0.35, 0, 0.32, 0.7, 0.4)
  batch(g)
  return g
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

function curtainMesh() {
  const m = new T.Mesh(
    new T.PlaneGeometry(16, 6),
    new T.MeshBasicMaterial({
      color: '#d8e8ee',
      transparent: true,
      opacity: 0.35,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  m.position.y = 2.4
  return m
}

function gate() {
  const g = new T.Group()
  box(g, '#d8c49a', 0, 1.4, 0, 0.16, 2.8, 0.16)
  const arm = box(g, '#e23b32', 2.4, 2.5, 0, 4.8, 0.16, 0.16)
  arm.name = 'arm'
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.16, 6, 5),
    new T.MeshBasicMaterial({ color: '#ff3030' }),
  )
  lamp.position.set(0, 2.9, 0)
  lamp.name = 'lamp'
  g.add(lamp)
  batch(g)
  g.add(lamp)
  return g
}

type Slot = {
  poseKind: GpHazardPose['kind']
  group: T.Group
  extra?: T.Object3D[]
}

export function buildHazards(track: GpTrack) {
  const root = new T.Group()
  const slots: Slot[] = []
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
  slots.push({ poseKind: 'train', group: train, extra: cars })

  const gates = [gate(), gate()]
  poseAt(track, 70, -13.2, scratch)
  gates[0].position.set(scratch.x, scratch.y, scratch.z)
  gates[0].rotation.y = -scratch.yaw
  poseAt(track, 86, 13.2, scratch)
  gates[1].position.set(scratch.x, scratch.y, scratch.z)
  gates[1].rotation.y = -scratch.yaw + Math.PI
  root.add(gates[0], gates[1])

  const logs: T.Group[] = []
  for (let i = 0; i < 3; i++) {
    const l = logMesh()
    logs.push(l)
    root.add(l)
  }
  const flumes: T.Group[] = []
  for (let i = 0; i < 2; i++) {
    const l = logMesh()
    flumes.push(l)
    root.add(l)
  }
  const elk: T.Group[] = []
  for (let i = 0; i < 4; i++) {
    const e = elkMesh()
    elk.push(e)
    root.add(e)
  }
  const fish: T.Group[] = []
  for (let i = 0; i < 6; i++) {
    const f = salmonMesh()
    fish.push(f)
    root.add(f)
  }
  const foot = bigfootMesh()
  const footGhost = bigfootMesh()
  footGhost.traverse((m) => {
    if (m instanceof T.Mesh && m.material instanceof T.MeshLambertMaterial) {
      m.material = m.material.clone()
      m.material.transparent = true
      m.material.opacity = 0.28
    }
  })
  root.add(foot, footGhost)
  const eagle = eagleMesh()
  root.add(eagle)
  const ranger = rangerMesh()
  root.add(ranger)
  const drone = droneMesh()
  root.add(drone)
  const curtains = [curtainMesh(), curtainMesh(), curtainMesh()]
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

  const posesHold: { current: GpHazardPose[] } = { current: [] }

  function place(obj: T.Object3D, p: GpHazardPose, yOff = 0) {
    obj.position.set(p.x, p.y + yOff, p.z)
    obj.rotation.y = -p.yaw
    obj.visible = p.active || p.cue
  }

  return {
    root,
    update(tick: number, hazardsOn: boolean, leaderLap: number, t: number) {
      const poses = hazardPoseLap(track, tick, hazardsOn, leaderLap)
      posesHold.current = poses
      let logI = 0
      let flumeI = 0
      let elkI = 0
      let fishI = 0
      let curtI = 0
      let trainPose: GpHazardPose | undefined
      for (let i = 0; i < poses.length; i++) {
        const p = poses[i]
        if (p.kind === 'train') {
          trainPose = p
          train.visible = true
          train.position.set(p.x, p.y, p.z)
          train.rotation.y = -p.yaw
          const carsN = Math.max(3, Math.round((p.halfLength * 2) / 8) - 1)
          engine.position.set(0, 0, p.halfLength - 3.2)
          for (let c = 0; c < cars.length; c++) {
            cars[c].visible = c < carsN
            cars[c].position.set(0, 0, p.halfLength - 3.2 - (c + 1) * 7.6)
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
          const e = elk[elkI++]
          if (!e) continue
          place(e, p)
          e.position.x += (elkI - 2) * 1.4
        } else if (p.kind === 'salmon') {
          const f = fish[fishI++]
          if (!f) continue
          place(f, p, 0.4 + Math.sin(t * 8 + fishI) * 0.5)
        } else if (p.kind === 'bigfoot') {
          if (leaderLap >= 3) {
            place(foot, p)
            footGhost.visible = false
          } else {
            foot.visible = false
            poseAt(track, 968, 12, scratch)
            footGhost.position.set(scratch.x, scratch.y, scratch.z)
            footGhost.rotation.y = -scratch.yaw
            footGhost.visible = true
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
          c.visible = p.active || p.cue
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
        if (arm) arm.rotation.z = down ? 0 : -1.15
        if (lamp && lamp.material instanceof T.MeshBasicMaterial)
          lamp.material.color.set(down && flash ? '#ff3030' : '#4a1010')
      }
    },
  }
}
