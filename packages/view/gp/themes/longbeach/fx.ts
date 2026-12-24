import {
  BAIL,
  BOW,
  DRAIN,
  PIPE0,
  PIPE1,
  PLUNGER,
} from '../../../../gp/courses/longbeach'
import type { GpHazardPose, GpKart } from '../../../../gp/types'
import { spindrift } from '../../effects'
import { onMag } from '../../mag'
import {
  FROTH,
  GLINT,
  MIST,
  PAPER,
  PARTY,
  puff,
  SPARKS,
  SPRAY,
  STAR,
  STEAM,
  VAPOR,
} from '../../motes'
import { MOTE } from '../../particles'
import type { Frame, FxKit, ThemeFx } from '../../theme'
import { YAWN } from './coaster'
import { off, type P3 } from './kit'
import { crossing, SHUT } from './surf'
import { karts as watched, splashes, surfing } from './watch'

const SMOKE = {
  ...puff('#5c6270', 1.5, 4.2, 0.5),
  grow: 1.4,
  fall: -1.4,
  drag: 0.4,
}
/** Water that falls off the lip of the wave, inside it. */
const DRIP = { ...SPRAY, size: 0.16, life: 1.1, alpha: 0.8, drag: 0.1 }
const BIG = { ...FROTH, size: 0.7, life: 1, grow: 2.4, alpha: 0.5 }
/** The same as it falls where the wave has not closed yet, seen from afar. */
const SHEET = { ...SPRAY, size: 0.34, life: 1.5, alpha: 0.85, drag: 0.1 }
const CURTAIN = { ...FROTH, size: 0.9, life: 1.2, grow: 1.6, alpha: 0.42 }
const BURST = { ...FROTH, size: 1.4, life: 1.5, grow: 3, alpha: 0.5 }
/** The sea shines at night where somebody touches it. */
const SHINE = {
  ...puff('#2fd8ff', 0.3, 0.9, 0.3),
  grow: 0.7,
  fall: -0.15,
  drag: 1.6,
}
const SPARKLE = { ...GLINT, color: '#a8fbff', size: 0.3, life: 0.9, fall: 0 }
const DUST = {
  kind: MOTE.ember,
  color: '#fff1c4',
  size: 0.06,
  life: 3,
  fall: 0.05,
  drag: 0.4,
  alpha: 0.7,
}

export function fx(kit: FxKit): ThemeFx {
  const { track, caps, motes, chance, flare } = kit
  const less = caps.phone ? 0.4 : 1
  const r = (w = 1) => (Math.random() - 0.5) * 2 * w
  const at = (s: number) =>
    track.samples[Math.floor(s / 2) % track.samples.length]
  const near = (karts: readonly GpKart[], a: number, b: number) =>
    karts.some((k) => k.wrapS > a && k.wrapS < b)
  /** The tops of the three stacks on deck. */
  const stacks: P3[] = [48, 68, 88].map((d) => off(at(BAIL + d + 5), 0.4, 15.8))
  const [yx, yy, yz] = onAxis()
  /** The edge of the lip where it falls, seen from the ship. */
  const lip = Array.from({ length: 18 }, (_, i) => {
    const s = PIPE0 - 14 + (i / 17) * (SHUT - PIPE0 + 13)
    const { back } = crossing(track, s)
    const p = at(Math.max(PIPE0, s))
    const h = Math.hypot(p.nx, p.nz) || 1
    return { p: back[4].p, side: [p.nx / h, p.nz / h] as const, u: i / 17 }
  })

  function onAxis(): P3 {
    const f = onMag(track, YAWN, 0, 3)
    return [f.x, f.y, f.z]
  }

  let rocket = 0
  /** Fireworks over whatever a driver has in front. */
  function party(karts: readonly GpKart[], t: number) {
    if (t < rocket) return
    rocket = t + 0.34 + Math.random() * 0.5
    const sees = karts.filter((k) => k.wrapS < PIPE0 || k.wrapS > PIPE1 - 30)
    const k = sees[Math.floor(Math.random() * sees.length)]
    if (!k) return
    const a = k.yaw + r(0.62)
    const d = 80 + Math.random() * 40
    const x = k.x + Math.sin(a) * d
    const y = Math.max(k.y, 4) + 30 + Math.random() * 18
    const z = k.z - Math.cos(a) * d
    const hue = Math.floor(Math.random() * STAR.length)
    // A ball of stars that hangs for a moment, then sinks.
    const ball = (
      i: number,
      n: number,
      size: number,
      v: number,
      life: number,
    ) => {
      const spec = { ...STAR[(hue + i) % 5], size, life, fall: 5, drag: 0.9 }
      for (let j = 0; j < n * less; j++) {
        const up = r()
        const w = Math.sqrt(1 - up * up)
        const b = Math.random() * 6.283
        const q = v * (0.86 + Math.random() * 0.2)
        motes.add(
          spec,
          x,
          y,
          z,
          Math.cos(b) * w * q,
          up * q,
          Math.sin(b) * w * q,
        )
      }
    }
    ball(0, 34, 3.4, 27, 1.9)
    ball(2, 18, 2.4, 13, 1.6)
    motes.add({ ...puff(PARTY[hue], 5, 0.5, 0.4), grow: 14 }, x, y, z, 0, 0, 0)
  }

  /** The wave: spray off its crest, drops from its lip, shine at night. */
  function sea(karts: readonly GpKart[], f: Frame) {
    const { dt } = f
    const last = f.lap >= 3
    // Seen from the ship and from the beach: wind tears at the crest.
    if (near(karts, BAIL, PIPE0 + 10) || near(karts, PIPE1 - 30, PIPE1 + 60))
      for (let i = 0; i < (caps.phone ? 1 : 3); i++) {
        const s = PIPE0 + 14 + Math.random() * (PIPE1 - PIPE0 - 34)
        const c = onMag(track, s, 28, -3.6)
        const p = at(s)
        const h = Math.hypot(p.nx, p.nz) || 1
        // It blows back over the wave, toward the sea it came from.
        spindrift(kit, c, { x: -p.nx / h, y: 0, z: -p.nz / h }, 1.6, dt, 9)
      }
    // The lip comes down in ropes and drops, and bursts where it lands.
    if (near(karts, BAIL + 30, PIPE0 + 16)) {
      if (chance(70 * less, dt)) {
        const { p, side, u } = lip[Math.floor(Math.random() ** 0.8 * 18)]
        const v = 2 + 3 * (1 - u)
        motes.add(
          Math.random() < 0.4 ? CURTAIN : SHEET,
          p[0] + r(0.8),
          p[1] - 0.3,
          p[2] + r(0.8),
          side[0] * v + r(1.2),
          -1 - 3 * u + r(1),
          side[1] * v + r(1.2),
        )
      }
      if (chance(34 * less, dt)) {
        const { p, side } = lip[12 + Math.floor(Math.random() * 6)]
        const out = 2 + Math.random() * 9
        motes.add(
          Math.random() < 0.5 ? BURST : SHEET,
          p[0] + side[0] * out,
          Math.max(0.4, p[1] * 0.4),
          p[2] + side[1] * out,
          side[0] * 3 + r(3),
          6 + Math.random() * 5,
          side[1] * 3 + r(3),
        )
      }
    }
    // Somebody holds a lamp for the star of the show. At night it is a small
    // one, or her white belly would be a lamp itself.
    const star = surfing.get(track)
    const lamp = [1.1, 0.8, 0.22][Math.max(1, Math.min(f.lap, 3)) - 1]
    if (star?.on) flare(star.x, star.y, star.z, '#fff0d2', 9, lamp)
    for (const { x, y, z, big } of splashes.splice(0))
      for (let i = 0; i < 26 * less * big; i++)
        motes.add(
          i % 3 ? SHEET : BURST,
          x + r(1),
          y + r(1),
          z + r(1),
          r(5),
          2 + r(5),
          r(5),
        )
    for (const k of karts) {
      if (k.wrapS < PIPE0 - 4 || k.wrapS > PIPE1 + 14) continue
      const inside = k.wrapS > PIPE0 && k.wrapS < PIPE1
      if (inside) {
        // The lip lands beside the road: it throws drops all along.
        if (chance(44 * less, dt)) {
          const s = Math.min(PIPE1 - 3, k.wrapS + 8 + Math.random() * 46)
          const c = onMag(track, s, -28 * (0.2 + Math.random() * 0.09), 0.3)
          motes.add(
            DRIP,
            c.x,
            c.y,
            c.z,
            c.ux * 4 + r(2),
            c.uy * 5 + r(1.5),
            c.uz * 4 + r(2),
          )
          if (Math.random() < 0.3)
            motes.add(BIG, c.x, c.y, c.z, c.ux * 2, 1.2, c.uz * 2)
        }
        // Rain off the crest, in the light.
        if (chance(26 * less, dt)) {
          const s = Math.min(PIPE1 - 2, k.wrapS + 14 + Math.random() * 40)
          const c = onMag(track, s, 24 + r(6), 0.6)
          motes.add(DRIP, c.x, c.y, c.z, r(1.5), -1, r(1.5))
        }
        // The bright end is a cloud of white.
        if (k.wrapS > PIPE1 - 120 && chance(40 * less, dt)) {
          const a = Math.random() * 56 - 28
          const c = onMag(track, PIPE1 - 1, a * 0.8, 0.6)
          motes.add(
            BIG,
            c.x,
            c.y,
            c.z,
            c.fx * 5 + r(2),
            c.uy * 2 + 1,
            c.fz * 5 + r(2),
          )
          motes.add(
            SPRAY,
            c.x,
            c.y,
            c.z,
            c.fx * 9 + r(3),
            c.uy * 5 + 2,
            c.fz * 9 + r(3),
          )
        }
      } else if (chance(80 * less, dt))
        // Off the bow into the foam, or spat out over the sand.
        motes.add(
          FROTH,
          k.x + r(1.2),
          k.y + 0.2,
          k.z + r(1.2),
          k.vx * 0.3 + r(3),
          3 + r(2),
          k.vz * 0.3 + r(3),
        )
      if (last && inside && k.mode !== 'air' && chance(36 * less, dt)) {
        const back = 1.7
        motes.add(
          SHINE,
          k.x - Math.sin(k.yaw) * back + r(0.9),
          k.y + 0.2,
          k.z + Math.cos(k.yaw) * back + r(0.9),
          r(),
          0.3,
          r(),
        )
        motes.add(
          SPARKLE,
          k.x + r(1.8),
          k.y + r(0.8) + 0.6,
          k.z + r(1.8),
          r(1.5),
          r(1),
          r(1.5),
        )
      }
    }
  }

  return {
    hazard(p: GpHazardPose, f: Frame) {
      const hit = f.struck?.(p.id) ?? 0
      const { x, y, z } = p
      const look = p.look
      if (look === 'steam') return true
      if (look === 'bumper' || look === 'sling' || look === 'target') {
        if (hit > 0.1) {
          flare(
            x,
            y + 1.6,
            z,
            ['#ff4fa0', '#ffd23c', '#48ecf5'][p.id % 3],
            13,
            hit * 1.2,
          )
          if (chance(90 * less, f.dt))
            motes.add(
              STAR[Math.floor(Math.random() * 5)],
              x + r(1.6),
              y + 1.2,
              z + r(1.6),
              r(7),
              5 + r(2),
              r(7),
            )
        }
      } else if (look === 'pinball' && p.active && chance(26 * less, f.dt))
        motes.add(
          SPARKS[Math.floor(Math.random() * 4)],
          x + r(),
          y + 0.4,
          z + r(),
          r(3),
          3,
          r(3),
        )
      else if (look === 'bowling' && p.active && chance(12 * less, f.dt))
        motes.add(SPARKS[1], x + r(), y + 0.2, z + r(), r(3), 1, r(3))
      else if (look === 'dolphin' && p.active && chance(50 * less, f.dt))
        motes.add(SPRAY, x + r(0.8), y + r(0.6), z + r(0.8), r(2), r(1), r(2))
      else if (look === 'jelly' && chance(4 * less, f.dt))
        motes.add(SPARKLE, x + r(1.6), y + r(1.4), z + r(1.6), 0, 0.4, 0)
      else if (look === 'lowrider' && (p.cue || hit) && chance(16 * less, f.dt))
        motes.add(SPARKS[2], x + r(1.4), y + 0.2, z + r(0.8), r(2), 2, r(2))
      else if (look === 'ghosts' && p.active && chance(14 * less, f.dt))
        motes.add(SPARKLE, x + r(2), y + 1 + r(), z + r(2), 0, 0.8, 0)
      else if (look === 'coaster' && p.active && chance(40 * less, f.dt))
        motes.add(SPARKS[2], x + r(1), y + 0.1, z + r(1), r(3), 1.5, r(3))
      return false
    },
    ambient(karts, f) {
      const { dt } = f
      watched.set(track, karts)
      const last = f.lap >= 3
      if (last) party(karts, f.t)
      sea(karts, f)
      // She breathes out at whoever comes over the top.
      if (near(karts, YAWN - 60, YAWN + 4) && chance(9 * less, dt)) {
        const p = at(YAWN)
        motes.add(
          VAPOR,
          yx + r(2),
          yy + r(1.5),
          yz + r(2),
          -p.tx * 5,
          2.4,
          -p.tz * 5,
        )
      }
      if (near(karts, BAIL - 20, BOW + 30))
        for (const [i, [x, y, z]] of stacks.entries()) {
          if (chance((last ? 7 : 2.4) * less, dt))
            motes.add(
              last ? SMOKE : STEAM,
              x + r(0.6),
              y,
              z + r(0.6),
              3,
              2.6 + i * 0.2,
              r(0.6),
            )
          // Her horn salutes whoever leaps off the bow.
          if (near(karts, BOW - 12, BOW + 14) && chance(26 * less, dt))
            motes.add(STEAM, x, y - 5, z, 1.5, 6 + r(), r(0.8))
        }
      // Foam under the bow.
      if (near(karts, BOW - 30, BOW + 26) && chance(50 * less, dt)) {
        const p = at(BOW)
        const side = Math.random() < 0.5 ? -1 : 1
        const back = Math.random() * 16
        const lat = side * (1 + back * 0.4)
        motes.add(
          FROTH,
          p.x + p.nx * lat - p.tx * back,
          0.5,
          p.z + p.nz * lat - p.tz * back,
          p.nx * side * 4,
          4,
          p.nz * side * 4,
        )
      }
      // The spring of the plunger lets go.
      for (const k of karts)
        if (
          k.wrapS > PLUNGER &&
          k.wrapS < PLUNGER + 14 &&
          chance(50 * less, dt)
        )
          motes.add(
            SPARKS[2],
            k.x + r(1.2),
            k.y + 0.3,
            k.z + r(1.2),
            r(5),
            5,
            r(5),
          )
      // Paper and gold in the air over the street, most of it on the last lap.
      for (const k of karts) {
        if (k.wrapS > 84 && k.wrapS < DRAIN) continue
        if (last && chance(7 * less, dt))
          motes.add(
            PAPER[Math.floor(Math.random() * 5)],
            k.x + Math.sin(k.yaw) * 18 + r(9),
            k.y + 9,
            k.z - Math.cos(k.yaw) * 18 + r(9),
            r(1.4),
            -1,
            r(1.4),
          )
        else if (chance(3 * less, dt))
          motes.add(
            DUST,
            k.x + Math.sin(k.yaw) * 14 + r(8),
            k.y + 1 + Math.random() * 4,
            k.z - Math.cos(k.yaw) * 14 + r(8),
            r(0.4),
            0.2,
            r(0.4),
          )
      }
      if (near(karts, PIPE1 - 10, PIPE1 + 16) && chance(24 * less, dt)) {
        const p = at(PIPE1)
        motes.add(MIST, ...off(p, r(9), 0.6), p.tx * 4, 1.4, p.tz * 4)
      }
    },
  }
}
