// Smoke, water, soot and sparks: what happens round the karts of Rosemary Row.
import type { GpHazardPose, GpKart } from '../../../../gp/types'
import { sampleAt } from '../../course'
import { portal, times } from '../../effects'
import {
  BUBBLE,
  EMBER,
  FIRE,
  FROTH,
  GLINT,
  PAPER,
  puff,
  SPRAY,
  STAR,
  STEAM,
  STREAMER,
} from '../../motes'
import { MOTE, type MoteSpec } from '../../particles'
import { SHELL } from '../../shells'
import type { FxKit, Frame, ThemeFx } from '../../theme'
import { GRATES } from './drain'
import { R, ROOM } from './layout'
import { RING } from './row'

const { sin, cos, random } = Math

const SOOT = {
  ...puff('#1d1917', 0.9, 1.5, 0.7),
  grow: 1.9,
  fall: 0.6,
  drag: 1.6,
}
const DUSTY: MoteSpec = {
  kind: MOTE.ember,
  color: '#ffeec8',
  size: 0.06,
  life: 6,
  fall: 0.02,
  drag: 0.2,
}
const FLY: MoteSpec = {
  kind: MOTE.ember,
  color: '#d8ff6a',
  size: 0.17,
  life: 5,
  fall: 0,
  drag: 0.4,
}
const SEED: MoteSpec = {
  kind: MOTE.flake,
  color: '#ffffff',
  size: 0.16,
  life: 7,
  fall: 0.25,
  drag: 0.8,
}
const BREATH = {
  ...puff('#ffffff', 0.7, 1.1, 0.16),
  grow: 1.6,
  fall: -0.2,
  drag: 0.9,
}
const DROP = { ...SPRAY, size: 0.16, life: 1, alpha: 0.9 }
const GUSH = { ...FROTH, size: 0.7, life: 0.8, alpha: 0.5 }
const GREEN = { ...puff('#9ac85a', 0.5, 1.4, 0.3), grow: 1.5, fall: -0.4 }
const CLIP: MoteSpec = {
  kind: MOTE.leaf,
  color: '#7ccc3e',
  size: 0.4,
  life: 1.6,
  fall: 3,
  drag: 0.8,
}
const COTTON = {
  ...puff('#f2f2f4', 0.5, 2.2, 0.55),
  grow: 1.7,
  fall: -1.4,
  drag: 0.6,
}
const SNOW: MoteSpec = {
  kind: MOTE.flake,
  color: '#ffffff',
  size: 0.12,
  life: 3,
  fall: 1.4,
  drag: 0.8,
}

/** Where the world changes its size: station, height, width, colour. */
const ZAPS = [
  // The neighbour's machine makes them big.
  { s: RING.s - 1, up: RING.up, wide: 9.7, tall: 9.7, color: '#5dff9a' },
  // The end of the wash makes them small.
  { s: R.drain[0], up: 5.4, wide: 8.6, tall: 6.4, color: '#c26bff' },
  // Under the garden hose: big.
  { s: R.drain[1], up: 6, wide: 13, tall: 8.4, color: '#5dff9a' },
  // In the chimney: small, by order of somebody in red.
  { s: R.toys[0], up: 4.2, wide: 7.4, tall: 5.4, color: '#ff4f5e' },
]

type Was = { s: number; air: boolean }

export function fx(kit: FxKit): ThemeFx {
  const { track, caps, motes, shells, flare, chance } = kit
  const less = caps.phone ? 0.4 : 1
  const r = (w = 1) => (random() - 0.5) * 2 * w
  const at = (s: number) => sampleAt(track, s)
  const gates = ZAPS.map((z) => {
    const p = at(z.s)
    return { ...z, x: p.x, y: p.y + z.up, z: p.z, yaw: p.yaw }
  })
  const plate = at(R.plate)
  /** Four walls of lamps, and where they look. */
  const masts = [
    [386, -46],
    [386, 46],
    [492, -47],
    [474, 47],
  ].map(([s, lat]) => {
    const p = at(s)
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    const mid = at(436)
    return { x, z, y: p.y + 39, yaw: Math.atan2(mid.x - x, -(mid.z - z)) }
  })
  const grates = GRATES.map((s) => at(s))
  const was = new Map<number, Was>()

  /** Water that is hit hard. */
  const splash = (x: number, y: number, z: number, big: number) => {
    for (let i = 0; i < 46 * big * less; i++) {
      const a = random() * 6.283
      const v = (2 + random() * 5) * big
      motes.add(
        DROP,
        x + cos(a) * 0.8,
        y,
        z + sin(a) * 0.8,
        cos(a) * v,
        4 + random() * 9 * big,
        sin(a) * v,
      )
    }
    for (let i = 0; i < 12 * big * less; i++) {
      const a = random() * 6.283
      motes.add(
        GUSH,
        x + cos(a),
        y + 0.3,
        z + sin(a),
        cos(a) * 4 * big,
        3 + random() * 3,
        sin(a) * 4 * big,
      )
    }
  }

  const confetti = (x: number, y: number, z: number, n: number, up = 9) => {
    for (let i = 0; i < n * less; i++) {
      const list = i % 5 ? PAPER : STREAMER
      motes.add(
        list[i % list.length],
        x + r(1.4),
        y + random(),
        z + r(1.4),
        r(6),
        up * (0.5 + random() * 0.7),
        r(6),
      )
    }
  }

  const each = (k: GpKart, f: Frame) => {
    const s = k.wrapS
    let w = was.get(k.seat)
    if (!w) was.set(k.seat, (w = { s, air: false }))
    const air = k.airTicks > 4
    const crossed = (at_: number) => w.s < at_ && s >= at_ && s - w.s < 20
    const speed = Math.hypot(k.vx, k.vz)
    // Through a zap: a ring that opens or closes, and a burst of stars.
    for (const g of gates)
      if (crossed(g.s))
        for (let i = 0; i < 26 * less; i++) {
          const a = random() * 6.283
          motes.add(
            {
              ...GLINT,
              color: i % 3 ? g.color : '#ffffff',
              size: 0.3,
              life: 0.6,
              fall: 0,
            },
            k.x + cos(a) * 1.4,
            k.y + 1 + sin(a) * 1.4,
            k.z,
            k.vx * 0.7 + cos(a) * 5,
            sin(a) * 5,
            k.vz * 0.7,
          )
        }
    // Cannonball.
    if (s > 1236 && s < 1260 && w.air && !air) splash(k.x, k.y, k.z, 1.7)
    if (s > 1236 && s < 1259 && !air && speed > 4)
      for (let i = times(34 * less, f.dt); i > 0; i--)
        motes.add(
          DROP,
          k.x + r(0.9),
          k.y + 0.2,
          k.z + r(0.9),
          r(2.4) + k.vx * 0.2,
          2 + random() * 3,
          r(2.4) + k.vz * 0.2,
        )
    // Rapids: bow waves, and spray where it drops.
    if (s > R.creek[0] && s < R.creek[1] && !air && speed > 3) {
      const side = random() < 0.5 ? -1 : 1
      const [c, d] = [cos(k.yaw), sin(k.yaw)]
      for (let i = times(42 * less, f.dt); i > 0; i--)
        motes.add(
          DROP,
          k.x + c * side * 0.8,
          k.y + 0.25,
          k.z + d * side * 0.8,
          k.vx * 0.35 + c * side * 3,
          1.6 + random() * 2.2,
          k.vz * 0.35 + d * side * 3,
        )
      if (chance(10 * less, f.dt))
        motes.add(
          GUSH,
          k.x - d,
          k.y + 0.2,
          k.z + c,
          k.vx * 0.2,
          1,
          k.vz * 0.2,
          0.7,
        )
      if (w.air) splash(k.x, k.y, k.z, 0.9)
    }
    // Soot falls on whoever uses Santa's way, and glitter follows him.
    if (s > R.chimney[0] + 2 && s < R.chimney[1] - 4) {
      for (let i = times(16 * less, f.dt); i > 0; i--)
        motes.add(
          SOOT,
          k.x + r(2),
          k.y + 0.4 + random() * 2,
          k.z + r(1),
          k.vx * 0.5 + r(1.4),
          1 + random() * 2,
          k.vz * 0.5,
          0.6 + random() * 0.6,
        )
      if (f.lap > 1)
        for (let i = times(30 * less, f.dt); i > 0; i--)
          motes.add(
            STAR[i % STAR.length],
            k.x + r(1),
            k.y + random() * 1.6,
            k.z,
            k.vx * 0.4 + r(2),
            2 + r(2),
            k.vz * 0.4,
          )
    }
    if (crossed(R.chimney[1] - 6)) {
      // Out of the fireplace, on every lap a little merrier.
      for (let i = 0; i < 16 * less; i++)
        motes.add(
          SOOT,
          k.x + r(2),
          k.y + random() * 2,
          k.z + r(1),
          k.vx * 0.4 + r(4),
          2 + random() * 3,
          k.vz * 0.4 + r(2),
          1.2,
        )
      confetti(k.x, k.y + 1, k.z, 30 + 26 * f.lap, 8)
      if (f.lap > 2)
        for (let i = 0; i < 60 * less; i++)
          motes.add(SNOW, k.x + r(7), k.y + 5 + random() * 5, k.z + r(7) - 6)
    }
    // Out of the park.
    if (crossed(R.plate + 1)) {
      confetti(
        k.x - 13 * cos(plate.yaw),
        k.y + 4,
        k.z - 13 * sin(plate.yaw),
        40,
        10,
      )
      confetti(
        k.x + 13 * cos(plate.yaw),
        k.y + 4,
        k.z + 13 * sin(plate.yaw),
        40,
        10,
      )
      for (let i = 0; i < 24 * less; i++) {
        const a = random() * 6.283
        motes.add(
          { ...GLINT, color: '#fff2b0', size: 0.5, life: 0.4, fall: 0 },
          k.x,
          k.y + 1,
          k.z,
          cos(a) * 14,
          r(8),
          sin(a) * 14,
        )
      }
    }
    w.s = s
    w.air = air
  }

  return {
    hazard(p: GpHazardPose, f: Frame) {
      const { look } = p
      const n = (rate: number) => times(rate * less, f.dt)
      if (look === 'train' && p.active) {
        for (let i = n(9); i > 0; i--)
          motes.add(
            COTTON,
            p.x + r(0.2) + Math.sign(p.vLat || 1) * 5.2,
            p.y + 5.2,
            p.z + r(0.2),
            r(0.6),
            2.4,
            r(0.6),
          )
        return false
      }
      if (look === 'garbage' && p.active) {
        for (let i = n(3); i > 0; i--)
          motes.add(GREEN, p.x + r(1.4), p.y + 3.6, p.z + r(1.4), 0, 1, 0)
        return false
      }
      // The tarpaulin, the rapids and the pool are drawn by the course.
      if (look === 'tarp' || look === 'rapids' || look === 'pool') return true
      if (look === 'snore' && p.power > 0.05) {
        for (let i = n(26 * p.power); i > 0; i--)
          motes.add(
            BREATH,
            72 + r(1),
            ROOM.y + 2.2 + random(),
            8 + random() * 12,
            -9 - random() * 6,
            r(0.5),
            r(1.6),
          )
        return true
      }
      if (look === 'hose') {
        if (p.power > 0.05) {
          // One arc of water from the reel, right over the lane.
          const a = at(340)
          for (let i = n(130 * p.power); i > 0; i--) {
            const lat = 14 + r(0.5)
            const s = 332 + random() * 16
            const q = at(s)
            const v = 9 + random() * 7
            motes.add(
              DROP,
              q.x - q.nx * lat,
              a.y + 2.2 + random(),
              q.z - q.nz * lat,
              q.nx * v,
              3 + random() * 3,
              q.nz * v,
            )
          }
        }
        return true
      }
      if (look === 'sprinkler') {
        if (p.power > 0.02) {
          const q = at(1194)
          const [x, y, z] = [q.x - q.nx * 20, q.y + 11, q.z - q.nz * 20]
          const sweep = sin(f.t * 1.3) * 0.7
          for (let i = n(150 * p.power); i > 0; i--) {
            const a = Math.atan2(q.nz, q.nx) + sweep + r(0.16)
            const v = 12 + random() * 9
            motes.add(
              DROP,
              x,
              y,
              z,
              cos(a) * v,
              5 + random() * 4,
              sin(a) * v,
              1.5,
            )
          }
        }
        return true
      }
      if (look === 'mower') {
        for (let i = n(70 * p.power); i > 0; i--) {
          const q = at(1142 + random() * 34)
          motes.add(
            i % 4 ? CLIP : GREEN,
            q.x - q.nx * 13,
            q.y + 1 + random() * 4,
            q.z - q.nz * 13,
            q.nx * 14 + r(3),
            2 + r(2),
            q.nz * 14 + r(3),
          )
        }
        return true
      }
      return false
    },
    ambient(karts, f) {
      const near = (s: number, back: number, on: number) =>
        karts.some((k) => {
          const d = s - k.wrapS
          return d > -on && d < back
        })
      for (const g of gates)
        if (near(g.s, 90, 26))
          portal(
            kit,
            g,
            g.yaw,
            { color: g.color, wide: g.wide, tall: g.tall, power: 1 },
            f.dt,
          )
      for (const k of karts) each(k, f)
      const some = karts[Math.floor(random() * karts.length)]
      if (some) {
        const s = some.wrapS
        // Dust that turns in the light of a living room.
        if (s < R.petdoor || s > R.chimney[1])
          for (let i = times(44 * less, f.dt); i > 0; i--)
            motes.add(
              DUSTY,
              some.x + sin(some.yaw) * 14 + r(16),
              ROOM.y + 1 + random() * 12,
              some.z - cos(some.yaw) * 14 + r(16),
              r(0.3),
              r(0.2),
              r(0.3),
            )
        const wild = s > R.creek[0] - 10 && s < R.lawn[1]
        if (wild) {
          const [x, z] = [
            some.x + sin(some.yaw) * 18 + r(18),
            some.z - cos(some.yaw) * 18 + r(18),
          ]
          if (f.lap > 2) {
            for (let i = times(34 * less, f.dt); i > 0; i--)
              motes.add(
                FLY,
                x,
                some.y + 1 + random() * 8,
                z,
                r(1),
                r(0.6),
                r(1),
              )
          } else
            for (let i = times(9 * less, f.dt); i > 0; i--)
              motes.add(
                SEED,
                x,
                some.y + 3 + random() * 9,
                z,
                1.4 + r(0.6),
                r(0.4),
                r(0.8),
              )
        }
      }
      // Light falls into the drain, and drops with it.
      grates.forEach((p, i) => {
        if (!near(GRATES[i], 70, 8)) return
        const dim = f.lap > 2 ? 0.4 : 1
        shells.add(
          SHELL.beam,
          p.x,
          p.y + 14.4,
          p.z,
          p.yaw,
          3,
          14,
          3,
          f.lap > 2 ? '#a8c0ff' : '#ffeec0',
          0.32 * dim,
          0,
        )
        for (let j = times(9 * less, f.dt); j > 0; j--)
          motes.add(DROP, p.x + r(2.6), p.y + 13.6, p.z + r(2.6), 0, -1, 0)
      })
      // Sparks climb the chimney, and the fire below throws its light about.
      if (near(1392, 60, 20)) {
        const p = at(1385 + random() * 14)
        for (let i = times(26 * less, f.dt); i > 0; i--)
          motes.add(
            EMBER,
            p.x + r(6),
            p.y + 0.4 + random() * 3,
            p.z,
            r(1.6),
            3 + random() * 4,
            r(1.4),
          )
        const q = at(1396)
        flare(
          q.x + 1.6 * sin(f.t * 5.1),
          q.y + 2.2 + 0.7 * sin(f.t * 8.3),
          q.z,
          '#ff9340',
          22,
          0.9 + 0.35 * sin(f.t * 13) * sin(f.t * 7.7) + 0.2 * sin(f.t * 23),
        )
      }
      // It snows over the drive for as long as the machine is paid for.
      if (near(1296, 60, 50))
        for (const k of karts)
          for (let i = times(26 * less, f.dt); i > 0; i--)
            motes.add(
              SNOW,
              k.x + sin(k.yaw) * 12 + r(14),
              k.y + 5 + random() * 6,
              k.z - cos(k.yaw) * 12 + r(14),
              r(0.8),
              -0.6,
              r(0.8),
            )
      // The hearth burns to the left and right of the way out.
      if (near(R.chimney[1], 50, 60))
        for (const side of [-1, 1]) {
          const [x, y, z] = [side * 5.6, ROOM.y + 2.4, 33]
          for (let i = times(20 * less, f.dt); i > 0; i--)
            motes.add(
              { ...FIRE, size: 0.9, life: 0.7 },
              x + r(1),
              y,
              z + r(2),
              r(0.4),
              3 + random() * 2,
              r(0.4),
            )
          if (chance(5 * less, f.dt))
            motes.add(EMBER, x + r(1), y + 1, z + r(2), r(1), 4, r(1))
          flare(
            x,
            y + 1.5,
            z,
            '#ff8a30',
            20,
            0.8 + 0.25 * sin(f.t * 11 + side) * sin(f.t * 7.3),
          )
        }
      // White water under the step in the creek.
      if (near(973, 60, 14)) {
        const p = at(971.5)
        for (let i = times(40 * less, f.dt); i > 0; i--) {
          const lat = -2 + random() * 13
          motes.add(
            i % 3 ? DROP : GUSH,
            p.x - p.nx * lat,
            p.y + 0.4,
            p.z - p.nz * lat,
            r(1),
            1.4 + random() * 2.4,
            r(1),
          )
        }
      }
      // Evening: light stands in the air over the pitch.
      if (f.lap > 1 && near(470, 260, 40))
        for (const m of masts)
          shells.add(
            SHELL.beam,
            m.x,
            m.y,
            m.z,
            m.yaw,
            9,
            62,
            9,
            '#fff4d2',
            f.lap > 2 ? 0.2 : 0.07,
            0.62,
          )
      // The grill has its own weather.
      if (near(1240, 60, 60) && chance(6 * less, f.dt))
        motes.add(STEAM, -42.6, 13.6, 48.2, r(0.5), 1.6, r(0.5))
      if (near(1240, 60, 30) && chance(3 * less, f.dt))
        motes.add(BUBBLE, -64 + r(9), 9.2, 58 + r(12), r(0.4), 1, r(0.4))
    },
  }
}
