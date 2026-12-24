// Who moves here, and how.
import * as T from 'three'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { at } from '../../../../gp/track'
import type { GpHazardPose } from '../../../../gp/types'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { ease, KIND } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { jojoLoaf, nap } from '../../jojo'
import { gull } from './critters'
import { between, C } from './draw'
import { gear } from './gear'
import { rocket } from './launch'
import { FLEET, jet } from './planes'
import { dressed } from './festive'
import { banner, emergency, santa } from './story'
import * as things from './things'

const TAU = Math.PI * 2
const cleat = new T.Vector3()
const ahead = new T.Vector3(0, 0, 1)

const rolling =
  (name: string): Role['play'] =>
  (o, p) => {
    part(o, name).rotation.x = -p.turn
  }

/** It has just been driven into: 1, then down to 0. */
const hit = (f: Frame, p: GpHazardPose) => f.struck?.(p.id) ?? 0

/** Things without weight never stand still, and never hurry. */
function drift(o: T.Object3D, t: number, id: number, much = 1) {
  o.rotation.set(
    Math.sin(t * 0.7 + id) * 0.3 * much,
    o.rotation.y,
    Math.sin(t * 0.53 + id * 2) * 0.34 * much,
  )
}

const roles: Record<string, Role> = {
  tug: {
    make: things.tug,
    radius: 7,
    reach: 170,
    play(o, _p, f) {
      part(o, 'lamp').rotation.y = f.t * 7
      part(o, 'tug').position.y = Math.abs(Math.sin(f.t * 11)) * 0.05
      for (let i = 0; i < 2; i++) {
        const cart = part(o, `cart${i}`)
        const w = f.t * 3.4 - i * 0.9
        cart.rotation.y = Math.sin(w) * 0.08
        cart.rotation.z = Math.sin(f.t * 8 + i * 2) * 0.03
        cart.position.x = Math.sin(w) * 0.2
      }
    },
  },
  suitcase: {
    make: things.runaway,
    radius: 4,
    reach: 120,
    play(o, p, f) {
      // It runs on its own two wheels, and leans into it.
      const box = part(o, 'case')
      box.rotation.x = -0.24 - Math.abs(Math.sin(p.turn * 1.4)) * 0.1
      box.rotation.z = Math.sin(p.turn * 1.4) * 0.12
      box.position.y = Math.abs(Math.sin(p.turn * 1.4)) * 0.22
      box.scale.setScalar(1 + 0.12 * hit(f, p))
    },
  },
  trunk: { make: things.trunk, radius: 3, reach: 130, play: rolling('trunk') },
  duffel: {
    make: things.duffel,
    radius: 3,
    reach: 120,
    play(o, p) {
      const box = part(o, 'case')
      const high = Math.max(0, p.y - p.ground)
      box.rotation.x = high * 0.4
      box.rotation.z = high * 0.16
      // It lands like a duffel bag: flat, then not quite so flat.
      const flat =
        p.active && high < 0.2 ? Math.max(0, 1 - (p.u - 0.22) * 6) : 0
      box.scale.set(1 + 0.24 * flat, 1 - 0.34 * flat, 1 + 0.14 * flat)
    },
  },
  trolley: {
    make: things.trolley,
    radius: 3.4,
    reach: 120,
    play(o, p, f) {
      // The model looks back at the drivers, as a patrol does.
      const cart = part(o, 'cart')
      cart.rotation.z = p.vLat * -0.04
      cart.position.x = 0.16 * hit(f, p) * Math.sin(f.t * 50)
      const crew = part(o, 'crew')
      crew.rotation.z = p.vLat * 0.05
      crew.position.y = Math.abs(Math.sin(f.t * 7)) * 0.05
    },
  },
  sneeze: {
    make: things.teddy,
    radius: 6,
    reach: 150,
    always: true,
    play(o, p, f, m) {
      if (!m.a) m.a = 1
      const head = part(o, 'head')
      const mouth = part(o, 'mouth')
      const body = part(o, 'body')
      // Ah... ah... TCHOO.
      const ah = p.cue ? p.warn : 0
      const choo = p.active ? p.power : 0
      const catches = ah > 0 ? Math.sin(ah * 22) * 0.06 * ah : 0
      const idle = Math.sin(f.t * 1.4) * 0.05
      head.rotation.x = ah * 0.62 + catches - choo * 0.5 + idle
      head.rotation.y = 0.3 * Math.sin(f.t * 0.6) * (1 - ah) * (1 - choo)
      mouth.scale.setScalar(0.5 + ah * 1.5 + choo * 1.1)
      body.scale.set(1, 1 + ah * 0.05 - choo * 0.05, 1)
      part(o, 'armR').rotation.x = ah * 0.9 - choo * 0.2
      part(o, 'armL').rotation.x = ah * 0.5
    },
  },
  lost: {
    make: things.lost,
    radius: 4,
    reach: 200,
    always: true,
    play(o, p, f) {
      const body = part(o, 'body')
      const n = hit(f, p)
      body.position.y = 0.2 + Math.sin(f.t * 1.3) * 0.14
      body.scale.set(1 + 0.24 * n, 1 - 0.5 * n, 1 + 0.24 * n)
      drift(body, f.t, p.id, 0.25 * (1 - n))
    },
  },
  astronaut: {
    make: things.astronaut,
    radius: 3,
    reach: 180,
    play(o, p, f) {
      const body = part(o, 'body')
      const w = f.t * 1.7
      body.rotation.z = -p.vLat * 0.1 + Math.sin(w) * 0.08
      body.rotation.x = 0.16 + Math.sin(w * 0.7) * 0.12
      body.rotation.y = -p.vLat * 0.14 + hit(f, p) * TAU
      body.position.y = 1.5 + Math.sin(w * 0.9) * 0.16
      // The line runs from his pack to the rail, wherever he drifts.
      const line = part(o, 'line')
      const { x, z } = between0(p)
      const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)]
      cleat.set(x + c * 11.6, p.y + 0.8, z + n * 11.6)
      line.position.set(0, 2, 0.5)
      o.worldToLocal(cleat).sub(line.position)
      line.scale.z = cleat.length()
      line.quaternion.setFromUnitVectors(ahead, cleat.normalize())
      for (const [s, arm, leg] of [
        [-1, 'armL', 'legL'],
        [1, 'armR', 'legR'],
      ] as const) {
        // One hand waves all the time. He is a polite man.
        part(o, arm).rotation.z =
          s > 0 ? 0.9 + Math.sin(f.t * 6) * 0.4 : -Math.sin(w * 2) * 0.5
        part(o, leg).rotation.x = Math.sin(w * 2 + s) * 0.5
      }
    },
  },
  meteor: {
    make: things.meteor,
    radius: 3,
    reach: 200,
    play(o, p, f) {
      const rock = part(o, 'rock')
      const high = Math.max(0, p.y - p.ground)
      rock.rotation.z = Math.sin(f.t * 9) * 0.1 + high * 0.07
      rock.rotation.x = high * 0.05
    },
  },
  panel: {
    make: things.panel,
    radius: 5,
    reach: 180,
    always: true,
    play(o, p, f) {
      // The post stands still; only the blanket turns.
      o.rotation.y += p.turn
      const arm = part(o, 'arm')
      arm.rotation.y = -p.turn
      arm.rotation.z = Math.sin(f.t * 30) * 0.05 * hit(f, p)
    },
  },
  aerial: {
    make: things.aerial,
    radius: 4.4,
    reach: 170,
    always: true,
    play(o, p, f) {
      part(o, 'arm').rotation.z = Math.sin(f.t * 30) * 0.05 * hit(f, p)
    },
  },
  fruit: {
    make: things.fruit,
    radius: 3.6,
    reach: 120,
    play(o, p, f) {
      const melon = part(o, 'melon')
      melon.position.y = 1.3 + Math.sin(f.t * 1.6 + p.id) * 0.2
      melon.rotation.z = -p.vLat * 0.1
      melon.rotation.x = Math.sin(f.t * 0.9 + p.id) * 0.2
      // The rest of the salad goes round it.
      for (let i = 0; i < 6; i++) {
        const g = part(o, `f${i}`)
        const a = f.t * (0.7 + 0.1 * (i % 3)) + (i / 6) * TAU + p.id
        const r = 1.7 + 0.24 * Math.sin(f.t + i) + hit(f, p) * 1.2
        g.position.set(
          Math.cos(a) * r,
          Math.sin(a * 1.3 + i) * 0.9,
          Math.sin(a) * r,
        )
        g.rotation.set(f.t * (0.5 + 0.2 * i), f.t * 0.4 + i, f.t * 0.3)
      }
    },
  },
  blob: {
    make: things.blob,
    radius: 3.4,
    reach: 120,
    always: true,
    play(o, p, f) {
      const n = hit(f, p)
      const w = f.t * 2.6 + p.id
      const body = part(o, 'body')
      body.position.y = 1.5 + Math.sin(f.t * 1.1 + p.id) * 0.2
      const wob = 0.07 + n * 0.4
      part(o, 'water').scale.set(
        1 + Math.sin(w) * wob,
        1 + Math.sin(w + 2.1) * wob - n * 0.2,
        1 + Math.sin(w + 4.2) * wob,
      )
      part(o, 'water').rotation.y = f.t * 0.2
      const fish = part(o, 'fish')
      fish.rotation.y = -f.t * 1.5
      fish.rotation.x = Math.sin(f.t * 0.8) * 0.3
    },
  },
  cleaner: {
    make: things.cleaner,
    radius: 3,
    reach: 150,
    play(o, p, f, m) {
      m.b += f.dt
      const body = part(o, 'body')
      body.rotation.z = -p.vLat * 0.05
      body.position.y = Math.sin(f.t * 9) * 0.03
      part(o, 'brushL').rotation.y = -f.t * 9
      part(o, 'brushR').rotation.y = f.t * 9
      part(o, 'lamp').visible = f.t % 0.8 < 0.4
    },
  },
  module: {
    make: things.adrift,
    radius: 6,
    reach: 220,
    play(o, p, f) {
      const body = part(o, 'body')
      body.rotation.z = Math.sin(f.t * 0.9) * 0.16 - p.vLat * 0.02
      body.rotation.x = Math.sin(f.t * 0.6) * 0.12
      body.position.y = 2 + Math.sin(f.t * 1.2) * 0.24
    },
  },
  surfers: {
    make: things.surfers,
    radius: 6,
    reach: 170,
    play(o, _p, f) {
      for (let i = 0; i < 4; i++) {
        const s = part(o, `s${i}`)
        s.position.y = Math.abs(Math.sin(f.t * 8 + i * 0.8)) * 0.24
        s.rotation.x = Math.sin(f.t * 8 + i * 0.8) * 0.05
      }
    },
  },
  wave: {
    make: things.wave(50),
    radius: 28,
    reach: 260,
    play(o, p) {
      // The model lies along the road, whatever way it pushes.
      o.rotation.set(0, -p.yaw + Math.atan2(-5, -15), 0)
      const water = part(o, 'water')
      const run = p.active ? 1 - ease(0.55, 1, p.u) : 0.3 * p.warn
      const up = p.active ? 0.3 + 0.7 * ease(0, 0.3, p.u) : 1
      water.position.x = 6.5 - 10.5 * run * up
      water.position.y = -0.12 + 0.14 * Math.min(1, run * 4)
    },
  },
  ball: { make: things.volley, radius: 3, reach: 200, play: rolling('ball') },
}

// ---- What moves by itself ---------------------------------------------------

export type Show = { a: Actor; play(f: Frame): void }

/** One strip of a belt: ribs of rubber with a bright edge that points ahead. */
function strips(count: number, color: string) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < count; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.rubber
      b.box('#1d222a', 0, 0.05, 0, 7, 0.12, 0.5)
      b.kind = KIND.plain
      b.glow = 0.25
      if (i % 2 === 0)
        for (const s of [-1, 1])
          b.box(color, s * 1.1, 0.07, -0.5, 2.6, 0.1, 0.34, { y: s * -0.5 })
      b.glow = 0
    }).name = `s${i}`
  return root
}

/** Two rubber belts round the carousel, one for each way. */
function belt(
  stage: Stage,
  phone: boolean,
  lat: number,
  speed: number,
  color: string,
): Show {
  const s0 = SEGUNDO.xray + 10
  const s1 = SEGUNDO.carousel - 14
  const long = s1 - s0
  const count = Math.round(long / 3)
  const a = actor(() => strips(count, color), phone, 44)
  const mid = between(stage, (s0 + s1) / 2)
  a.at.set(mid.x, mid.y, mid.z)
  a.reach = 110
  return {
    a,
    play(f) {
      a.live = true
      for (let i = 0; i < count; i++) {
        const o = part(a.rig.root, `s${i}`)
        const d = (((f.t * speed + i * 3) % long) + long) % long
        const p = at(stage.track, s0 + d, lat)
        const q = at(stage.track, s0 + d + 1, lat)
        const { yaw, bank } = between(stage, s0 + d)
        o.position.set(p.x, p.y, p.z)
        o.rotation.order = 'YXZ'
        o.rotation.set(
          Math.atan2(q.y - p.y, 1),
          -yaw + (speed < 0 ? Math.PI : 0),
          -(bank ?? 0) * Math.sign(speed),
        )
        o.scale.setScalar(Math.min(1, d / 2, (long - d) / 2) + 0.001)
      }
    },
  }
}

/** The heavy jet that leaves with the karts between its wheels. */
function heavy(phone: boolean) {
  const a = actor(jet(FLEET[1]), phone, 60)
  a.rig.shine.value = 0.6
  const { root } = a.rig
  const size = 2.37
  return {
    a,
    pose(p: GpHazardPose, f: Frame) {
      if (p.look !== 'heavy') return
      a.live = p.cue || p.active
      if (!a.live) return
      const n = between0(p)
      root.rotation.order = 'YXZ'
      root.scale.setScalar(size)
      // The hazards are its wheels; it hangs between them.
      root.position.set(n.x, p.y, n.z)
      root.rotation.set(0, -p.yaw, 0)
      const high = Math.max(0, p.y - p.ground)
      const nose = ease(SEGUNDO.runway - 50, SEGUNDO.runway + 10, p.s) * 0.17
      const body = part(root, 'body')
      body.rotation.set(nose, 0, high > 4 ? Math.sin(f.t * 0.8) * 0.03 : 0)
      const legs = part(root, 'gear')
      const down = 1 - ease(22, 60, high)
      legs.visible = down > 0.02
      legs.scale.set(1, Math.max(0.02, down), 1)
      legs.position.y = 5.6 * (1 - down)
      part(root, 'beacon').visible = f.t % 0.77 < 0.35
      a.at.copy(root.position)
      a.at.y += 12
    },
  }
}

/** Middle of the road beside a hazard that keeps to one side of it. */
function between0(p: GpHazardPose) {
  const c = Math.cos(p.yaw)
  const n = Math.sin(p.yaw)
  return { x: p.x - c * p.lateral, z: p.z - n * p.lateral }
}

/** Jojo has found out that nothing is as soft as nothing. */
function sleeper(stage: Stage, phone: boolean): Show {
  const a = actor(jojoLoaf, phone, 4)
  const p = between(stage, SEGUNDO.solar + 34)
  const lat = 7.3
  const { root } = a.rig
  a.at.set(p.x - p.nx * lat, p.y + 4.6, p.z - p.nz * lat)
  a.reach = 90
  return {
    a,
    play(f) {
      a.live = true
      root.position.copy(a.at)
      root.position.y += Math.sin(f.t * 0.5) * 0.25
      root.rotation.set(
        Math.sin(f.t * 0.23) * 0.5 + 0.3,
        f.t * 0.16,
        2.6 + Math.sin(f.t * 0.31) * 0.4,
      )
      root.scale.setScalar(1.35)
      nap(root, { mood: 'sleep', t: f.t, dt: f.dt })
    },
  }
}

/** Captain Gil also does docking. He has two wands and strong opinions. */
function gil(stage: Stage, phone: boolean): Show {
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      const inner = gull(far)
      inner.name = 'gull'
      root.add(inner)
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.gloss
        // A crate marked 'fish' to stand on.
        b.box(C.teal, 0, 0.6, 0, 2, 1.2, 1.6)
        b.box('#ffffff', 0, 0.7, -0.82, 1.4, 0.5, 0.05)
        b.kind = KIND.plain
      })
      for (const s of [-1, 1])
        joint(root, s * 1.5, 2.4, -0.3, (b) => {
          b.kind = KIND.gloss
          b.tube('#20262f', 0, -0.2, 0, 0.1, 0, 0.2, 0, 0.1, 10)
          b.glow = 1
          b.tube('#ff7a2f', 0, 0.2, 0, 0.13, 0, 1.5, 0, 0.11, 12)
          b.glow = 0
          b.kind = KIND.plain
        }).name = s < 0 ? 'wandL' : 'wandR'
      return root
    },
    phone,
    5,
  )
  const s = SEGUNDO.launch[1] + 20
  const p = between(stage, s)
  const lat = 9.4
  a.rig.root.position.set(p.x - p.nx * lat, p.y, p.z - p.nz * lat)
  a.rig.root.rotation.y = -p.yaw + Math.PI - 0.5
  a.at.copy(a.rig.root.position)
  a.reach = 160
  return {
    a,
    play(f) {
      a.live = true
      const bird = part(a.rig.root, 'gull')
      bird.position.y = 1.5 + Math.sin(f.t * 1.1) * 0.1
      bird.rotation.x = 0.5
      const beat = Math.sin(f.t * 3.2)
      for (const [s2, arm, tip, wand] of [
        [-1, 'armL', 'tipL', 'wandL'],
        [1, 'armR', 'tipR', 'wandR'],
      ] as const) {
        part(bird, arm).rotation.z = s2 * (0.5 + beat * 0.35)
        part(bird, tip).rotation.z = s2 * (0.3 + beat * 0.3)
        const w = part(a.rig.root, wand)
        w.rotation.z = -s2 * (0.5 + beat * 0.5)
        w.position.y = 2.5 + beat * 0.5
      }
    },
  }
}

export function* cast(stage: Stage, phone: boolean): Steps<Cast> {
  const big = heavy(phone)
  yield 'jet'
  const shows: Show[] = [
    belt(stage, phone, -7.9, 9, '#ffc42e'),
    belt(stage, phone, 7.9, 4, '#ff7a2f'),
  ]
  yield 'belts'
  shows.push(gil(stage, phone), rocket(stage, phone))
  yield 'gil'
  shows.push(sleeper(stage, phone))
  yield 'jojo'
  shows.push(banner(phone))
  yield 'banner'
  if (dressed.has(stage.track)) {
    shows.push(santa(stage, phone))
    yield 'santa'
  }
  shows.push(...(yield* emergency(stage, phone)))
  const worn = gear(phone)
  yield 'gear'
  const base = castRoles(stage.track, phone, roles, {
    actors: [big.a, ...shows.map((o) => o.a), ...worn],
    play(f) {
      for (const o of shows) o.play(f)
    },
  })
  // The teddy sits beside the aisle that his cold blows along.
  const sneeze = stage.track.hazards.find((h) => h.look === 'sneeze')
  const seat = sneeze && between(stage, SEGUNDO.cabin[0] + 30)
  return {
    ...base,
    pose(p, n, f) {
      if (p.look === 'heavy' || p.look === 'gear') return big.pose(p, f)
      if (p.look === 'sneeze' && seat) {
        const lat = 12.2
        p = {
          ...p,
          x: seat.x - seat.nx * lat,
          y: seat.y,
          z: seat.z - seat.nz * lat,
          yaw: seat.yaw - 0.95,
        }
      }
      base.pose(p, n, f)
    },
  }
}
