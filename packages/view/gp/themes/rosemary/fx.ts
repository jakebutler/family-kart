// Water, smoke, confetti and fireworks.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import type { GpHazardPose } from '../../../../gp/types'
import { sampleAt } from '../../course'
import { BUBBLE, GLINT, PAPER, PARTY, puff, SPRAY, STREAMER } from '../../motes'
import { MOTE, type MoteSpec } from '../../particles'
import type { Frame, FxKit, ThemeFx } from '../../theme'
import { live } from './live'

const R = ROSEMARY
const { random, sin, cos } = Math

/** Sparks of a rocket, larger and slower than those of a kart. */
const ROCKET = PARTY.map((color): MoteSpec => ({
  kind: MOTE.star,
  color,
  size: 2.4,
  life: 1.7,
  grow: -0.3,
  fall: 5,
  drag: 1.5,
}))
const TRAIL: MoteSpec = { ...GLINT, size: 1.1, life: 0.5, color: '#ffd98a' }
const FIREFLY: MoteSpec = {
  kind: MOTE.star,
  color: '#d8ff6a',
  size: 0.3,
  life: 2.4,
  fall: -0.1,
  drag: 0.2,
}
const PETAL: MoteSpec = {
  ...STREAMER[0],
  color: '#c9a4ff',
  size: 0.16,
  life: 4,
  fall: 0.7,
}
const COOKING = {
  ...puff('#f2ede6', 0.7, 2.4, 0.5),
  grow: 1.4,
  fall: -1.6,
  drag: 0.7,
}
const DROPS: MoteSpec = { ...SPRAY, size: 0.26, life: 1.1, fall: 9, drag: 0.1 }

type Rocket = { x: number; y: number; z: number; top: number; color: number }

export function fx({ track, caps, motes, chance }: FxKit): ThemeFx {
  const thrift = caps.phone ? 0.45 : 1
  const rockets: Rocket[] = []
  const was = new Map<number, { s: number; y: number }>()
  const at = (s: number, lat: number, up = 0) => {
    const p = sampleAt(track, s)
    return [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat] as const
  }
  const launch = (x: number, y: number, z: number) => {
    if (rockets.length < 7)
      rockets.push({
        x,
        y,
        z,
        top: y + 26 + random() * 16,
        color: Math.floor(random() * 5),
      })
  }
  const confetti = (s: number, half: number, up: number, n: number) => {
    for (let i = 0; i < n * thrift; i++) {
      const [x, y, z] = at(s + random() * 8, (random() * 2 - 1) * half, up)
      motes.add(
        PAPER[i % 5],
        x,
        y,
        z,
        random() * 4 - 2,
        3 + random() * 4,
        random() * 4 - 2,
        2,
      )
      if (i % 2)
        motes.add(
          STREAMER[i % 5],
          x,
          y + 1,
          z,
          random() * 5 - 2.5,
          2,
          random() * 5 - 2.5,
          1.6,
        )
    }
  }
  const smokeFrom = at(1190, -17.4, 5.6)
  const chimney = [-22.4, 40, -14] as const

  const hazards: Record<string, (p: GpHazardPose, f: Frame) => void> = {
    sprinkler(p, f) {
      // Two arcs turn over the lawn, and pour while the wind blows.
      const [x, y, z] = [p.x, p.ground + 1.6, p.z]
      const rate = p.active ? 90 : 16
      if (!chance(rate * thrift, f.dt)) return
      for (const side of [0, Math.PI]) {
        const a = f.t * (p.active ? 7 : 1.4) + side
        const v = p.active ? 9.5 : 4
        motes.add(DROPS, x + cos(a), y, z + sin(a), cos(a) * v, 5.5, sin(a) * v)
      }
    },
    train(p, f) {
      if (p.active && chance(10 * thrift, f.dt))
        motes.add(puff('#ffffff', 0.5, 1.1, 0.7), p.x, p.y + 3.2, p.z, 0, 2, 0)
    },
    sauces(p, f) {
      if (p.active && chance(12 * thrift, f.dt))
        motes.add(puff('#d89a6a', 0.5, 0.6, 0.6), p.x, p.y + 0.2, p.z, 0, 1, 0)
    },
    roadrunner(p, f) {
      if (p.active && chance(24 * thrift, f.dt))
        motes.add(
          puff('#c9a06c', 0.7, 0.7, 0.7),
          p.x,
          p.y + 0.3,
          p.z,
          0,
          1.2,
          0,
        )
    },
    ducks(p, f) {
      if (chance(7 * thrift, f.dt))
        motes.add(
          SPRAY,
          p.x + random() * 4 - 2,
          0.1,
          p.z + random() * 4 - 2,
          0,
          2.4,
          0,
        )
    },
    frog(p, f) {
      if (chance(2 * thrift, f.dt))
        motes.add(DROPS, p.x, p.y + 0.6, p.z, 0, 3, 0, 0.6)
    },
    slider(p, f) {
      if (p.active && chance(26 * thrift, f.dt))
        motes.add(
          puff('#d08050', 0.9, 0.9, 0.75),
          p.x + random() - 0.5,
          p.y + 0.3,
          p.z + random() - 0.5,
          0,
          1.6,
          0,
        )
    },
    turtle(p, f) {
      if (chance(6 * thrift, f.dt))
        motes.add(BUBBLE, p.x, p.y + 2, p.z, 0, 1, 0, 1.6)
    },
    crawdad(p, f) {
      if (chance(5 * thrift, f.dt))
        motes.add(BUBBLE, p.x, p.y + 1.6, p.z, 0, 1, 0, 1.4)
    },
    pool() {},
  }

  return {
    hazard(p, f) {
      hazards[p.look ?? '']?.(p, f)
      // Markers for things that fall or fly are drawn as for any other.
      return false
    },
    ambient(karts, f) {
      live.karts = karts as typeof live.karts
      live.homer += f.dt
      live.goal += f.dt
      for (const k of karts) {
        const old = was.get(k.seat)
        const s = k.wrapS
        if (old && Math.abs(s - old.s) < 20) {
          // Through the goal: siren, paper and a keeper in despair.
          if (old.s < R.goal && s >= R.goal && k.mode !== 'rescue') {
            live.goal = 0
            confetti(R.goal + 4, 12, 8, 30)
          }
          // Off the bat and out of the park.
          if (
            s > R.bat - 9 &&
            s < R.bat + 9 &&
            k.vy > 12 &&
            old.y > 14 &&
            live.homer > 0.8
          ) {
            live.homer = 0
            motes.burst(GLINT, 12, k.x, k.y, k.z, 7, 5)
            for (const [x, z] of [
              [216, -196],
              [262, -188],
              [238, -152],
            ])
              launch(x, 16, z)
          }
          // Cannonball!
          const lat = (() => {
            const p = sampleAt(track, s)
            return -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
          })()
          const wet =
            s > R.pool[0] && s < R.pool[1] && lat > -7.5 && lat < 4.5 && k.y < 9
          if (wet) {
            const dry = old.s <= R.pool[0] || old.y > 9.2
            if (dry) {
              motes.burst(
                SPRAY,
                26 * thrift,
                k.x,
                8.3,
                k.z,
                6,
                11,
                k.vx * 0.3,
                k.vz * 0.3,
              )
              motes.burst(
                puff('#eafcff', 0.8, 0.6, 0.45),
                3,
                k.x,
                8.6,
                k.z,
                3,
                3,
              )
            } else if (chance(40 * thrift, f.dt))
              motes.add(
                SPRAY,
                k.x + random() * 2 - 1,
                8.3,
                k.z + random() * 2 - 1,
                k.vx * 0.3 + random() * 4 - 2,
                4.5,
                k.vz * 0.3 + random() * 4 - 2,
                1.3,
              )
          }
        }
        was.set(k.seat, { s, y: k.y })
      }
      // Rockets climb, then burst in a ball.
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.y += f.dt * 34
        motes.add(TRAIL, r.x, r.y, r.z, 0, -4, 0)
        if (r.y < r.top) continue
        rockets.splice(i, 1)
        const n = Math.round(34 * thrift)
        for (let k = 0; k < n; k++) {
          const h = 1 - (2 * (k + 0.5)) / n
          const w = Math.sqrt(1 - h * h) * 17
          const a = k * 2.399
          motes.add(
            ROCKET[(r.color + (k % 3 ? 0 : 1)) % 5],
            r.x,
            r.y,
            r.z,
            cos(a) * w,
            h * 17,
            sin(a) * w,
          )
        }
      }
      // Fireworks all through the last lap, ahead of somebody who can see them.
      if (f.lap >= 3 && chance(1.3, f.dt)) {
        const k = karts[Math.floor(random() * karts.length)]
        const s = k ? k.wrapS : 0
        const roof =
          s < 40 || s > 1206 || (s > 380 && s < 420) || (s > 646 && s < 742)
        if (k && !k.inWater && !roof) {
          const away = 60 + random() * 45
          const aside = (random() - 0.5) * 80
          const [vx, vz] = [sin(k.yaw), -cos(k.yaw)]
          launch(
            k.x + vx * away - vz * aside,
            k.y - 2,
            k.z + vz * away + vx * aside,
          )
        }
      }
      const near = (x: number, z: number, far: number) =>
        karts.some((k) => Math.hypot(k.x - x, k.z - z) < far)
      if (near(smokeFrom[0], smokeFrom[2], 90) && chance(7 * thrift, f.dt))
        motes.add(
          COOKING,
          smokeFrom[0] + random() * 3,
          smokeFrom[1],
          smokeFrom[2],
          0.6,
          1.8,
          0.2,
        )
      if (near(chimney[0], chimney[2], 110) && chance(3 * thrift, f.dt))
        motes.add(COOKING, chimney[0], chimney[1], chimney[2], 0.8, 1.6, 0, 1.6)
      // The treasure winks at whoever swims by.
      if (
        karts.some((k) => k.inWater && Math.abs(k.wrapS - 975) < 36) &&
        chance(9 * thrift, f.dt)
      ) {
        const [x, y, z] = at(982 + random() * 4, -9.2 + random() * 4 - 2, 2)
        motes.add(GLINT, x, y + random() * 2.4, z, 0, 1.2, 0, 2.2)
      }
      // Petals by day, fireflies by night, beside whoever drives there.
      const k = karts[Math.floor(random() * karts.length)]
      if (!k || k.inWater) return
      const petals = k.wrapS > 90 && k.wrapS < 250
      const garden = k.wrapS > 820 && k.wrapS < 1130
      if (f.lap >= 3 && (petals || garden) && chance(9 * thrift, f.dt)) {
        const [x, y, z] = at(
          k.wrapS + 8 + random() * 34,
          random() * 44 - 22,
          1 + random() * 4,
        )
        motes.add(
          FIREFLY,
          x,
          y,
          z,
          random() - 0.5,
          random() * 0.4,
          random() - 0.5,
        )
      } else if (petals && chance(7 * thrift, f.dt)) {
        const [x, y, z] = at(
          k.wrapS + 10 + random() * 30,
          random() * 40 - 20,
          7 + random() * 4,
        )
        motes.add(PETAL, x, y, z, 1.4, -0.4, 0.8)
      }
    },
  }
}
