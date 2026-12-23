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
import { MOTE, type MoteSpec } from '../../particles'
import { SHELL } from '../../shells'
import type { Frame, FxKit, ThemeFx } from '../../theme'
import { BEAT } from './cast'
import { TAIKO } from './plaza'
import { DOORS, opened } from './storeys'

const { spiral, lip: LIP, lap: LAP, bowl } = JAPANTOWN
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
  for (let s = FOOT + 100; s < CROWN; s += 2, n++) {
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
      const e = reach(p, 1) + 0.6
      const [ox, oz] = [-p.nx, -p.nz]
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
    // Boats in the bay salute everyone who leaps.
    const flying = karts.filter((k) => k.mode === 'glide' && k.wrapS > LIP - 10)
    for (const k of flying) {
      if (!chance((3.2 * few) / Math.min(3, flying.length), f.dt)) continue
      const p = sample(Math.min(1150, k.wrapS + 52 + Math.random() * 16))
      const side = tone % 2 ? 1 : -1
      const lat = side * (13 + Math.random() * 13)
      rockets.push({
        x: p.x - p.nx * lat,
        y: k.y - 16,
        z: p.z - p.nz * lat,
        vx: 0,
        vy: 30 + rnd(8),
        vz: 0,
        fuse: 0.75 + rnd(0.2),
        size: 1.7,
        tone: tone++,
      })
    }
    // From anywhere else the whole tower is a candle.
    if (climbing.length < karts.length && chance(0.8 * few, f.dt)) {
      const a = Math.random() * 7
      const floor = Math.floor(Math.random() * 3)
      const [wide, y] = [
        [40, 16],
        [30, 47],
        [18, 63],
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
      if (p.look === 'paw' || p.look === 'naruto') {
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
            const at = spot(p.s - p.halfLength + Math.random() * 12, p.lateral)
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
      if (p.look === 'gust') {
        const on = p.active ? p.power : p.cue ? 0.4 : 0
        if (!on) return true
        const [bx, bz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
        for (let i = 0; i < 3; i++)
          if (chance(26 * on * few, f.dt)) {
            const at = spot(p.s + rnd(p.halfLength * 2), rnd(26))
            const y = 8 + Math.random() * 28
            motes.add(WIND, at.x, y, at.z, bx * 26, rnd(1), bz * 26, 3)
            if (i === 0)
              motes.add(MIST, at.x, y, at.z, bx * 15, 0, bz * 15, 1.4)
          }
        return true
      }
      return true
    },

    ambient(karts, f) {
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
      if (here(FOOT - 24, 584))
        for (const s of [534, 550, 566]) {
          const d = spot(s, -reach(sample(s), -1) - 1.4)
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
      // Paper doors slide away before the first kart gets there.
      DOORS.forEach((s, i) => {
        const near = here(s - 21, s + 7)
        const want = near ? 1 : 0
        const pace = near ? 5 : 1.7
        opened[i] += Math.max(
          -pace * f.dt,
          Math.min(pace * f.dt, want - opened[i]),
        )
      })
      const now = Math.floor(f.t / BEAT)
      if (now !== lastBeat) {
        lastBeat = now
        for (const k of karts) {
          const storey = k.wrapS > FOOT - 20 && k.wrapS < 578
          if (k.wrapS > 80 && k.wrapS < LAP - 40 && !storey) continue
          for (const side of [-1, 1]) {
            const s = k.wrapS + 8 + Math.random() * 22
            const at = spot(s, side * (reach(sample(s), side) - 1.4))
            motes.burst(DUST, 2, at.x, at.y + 0.1, at.z, 0.8, 2.6)
          }
        }
      }

      for (const k of karts) {
        const s = k.wrapS
        // Petals from the cherry trees.
        if (
          (s < 96 ||
            (s > 340 && s < 452) ||
            (s > 1096 && s < 1200) ||
            s > 1300) &&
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
        // Fog: thick in the morning, a rag here and there in the evening.
        const fog = f.lap === 1 ? 1 : f.lap === 2 ? 0.35 : 0.5
        if (s > LIP && s < 1112 && chance(9 * fog * few, f.dt)) {
          const at = spot(s + 24 + Math.random() * 30, rnd(40))
          motes.add(
            MIST,
            at.x,
            2 + Math.random() * 9,
            at.z,
            rnd(2),
            0.3,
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
        // Splashes round the floats of a kart that skims the bay.
        if (k.mode === 'glide' && k.y < 1.4 && k.y > -0.5 && chance(20, f.dt))
          motes.burst(SPRAY, 1, k.x, 0.1, k.z, 2, 2.4, k.vx * 0.4, k.vz * 0.4)
      }

      // Steam from the kettles and tea bowls.
      if (here(780, 862) && chance(7 * few, f.dt)) {
        const s = 806 + Math.floor(Math.random() * 6) * 8
        const at = spot(s + rnd(1), -reach(sample(s), -1) - 1.2)
        motes.add(WISP, at.x, at.y + 2.6, at.z, rnd(0.5), 1.6, rnd(0.5))
      }
      // Coins glitter in the shrine of the cats.
      if (here(716, 800) && chance(10 * few, f.dt)) {
        const s = 728 + Math.random() * 62
        const at = spot(s, -reach(sample(s), -1) + 0.2)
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

      // Steam from the bowl and the stalls.
      if (here(1200, 1262) && chance(9 * few, f.dt)) {
        const at = spot((bowl[0] + bowl[1]) / 2 + rnd(6), rnd(6))
        motes.add(WISP, at.x, at.y + 3.2, at.z, rnd(0.6), 1.8, rnd(0.6), 1.3)
      }
      if (here(1190, LAP) && chance(8 * few, f.dt)) {
        const s = [1229, 1235, 1262, 1268, 1274, 1306, 1318, 1330][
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
