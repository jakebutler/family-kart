// Steam, spray, sparks and fireflies.
import { reach } from '../../land'
import { MIST, puff, SPARKS, SPRAY, STEAM } from '../../motes'
import { MOTE, type MoteSpec } from '../../particles'
import type { Theme } from '../../theme'
import { TRAIL } from '../../trails'
import { FALLS_ALL } from './cascade'
import { along, hauled, logLine } from './bridge'
import { FALLS } from './falls'
import { DIVE } from './life'
import { BURNER, hallAt, SAWS, STACK } from './mill'
import { RIPPLES } from './pups'
import { DEPOT, LINE } from './street'
import { pools } from './trail'
import { CABIN } from './woodland'

/** Clouds of spray that drift over the river and take their time. */
const CLOUD: MoteSpec = {
  ...puff('#eef9fc', 3.4, 3.6, 0.3),
  grow: 1.5,
  fall: -0.05,
  drag: 0.25,
}
const COAL: MoteSpec = {
  ...puff('#8d929c', 0.8, 2.8, 0.6),
  grow: 1.9,
  fall: -0.9,
  drag: 0.5,
}
const DUST: MoteSpec = {
  kind: MOTE.clod,
  color: '#f2cf8e',
  size: 0.13,
  life: 0.9,
  fall: 9,
  drag: 0.9,
}
const EMBER: MoteSpec = {
  kind: MOTE.spark,
  color: '#ff9a3d',
  size: 0.12,
  life: 1.7,
  fall: -2.2,
  drag: 0.7,
}
const FIREFLY: MoteSpec = {
  kind: MOTE.star,
  color: '#eaff7a',
  size: 0.3,
  life: 2.6,
  grow: -0.2,
  fall: -0.12,
  drag: 0.3,
}
const LEAF: MoteSpec[] = ['#e8a02c', '#d9562b', '#f0c440'].map((color) => ({
  kind: MOTE.leaf,
  color,
  size: 0.11,
  life: 4.2,
  fall: 1.1,
  drag: 1.6,
}))
/** Brown water that wheels throw up. */
const SPLASH: MoteSpec = { ...SPRAY, color: '#d8c9ae', size: 0.3, life: 0.7 }
/** Everyone with a camera wants a picture. None of them will be sharp. */
const FLASH: MoteSpec = {
  kind: MOTE.star,
  color: '#ffffff',
  size: 1.5,
  life: 0.16,
  grow: -4,
  fall: 0,
  drag: 0,
}
const RIBBONS = ['#ffd24a', '#ff5a4d', '#7fe0ff']
const GLITTER: MoteSpec[] = ['#ffe27a', '#ffffff'].map((color) => ({
  kind: MOTE.star,
  color,
  size: 0.42,
  life: 1.1,
  grow: -0.3,
  fall: 0.5,
  drag: 0.8,
}))
const NEEDLES: MoteSpec = {
  kind: MOTE.leaf,
  color: '#3a8452',
  size: 0.09,
  life: 1.6,
  fall: 2.4,
  drag: 1.4,
}
const STRAW: MoteSpec = { ...DUST, color: '#f0cf7a', size: 0.16, life: 1.1 }
const RIPPLE: MoteSpec = { ...SPRAY, size: 0.3, life: 0.9, fall: 0.4 }

/** Places that smoke all day: how thick, and what comes out. */
type Vent = {
  s0: number
  s1: number
  x: number
  y: number
  z: number
  rate: number
  mote: MoteSpec
  up: number
  size: number
}

export const fx: Theme['fx'] = ({ track, caps, motes, trails, chance }) => {
  const thin = caps.phone ? 0.4 : 1
  const n = track.samples.length
  const sample = (s: number) => track.samples[((s >> 1) + n) % n]
  const line = logLine(track)
  const water = pools(track.samples)
  const any = (m: number) => (Math.random() - 0.5) * m
  const stack = hallAt(STACK.x, STACK.y + 0.4, STACK.z)
  const chimney = {
    x: CABIN.x - 7.4 * Math.cos(CABIN.yaw) + 1.2 * Math.sin(CABIN.yaw),
    z: CABIN.z - 7.4 * Math.sin(CABIN.yaw) - 1.2 * Math.cos(CABIN.yaw),
  }
  const vents: Vent[] = [
    // The old engine by the depot breathes, and its cylinders leak.
    {
      s0: -90,
      s1: 60,
      x: LINE.x,
      y: 6,
      z: LINE.engine + 3.4,
      rate: 6,
      mote: STEAM,
      up: 2.6,
      size: 1,
    },
    {
      s0: -50,
      s1: 44,
      x: LINE.x + 1.6,
      y: 1.3,
      z: LINE.engine + 4,
      rate: 3,
      mote: STEAM,
      up: 0.5,
      size: 0.7,
    },
    {
      s0: -80,
      s1: 40,
      x: DEPOT.x - 3,
      y: 9.6,
      z: DEPOT.z + 7,
      rate: 2,
      mote: COAL,
      up: 1.6,
      size: 0.8,
    },
    {
      s0: 380,
      s1: 505,
      ...chimney,
      y: 16.4,
      rate: 3.4,
      mote: STEAM,
      up: 1.7,
      size: 1,
    },
    { s0: 850, s1: 1060, ...stack, rate: 5, mote: STEAM, up: 2.6, size: 1.7 },
    {
      s0: 880,
      s1: 1080,
      x: BURNER.x,
      y: BURNER.y + 13.6,
      z: BURNER.z,
      rate: 4,
      mote: COAL,
      up: 2.2,
      size: 1.5,
    },
    {
      s0: 880,
      s1: 1080,
      x: BURNER.x,
      y: BURNER.y + 12.6,
      z: BURNER.z,
      rate: 9,
      mote: EMBER,
      up: 3,
      size: 1,
    },
    {
      s0: 355,
      s1: 420,
      x: 214,
      y: 1,
      z: -56,
      rate: 3,
      mote: COAL,
      up: 1.8,
      size: 0.7,
    },
    {
      s0: 540,
      s1: 625,
      x: 381,
      y: 18.6,
      z: 22,
      rate: 3,
      mote: COAL,
      up: 1.8,
      size: 0.7,
    },
  ]
  const between = (s: number, a: number, b: number) =>
    s >= a && s <= b ? true : a < 0 && s >= a + n * 2
  return {
    hazard(p, f) {
      if (p.kind !== 'escort') return false
      // Bigfoot runs home with the tree.
      const [tx, tz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
      if (p.cue && chance(26 * thin, f.dt))
        motes.add(
          STRAW,
          p.x + any(2),
          0.6 + p.y,
          p.z + any(2),
          any(5),
          4,
          any(5),
          1,
        )
      if (!p.active) return true
      // Ribbons of light wind along behind him, as far as his wind helps.
      const high = Math.max(0, p.y - p.ground)
      RIBBONS.forEach((color, i) => {
        const a = p.turn * 0.42 + (i / RIBBONS.length) * Math.PI * 2
        const out = Math.cos(a) * 2.1
        trails.draw(
          `runner${i}`,
          TRAIL.light,
          p.x - tz * out - tx * 2,
          p.y + 1.5 + Math.sin(a) * 0.95,
          p.z + tx * out - tz * 2,
          0.17,
          color,
          0.95,
        )
      })
      // Stars lie on the road where it pays to drive.
      if (high < 3 && chance(70 * thin, f.dt)) {
        const back = 2 + Math.random() * 3
        const out = any(2.6)
        motes.add(
          GLITTER[Math.random() < 0.7 ? 0 : 1],
          p.x - tx * back - tz * out,
          p.ground + 0.3 + Math.random() * 1.5,
          p.z - tz * back + tx * out,
          tx * 7 + any(0.8),
          0.5 + Math.random(),
          tz * 7 + any(0.8),
          1,
        )
      }
      const low = p.y - p.ground < 0.4
      if (low && chance(34 * thin, f.dt))
        motes.add(
          puff('#cbbfa8', 0.7, 0.8, 0.5),
          p.x + any(1.4),
          p.y + 0.2,
          p.z + any(1.4),
          -tx * 3 + any(2),
          1.4,
          -tz * 3 + any(2),
          1,
        )
      if (chance(30 * thin, f.dt))
        motes.add(
          NEEDLES,
          p.x - tx * (2 + Math.random() * 4) + any(1.4),
          p.y + 4 + any(1),
          p.z - tz * (2 + Math.random() * 4) + any(1.4),
          any(2),
          0.4,
          any(2),
          1,
        )
      if (p.s > 1105 && chance(16 * thin, f.dt)) {
        const q = sample(p.s + 6 + Math.random() * 26)
        const side = Math.random() < 0.5 ? -1 : 1
        const lat = side * (reach(q, side) + 2 + Math.random() * 5)
        motes.add(
          FLASH,
          q.x - q.nx * lat,
          q.y + 1.4 + Math.random() * 1.4,
          q.z - q.nz * lat,
          0,
          0,
          0,
          1,
        )
      }
      return true
    },
    ambient(karts, f) {
      const at = (a: number, b: number) =>
        karts.some((k) => between(k.wrapS, a, b))
      for (const v of vents)
        if (at(v.s0, v.s1) && chance(v.rate * thin, f.dt))
          motes.add(
            v.mote,
            v.x + any(0.4),
            v.y,
            v.z + any(0.4),
            0.7 + any(0.8),
            v.up,
            0.3 + any(0.8),
            v.size,
          )

      // ---- The log train puffs along its trestle.
      if (at(390, 520)) {
        const d = hauled(line, f.t) - 1.4
        if (d > 2 && d < line.long - 2 && chance(9 * thin, f.dt)) {
          const p = along(line, d)
          motes.add(STEAM, p.x, p.y + 5.6, p.z, any(0.6), 3, any(0.6), 1.2)
        }
      }

      // ---- The gorge
      if (at(640, 905)) {
        // Where the great falls land, spray boils up and rolls over the river.
        if (chance(26 * thin, f.dt)) {
          const p = sample(FALLS.s0 + Math.random() * (FALLS.s1 - FALLS.s0))
          const lat = -reach(p, -1) + 0.6 + Math.random() * 3.4
          motes.add(
            MIST,
            p.x - p.nx * lat,
            0.4 + Math.random() * 1.4,
            p.z - p.nz * lat,
            -p.nx * (2 + Math.random() * 3) + p.tx * any(3),
            2.4 + Math.random() * 2.2,
            -p.nz * (2 + Math.random() * 3) + p.tz * any(3),
            1.5,
          )
        }
        if (chance(7 * thin, f.dt)) {
          const p = sample(FALLS.s0 - 14 + Math.random() * 74)
          const lat = -reach(p, -1) * (0.2 + Math.random() * 0.8)
          motes.add(
            CLOUD,
            p.x - p.nx * lat,
            2 + Math.random() * 7,
            p.z - p.nz * lat,
            -p.nx * 1.6 + p.tx * 1.4,
            0.4,
            -p.nz * 1.6 + p.tz * 1.4,
            1.3,
          )
        }
        // Drops fly off where the water leaves the lip.
        if (chance(9 * thin, f.dt)) {
          const p = sample(FALLS.s0 + Math.random() * (FALLS.s1 - FALLS.s0))
          const lat = -reach(p, -1) - 1.4
          motes.add(
            MIST,
            p.x - p.nx * lat,
            FALLS.top - 3 - Math.random() * 20,
            p.z - p.nz * lat,
            -p.nx * 2.4,
            -2,
            -p.nz * 2.4,
            0.8,
          )
        }
        for (const { s0, s1, side } of FALLS_ALL.slice(1))
          if (chance(4 * thin, f.dt)) {
            const p = sample(s0 + Math.random() * (s1 - s0))
            const lat = side * (reach(p, side) - 0.4)
            motes.add(
              MIST,
              p.x - p.nx * lat,
              0.5,
              p.z - p.nz * lat,
              p.nx * side * 1.5,
              1.8,
              p.nz * side * 1.5,
              0.9,
            )
          }
        // The barrel lands.
        const u = f.t % DIVE.lap
        const lands = DIVE.slide + DIVE.drop
        if (u > lands && u < lands + 0.35 && chance(90 * thin, f.dt)) {
          const p = sample((FALLS.s0 + FALLS.s1) / 2 - 7)
          const lat = -reach(p, -1) + 0.9
          motes.add(
            SPRAY,
            p.x - p.nx * lat,
            0.3,
            p.z - p.nz * lat,
            any(7),
            6 + Math.random() * 5,
            any(7),
            2.6,
          )
        }
      }
      // Ripples where Otto paddles.
      if (at(850, 950) && chance(12 * thin, f.dt)) {
        const lap = ((f.t % RIPPLES.lap) / RIPPLES.lap) * 2
        const k = lap < 1 ? lap : 2 - lap
        const s = RIPPLES.s0 + k * k * (3 - 2 * k) * (RIPPLES.s1 - RIPPLES.s0)
        const p = sample(s)
        const lat = -reach(p, -1) + 6 + any(1.6)
        motes.add(
          RIPPLE,
          p.x - p.nx * lat,
          0.12,
          p.z - p.nz * lat,
          any(1.2),
          0.5,
          any(1.2),
        )
      }

      // ---- The mill: every blade throws dust, and now and then a spark.
      if (at(925, 1040))
        for (const w of SAWS) {
          if (chance(24 * thin, f.dt)) {
            const p = hallAt(w.x + any(1), w.y - 1, w.z + 0.4)
            const q = hallAt(w.x + 0.6, w.y - 1, w.z + 5.4)
            motes.add(
              DUST,
              p.x,
              p.y,
              p.z,
              q.x - p.x + any(2),
              4 + Math.random() * 3,
              q.z - p.z + any(2),
              1.6,
            )
          }
          if (Math.sin(f.t * 2.3 + w.x) > 0.55 && chance(40 * thin, f.dt)) {
            const p = hallAt(w.x, w.y - 1, w.z + 0.4)
            motes.add(SPARKS[2], p.x, p.y, p.z, any(9), 5, any(9), 1.8)
          }
        }

      // ---- Autumn, and what comes out after dark
      for (const k of karts) {
        const s = k.wrapS
        const woods = s > 176 && s < 400
        if (s > 184 && s < 366 && !k.airTicks && Math.hypot(k.vx, k.vz) > 5)
          for (const w of water) {
            const p = sample(w.s)
            const lat = w.lat
            const dx = k.x - p.x + p.nx * lat
            const dz = k.z - p.z + p.nz * lat
            const ds = (dx * p.tx + dz * p.tz) / w.long
            const dl = (dx * p.nx + dz * p.nz) / (w.wide + 0.5)
            if (ds * ds + dl * dl > 1 || !chance(130 * thin, f.dt)) continue
            const side = Math.random() < 0.5 ? -1 : 1
            const out = side * (2 + Math.random() * 4)
            motes.add(
              SPLASH,
              k.x + p.nx * side * 0.7,
              k.y + 0.12,
              k.z + p.nz * side * 0.7,
              p.nx * out + p.tx * 5,
              2.5 + Math.random() * 3.5,
              p.nz * out + p.tz * 5,
              1.4,
            )
          }
        const night = f.lap >= 3
        if (woods && chance(5 * thin, f.dt)) {
          const p = sample(s + 14 + Math.random() * 30)
          const lat = any(34)
          motes.add(
            LEAF[Math.floor(Math.random() * 3)],
            p.x - p.nx * lat,
            p.y + 9 + Math.random() * 5,
            p.z - p.nz * lat,
            any(3),
            -0.6,
            any(3),
          )
        }
        const wild =
          woods || (s > 400 && s < 640) || (s > 1060 && s < 1170) || s < 40
        if (night && wild && chance((woods ? 30 : 16) * thin, f.dt)) {
          const p = sample(s + 8 + Math.random() * 34)
          const side = Math.random() < 0.5 ? -1 : 1
          const lat = side * (reach(p, side) + 0.6 + Math.random() * 10)
          motes.add(
            FIREFLY,
            p.x - p.nx * lat,
            p.y + 0.8 + Math.random() * 3.4,
            p.z - p.nz * lat,
            any(1.6),
            any(0.8),
            any(1.6),
          )
        }
      }
    },
  }
}
