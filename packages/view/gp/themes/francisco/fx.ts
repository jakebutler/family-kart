import type { Object3D } from 'three'
import { JAPANTOWN } from '../../../../gp/courses/francisco'
import type { GpHazardPose, GpKart, GpTrack } from '../../../../gp/types'
import { DECAL } from '../../decals'
import { reach } from '../../land'
import {
  BUBBLE,
  FEATHER,
  MIST,
  puff,
  SPARKS,
  SPRAY,
  STEAM,
  STREAMER,
  WIND,
} from '../../motes'
import { buildBank, MOTE, type MoteSpec } from '../../particles'
import { SHELL } from '../../shells'
import type { Stage } from '../../stage'
import type { Frame, FxKit, ThemeFx } from '../../theme'
import { BEACON, SEEN } from './bay'
import { BEAT } from './cast'
import { banks, sea, tufts } from './fog'
import { beacon, gleam } from './gleam'
import { LIDS } from './inlay'
import { GUST } from './karl'
import { TAIKO } from './plaza'
import { LAMPS } from './tramway'

const { spiral, lip: LIP, lap: LAP, cables: DOWN } = JAPANTOWN
const [FOOT, CROWN] = spiral

const PETAL: MoteSpec = {
  ...STREAMER[0],
  color: '#ffa9c8',
  size: 0.13,
  life: 4,
  fall: 0.7,
}
const LOW: MoteSpec = { ...MIST, alpha: 0.16, life: 3 }
/** Steam thin enough to see the soup through it. */
const WISP: MoteSpec = { ...STEAM, alpha: 0.28, size: 0.6, grow: 0.9 }
/** It rises from a cover in the street, and the wind takes it. */
const VENT: MoteSpec = {
  ...STEAM,
  alpha: 0.34,
  size: 0.5,
  grow: 1.1,
  life: 2.4,
}
const FLOUR = puff('#fff8ee', 0.6, 0.7, 0.7)
const DUST = puff('#e8dcc8', 0.42, 0.6, 0.55)
const TRAIL: MoteSpec = { ...SPARKS[2], size: 0.24, life: 0.5, fall: 3 }
/** Sparks of one shell: they fly out fast, hang and fall. */
const SHOW = [
  '#ff4a3a',
  '#ffcf4a',
  '#5fd8ff',
  '#ff7ad0',
  '#8dff7a',
  '#fff3c0',
].map((color): MoteSpec => ({
  kind: MOTE.spark,
  color,
  size: 0.6,
  life: 1.35,
  fall: 5,
  drag: 1.5,
}))
const TWINKLE: MoteSpec = {
  kind: MOTE.star,
  color: '#fff3c0',
  size: 0.7,
  life: 0.7,
  grow: -0.6,
  fall: 1.5,
}

type Rocket = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  fuse: number
  size: number
  tone: number
}

const middle = (track: GpTrack) => {
  let [x, z, n] = [0, 0, 0]
  for (let s = FOOT + 60; s < FOOT + 284; s += 2, n++) {
    const p = track.samples[s / 2]
    x += p.x
    z += p.z
  }
  return { x: x / n, z: z / n }
}

export function fx({
  track,
  caps,
  motes,
  decals,
  shells,
  chance,
}: FxKit): ThemeFx {
  const sample = (s: number) =>
    track.samples[
      Math.round((((s % LAP) + LAP) % LAP) / 2) % track.samples.length
    ]
  const spot = (s: number, lat: number) => {
    const p = sample(s)
    return { x: p.x - p.nx * lat, y: p.y - p.ny * lat, z: p.z - p.nz * lat, p }
  }
  const rnd = (w: number) => (Math.random() - 0.5) * w
  const few = caps.phone ? 0.45 : 1
  const rockets: Rocket[] = []
  const tower = middle(track)
  const drums = TAIKO.map(([s, lat]) => spot(s, lat))
  // Rags of cloud on the sea of fog, for whoever has the power to draw them.
  const fogs: Object3D[] = []
  if (!caps.phone) {
    const stage = { track, sample } as unknown as Stage
    const rich = caps.particles > 500 ? 1 : 0.45
    const many = (n: number) => Math.round(n * rich)
    fogs.push(
      buildBank(
        [
          ...tufts(sea(stage, 0, 2), many(90), 9),
          ...tufts(sea(stage, 1, 2), many(90), 9),
          ...tufts(banks(stage, -1, 2), many(34), 4.4),
          ...tufts(banks(stage, 1, 2), many(34), 4.4),
        ],
        '#ffffff',
        0.8,
      ),
    )
  }
  const arms = [beacon(), beacon()]
  const sheen = gleam(track)
  fogs.push(...arms.map((a) => a.mesh), sheen)
  let lastBeat = -1
  let tone = 0

  const burst = (r: Rocket) => {
    const spec = SHOW[r.tone % SHOW.length]
    const other = SHOW[(r.tone + 1) % SHOW.length]
    const n = Math.round(30 * few)
    // Even spacing over a ball, so that every shell opens as a flower.
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n
      const w = Math.sqrt(1 - y * y)
      const a = i * 2.39996
      const v = (13 + rnd(2.4)) * r.size ** 0.7
      motes.add(
        i % 3 ? spec : other,
        r.x,
        r.y,
        r.z,
        Math.cos(a) * w * v,
        y * v + 1.5,
        Math.sin(a) * w * v,
        r.size,
      )
    }
    motes.add(TWINKLE, r.x, r.y, r.z, 0, 0, 0, r.size * 2)
  }

  function launch(f: Frame, karts: readonly GpKart[]) {
    const climbing = karts.filter((k) => k.wrapS > FOOT - 30 && k.wrapS < CROWN)
    for (const k of climbing) {
      // From the floor that the kart is on, a little way round the tower.
      if (!chance((2.8 * few) / Math.min(3, climbing.length), f.dt)) continue
      const s = Math.min(LIP - 6, k.wrapS + 18 + Math.random() * 26)
      const p = sample(s)
      const e = reach(p, -1) + 0.6
      const [ox, oz] = [p.nx, p.nz]
      rockets.push({
        x: p.x + ox * e,
        y: p.y + 0.6,
        z: p.z + oz * e,
        vx: ox * 17 + rnd(3),
        vy: 15 + rnd(4),
        vz: oz * 17 + rnd(3),
        fuse: 0.85 + rnd(0.3),
        size: 1.5,
        tone: tone++,
      })
    }
    // Boats in the bay salute everyone on the cables.
    const flying = karts.filter((k) => k.wrapS > LIP - 10 && k.wrapS < DOWN)
    for (const k of flying) {
      if (!chance((3.4 * few) / Math.min(3, flying.length), f.dt)) continue
      const p = sample(Math.min(DOWN + 60, k.wrapS + 60 + Math.random() * 40))
      const side = tone % 2 ? 1 : -1
      const lat = side * (22 + Math.random() * 40)
      rockets.push({
        x: p.x - p.nx * lat,
        y: k.y - 14,
        z: p.z - p.nz * lat,
        vx: 0,
        vy: 34 + rnd(10),
        vz: 0,
        fuse: 0.8 + rnd(0.3),
        size: 2.4,
        tone: tone++,
      })
    }
    // From anywhere else the whole tower is a candle.
    if (climbing.length < karts.length && chance(0.8 * few, f.dt)) {
      const a = Math.random() * 7
      const floor = Math.floor(Math.random() * 3)
      const [wide, y] = [
        [44, 24],
        [40, 48],
        [26, 72],
      ][floor]
      rockets.push({
        x: tower.x + Math.cos(a) * wide,
        y,
        z: tower.z + Math.sin(a) * wide,
        vx: Math.cos(a) * 14,
        vy: 30 + rnd(8),
        vz: Math.sin(a) * 14,
        fuse: 1.15 + rnd(0.3),
        size: 2.6,
        tone: tone++,
      })
    }
  }

  return {
    hazard(p: GpHazardPose, f: Frame) {
      const road = sample(p.s)
      if (p.look === 'paw' || p.look === 'catpaw' || p.look === 'naruto') {
        const high = p.y - p.ground
        if (p.cue || (p.active && high > 0.6)) {
          const u = p.cue ? p.warn * 0.4 : Math.min(1, 1 - high / 9)
          const s = p.look === 'paw' ? 2.7 : 2
          decals.add(
            DECAL.target,
            p.x,
            p.ground + 0.07,
            p.z,
            road.yaw,
            s,
            s,
            road.pitch,
            0,
            0.95,
            Math.max(0, u),
          )
        } else if (
          p.active &&
          p.u < 0.3 &&
          p.look === 'paw' &&
          chance(40, f.dt)
        )
          motes.burst(DUST, 2, p.x, p.ground + 0.2, p.z, 6, 1.4)
        return true
      }
      if (p.look === 'mochi') {
        // Flour flies where it lands.
        if (p.active && p.y - p.ground < 0.35 && chance(50, f.dt))
          motes.burst(FLOUR, 2, p.x, p.ground + 0.2, p.z, 5, 1.6)
        return true
      }
      if (p.look === 'pigeons' || p.look === 'gulls') {
        if (p.active && chance(7, f.dt))
          motes.add(
            {
              ...FEATHER,
              color: p.look === 'gulls' ? '#ffffff' : '#a9b2c6',
            },
            p.x,
            p.y,
            p.z,
            rnd(3),
            0.6,
            rnd(3),
          )
        return true
      }
      if (p.look === 'koi') {
        if (p.active && chance(9, f.dt))
          motes.add(
            BUBBLE,
            p.x + rnd(1),
            p.y + 0.6,
            p.z + rnd(1),
            0,
            0.8,
            0,
            1.5,
          )
        return true
      }
      if (p.look === 'dragon') {
        if (!p.active) return true
        // Paper streamers rain from its whole length on the karts behind.
        for (let i = 0; i < 2; i++)
          if (chance(16 * few, f.dt)) {
            const at = { x: p.x + rnd(9), z: p.z + rnd(9) }
            const spec = f.lap >= 3 ? TRAIL : STREAMER[(i + tone++) % 5]
            motes.add(
              spec,
              at.x + rnd(2),
              p.y + rnd(1.4),
              at.z + rnd(2),
              rnd(5),
              2 + rnd(2),
              rnd(5),
              1.25,
            )
          }
        return true
      }
      if (p.look === 'fuse') {
        // It spits, and leaves a red glow on the cable.
        if (p.active && chance(60 * few, f.dt))
          motes.add(TRAIL, p.x, p.y + 0.6, p.z, rnd(7), 3 + rnd(4), rnd(7), 1.6)
        return true
      }
      if (p.look === 'car' || p.look === 'bus') {
        // Headlamps feel their way through the fog.
        if (!p.active) return true
        const a = p.vAlong < 0 ? road.yaw + Math.PI : road.yaw
        const [dx, dz] = [Math.sin(a), -Math.cos(a)]
        const front = p.look === 'bus' ? 3.8 : 2.9
        for (const e of [-0.8, 0.8])
          shells.add(
            SHELL.beam,
            p.x + dx * front - dz * e,
            p.y + 1,
            p.z + dz * front + dx * e,
            a,
            1.5,
            15,
            0.9,
            f.lap >= 3 ? '#fff0c0' : '#fff6dc',
            f.lap === 1 ? 0.34 : 0.5,
            -Math.PI / 2 - 0.05,
          )
        return true
      }
      if (p.look === 'gust') {
        const on = p.active ? p.power : p.cue ? 0.4 : 0
        GUST.power = Math.max(GUST.power, Math.min(1, on))
        if (!on) return true
        // The foghorn blows wet rags of fog right across the bridge.
        const [bx, bz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
        for (let i = 0; i < 3; i++)
          if (chance(26 * on * few, f.dt)) {
            const at = spot(p.s + rnd(p.halfLength * 2), rnd(24))
            const y = at.p.y + 0.6 + Math.random() * 5
            motes.add(WIND, at.x, y, at.z, bx * 24, rnd(1), bz * 24, 2.4)
            if (i === 0)
              motes.add(MIST, at.x, y, at.z, bx * 14, 0, bz * 14, 1.6)
          }
        return true
      }
      return true
    },

    ambient(karts, f) {
      const air = motes.mesh.parent
      if (air) for (const o of fogs.splice(0)) air.add(o)
      SEEN.length = 0
      for (const k of karts) SEEN.push(k.wrapS)
      // The lighthouse sweeps the bay with two arms of light.
      const seen = karts.some((k) => k.wrapS > LIP - 60 && k.wrapS < 1300)
      const force = seen ? [0.1, 0.3, 0.5][Math.min(3, f.lap) - 1] : 0
      arms.forEach((arm, i) =>
        arm.turn(
          BEACON.x,
          BEACON.y,
          BEACON.z,
          -f.t * 0.55 + i * Math.PI,
          force,
        ),
      )
      sheen.visible = f.lap >= 3 && seen
      const here = (a: number, b: number) =>
        karts.some((k) => k.wrapS >= a && k.wrapS <= b)

      // The great drums: rings of sound, and grit that jumps on the road.
      const u = (f.t / BEAT / 2) % 1
      if (here(0, 96) || here(LAP - 30, LAP))
        for (const d of drums)
          shells.add(
            SHELL.ring,
            d.x,
            d.p.y + 1.7,
            d.z,
            0,
            3 + u * 14,
            0.9,
            3 + u * 14,
            '#ffd98a',
            (1 - u) ** 2 * 0.5,
          )
      // On the drum floor the boards themselves shake.
      if (here(FOOT - 24, 544))
        for (const s of [494, 508, 522]) {
          const d = spot(s, reach(sample(s), 1) + 1.4)
          shells.add(
            SHELL.ring,
            d.x,
            d.p.y + 2.4,
            d.z,
            0,
            2 + u * 12,
            0.8,
            2 + u * 12,
            '#ffb35a',
            (1 - u) ** 2 * 0.42,
          )
        }
      const now = Math.floor(f.t / BEAT)
      if (now !== lastBeat) {
        lastBeat = now
        for (const k of karts) {
          const storey = k.wrapS > FOOT - 20 && k.wrapS < 540
          if (k.wrapS > 80 && k.wrapS < LAP - 40 && !storey) continue
          for (const side of [-1, 1]) {
            const s = k.wrapS + 8 + Math.random() * 22
            const at = spot(s, side * (reach(sample(s), side) - 1.4))
            motes.burst(DUST, 2, at.x, at.y + 0.1, at.z, 0.8, 2.6)
          }
        }
      }

      // Headlamps on the second deck feel their way through the fog as well.
      if (here(1090, 1262))
        for (const l of LAMPS) {
          if (!l.on) continue
          const [dx, dz] = [Math.sin(l.yaw), -Math.cos(l.yaw)]
          for (const e of [-0.8, 0.8])
            shells.add(
              SHELL.beam,
              l.x + dx * 2.9 - dz * e,
              l.y + 1,
              l.z + dz * 2.9 + dx * e,
              l.yaw,
              1.5,
              13,
              0.9,
              '#fff0c8',
              f.lap === 1 ? 0.26 : 0.42,
              -Math.PI / 2 - 0.05,
            )
        }

      for (const k of karts) {
        const s = k.wrapS
        // Petals from the cherry trees.
        if (
          (s < 100 || (s > 404 && s < 480) || s > 1290) &&
          chance(9 * few, f.dt)
        ) {
          const at = spot(s + 8 + Math.random() * 22, rnd(26))
          motes.add(
            PETAL,
            at.x,
            Math.max(0, k.y) + 3 + Math.random() * 5,
            at.z,
            rnd(2) + 1,
            -0.6,
            rnd(2),
          )
        }
        // Fog: rags of it blow over the bridge, more with every lap.
        const fog = f.lap === 1 ? 0.6 : 1
        if (s > DOWN - 30 && s < 1280 && chance(12 * fog * few, f.dt)) {
          const at = spot(s + 22 + Math.random() * 34, rnd(34))
          motes.add(
            MIST,
            at.x,
            at.y + 0.5 + Math.random() * 5,
            at.z,
            rnd(3) + 2,
            0.2,
            rnd(2),
            2.4,
          )
        }
        if (f.lap === 1 && s < 330 && chance(1.1 * few, f.dt)) {
          const side = Math.random() < 0.5 ? -1 : 1
          const at = spot(
            s + 26 + Math.random() * 26,
            side * (9 + Math.random() * 4),
          )
          motes.add(MIST, at.x, at.y + 0.7, at.z, side * -0.8, 0.1, rnd(1), 1.3)
        }
      }

      // Steam from under the streets.
      if (here(150, 410))
        for (const k of karts) {
          if (!chance(9 * few, f.dt)) continue
          const near = LIDS.filter(([s]) => s > k.wrapS - 6 && s < k.wrapS + 80)
          if (!near.length) continue
          const [s, lat] = near[Math.floor(Math.random() * near.length)]
          const at = spot(s + rnd(0.8), lat + rnd(0.8))
          motes.add(VENT, at.x, at.y + 0.3, at.z, rnd(0.6) + 0.5, 2, rnd(0.6))
        }
      // Steam from the kettles and tea bowls.
      if (here(716, 780) && chance(7 * few, f.dt)) {
        const s = 730 + Math.floor(Math.random() * 6) * 8
        const at = spot(s + rnd(1), reach(sample(s), 1) + 1.2)
        motes.add(WISP, at.x, at.y + 2.6, at.z, rnd(0.5), 1.6, rnd(0.5))
      }
      // Coins glitter in the shrine of the cats.
      if (here(656, 722) && chance(10 * few, f.dt)) {
        const s = 666 + Math.random() * 50
        const at = spot(s, reach(sample(s), 1) - 0.2)
        motes.add(
          TWINKLE,
          at.x,
          at.y + 1 + Math.random() * 3.6,
          at.z,
          0,
          0,
          0,
          0.7,
        )
      }

      // Steam from the stalls.
      if (here(1262, LAP) && chance(8 * few, f.dt)) {
        const s = [1282, 1288, 1294, 1306, 1320, 1332, 1344, 1372][
          Math.floor(Math.random() * 8)
        ]
        const side = Math.random() < 0.5 ? -1 : 1
        const at = spot(s + rnd(2), side * (reach(sample(s), side) + 3))
        motes.add(STEAM, at.x, at.y + 2.4, at.z, rnd(0.5), 1.5, rnd(0.5))
      }

      if (f.lap >= 3 && f.on) launch(f, karts)
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.fuse -= f.dt
        r.vy -= 14 * f.dt
        r.x += r.vx * f.dt
        r.y += r.vy * f.dt
        r.z += r.vz * f.dt
        if (r.fuse <= 0 || rockets.length > 14) {
          burst(r)
          rockets.splice(i, 1)
        } else if (chance(46 * few, f.dt))
          motes.add(TRAIL, r.x, r.y, r.z, rnd(1.5), -1, rnd(1.5), r.size)
      }
    },
  }
}
