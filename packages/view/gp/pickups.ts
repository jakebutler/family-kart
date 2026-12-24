import * as T from 'three'
import { boxHeight, coinHeight } from '../../gp/items'
import { locate, place } from '../../gp/rides/mag'
import { at, blankFrame, eulerOf, type GpFrame } from '../../gp/track'
import type { GpItemId, GpKart, GpProjectile, GpTrack } from '../../gp/types'
import { type Decals, DECAL } from './decals'
import { Flock } from './flock'
import { lean, type Leaning } from './lean'
import { magAt } from './mag'
import { look } from './light'
import { Bag, canvasTex, geometryOf, KIND } from './mesh'
import { polished, prizeBox } from './polish'
import { bauble, presents } from './presents'
import { nearestSample } from './sight'

function bagOf(draw: (b: Bag) => void, kind: number = KIND.gloss) {
  const b = new Bag()
  b.kind = kind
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
    const n = look.fine ? 28 : 9
    b.tube('#ffbe2e', 0, 0, -0.05, 0.38, 0, 0, 0.05, 0.38, n)
    b.tube('#ffbe2e', 0, 0, 0.05, 0.38, 0, 0, -0.05, 0.38, n)
    // A raised rim, and two peaks stamped through both faces.
    for (const z of [-1, 1]) {
      b.tube('#ffd45a', 0, 0, z * 0.075, 0.37, 0, 0, z * 0.06, 0.43, n)
      b.tube('#ffd45a', 0, 0, z * 0.06, 0.43, 0, 0, 0, 0.44, n)
      b.tube('#e09a1c', 0, 0, z * 0.075, 0.37, 0, 0, z * 0.05, 0.34, n)
    }
    b.box('#fff0a0', -0.09, -0.03, 0, 0.21, 0.21, 0.15, { z: 0.78 })
    b.box('#fff0a0', 0.13, -0.08, 0, 0.15, 0.15, 0.15, { z: 0.78 })
  }, KIND.chrome)

export function ring() {
  const g = look.fine
    ? new T.TorusGeometry(1, 0.085, 14, 64)
    : new T.TorusGeometry(1, 0.085, 5, 20)
  const p = g.getAttribute('position')
  const col = new Float32Array(p.count * 3)
  const gold = new T.Color('#ffc527').multiplyScalar(look.fine ? 1 : 1.5)
  const pale = new T.Color('#fff6cf').multiplyScalar(look.fine ? 1 : 1.5)
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1
    ;(Math.floor(a * 5 + 0.01) % 2 ? gold : pale).toArray(col, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.deleteAttribute('uv')
  return g
}

const STAR_POINTS = 5

const MODEL: Record<GpItemId, () => Bag> = {
  // A little rocket with an eye on the kart ahead. Its nose points forward.
  seeker: () =>
    bagOf((b) => {
      b.tube('#ef3b3b', 0, 0.14, 0.5, 0.3, 0, 0.14, -0.25, 0.3, 8)
      b.tube('#ff6a52', 0, 0.14, -0.25, 0.3, 0, 0.14, -0.82, 0.03, 8)
      b.tube('#fff6e0', 0, 0.14, 0.08, 0.32, 0, 0.14, -0.08, 0.32, 8)
      b.lump('#ffffff', 0, 0.36, -0.3, 0.16, 0.14, 0.16, 3)
      b.lump('#13294f', 0, 0.44, -0.38, 0.08, 0.08, 0.08, 2)
      for (const s of [-1, 1])
        b.box('#8e1414', s * 0.36, 0.14, 0.42, 0.3, 0.06, 0.3)
      b.box('#8e1414', 0, 0.46, 0.42, 0.06, 0.32, 0.3)
      b.glow = 1
      b.tube('#ffb02e', 0, 0.14, 0.5, 0.2, 0, 0.14, 0.92, 0.02, 6)
      b.glow = 0
    }),
  mushroom: () =>
    bagOf((b) => {
      b.tube('#fff3dc', 0, -0.3, 0, 0.24, 0, 0.1, 0, 0.2, 8)
      b.lump('#ef3b3b', 0, 0.2, 0, 0.52, 0.36, 0.52, 5, 0, '#ff6a52')
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        b.lump(
          '#ffffff',
          Math.cos(a) * 0.4,
          0.3,
          Math.sin(a) * 0.4,
          0.13,
          0.1,
          0.13,
          2,
        )
      }
      b.lump('#ffffff', 0, 0.54, 0, 0.16, 0.07, 0.16, 2)
    }),
  bubble: () =>
    bagOf((b) => {
      b.glow = 0.4
      b.lump('#7ad7ff', 0, 0.1, 0, 0.48, 0.48, 0.48, 6, 0, '#d8f6ff')
      b.lump('#ffffff', -0.2, 0.36, -0.3, 0.12, 0.12, 0.1, 2)
      b.glow = 0
    }),
  horn: () =>
    bagOf((b) => {
      b.tube('#ffcf33', 0, 0.12, 0.3, 0.12, 0, 0.12, -0.2, 0.2, 8)
      b.tube('#ffe27a', 0, 0.12, -0.2, 0.2, 0, 0.12, -0.62, 0.48, 10)
      b.lump('#d3202f', 0, 0.12, 0.46, 0.24, 0.24, 0.26, 3)
    }),
  star: () =>
    bagOf((b) => {
      b.glow = 0.7
      for (let i = 0; i < STAR_POINTS; i++) {
        const a = (i / STAR_POINTS) * Math.PI * 2 + Math.PI / 2
        b.tube(
          '#ffdc35',
          0,
          0.14,
          0,
          0.3,
          Math.cos(a) * 0.66,
          0.14 + Math.sin(a) * 0.66,
          0,
          0.03,
          4,
        )
      }
      b.glow = 0
      for (const s of [-1, 1])
        b.box('#4a3208', s * 0.1, 0.2, -0.29, 0.07, 0.16, 0.06)
    }),
  salmon: () =>
    bagOf((b) => {
      b.tube('#ff8a4a', 0, 0.12, 0.1, 0.27, 0, 0.12, -0.6, 0.08, 7)
      b.tube('#ff8a4a', 0, 0.12, 0.1, 0.27, 0, 0.12, 0.6, 0.07, 7)
      b.box('#e86a30', 0, 0.12, 0.76, 0.06, 0.52, 0.28)
      b.box('#e86a30', 0, 0.42, 0.05, 0.05, 0.22, 0.34)
      for (const s of [-1, 1])
        b.lump('#13294f', s * 0.16, 0.2, -0.36, 0.06, 0.06, 0.06, 2)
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
  // A rubber ball with a white band, that nobody can miss.
  bouncer: () =>
    bagOf((b) => {
      b.glow = 0.25
      b.lump('#ff4fb8', 0, 0.16, 0, 0.44, 0.44, 0.44, 8, 0, '#ff9adf')
      b.tube('#ffffff', 0, 0.07, 0, 0.455, 0, 0.25, 0, 0.455, 16)
      b.glow = 0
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
}

/** Where something hangs over a mag road, or undefined on any other. */
function leanAt(track: GpTrack, s: number, lat: number, up: number) {
  return magAt(track, s) && poseOf(place(track, s, lat, up, blankFrame()))
}
const poseOf = (f: GpFrame): Leaning => ({
  x: f.x,
  y: f.y,
  z: f.z,
  ...eulerOf(f, { yaw: 0, pitch: 0, roll: 0 }),
})

/** How the road lies under something that was thrown. */
function leanOf(track: GpTrack, p: GpProjectile): Leaning | null {
  if (!track.rides) return null
  const { s } = track.samples[nearestSample(track, p.x, p.y, p.z)]
  if (!magAt(track, s)) return null
  const { lat, s: at } = locate(track, p, s)
  const { x, y, z } = p
  return { ...poseOf(place(track, at, lat, 0, blankFrame())), x, y, z }
}

export function buildPickups(
  track: GpTrack,
  phone: boolean,
  holiday = false,
  /** Where item boxes float, if not in rows across the road. */
  places?: { x: number; y: number; z: number }[],
) {
  const prize = look.fine && !holiday ? prizeBox() : null
  const boxes = holiday
    ? presents()
    : prize
      ? [new Flock(prize.shape, 32, 1.2, prize.paint)]
      : [
          new Flock(
            new T.BoxGeometry(1.25, 1.25, 1.25),
            32,
            1.2,
            new T.MeshLambertMaterial({
              map: boxTexture(),
              emissive: '#34343c',
            }),
          ),
        ]
  // Presents stay the right way up, so that their bows show.
  const tip = holiday ? 0.14 : 0.42
  const coins = new Flock(
    holiday ? bauble() : geometryOf([coin()]),
    track.coins.length,
    0.6,
  )
  // Rings shine by themselves, or nobody finds them on a night lap.
  const gold = polished(
    new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: !look.fine,
      emissive: '#7a5312',
    }),
    { metal: 1, rough: 0.2 },
  )
  const rings = new Flock(ring(), track.rings.length, 4, gold)
  const loose = Object.fromEntries(
    Object.entries(MODEL).map(([k, make]) => [k, new Flock(make(), 24, 1.2)]),
  ) as Record<GpItemId, Flock>
  const flocks = [...boxes, coins, rings, ...Object.values(loose)]
  const root = new T.Group()
  root.matrixAutoUpdate = false
  for (const f of flocks) root.add(f.mesh)

  const spots: ({ x: number; y: number; z: number } | Leaning)[] =
    places ??
    track.boxes.flatMap((row) =>
      row.lanes.map((lane) => {
        const tilt = leanAt(track, row.s, lane, row.y ?? 1.1)
        if (tilt) return tilt
        const p = at(track, row.s, lane)
        return { x: p.x, y: boxHeight(track, row, lane, p.y), z: p.z }
      }),
    )
  const money = track.coins.map((c) => {
    const tilt = leanAt(track, c.s, c.lateral, c.y ?? 0.85)
    if (tilt) return tilt
    const p = at(track, c.s, c.lateral)
    return { x: p.x, y: coinHeight(track, c, p.y), z: p.z, yaw: p.yaw }
  })
  const hoops = track.rings.map((r) => {
    const tilt = leanAt(track, r.s, r.lateral, r.y)
    if (tilt) return { ...r, ...tilt }
    const p = at(track, r.s, r.lateral)
    return { ...r, x: p.x, z: p.z, yaw: p.yaw }
  })
  const pads = track.pads.map((d) => {
    const p = at(track, d.s, d.lateral)
    const q = track.samples[Math.round(d.s / 2) % track.samples.length]
    const tilt = leanAt(track, d.s, d.lateral, 0.07)
    if (tilt) return { ...d, ...tilt, pitch: 0, bank: 0, lies: tilt }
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
        lean('roll' in b ? b : null)
        boxes[i % boxes.length].add(
          b.x,
          b.y + Math.sin(t * 2.1 + i) * 0.09,
          b.z,
          t * 1.3 + i * 0.7,
          tip,
          tip,
          size,
        )
      })
      money.forEach((c, i) => {
        if ((purse[i]?.cool ?? 0) > 0) return
        lean('roll' in c ? c : null)
        coins.add(
          c.x,
          c.y + Math.sin(t * 3 + i * 0.6) * 0.05,
          c.z,
          c.yaw + t * 2.6 + i * 0.35,
        )
      })
      // The next ring for anyone in the air or the river swells and beats.
      hoops.forEach((h, i) => {
        let near = 0
        for (const k of karts) {
          if (k.mode !== 'glide' && k.mode !== 'swim') continue
          const ds = h.s - k.wrapS
          if (ds > -2 && ds < 60) near = Math.max(near, 1 - Math.abs(ds) / 60)
        }
        lean('roll' in h ? h : null)
        const beat = 1 + near * (0.1 + 0.07 * Math.sin(t * 9))
        rings.add(
          h.x,
          h.y,
          h.z,
          h.yaw,
          0,
          t * (0.7 + near) + i,
          h.radius * beat,
        )
      })
      for (const p of pads) {
        lean('lies' in p ? p.lies : null)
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
      }
      for (const p of projectiles) {
        if (!p.live) continue
        const tilt = leanOf(track, p)
        lean(tilt)
        const flap = p.kind === 'jay' ? Math.sin(t * 18) * 0.3 : 0
        loose[p.kind].add(
          p.x,
          p.y + (p.kind === 'jay' ? 0.6 : 0.24),
          p.z,
          (tilt ?? p).yaw + (p.kind === 'peel' ? t : 0),
          0,
          p.kind === 'seeker' ? Math.sin(t * 9) * 0.25 : flap,
          p.kind === 'jay' ? 1.5 : 1.3,
        )
      }
      // What a driver holds floats over their head, for everyone to see. Held
      // out as a shield, it drops down behind the bumper instead.
      for (const k of karts) {
        if (!k.item || k.rouletteTicks > 0 || k.trail) continue
        if (k.mode === 'rescue' || k.mode === 'spin') continue
        lean(k.flat ? k : null)
        loose[k.item].add(
          k.x - Math.sin(k.yaw) * 0.2,
          k.y + 3 + Math.sin(t * 3 + k.seat) * 0.05,
          k.z + Math.cos(k.yaw) * 0.2,
          k.item === 'star' ? k.yaw : k.yaw + Math.sin(t * 1.6) * 0.5,
          0,
          0,
          0.52,
        )
      }
      lean(null)
    },
    view(cam: T.PerspectiveCamera, fogFar: number) {
      const far = Math.min(fogFar, phone ? 95 : 150)
      for (const f of boxes) f.view(cam, far, 3.2)
      coins.view(cam, phone ? 62 : 95, 2)
      rings.view(cam, fogFar, 4)
      for (const f of Object.values(loose)) f.view(cam, far, 2.2)
    },
  }
}
