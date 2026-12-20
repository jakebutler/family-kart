import * as T from 'three'
import type { GpEvent, GpKart, GpProjectile } from '../../gp/types'
import type { GpCaps } from './quality'
import { dummy, hash, merge, boxGeo, coneGeo } from './mesh'
import { sparkColor } from './karts'

function bouncerGeo() {
  return merge([
    coneGeo(0.02, 0.02, 4, '#3dcc4a', 0, 0, 0),
    (() => {
      const g = new T.SphereGeometry(0.4, 8, 6)
      const n = g.getAttribute('position').count
      const v = new Float32Array(n * 3)
      const c = new T.Color('#3dcc4a')
      for (let i = 0; i < n; i++) c.toArray(v, i * 3)
      g.setAttribute('color', new T.BufferAttribute(v, 3))
      g.deleteAttribute('uv')
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
      return g
    })(),
    (() => {
      const g = new T.TorusGeometry(0.4, 0.06, 5, 10)
      g.rotateX(Math.PI / 2)
      const n = g.getAttribute('position').count
      const v = new Float32Array(n * 3)
      const c = new T.Color('#f4f4f0')
      for (let i = 0; i < n; i++) c.toArray(v, i * 3)
      g.setAttribute('color', new T.BufferAttribute(v, 3))
      g.deleteAttribute('uv')
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
      return g
    })(),
  ])
}

function seekerGeo() {
  return merge([
    (() => {
      const g = new T.SphereGeometry(0.36, 8, 6)
      const n = g.getAttribute('position').count
      const v = new Float32Array(n * 3)
      const c = new T.Color('#e23b32')
      for (let i = 0; i < n; i++) c.toArray(v, i * 3)
      g.setAttribute('color', new T.BufferAttribute(v, 3))
      g.deleteAttribute('uv')
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
      return g
    })(),
    coneGeo(0.16, 0.42, 6, '#f0d0c8', 0, 0, -0.42),
  ])
}

function jayGeo() {
  return merge([
    boxGeo(0.22, 0.16, 0.55, '#3a6ad8', 0, 0, 0),
    boxGeo(0.7, 0.05, 0.22, '#5a8aef', 0.42, 0.04, 0),
    boxGeo(0.7, 0.05, 0.22, '#5a8aef', -0.42, 0.04, 0),
    coneGeo(0.08, 0.22, 5, '#f0d060', 0, 0, -0.38),
    boxGeo(0.16, 0.12, 0.16, '#2a4a98', 0, 0.02, 0.32),
  ])
}

function peelGeo() {
  const g = new T.TorusGeometry(0.28, 0.09, 5, 8, Math.PI * 1.15)
  g.rotateX(Math.PI / 2)
  const n = g.getAttribute('position').count
  const v = new Float32Array(n * 3)
  const c = new T.Color('#f0d24a')
  for (let i = 0; i < n; i++) c.toArray(v, i * 3)
  g.setAttribute('color', new T.BufferAttribute(v, 3))
  g.deleteAttribute('uv')
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
  return g
}

function salmonGeo() {
  return merge([
    coneGeo(0.16, 0.7, 5, '#e8eef4', 0, 0, 0),
    boxGeo(0.28, 0.04, 0.18, '#d0d8e0', 0, 0, 0.28),
  ])
}

function pieGeo() {
  const g = new T.CylinderGeometry(0.38, 0.4, 0.12, 10)
  const n = g.getAttribute('position').count
  const v = new Float32Array(n * 3)
  const c = new T.Color('#e050a0')
  for (let i = 0; i < n; i++) c.toArray(v, i * 3)
  g.setAttribute('color', new T.BufferAttribute(v, 3))
  g.deleteAttribute('uv')
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
  return g
}

function paintSphere(color: string) {
  const g = new T.SphereGeometry(0.34, 7, 5)
  const n = g.getAttribute('position').count
  const v = new Float32Array(n * 3)
  const c = new T.Color(color)
  for (let i = 0; i < n; i++) c.toArray(v, i * 3)
  g.setAttribute('color', new T.BufferAttribute(v, 3))
  g.deleteAttribute('uv')
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
  return g
}

const lambertV = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
})

export function buildFx(caps: GpCaps) {
  const root = new T.Group()
  const sparks = new T.InstancedMesh(
    new T.SphereGeometry(0.08, 5, 4),
    new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: false }),
    caps.sparks,
  )
  sparks.frustumCulled = false
  sparks.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(caps.sparks * 3),
    3,
  )
  root.add(sparks)

  const skids = new T.InstancedMesh(
    new T.PlaneGeometry(0.28, 0.7),
    new T.MeshBasicMaterial({
      color: '#1a1a22',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    caps.skids,
  )
  skids.frustumCulled = false
  root.add(skids)

  const flames = new T.InstancedMesh(
    new T.ConeGeometry(0.16, 0.7, 5),
    new T.MeshBasicMaterial({ color: '#ff9a2a' }),
    16,
  )
  flames.frustumCulled = false
  root.add(flames)

  const wind = new T.InstancedMesh(
    new T.PlaneGeometry(0.08, 1.6),
    new T.MeshBasicMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    24,
  )
  wind.frustumCulled = false
  root.add(wind)

  const rain = new T.InstancedMesh(
    new T.BoxGeometry(0.03, 0.7, 0.03),
    new T.MeshBasicMaterial({
      color: '#c8d8e0',
      transparent: true,
      opacity: 0.45,
    }),
    caps.rain,
  )
  rain.frustumCulled = false
  root.add(rain)

  const projN = 24
  const mk = (geo: T.BufferGeometry) => {
    const m = new T.InstancedMesh(geo, lambertV, projN)
    m.frustumCulled = false
    root.add(m)
    return m
  }
  const bouncers = mk(bouncerGeo())
  const seekers = mk(seekerGeo())
  const jays = mk(jayGeo())
  const peels = mk(peelGeo())
  const pies = mk(pieGeo())
  const salmons = mk(salmonGeo())
  const misc = mk(paintSphere('#d0d8e0'))
  misc.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(projN * 3),
    3,
  )

  const jayTrail = new T.InstancedMesh(
    new T.SphereGeometry(0.1, 5, 4),
    new T.MeshBasicMaterial({
      color: '#7ab0ff',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
    32,
  )
  jayTrail.frustumCulled = false
  root.add(jayTrail)

  const burstN = 36
  const burst = new T.InstancedMesh(
    new T.BoxGeometry(0.18, 0.18, 0.18),
    new T.MeshBasicMaterial({ color: '#ffe27a' }),
    burstN,
  )
  burst.frustumCulled = false
  burst.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(burstN * 3),
    3,
  )
  root.add(burst)

  const sparkleN = 24
  const sparkle = new T.InstancedMesh(
    new T.OctahedronGeometry(0.12),
    new T.MeshBasicMaterial({ color: '#ffe27a' }),
    sparkleN,
  )
  sparkle.frustumCulled = false
  root.add(sparkle)

  const whooshN = 20
  const whoosh = new T.InstancedMesh(
    new T.PlaneGeometry(0.1, 1.8),
    new T.MeshBasicMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    whooshN,
  )
  whoosh.frustumCulled = false
  root.add(whoosh)

  const splashN = 28
  const splash = new T.InstancedMesh(
    new T.SphereGeometry(0.14, 5, 4),
    new T.MeshBasicMaterial({
      color: '#d8ffff',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
    splashN,
  )
  splash.frustumCulled = false
  root.add(splash)
  const whooshLife: {
    x: number
    y: number
    z: number
    yaw: number
    life: number
  }[] = []
  const splashLife: { x: number; y: number; z: number; life: number }[] = []
  let lastFxTick = -1

  const rainPos = new Float32Array(caps.rain * 3)
  for (let i = 0; i < caps.rain; i++) {
    rainPos[i * 3] = (hash(i * 1.7) - 0.5) * 40
    rainPos[i * 3 + 1] = hash(i * 2.3) * 16
    rainPos[i * 3 + 2] = (hash(i * 3.1) - 0.5) * 40
  }

  // Ground dust / extra skid marks (drive feel). Separate from glide/water FX.
  const dustN = caps.phone ? 28 : 56
  const dust = new T.InstancedMesh(
    new T.SphereGeometry(0.16, 5, 4),
    new T.MeshBasicMaterial({
      color: '#c4b49a',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    dustN,
  )
  dust.frustumCulled = false
  root.add(dust)
  let dustI = 0
  const dustLife = new Float32Array(dustN)
  const dustPos = new Float32Array(dustN * 3)
  const dustVel = new Float32Array(dustN * 3)

  let skidN = 0
  const color = new T.Color()
  const bursts: {
    x: number
    y: number
    z: number
    life: number
    coin: boolean
  }[] = []
  let lastBox: number[] = []
  let lastCoin: number[] = []
  const cullMeshes: T.InstancedMesh[] = []
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh && o !== rain) cullMeshes.push(o)
  })
  const snaps: {
    mesh: T.InstancedMesh
    count: number
    visible: boolean
    mats: Float32Array
  }[] = []
  const hideM = new T.Matrix4()
  const hideP = new T.Vector3()
  const hideQ = new T.Quaternion()
  const hideS = new T.Vector3()

  function hide(mesh: T.InstancedMesh, from: number, _n: number) {
    mesh.count = from
    mesh.visible = from > 0
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  function spawn(x: number, y: number, z: number, coin: boolean) {
    bursts.push({ x, y, z, life: 1, coin })
    if (bursts.length > 8) bursts.shift()
  }

  return {
    root,
    snapshot() {
      if (!snaps.length)
        for (const mesh of cullMeshes)
          snaps.push({
            mesh,
            count: 0,
            visible: true,
            mats: new Float32Array(mesh.instanceMatrix.array.length),
          })
      for (const snap of snaps) {
        snap.count = snap.mesh.count
        snap.visible = snap.mesh.visible
        snap.mats.set(snap.mesh.instanceMatrix.array)
      }
    },
    restore() {
      for (const snap of snaps) {
        snap.mesh.count = snap.count
        snap.mesh.visible = snap.visible
        snap.mesh.instanceMatrix.array.set(snap.mats)
        snap.mesh.instanceMatrix.needsUpdate = true
      }
    },
    hideNear(
      x: number,
      y: number,
      z: number,
      r = 2.8,
      extra: { x: number; y: number; z: number }[] = [],
    ) {
      const near = (px: number, py: number, pz: number) => {
        if (Math.hypot(px - x, py - y, pz - z) < r) return true
        for (const e of extra)
          if (Math.hypot(px - e.x, py - e.y, pz - e.z) < 2.6) return true
        return false
      }
      for (const mesh of cullMeshes) {
        const n = mesh.count
        let dirty = false
        for (let i = 0; i < n; i++) {
          mesh.getMatrixAt(i, hideM)
          hideM.decompose(hideP, hideQ, hideS)
          if (hideS.x === 0 && hideS.y === 0 && hideS.z === 0) continue
          if (!near(hideP.x, hideP.y, hideP.z)) continue
          dummy.position.copy(hideP)
          dummy.quaternion.copy(hideQ)
          dummy.scale.setScalar(0)
          dummy.updateMatrix()
          mesh.setMatrixAt(i, dummy.matrix)
          dirty = true
        }
        if (dirty) mesh.instanceMatrix.needsUpdate = true
      }
    },
    update(
      karts: GpKart[],
      projectiles: GpProjectile[],
      t: number,
      lap: number,
      camX: number,
      camY: number,
      camZ: number,
      events?: GpEvent[],
      boxes?: { cool: number }[],
      coins?: { cool: number }[],
    ) {
      let si = 0
      let fi = 0
      let wi = 0
      for (let k = 0; k < karts.length; k++) {
        const kart = karts[k]
        const v = Math.hypot(kart.vx, kart.vz)
        if (kart.driftOn && kart.driftTier > 0 && si < caps.sparks - 2) {
          color.set(sparkColor(kart.driftTier))
          for (const side of [-1, 1]) {
            dummy.position.set(
              kart.x -
                Math.sin(kart.yaw) * 0.9 +
                Math.cos(kart.yaw) * side * 0.55,
              kart.y + 0.18,
              kart.z +
                Math.cos(kart.yaw) * 0.9 +
                Math.sin(kart.yaw) * side * 0.55,
            )
            dummy.scale.setScalar(0.8 + kart.driftTier * 0.25)
            dummy.rotation.set(0, 0, 0)
            dummy.updateMatrix()
            sparks.setMatrixAt(si, dummy.matrix)
            sparks.setColorAt(si, color)
            si++
          }
        }
        if (kart.driftOn && v > 8 && skidN < caps.skids) {
          dummy.position.set(kart.x, kart.y + 0.04, kart.z)
          dummy.rotation.set(-Math.PI / 2, -kart.yaw, 0, 'YXZ')
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          skids.setMatrixAt(skidN, dummy.matrix)
          skidN = (skidN + 1) % caps.skids
        }
        const offroad =
          kart.surface === 'grass' ||
          kart.surface === 'dirt' ||
          kart.mode === 'spin'
        const puff =
          (offroad && v > 6) ||
          (kart.driftOn && v > 10) ||
          kart.groundedTicks === 1
        if (puff) {
          const slot = dustI++ % dustN
          dustLife[slot] = 1
          dustPos[slot * 3] =
            kart.x - Math.sin(kart.yaw) * 0.85 + (hash(slot + t) - 0.5) * 0.4
          dustPos[slot * 3 + 1] = kart.y + 0.12
          dustPos[slot * 3 + 2] =
            kart.z +
            Math.cos(kart.yaw) * 0.85 +
            (hash(slot * 1.7 + t) - 0.5) * 0.4
          dustVel[slot * 3] = (hash(slot * 2.1) - 0.5) * 1.4
          dustVel[slot * 3 + 1] = 0.8 + hash(slot * 3.3) * 0.8
          dustVel[slot * 3 + 2] = (hash(slot * 4.4) - 0.5) * 1.4
        }
        if ((kart.boostTicks > 0 || kart.starTicks > 0) && fi < 16) {
          dummy.position.set(
            kart.x - Math.sin(kart.yaw) * 1.3,
            kart.y + 0.45,
            kart.z + Math.cos(kart.yaw) * 1.3,
          )
          dummy.rotation.set(Math.PI / 2, -kart.yaw, 0, 'YXZ')
          dummy.scale.setScalar(0.8 + 0.3 * Math.sin(t * 24))
          dummy.updateMatrix()
          flames.setMatrixAt(fi++, dummy.matrix)
        }
        if (kart.slipTicks > 20 && wi < 24) {
          dummy.position.set(
            kart.x + Math.cos(kart.yaw) * 0.8,
            kart.y + 0.8,
            kart.z + Math.sin(kart.yaw) * 0.8,
          )
          dummy.rotation.set(0, -kart.yaw, 0, 'YXZ')
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          wind.setMatrixAt(wi++, dummy.matrix)
        }
      }
      sparks.count = si
      sparks.visible = si > 0
      flames.count = fi
      flames.visible = fi > 0
      wind.count = wi
      wind.visible = wi > 0
      sparks.instanceMatrix.needsUpdate = true
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true
      flames.instanceMatrix.needsUpdate = true
      wind.instanceMatrix.needsUpdate = true
      skids.instanceMatrix.needsUpdate = true

      let di = 0
      for (let i = 0; i < dustN; i++) {
        if (dustLife[i] <= 0) continue
        dustLife[i] -= 0.045
        dustPos[i * 3] += dustVel[i * 3] * 0.016
        dustPos[i * 3 + 1] += dustVel[i * 3 + 1] * 0.016
        dustPos[i * 3 + 2] += dustVel[i * 3 + 2] * 0.016
        dummy.position.set(
          dustPos[i * 3],
          dustPos[i * 3 + 1],
          dustPos[i * 3 + 2],
        )
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(0.55 + (1 - dustLife[i]) * 1.1)
        dummy.updateMatrix()
        dust.setMatrixAt(di++, dummy.matrix)
      }
      dust.count = di
      dust.visible = di > 0
      dust.instanceMatrix.needsUpdate = true

      const counts = {
        bouncer: 0,
        seeker: 0,
        jay: 0,
        peel: 0,
        pie: 0,
        salmon: 0,
        misc: 0,
      }
      let trailI = 0
      for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i]
        if (!p.live) continue
        const kind = p.kind as string
        dummy.position.set(p.x, p.y + 0.4, p.z)
        dummy.rotation.set(
          0,
          -p.yaw,
          kind === 'jay' ? Math.sin(t * 10) * 0.3 : 0,
          'YXZ',
        )
        dummy.scale.setScalar(kind === 'jay' ? 1.25 : 1)
        dummy.updateMatrix()
        if (kind === 'bouncer' && counts.bouncer < projN)
          bouncers.setMatrixAt(counts.bouncer++, dummy.matrix)
        else if (kind === 'seeker' && counts.seeker < projN)
          seekers.setMatrixAt(counts.seeker++, dummy.matrix)
        else if (kind === 'jay' && counts.jay < projN) {
          dummy.rotation.set(0.2, -p.yaw, Math.sin(t * 12 + i) * 0.4, 'YXZ')
          dummy.updateMatrix()
          jays.setMatrixAt(counts.jay++, dummy.matrix)
          for (let k = 1; k <= 3 && trailI < 32; k++) {
            dummy.position.set(
              p.x - Math.sin(p.yaw) * k * 0.45,
              p.y + 0.4,
              p.z + Math.cos(p.yaw) * k * 0.45,
            )
            dummy.scale.setScalar(0.7 - k * 0.12)
            dummy.rotation.set(0, 0, 0)
            dummy.updateMatrix()
            jayTrail.setMatrixAt(trailI++, dummy.matrix)
          }
        } else if (kind === 'peel' && counts.peel < projN)
          peels.setMatrixAt(counts.peel++, dummy.matrix)
        else if (kind === 'pie' && counts.pie < projN)
          pies.setMatrixAt(counts.pie++, dummy.matrix)
        else if (kind === 'salmon' && counts.salmon < projN) {
          dummy.rotation.set(Math.PI / 2, -p.yaw, 0, 'YXZ')
          dummy.updateMatrix()
          salmons.setMatrixAt(counts.salmon++, dummy.matrix)
        } else if (counts.misc < projN) {
          misc.setMatrixAt(counts.misc, dummy.matrix)
          if (kind === 'fake') color.set('#6a4030')
          else if (kind === 'horn') color.set('#f0d060')
          else if (kind === 'logRoll') color.set('#8a4e2c')
          else if (kind === 'stomp') color.set('#8a8a90')
          else color.set('#d0d8e0')
          misc.setColorAt(counts.misc, color)
          counts.misc++
        }
      }
      hide(bouncers, counts.bouncer, projN)
      hide(seekers, counts.seeker, projN)
      hide(jays, counts.jay, projN)
      hide(peels, counts.peel, projN)
      hide(pies, counts.pie, projN)
      hide(salmons, counts.salmon, projN)
      hide(misc, counts.misc, projN)
      if (misc.instanceColor) misc.instanceColor.needsUpdate = true
      hide(jayTrail, trailI, 32)

      if (events) {
        const tick = events[0]?.tick ?? lastFxTick
        const fresh = tick !== lastFxTick
        if (fresh) lastFxTick = tick
        for (const e of events) {
          const kart = karts.find((k) => k.seat === e.seat) ?? karts[0]
          if (!kart) continue
          if (e.kind === 'box') spawn(kart.x, kart.y + 1.2, kart.z, false)
          if (e.kind === 'coin') spawn(kart.x, kart.y + 0.9, kart.z, true)
          if (!fresh) continue
          if (e.kind === 'glideOn')
            whooshLife.push({
              x: kart.x,
              y: kart.y + 1.4,
              z: kart.z,
              yaw: kart.yaw,
              life: 1,
            })
          if (e.kind === 'waterIn' || e.kind === 'waterOut')
            splashLife.push({
              x: kart.x,
              y: 0.2,
              z: kart.z,
              life: 1,
            })
        }
      }
      let wiWhoosh = 0
      for (let i = whooshLife.length - 1; i >= 0; i--) {
        const w = whooshLife[i]
        w.life -= 0.055
        if (w.life <= 0) {
          whooshLife.splice(i, 1)
          continue
        }
        for (let n = 0; n < 5 && wiWhoosh < whooshN; n++) {
          dummy.position.set(
            w.x - Math.sin(w.yaw) * (0.6 + n * 0.35),
            w.y + n * 0.08,
            w.z + Math.cos(w.yaw) * (0.6 + n * 0.35),
          )
          dummy.rotation.set(0.2, -w.yaw, 0, 'YXZ')
          dummy.scale.setScalar(w.life)
          dummy.updateMatrix()
          whoosh.setMatrixAt(wiWhoosh++, dummy.matrix)
        }
      }
      hide(whoosh, wiWhoosh, whooshN)
      let siSplash = 0
      for (let i = splashLife.length - 1; i >= 0; i--) {
        const s = splashLife[i]
        s.life -= 0.04
        if (s.life <= 0) {
          splashLife.splice(i, 1)
          continue
        }
        for (let n = 0; n < 7 && siSplash < splashN; n++) {
          const ang = (n / 7) * Math.PI * 2
          const rad = (1 - s.life) * 1.6
          dummy.position.set(
            s.x + Math.cos(ang) * rad,
            s.y + (1 - s.life) * 1.4,
            s.z + Math.sin(ang) * rad,
          )
          dummy.rotation.set(0, 0, 0)
          dummy.scale.setScalar(0.6 + s.life * 0.8)
          dummy.updateMatrix()
          splash.setMatrixAt(siSplash++, dummy.matrix)
        }
      }
      hide(splash, siSplash, splashN)
      if (boxes) {
        if (lastBox.length !== boxes.length) lastBox = boxes.map((b) => b.cool)
        else
          for (let i = 0; i < boxes.length; i++) {
            if (lastBox[i] <= 0 && boxes[i].cool > 0) {
              const kart = karts[0]
              if (kart) spawn(kart.x, kart.y + 1.2, kart.z, false)
            }
            lastBox[i] = boxes[i].cool
          }
      }
      if (coins) {
        if (lastCoin.length !== coins.length)
          lastCoin = coins.map((c) => c.cool)
        else
          for (let i = 0; i < coins.length; i++) {
            if (lastCoin[i] <= 0 && coins[i].cool > 0) {
              const kart = karts[0]
              if (kart) spawn(kart.x, kart.y + 0.9, kart.z, true)
            }
            lastCoin[i] = coins[i].cool
          }
      }

      let bi = 0
      let ci = 0
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]
        b.life -= 0.045
        if (b.life <= 0) {
          bursts.splice(i, 1)
          continue
        }
        const n = b.coin ? 4 : 6
        for (let k = 0; k < n; k++) {
          const ang = (k / n) * Math.PI * 2 + t
          const rad = (1 - b.life) * (b.coin ? 0.8 : 1.4)
          dummy.position.set(
            b.x + Math.cos(ang) * rad,
            b.y + (1 - b.life) * 1.1,
            b.z + Math.sin(ang) * rad,
          )
          dummy.rotation.set(t * 4, t * 3, 0)
          dummy.scale.setScalar(b.life * (b.coin ? 0.8 : 1.1))
          dummy.updateMatrix()
          if (b.coin && ci < sparkleN) sparkle.setMatrixAt(ci++, dummy.matrix)
          else if (!b.coin && bi < burstN) {
            burst.setMatrixAt(bi, dummy.matrix)
            color.set(k % 2 ? '#ff5a4a' : '#4ad0ff')
            burst.setColorAt(bi, color)
            bi++
          }
        }
      }
      hide(burst, bi, burstN)
      if (burst.instanceColor) burst.instanceColor.needsUpdate = true
      hide(sparkle, ci, sparkleN)

      const raining = lap >= 2
      rain.visible = raining
      if (raining) {
        for (let i = 0; i < caps.rain; i++) {
          const y = (((rainPos[i * 3 + 1] - t * 14) % 16) + 16) % 16
          dummy.position.set(
            camX + rainPos[i * 3],
            camY + y,
            camZ + rainPos[i * 3 + 2],
          )
          dummy.rotation.set(0.2, 0, 0)
          dummy.scale.setScalar(1)
          dummy.updateMatrix()
          rain.setMatrixAt(i, dummy.matrix)
        }
        rain.instanceMatrix.needsUpdate = true
      }
    },
  }
}
