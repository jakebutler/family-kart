import * as T from 'three'
import type { GpTrack } from '../../gp/types'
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
  const x = scratch.x + scratch.nx * 32
  const z = scratch.z + scratch.nz * 32
  return {
    x,
    y: -3.6,
    z,
    yaw: Math.atan2(scratch.x - x, scratch.z - z),
    lip: 24.2,
  }
}

function fallsTex() {
  return canvasTex(
    256,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#f4ffff')
      g.addColorStop(0.18, '#b8e8f8')
      g.addColorStop(0.5, '#5eb4d8')
      g.addColorStop(0.8, '#d0f4ff')
      g.addColorStop(1, '#f4ffff')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 22; i++) {
        const x = (i / 22) * w
        ctx.fillStyle = `rgba(40,110,150,${0.18 + hash(i) * 0.2})`
        ctx.fillRect(x, 0, 3, h)
        ctx.fillStyle = `rgba(255,255,255,${0.55 + hash(i * 2) * 0.4})`
        ctx.fillRect(x + 3, 0, 5 + hash(i * 5) * 8, h)
      }
      for (let i = 0; i < 50; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + hash(i * 3) * 0.35})`
        ctx.fillRect(hash(i * 7) * w, hash(i * 11) * h, 2, 50 + hash(i) * 90)
      }
    },
    true,
  )
}

function foamTex() {
  return canvasTex(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#f4ffff'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.4 + hash(i) * 0.5})`
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 3) * w,
          hash(i * 5) * h,
          10 + hash(i) * 18,
          4 + hash(i * 2) * 8,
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

function causticTex() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = '#b8fff0'
      ctx.lineWidth = 2
      for (let i = 0; i < 18; i++) {
        ctx.beginPath()
        ctx.ellipse(
          hash(i * 3) * w,
          hash(i * 5) * h,
          18 + hash(i) * 22,
          8 + hash(i * 2) * 10,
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

function riverRibbon(track: GpTrack, y: number, half: number, flip: boolean) {
  const rib = new Ribbon()
  const n = track.samples.length
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]
    if (a.s < 788 || a.s > 918) continue
    const b = track.samples[(i + 1) % n]
    if (b.s < 788 && a.s < 900) continue
    edge(a, -half, 0, L)
    edge(a, half, 0, R)
    const i0 = rib.vert(L.x, y, L.z, new T.Color('#7ad0d8'), 0, a.s * 0.04)
    const i1 = rib.vert(R.x, y, R.z, new T.Color('#7ad0d8'), 1, a.s * 0.04)
    edge(b, -half, 0, L)
    edge(b, half, 0, R)
    const i2 = rib.vert(L.x, y, L.z, new T.Color('#7ad0d8'), 0, b.s * 0.04)
    const i3 = rib.vert(R.x, y, R.z, new T.Color('#7ad0d8'), 1, b.s * 0.04)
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

function buildFallsMesh(track: GpTrack) {
  const a = fallsAnchor(track)
  const g = new T.Group()
  const rock = new Ribbon()
  const stone = new T.Color('#5a585c')
  const stone2 = new T.Color('#6a6468')
  const moss = new T.Color('#4f7a38')
  const fx = Math.sin(a.yaw)
  const fz = Math.cos(a.yaw)
  const rx = Math.cos(a.yaw)
  const rz = -Math.sin(a.yaw)
  for (let i = -6; i <= 6; i++) {
    const h = 16.5 + 3.2 * Math.cos(i * 0.7)
    chip(
      rock,
      a.x + rx * i * 2.55 - fx * 3.4,
      a.y + h * 0.52,
      a.z + rz * i * 2.55 - fz * 3.4,
      3.6,
      h,
      4.4,
      i % 2 ? stone : stone2,
      a.yaw + i * 0.08,
    )
    chip(
      rock,
      a.x + rx * i * 2.45 - fx * 2.6,
      a.y + h * 1.08,
      a.z + rz * i * 2.45 - fz * 2.6,
      2.8,
      1.15,
      3.2,
      moss,
      a.yaw,
    )
  }
  g.add(meshOf(rock.geo(), lambertD))

  const streams = new Ribbon()
  const waterA = new T.Color('#f4ffff')
  const waterB = new T.Color('#8ad8f4')
  const waterC = new T.Color('#c8f0ff')
  for (let i = -9; i <= 9; i++) {
    const h = 33.6 - i * i * 0.06
    const x = a.x + rx * i * 1.05 + fx * 1.15
    const z = a.z + rz * i * 1.05 + fz * 1.15
    const c = i % 3 === 0 ? waterA : i % 3 === 1 ? waterB : waterC
    const w = 0.58
    const s0 = streams.vert(x - rx * w, a.y + 0.15, z - rz * w, c)
    const s1 = streams.vert(x + rx * w, a.y + 0.15, z + rz * w, c)
    const s2 = streams.vert(
      x - rx * w * 0.72,
      a.y + h,
      z - rz * w * 0.72,
      waterA,
    )
    const s3 = streams.vert(
      x + rx * w * 0.72,
      a.y + h,
      z + rz * w * 0.72,
      waterA,
    )
    streams.quad(s0, s1, s2, s3)
  }
  g.add(
    meshOf(
      streams.geo(),
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
      }),
    ),
  )
  return { group: g, anchor: a, fx, fz, rx, rz }
}

export function buildWater(track: GpTrack, caps: GpCaps) {
  const root = new T.Group()
  const falls = buildFallsMesh(track)
  root.add(falls.group)
  const a = falls.anchor
  const fallsMap = fallsTex()
  const foamMap = foamTex()
  const sheetMat = new T.MeshLambertMaterial({
    map: fallsMap,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
    fog: false,
    emissive: '#8ad4ee',
    emissiveIntensity: 0.35,
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(22, 34.4), sheetMat)
  sheet.position.set(a.x + falls.fx * 1.35, a.y + 17.1, a.z + falls.fz * 1.35)
  sheet.rotation.y = a.yaw
  root.add(sheet)

  const foamMat = new T.MeshLambertMaterial({
    map: foamMap,
    transparent: true,
    opacity: caps.foam ? 0.9 : 0,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const foam = new T.Mesh(new T.CircleGeometry(12, 28), foamMat)
  foam.rotation.x = -Math.PI / 2
  foam.position.set(a.x + falls.fx * 6, a.y + 0.25, a.z + falls.fz * 6)
  foam.visible = caps.foam
  root.add(foam)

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
    const r0 = 17.4 - i * 0.62
    const r1 = r0 - 0.52
    for (let k = 0; k < 18; k++) {
      const a0 = (k / 18) * Math.PI
      const a1 = ((k + 1) / 18) * Math.PI
      const p = (ang: number, r: number) => {
        const lx = Math.cos(ang) * r
        const ly = Math.sin(ang) * r
        return {
          x: a.x + falls.fx * 10 + falls.rx * lx,
          y: a.y + 2.2 + ly,
          z: a.z + falls.fz * 10 + falls.rz * lx,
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
      opacity: 0.28,
      side: T.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  )
  root.add(rainbow)

  const riverMat = new T.MeshLambertMaterial({
    color: '#3aa8b8',
    transparent: true,
    opacity: 0.62,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const river = meshOf(riverRibbon(track, 0.18, 18, false).geo(true), riverMat)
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

  const underMat = new T.MeshLambertMaterial({
    color: '#9ae0e4',
    transparent: true,
    opacity: 0.5,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const under = meshOf(riverRibbon(track, 0.16, 20, true).geo(), underMat)
  under.visible = false
  root.add(under)
  poseAt(track, 850, 0, scratch)
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(36, 110),
    new T.MeshLambertMaterial({
      color: '#7ec8d0',
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  ceiling.rotation.x = Math.PI / 2
  ceiling.rotation.z = scratch.yaw
  ceiling.position.set(scratch.x, 0.18, scratch.z)
  ceiling.visible = false
  root.add(ceiling)

  const causticMap = causticTex()
  const causticMat = new T.MeshBasicMaterial({
    map: causticMap,
    transparent: true,
    opacity: caps.caustics ? 0.32 : 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  const caustics = meshOf(
    riverRibbon(track, -3.35, 12, false).geo(true),
    causticMat,
  )
  caustics.visible = caps.caustics
  root.add(caustics)

  const mistN = caps.mist
  const mist = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 5),
    new T.MeshBasicMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    mistN,
  )
  mist.frustumCulled = false
  root.add(mist)

  const bubN = caps.bubbles
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(0.14, 5, 4),
    new T.MeshBasicMaterial({
      color: '#d8ffff',
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
    bubN,
  )
  bubbles.frustumCulled = false
  root.add(bubbles)

  const salmonN = 8
  const salmon = new T.InstancedMesh(
    new T.ConeGeometry(0.22, 0.9, 5),
    new T.MeshLambertMaterial({ color: '#e8eef4', flatShading: true }),
    salmonN,
  )
  salmon.frustumCulled = false
  root.add(salmon)

  const shaftN = caps.shafts
  const shafts: T.Object3D[] = []
  const shaftMat = new T.MeshBasicMaterial({
    color: '#b8f0e8',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (let i = 0; i < shaftN; i++) {
    const g = new T.Group()
    const a = new T.Mesh(new T.PlaneGeometry(0.55, 4.2), shaftMat)
    const b = new T.Mesh(new T.PlaneGeometry(0.55, 4.2), shaftMat)
    b.rotation.y = Math.PI / 2
    g.add(a, b)
    poseAt(track, 818 + i * 20, i % 2 ? 9.2 : -9.2, scratch)
    g.position.set(scratch.x, scratch.y + 3.1, scratch.z)
    g.rotation.y = scratch.yaw
    root.add(g)
    shafts.push(g)
  }

  const mistPos = new Float32Array(mistN * 3)
  for (let i = 0; i < mistN; i++) {
    mistPos[i * 3] = a.x + falls.fx * 5 + (hash(i * 1.3) - 0.5) * 16
    mistPos[i * 3 + 1] = a.y + 0.4 + hash(i * 2.1) * 5
    mistPos[i * 3 + 2] = a.z + falls.fz * 5 + (hash(i * 3.7) - 0.5) * 10
  }
  const bubPos = new Float32Array(bubN * 3)
  for (let i = 0; i < bubN; i++) {
    poseAt(track, 810 + hash(i * 4) * 80, (hash(i * 5) - 0.5) * 8, scratch)
    bubPos[i * 3] = scratch.x
    bubPos[i * 3 + 1] = scratch.y + 0.4
    bubPos[i * 3 + 2] = scratch.z
  }

  return {
    root,
    river,
    anchor: a,
    update(t: number, lap: number, underWater: boolean) {
      fallsMap.offset.y = (t * 0.55) % 1
      foamMap.offset.x = (t * 0.2) % 1
      causticMap.offset.x = (t * 0.08) % 1
      causticMap.offset.y = (t * 0.05) % 1
      const rainOp = lap >= 3 ? 0.72 : lap === 2 ? 0.22 : 0.28
      ;(rainbow.material as T.MeshBasicMaterial).opacity = rainOp
      river.visible = !underWater
      under.visible = underWater
      ceiling.visible = false
      caustics.visible = caps.caustics && underWater
      for (const s of shafts) s.visible = underWater
      bubbles.visible = underWater
      salmon.visible = underWater
      for (let i = 0; i < mistN; i++) {
        const life = (t * 0.15 + hash(i)) % 1
        dummy.position.set(
          mistPos[i * 3] + Math.sin(t + i) * 0.5,
          mistPos[i * 3 + 1] + life * 7,
          mistPos[i * 3 + 2],
        )
        dummy.scale.setScalar(0.32 + life * 0.55)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        mist.setMatrixAt(i, dummy.matrix)
      }
      mist.instanceMatrix.needsUpdate = true
      for (let i = 0; i < bubN; i++) {
        const y = bubPos[i * 3 + 1] + ((t * 0.8 + i) % 3.4)
        dummy.position.set(bubPos[i * 3], y, bubPos[i * 3 + 2])
        dummy.scale.setScalar(0.7 + (i % 3) * 0.35)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        bubbles.setMatrixAt(i, dummy.matrix)
      }
      bubbles.instanceMatrix.needsUpdate = true
      for (let i = 0; i < salmonN; i++) {
        const s = 820 + ((t * 6 + i * 11) % 80)
        poseAt(track, s, Math.sin(t + i) * 2.4, scratch)
        dummy.position.set(
          scratch.x,
          scratch.y + 0.45 + Math.sin(t * 3 + i) * 0.55,
          scratch.z,
        )
        dummy.rotation.set(Math.PI / 2, scratch.yaw, 0)
        dummy.scale.setScalar(1.35)
        dummy.updateMatrix()
        salmon.setMatrixAt(i, dummy.matrix)
      }
      salmon.instanceMatrix.needsUpdate = true
    },
  }
}
