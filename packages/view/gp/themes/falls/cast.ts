import * as T from 'three'
import { at } from '../../../../gp/track'
import type { GpHazardPose } from '../../../../gp/types'
import { type Actor, type Cast, part, put } from '../../cast'
import { reach } from '../../land'
import { KIND } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import { raise, Trail } from './beast'
import { bigfoot, runner, sprint, stalk } from './bigfoot'
import { falling, swell } from './cascade'
import {
  cones,
  eagle,
  HELD,
  pitch,
  pitchers,
  school,
  stoop,
  swim,
} from './critters'
import { herd, trot } from './elk'
import { guard, ranger } from './ranger'
import { barrier, chug, drone, railway, rollers, saw } from './rolling'
import { alive } from './life'
import { DOCK, perchOf } from './bridge'
import { greet, hosts } from './hosts'
import { ottos } from './pups'
import { river } from './run'

const HALF = Math.PI / 2
const CAR = 8

// ---- Fixed parts ----------------------------------------------------------

/** Rails, vents, the squirrels' rope and the flume's trough. */
export function* fixtures({ track, plot }: Stage): Steps<void> {
  const rail = track.hazards.find((h) => h.kind === 'train')!
  const p = track.samples[rail.s / 2]
  plot.at(rail.s).forEach((b, level) => {
    const far = level === 1
    b.place(p.x, p.y, p.z, p.yaw)
    const l = -reach(p, -1)
    const r = reach(p, 1)
    b.kind = KIND.rock
    b.box('#8d8580', (l - 62) / 2, -0.16, 0, 62 + l, 0.5, 4.4)
    b.box('#8d8580', (r + 62) / 2, -0.16, 0, 62 - r, 0.5, 4.4)
    b.kind = KIND.wood
    const step = far ? 4 : 1.3
    for (let x = -61; x <= 61; x += step)
      if (x < l || x > r) b.box('#7a4a2c', x, 0.12, 0, 0.42, 0.12, 3)
    b.box('#c98d52', (l + r) / 2, 0.03, 0, r - l, 0.1, 3.2)
    b.kind = KIND.plain
    for (const z of [-0.95, 0.95]) b.box('#c3ccd8', 0, 0.2, z, 124, 0.13, 0.15)
    // Warning paint before the crossing.
    if (!far)
      for (const z of [2.6, -2.6])
        b.box('#fff3dc', (l + r) / 2, 0.03, z, r - l - 1, 0.03, 0.4)
    b.home()
  })
  yield 'rails'
  for (const h of track.hazards) {
    yield 'fixtures'
    const q = track.samples[Math.round(h.s / 2) % track.samples.length]
    const l = -reach(q, -1)
    const r = reach(q, 1)
    if (h.kind === 'curtain' && h.periodTicks > 1)
      // Steam vents on both sides of the road.
      plot.both(h.s, (b) => {
        for (const lat of [l - 0.2, r + 0.2]) {
          b.place(
            q.x - q.nx * lat,
            q.y - q.ny * lat - 0.2,
            q.z - q.nz * lat,
            h.s + lat,
          )
          b.kind = KIND.rock
          // Hot water built these: rims of crust, one on the other.
          for (let i = 0; i < 9; i++) {
            const a = i * 2.4 + h.s
            const r = 0.75 + 0.5 * (i / 9)
            const w = 0.62 - 0.3 * (i / 9)
            b.lump(
              ['#9a8d86', '#b8a489', '#83787c'][i % 3],
              Math.cos(a) * r,
              0.42 - 0.3 * (i / 9),
              Math.sin(a) * r,
              w,
              w * (0.8 + 0.3 * (i % 2)),
              w,
              i + h.s,
              2,
              ['#e2c86a', '#cfe0c0', '#e8a65a'][i % 3],
            )
          }
          b.glow = 0.5
          b.cone('#dff6ff', 0, 0.1, 0, 0.6, 0.3, 6)
          b.glow = 0
          b.home()
          b.kind = KIND.plain
        }
      })
    if (h.kind === 'curtain' && h.periodTicks === 1)
      // The mill's old trough leaks from end to end.
      plot.at(h.s).forEach((b, level) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.kind = KIND.wood
        const wide = r - l + 3
        const mid = (l + r) / 2
        b.box('#8a5232', mid, 6.15, -0.55, wide, 0.24, 1.3)
        for (const z of [0.02, -1.14])
          b.box('#b97c44', mid, 6.6, z, wide, 0.8, 0.18)
        for (const x of [l - 1.2, r + 1.2]) {
          b.box('#7d5233', x, 3.4, -0.55, 0.5, 7.4, 0.5)
          if (level === 0)
            b.box('#8a5232', x, 5.2, -0.55, 0.3, 2.6, 0.3, {
              z: x < 0 ? -0.7 : 0.7,
            })
        }
        if (level === 0)
          for (let x = l + 1.5; x < r; x += 3)
            b.box('#3a2f35', x, 6.6, -0.55, 0.2, 0.95, 1.5)
        b.kind = KIND.plain
        b.wet = 1
        b.box('#8fd6e8', mid, 6.82, -0.56, wide - 0.4, 0.04, 0.95)
        b.wet = 0
        b.home()
      })
    if (h.kind === 'geyser')
      plot.at(h.s)[0].place(q.x - q.nx * h.b, q.y, q.z - q.nz * h.b)
    if (h.kind === 'geyser') {
      const b = plot.at(h.s)[0]
      b.wet = 1
      b.kind = KIND.rock
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        const w = 0.55 + 0.35 * Math.abs(Math.sin(i * 2.3))
        const r = h.c * (0.92 + 0.1 * Math.sin(i * 4.1))
        b.lump(
          ['#a07a62', '#b98f6a', '#8d7a6c'][i % 3],
          Math.cos(a) * r,
          0.04,
          Math.sin(a) * r,
          w * 1.15,
          w * 0.62,
          w * 1.15,
          i + h.s,
          2,
          ['#e8c48a', '#d9b98a', '#f0a860'][i % 3],
        )
      }
      b.wet = 0
      b.kind = KIND.plain
      b.home()
    }
    if (h.kind === 'pinecone')
      plot.both(h.s, (b) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.kind = KIND.wood
        for (const x of [l - 2.6, r + 2.6])
          b.tube('#8a5232', x, -1, 0, 0.45, x, 11.4, 0, 0.3, 6)
        b.tube('#e8c58a', l - 2.6, 10.4, 0, 0.09, 0, 9.5, 0, 0.09, 4, false)
        b.tube('#e8c58a', 0, 9.5, 0, 0.09, r + 2.6, 10.4, 0, 0.09, 4, false)
        b.kind = KIND.plain
        // Bunting, so that the rope is seen from afar.
        for (let i = 0; i < 9; i++) {
          const x = l + ((r - l) * (i + 0.5)) / 9
          b.box(
            ['#e5382f', '#ffc531', '#fff3dc'][i % 3],
            x,
            9.36 + Math.abs(x) * 0.07,
            0,
            0.5,
            0.5,
            0.05,
            { z: 0.78 },
          )
        }
        b.home()
      })
    if (h.kind === 'flume')
      plot.at(h.s).forEach((b, level) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.kind = KIND.wood
        // The log leaves one chute and drops into the other.
        for (const [x, up, tip] of [
          [l - 4.4, 1.4, -0.34],
          [r + 4, 0, -0.16],
        ]) {
          b.box('#b97c44', x, up, 0, 8, 0.3, 4.4, { z: tip })
          for (const z of [-2.2, 2.2])
            b.box('#8a5232', x, up + 0.6, z, 8, 1.3, 0.3, { z: tip })
          if (level === 0)
            for (const z of [-2, 2]) b.box('#7d5233', x - 1, -1, z, 0.4, 5, 0.4)
        }
        b.home()
        b.kind = KIND.plain
      })
    if (h.kind === 'saw')
      plot.both(h.s, (b) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.box('#1d2333', h.c, 0.03, 0, h.a * 2 + 1.2, 0.05, 0.5)
        for (let i = 0; i < 7; i++)
          b.box(
            '#ffc531',
            h.c + (i - 3) * ((h.a * 2) / 6),
            0.035,
            0.7,
            0.8,
            0.05,
            0.3,
          )
        b.home()
      })
  }
}

// ---- Motion ----------------------------------------------------------------

/** Makes one actor after the other, a piece at a time. */
function* troupe<K extends string>(
  phone: boolean,
  makers: Record<K, readonly [(far: boolean) => T.Group, number]>,
): Steps<Record<K, Actor>> {
  const made = {} as Record<K, Actor>
  for (const key in makers)
    made[key] = yield* raise(makers[key][0], phone, makers[key][1], key)
  return made
}

export function* cast(stage: Stage, phone: boolean): Steps<Cast> {
  const { track } = stage
  const life = yield* alive(stage, phone)
  const dogs = yield* ottos(stage, phone)
  const fish = yield* river(stage, phone)
  const veils = yield* falling(track, stage.land, phone)
  const flumeDef = track.hazards.find((h) => h.kind === 'flume')!
  const logDef = track.hazards.find((h) => h.kind === 'log')!
  const roles = yield* troupe(phone, {
    train: [railway, 26],
    gate: [barrier, 16],
    ranger: [ranger, 3],
    logs: [rollers(3, logDef.c, 1.9), 16],
    pinecones: [cones, 18],
    squirrels: [pitchers, 16],
    elk: [herd, 14],
    bigfoot: [bigfoot, 5],
    runner: [runner, 8],
    eagle: [eagle, 5],
    salmonA: [school, 5],
    salmonB: [school, 5],
    flume: [rollers(1, flumeDef.c, 2), 5],
    saw: [saw, 3],
    drone: [drone, 3],
    hosts: [hosts, 4],
  })
  // A driver whom he overtakes looks through him, not at his fur.
  roles.runner.lens = 5.2
  // Steve and Mary look at those who come up the trestle.
  const dock = perchOf(stage, DOCK, -1)
  const pair = roles.hosts.rig.root
  pair.position.set(dock.x, dock.y + 0.03, dock.z)
  pair.rotation.y = 2.5 - dock.yaw
  pair.scale.setScalar(1.55)
  roles.hosts.at.copy(pair.position)
  roles.hosts.reach = 120
  const steps = new Map<string, { x: number; z: number; d: number }>()
  const stride = (key: string, x: number, z: number) => {
    let s = steps.get(key)
    if (!s) steps.set(key, (s = { x, z, d: 0 }))
    const d = Math.hypot(x - s.x, z - s.z)
    if (d < 6) s.d += d
    s.x = x
    s.z = z
    return s.d
  }
  const foot = { ring: -1, lateral: 0, turn: Math.PI, yaw: new Trail() }
  foot.yaw.v = Math.PI
  // The gates and the squirrels stay where they are.
  const crossing = track.hazards.find((h) => h.kind === 'train')!
  for (let g = 0; g < 2; g++) {
    const post = part(roles.gate.rig.root, `post${g}`)
    const q = track.samples[Math.round((crossing.s - 5) / 2)]
    const side = g ? 1 : -1
    const lat = side * (reach(q, side) + 0.8)
    post.position.set(q.x - q.nx * lat, q.y - 0.3, q.z - q.nz * lat)
    post.rotation.y = -q.yaw
  }
  roles.gate.at.copy(part(roles.gate.rig.root, 'post0').position)
  const late = { id: -1, x: 0, z: 0, yaw: 0, hurt: 0 }
  const hands = [0, 0, 0]
  const throws = track.hazards.filter((h) => h.kind === 'pinecone')
  throws.forEach((h, i) => {
    const o = roles.squirrels.rig.root.children[i]
    const q = at(track, h.s, h.a)
    o.position.set(q.x, q.y + 9.42 + Math.abs(h.a) * 0.07, q.z)
    // Face the drivers who are coming.
    o.rotation.y = Math.PI - q.yaw
  })
  roles.squirrels.at.copy(roles.squirrels.rig.root.children[1].position)
  roles.pinecones.at.copy(roles.squirrels.at)

  function onTrain(p: GpHazardPose, tick: number, t: number) {
    const a = roles.train
    a.live = p.cue || p.active
    a.at.set(p.x, p.y, p.z)
    a.radius = p.halfLength + 6
    const o = a.rig.root
    o.position.set(
      p.x + Math.sin(p.yaw) * (p.trainOffset ?? 0),
      p.y + 0.26,
      p.z - Math.cos(p.yaw) * (p.trainOffset ?? 0),
    )
    a.at.copy(o.position)
    o.rotation.y = -p.yaw
    const cars = Math.round((p.halfLength * 2) / CAR) - 1
    part(o, 'engine').position.z = -p.halfLength + CAR / 2
    for (let i = 0; i < 5; i++) {
      // The caboose always comes last.
      const slot = i === 4 ? cars : i + 1
      const car = part(o, `car${i}`)
      car.visible = i === 4 || i + 1 < cars
      car.position.z = -p.halfLength + CAR / 2 + slot * CAR
      car.rotation.z = Math.sin(t * 7 + i) * 0.012
    }
    chug(o, p.trainOffset ?? 0, t)
    const shut = p.cue || p.active ? (p.gateClosure ?? 0) : 0
    const flash = Math.floor(tick / 18) % 2
    roles.gate.live = true
    for (let g = 0; g < 2; g++) {
      const post = part(roles.gate.rig.root, `post${g}`)
      part(post, 'arm').rotation.z = (1 - shut) * 1.36 * (g ? -1 : 1)
      for (let k = 0; k < 2; k++)
        part(post, `lamp${k}`).visible = (p.cue || p.active) && flash === k
    }
  }

  return {
    actors: [
      ...Object.values(roles),
      ...life.actors,
      ...dogs.actors,
      ...fish.actors,
      ...veils,
    ],
    idle(f) {
      for (const a of veils) a.live = true
      // The river rises with the shower on the second lap.
      swell(f.lap === 2 ? 1.14 : 1)
      roles.hosts.live = true
      greet(pair, f)
      life.play(f)
      dogs.play(f)
      fish.play(f)
    },
    pose(p, nth, f) {
      const { tick, t, dt, on } = f
      const seen = p.active || p.cue
      switch (p.kind) {
        case 'train':
          onTrain(p, tick, t)
          break
        case 'ranger': {
          const a = roles.ranger
          a.live = true
          a.at.set(p.x, p.y, p.z)
          put(a.rig.root, p, Math.PI)
          guard(a.rig.root, p, f)
          break
        }
        case 'log':
        case 'flume': {
          const flume = p.kind === 'flume'
          const a = flume ? roles.flume : roles.logs
          const o = a.rig.root.children[flume ? 0 : nth]
          o.visible = seen
          put(o, p)
          // Rolls sideways: its axle points along the road.
          o.rotation.y = -p.yaw + HALF
          if (flume) o.position.y += p.active ? 0.2 : 1.1
          const roll = o.children[0]
          roll.rotation.x = -p.lateral / p.radius
          if (p.cue) {
            o.position.y += Math.abs(Math.sin(t * 14)) * 0.14
            roll.rotation.x += Math.sin(t * 20) * 0.1
          }
          if (seen) a.live = true
          if (nth === 1 || flume) a.at.copy(o.position)
          break
        }
        case 'pinecone': {
          const o = roles.pinecones.rig.root.children[nth]
          const thrower = roles.squirrels.rig.root.children[nth]
          o.visible = seen
          put(o, p)
          // Out of its hands at first, and then where the race says it is.
          const held = (hands[nth] = p.cue
            ? thrower.position.y + HELD - p.y - 0.6
            : hands[nth] * Math.exp(-dt * 11))
          o.position.y += held
          const spin = o.children[0].rotation
          if (p.cue) spin.set(0, t * 2, 0.12 * Math.sin(t * 31))
          else spin.set(-t * 11, nth, 0)
          o.scale.setScalar(1.3)
          roles.squirrels.live = true
          pitch(thrower, p, f, nth)
          if (seen) roles.pinecones.live = true
          break
        }
        case 'elk': {
          const o = roles.elk.rig.root.children[nth]
          o.visible = seen
          put(o, p)
          trot(o, p, f, nth, stride(`elk${nth}`, p.x, p.z))
          if (seen) roles.elk.live = true
          if (nth === 0) roles.elk.at.set(p.x, p.y, p.z)
          break
        }
        case 'bigfoot': {
          // Between his walks he hides beside the road, behind two twigs.
          const a = roles.bigfoot
          a.live = on
          const o = a.rig.root
          a.at.set(p.x, p.y, p.z)
          put(o, p)
          const way = p.lateral - foot.lateral
          foot.lateral = p.lateral
          if (Math.abs(way) > 1e-4 && Math.abs(way) < 1)
            foot.turn = Math.PI + (way < 0 ? -1 : 1) * HALF * 0.86
          else if (!p.active || p.lateral < 3.1) foot.turn = Math.PI
          // Towards the drivers, whatever else he does.
          o.rotation.y = -p.yaw + foot.yaw.to(foot.turn, dt, 6)
          stalk(o, p, f, { far: stride('foot', p.x, p.z) }, foot.ring)
          break
        }
        case 'escort': {
          // Home with the town's tree, faster than he looks.
          const a = roles.runner
          // He runs for two hazards by turns. Whoever is on the road comes first.
          if (late.id === p.id && !seen) {
            late.id = -1
            a.live = false
          }
          if (!seen || (p.cue && late.id >= 0 && late.id !== p.id)) break
          if (late.id !== p.id) {
            late.x = p.x
            late.z = p.z
          }
          late.id = p.id
          a.live = true
          const o = a.rig.root
          const [dx, dz] = [p.x - late.x, p.z - late.z]
          const step = Math.hypot(dx, dz)
          if (step > 0.02 && step < 4) {
            const turn = Math.atan2(dx, -dz) - late.yaw
            late.yaw +=
              Math.atan2(Math.sin(turn), Math.cos(turn)) *
              (1 - Math.exp(-dt * 9))
          } else if (p.cue) late.yaw = p.yaw + HALF * 0.7
          late.x = p.x
          late.z = p.z
          // Beside the road he runs on the grass, whatever the road does.
          const q = stage.sample(p.s)
          const off = Math.min(
            1,
            Math.max(0, Math.abs(p.lateral) - reach(q, p.lateral)) / 3,
          )
          const grass = stage.land.height(p.x, p.z)
          const air = p.y - p.ground
          a.at.set(p.x, p.y + 3, p.z)
          o.position.set(p.x, p.ground + (grass - p.ground) * off + air, p.z)
          o.rotation.y = -late.yaw
          o.scale.setScalar(1.12)
          late.hurt = Math.max(f.struck?.(p.id) ?? 0, late.hurt - dt / 1.2)
          sprint(o, f, {
            far: p.active ? p.turn : 0,
            warn: p.cue ? p.warn : 1,
            air,
            hurt: late.hurt,
          })
          break
        }
        case 'stomp':
          foot.ring = p.active ? (p.radius - 1) / 11 : -1
          break
        case 'eagle': {
          const a = roles.eagle
          a.live = on
          const o = a.rig.root
          a.at.set(p.x, p.y, p.z)
          put(o, p)
          stoop(o, p, f)
          break
        }
        case 'salmon': {
          const a = nth ? roles.salmonB : roles.salmonA
          a.live = seen
          const o = a.rig.root
          a.at.set(p.x, p.y, p.z)
          put(o, p)
          o.children.forEach((one, i) => swim(one, f, i + nth * 2, 1))
          break
        }
        case 'saw': {
          const a = roles.saw
          a.live = on
          a.at.set(p.x, p.y, p.z)
          put(a.rig.root, p)
          part(a.rig.root, 'blade').rotation.x = -t * 17
          break
        }
        case 'drone': {
          const a = roles.drone
          a.live = true
          a.at.set(p.x, p.y, p.z)
          put(a.rig.root, p, Math.sin(t * 0.6) * 0.5)
          a.rig.root.position.y += Math.sin(t * 1.7) * 0.3
          a.rig.root.children.forEach((o) => {
            if (o.name === 'rotor') o.rotation.y = t * 30
          })
          break
        }
      }
    },
  }
}
