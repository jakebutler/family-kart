import * as T from 'three'
import { coinHeight } from '../../gp/items'
import { at } from '../../gp/track'
import type { GpKart, GpProjectile, GpTrack } from '../../gp/types'
import { type Decals, DECAL } from './decals'
import { Flock } from './flock'
import { Bag, canvasTex, geometryOf } from './mesh'

function bagOf(draw: (b: Bag) => void) {
  const b = new Bag()
  draw(b)
  return b
}

function boxTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    const stops = [
      '#ff4d5e',
      '#ff9a2e',
      '#ffd93b',
      '#3fd873',
      '#33b7ff',
      '#9a5cff',
    ]
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,.32)'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(w * 0.62, 0)
    ctx.lineTo(0, h * 0.62)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 16
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.font = '900 190px "Arial Rounded MT Bold", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 22
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#27346b'
    ctx.strokeText('?', w / 2, h / 2 + 12)
    ctx.fillStyle = '#ffffff'
    ctx.fillText('?', w / 2, h / 2 + 12)
  })
}

const coin = () =>
  bagOf((b) => {
    b.tube('#ffbe2e', 0, 0, -0.06, 0.42, 0, 0, 0.06, 0.42, 9)
    b.tube('#ffbe2e', 0, 0, 0.06, 0.42, 0, 0, -0.05, 0.42, 9)
    // Two peaks are stamped through both faces.
    b.box('#fff3b0', -0.09, -0.03, 0, 0.21, 0.21, 0.17, { z: 0.78 })
    b.box('#fff3b0', 0.13, -0.08, 0, 0.15, 0.15, 0.17, { z: 0.78 })
  })

function ring() {
  const g = new T.TorusGeometry(1, 0.085, 5, 20)
  const p = g.getAttribute('position')
  const col = new Float32Array(p.count * 3)
  const gold = new T.Color('#ffc527').multiplyScalar(1.5)
  const pale = new T.Color('#fff6cf').multiplyScalar(1.5)
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1
    ;(Math.floor(a * 5 + 0.01) % 2 ? gold : pale).toArray(col, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.deleteAttribute('uv')
  return g
}

const MODEL = {
  bouncer: () =>
    bagOf((b) => {
      b.lump('#36c24a', 0, 0.12, 0, 0.5, 0.4, 0.5, 5, 0, '#6be36a')
      b.tube('#fff6e0', 0, -0.1, 0, 0.5, 0, 0.06, 0, 0.5, 8)
    }),
  seeker: () =>
    bagOf((b) => {
      b.lump('#e8322c', 0, 0.12, 0, 0.5, 0.4, 0.5, 5, 0, '#ff6a52')
      b.tube('#fff6e0', 0, -0.1, 0, 0.5, 0, 0.06, 0, 0.5, 8)
      b.tube('#ffd24a', 0, 0.1, -0.4, 0.16, 0, 0.1, -0.86, 0, 5)
    }),
  jay: () =>
    bagOf((b) => {
      b.tube('#2f62d8', 0, 0, 0.6, 0.06, 0, 0.04, -0.2, 0.24, 6)
      b.lump('#1c2c66', 0, 0.14, -0.36, 0.22, 0.22, 0.24, 3)
      b.tube('#1c2c66', 0, 0.26, -0.3, 0.1, 0, 0.56, -0.06, 0, 4)
      b.tube('#ffd24a', 0, 0.12, -0.54, 0.07, 0, 0.1, -0.8, 0, 4)
      for (const s of [-1, 1]) {
        b.box('#4d86f2', s * 0.52, 0.16, 0.02, 0.9, 0.05, 0.36, { z: s * 0.3 })
        b.box('#dfeaff', s * 0.95, 0.3, 0.12, 0.3, 0.05, 0.22, { z: s * 0.3 })
      }
      b.box('#4d86f2', 0, 0.02, 0.72, 0.28, 0.05, 0.4)
    }),
  peel: () =>
    bagOf((b) => {
      b.tube('#f6d32c', 0, 0.12, 0, 0.12, 0, 0.42, 0, 0.09, 5)
      b.box('#7a5a24', 0, 0.45, 0, 0.09, 0.1, 0.09)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4
        b.tube(
          i % 2 ? '#ffe45c' : '#f6d32c',
          0,
          0.2,
          0,
          0.1,
          Math.cos(a) * 0.52,
          0.02,
          Math.sin(a) * 0.52,
          0.03,
          4,
        )
      }
    }),
  pie: () =>
    bagOf((b) => {
      b.tube('#d9a05f', 0, -0.1, 0, 0.36, 0, 0.1, 0, 0.5, 9)
      b.cone('#d2489a', 0, 0.1, 0, 0.42, 0.14, 9, 0, 0.9)
      b.lump('#fff6e8', 0, 0.26, 0, 0.17, 0.14, 0.17, 2)
    }),
  fake: () =>
    bagOf((b) => {
      b.box('#8a5232', 0, 0.5, 0, 1.1, 1.1, 1.1)
      b.box('#e5382f', 0, 0.62, 0.56, 0.2, 0.5, 0.05)
      b.box('#e5382f', 0, 0.24, 0.56, 0.2, 0.16, 0.05)
    }),
  logRoll: () =>
    bagOf((b) => b.tube('#9c6240', -0.9, 0.3, 0, 0.42, 0.9, 0.3, 0, 0.42, 8)),
}
type Shape = keyof typeof MODEL

const TRAILS: Record<string, Shape> = {
  peel: 'peel',
  triplePeel: 'peel',
  bouncer: 'bouncer',
  tripleBouncer: 'bouncer',
  seeker: 'seeker',
  tripleSeeker: 'seeker',
}

export function buildPickups(track: GpTrack, phone: boolean) {
  const boxes = new Flock(
    new T.BoxGeometry(1.25, 1.25, 1.25),
    32,
    1.2,
    new T.MeshLambertMaterial({ map: boxTexture(), emissive: '#1c1c24' }),
  )
  const coins = new Flock(geometryOf([coin()]), track.coins.length, 0.6)
  const rings = new Flock(ring(), track.rings.length, 4)
  const loose = Object.fromEntries(
    Object.entries(MODEL).map(([k, make]) => [k, new Flock(make(), 24, 1.2)]),
  ) as Record<Shape, Flock>
  const flocks = [boxes, coins, rings, ...Object.values(loose)]
  const root = new T.Group()
  root.matrixAutoUpdate = false
  for (const f of flocks) root.add(f.mesh)

  const spots = track.boxes.flatMap((row) =>
    row.lanes.map((lane) => {
      const p = at(track, row.s, lane)
      return { x: p.x, y: row.y ?? p.y + 1.1, z: p.z }
    }),
  )
  const money = track.coins.map((c) => {
    const p = at(track, c.s, c.lateral)
    return { x: p.x, y: coinHeight(track, c, p.y), z: p.z, yaw: p.yaw }
  })
  const hoops = track.rings.map((r) => {
    const p = at(track, r.s, r.lateral)
    return { ...r, x: p.x, z: p.z, yaw: p.yaw }
  })
  const pads = track.pads.map((d) => {
    const p = at(track, d.s, d.lateral)
    const q = track.samples[Math.round(d.s / 2) % track.samples.length]
    return {
      ...d,
      x: p.x,
      y: p.y + 0.07,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch,
      bank: Math.atan(-q.ny / Math.hypot(q.nx, q.nz)),
    }
  })

  return {
    root,
    update(
      t: number,
      state: { cool: number }[],
      purse: { cool: number }[],
      karts: GpKart[],
      projectiles: GpProjectile[],
      decals: Decals,
    ) {
      for (const f of flocks) f.begin()
      const lanes = state.length >= spots.length ? 1 : 4
      spots.forEach((b, i) => {
        const cool = state[Math.floor(i / lanes)]?.cool ?? 0
        if (cool > 12) return
        // Pops back with a small overshoot.
        const u = 1 - cool / 12
        const size = cool > 0 ? u * (1.6 - 0.6 * u) : 1
        boxes.add(
          b.x,
          b.y + Math.sin(t * 2.1 + i) * 0.09,
          b.z,
          t * 1.3 + i * 0.7,
          0.42,
          0.42,
          size,
        )
      })
      money.forEach((c, i) => {
        if ((purse[i]?.cool ?? 0) > 0) return
        coins.add(
          c.x,
          c.y + Math.sin(t * 3 + i * 0.6) * 0.05,
          c.z,
          c.yaw + t * 2.6 + i * 0.35,
        )
      })
      hoops.forEach((h, i) =>
        rings.add(h.x, h.y, h.z, h.yaw, 0, t * 0.7 + i, h.radius),
      )
      for (const p of pads)
        decals.add(
          DECAL.pad,
          p.x,
          p.y,
          p.z,
          p.yaw,
          p.halfW,
          p.halfL,
          p.pitch,
          p.bank,
        )
      for (const p of projectiles) {
        if (!p.live || p.kind === 'horn' || p.kind === 'stomp') continue
        const f = loose[p.kind as Shape]
        if (!f) continue
        const spin = p.kind === 'bouncer' || p.kind === 'seeker' ? t * 16 : 0
        const flap = p.kind === 'jay' ? Math.sin(t * 18) * 0.3 : 0
        f.add(
          p.x,
          p.y + (p.kind === 'jay' ? 0.6 : 0.24),
          p.z,
          p.yaw + spin,
          p.kind === 'pie' ? t * 5 : 0,
          flap,
          p.kind === 'jay' ? 1.5 : 1.15,
        )
      }
      // Whatever a driver drags behind the kart.
      for (const k of karts) {
        const shape = k.trail && k.item ? TRAILS[k.item] : undefined
        if (!shape) continue
        const many = k.item!.startsWith('triple') ? Math.max(1, k.itemCount) : 1
        for (let i = 0; i < many; i++)
          loose[shape].add(
            k.x - Math.sin(k.yaw) * (1.9 + i * 0.95),
            k.y + 0.26,
            k.z + Math.cos(k.yaw) * (1.9 + i * 0.95),
            k.yaw + t * 2,
          )
      }
    },
    view(cam: T.PerspectiveCamera, fogFar: number, split: boolean) {
      const far = Math.min(fogFar, split || phone ? 95 : 150)
      boxes.view(cam, far, 3.2)
      coins.view(cam, split || phone ? 62 : 95, 2)
      rings.view(cam, fogFar, 4)
      for (const f of Object.values(loose)) f.view(cam, far, 2.2)
    },
  }
}
