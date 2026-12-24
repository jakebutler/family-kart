// Who plays which hazard, and what moves by itself.
import type * as T from 'three'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { sampleAt } from '../../course'
import { type Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import type { Frame } from '../../theme'
import {
  band,
  brush,
  cow,
  crown,
  ducks,
  geese,
  greenOlive,
  monster,
  orange,
  PLAYERS,
  porch,
  rolling,
  runaway,
  spin,
  TAU,
  tractor,
  train,
  tumble,
  WAGON,
  WAGONS,
} from './actors'
import { MACHINES, pots, PUMP } from './grove'
import { wellAt } from './hall'
import { COUNTY, railway, TRACK } from './hay'
import {
  ARROWS,
  arrows,
  chain,
  HOOKS,
  huggers,
  machineRoles,
  reamer,
  ROLLERS,
  rollers,
} from './machines'
import { TOWER } from './models'
import { chew, LIPS, packerRig } from './packer'
import { patches } from './patches'
import { ORANGE, RED, WHITE } from './place'
import { mallet, MALLETS } from './play'
import { brew, GLASS, pour, PRESS } from './squeezer'
import { drifts, frames, SNOWY } from './snow'
import { pressOf, sinceDinner } from './squash'
import { HOUSE_AT, lot, TOWER_AT } from './street'
import { floorAt, roadSite } from './sweep'
import { tankWater } from './waters'
import { HUB, MACHINE, truck } from './works'

/** Smoothly turns `from` toward an angle. */
function toward(from: number, to: number, u: number) {
  let d = (to - from) % TAU
  if (d > Math.PI) d -= TAU
  if (d < -Math.PI) d += TAU
  return from + d * Math.min(1, u)
}

const legs = (o: T.Object3D, turn: number, swing: number) => {
  for (let i = 0; i < 4; i++)
    part(o, `leg${i}`).rotation.x =
      Math.sin(turn + (i % 3 ? Math.PI : 0)) * swing
}

const roles: Record<string, Role> = {
  ...machineRoles,
  band: {
    make: band,
    radius: 7,
    reach: 150,
    play(o, p, f, m) {
      // The band wheels round at either end instead of flipping over.
      m.a = toward(m.a, p.vAlong < 0 ? Math.PI : 0, f.dt * 2.5)
      o.rotation.y = -(p.vAlong < 0 ? p.yaw - Math.PI : p.yaw) + m.a
      PLAYERS.forEach((_, i) => {
        const g = part(o, `m${i}`)
        const beat = f.t * 7 + (i % 2) * Math.PI
        g.position.y = Math.abs(Math.sin(beat)) * 0.14
        g.rotation.z = Math.sin(beat) * 0.07
      })
    },
  },
  tower: {
    make: runaway,
    radius: 5.5,
    play(o, p, _f, m) {
      o.rotation.y = -p.yaw
      const g = part(o, 'fruit')
      g.rotation.x = -m.far / 3.7
      g.position.y = 3.7 + Math.abs(Math.sin(m.far / 7.4)) * 0.3
    },
  },
  brush: {
    make: brush,
    radius: 6,
    reach: 70,
    always: true,
    play(o, _p, f) {
      part(o, 'arm').position.y = 0.75 + Math.sin(f.t * 9) * 0.03
    },
  },
  loose: {
    make: rolling(0.95, (b, far) => orange(b, far, 0.95)),
    radius: 1.6,
    reach: 90,
    play: spin,
  },
  orange: {
    make: monster(1.9, true),
    radius: 3,
    lens: 4,
    reach: 190,
    play: tumble,
  },
  baby: {
    make: monster(1, false),
    radius: 1.6,
    lens: 3,
    reach: 120,
    play: tumble,
  },
  fruit: {
    make: rolling(0.85, (b, far) => orange(b, far, 0.85)),
    radius: 1.5,
    reach: 110,
    play: spin,
  },
  olive: {
    make: rolling(1.75, (b, far) => {
      const from = b.pos.length
      greenOlive(b, far)
      b.rework(from, (v) => v.multiplyScalar(0.74))
    }),
    radius: 3,
    lens: 4.4,
    reach: 190,
    play: spin,
  },
  ducks: {
    make: ducks,
    radius: 4,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      // They turn round on the pavement, and always in single file.
      m.a = toward(m.a, p.vLat > 0 ? -Math.PI / 2 : Math.PI / 2, f.dt * 3)
      o.rotation.y = -(p.yaw - Math.PI) + m.a
      for (let i = 0; i < 6; i++) {
        const g = part(o, `d${i}`)
        g.rotation.z = Math.sin(f.t * 9 + i * 1.3) * 0.16
        g.position.y = Math.abs(Math.sin(f.t * 9 + i * 1.3)) * 0.1
      }
    },
  },
  cow: {
    make: cow,
    radius: 3.2,
    lens: 4.4,
    reach: 130,
    always: true,
    play(o, p, f, m) {
      m.a = toward(m.a, p.vLat > 0 ? -Math.PI / 2 : Math.PI / 2, f.dt * 2.2)
      o.rotation.y = -p.yaw + m.a + Math.PI * 2
      part(o, 'cow').rotation.y = Math.PI
      legs(o, m.far * 2.4, 0.4)
      const head = part(o, 'head')
      head.rotation.y = Math.sin(f.t * 0.9) * 0.35
      head.rotation.x = Math.sin(f.t * 6) * 0.06
      // Dinner! They hop on the spot, all of them.
      const u = sinceDinner(f.t)
      const glad = u < 6 ? Math.min(1, 6 - u) : 0
      part(o, 'cow').position.y =
        Math.abs(Math.sin(f.t * 7 + p.id)) * 0.8 * glad
      if (glad) head.rotation.x = -0.5 * glad
    },
  },
  tractor: {
    make: tractor,
    radius: 6,
    reach: 150,
    play(o, _p, f, m) {
      const r = [0.95, 0.95, 0.5, 0.5, 0.55, 0.55]
      r.forEach((v, i) => (part(o, `w${i}`).rotation.x = m.far / v))
      part(o, 'rig').rotation.z = Math.sin(f.t * 8) * 0.012
      part(o, 'hitch').rotation.y = Math.sin(f.t * 1.5) * 0.24
      part(o, 'hitch').rotation.z = Math.sin(f.t * 3 + 1) * 0.05
    },
  },
}

/** Blades of the wind machines, and the wheel of the pump. */
function blades(far: boolean) {
  const root = joint(null, 0, 0, 0)
  MACHINES.forEach((_, i) => {
    const head = joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      b.box('#e5b53a', 0, 0, -0.2, 0.8, 0.8, 1.7)
      b.tube('#c9992a', 0, 0, 0.5, 0.26, 0, 0, 1.05, 0.2, 7)
    })
    head.name = `head${i}`
    joint(head, 0, 0, 1, (b) => {
      b.kind = KIND.gloss
      for (const s of [-1, 1]) {
        b.box(WHITE, 0, s * 1.75, 0, 0.62, 3.3, 0.1, { y: s * 0.5 })
        b.box(RED, 0, s * 3.5, 0, 0.56, 0.7, 0.12, { y: s * 0.5 })
      }
      ball(b, '#c9992a', 0, 0, 0.05, 0.36, undefined, 8, 5)
    }).name = `prop${i}`
  })
  const vane = joint(root, 0, 0, 0, (b) => {
    b.box('#5d6875', 0, 0, -1.6, 0.16, 0.16, 3.4)
    b.box(RED, 0, 0.1, -3.9, 0.1, 1.7, 2.2)
    b.box(WHITE, 0, 0.1, -3.9, 0.14, 0.5, 2.24)
  })
  vane.name = 'vane'
  joint(vane, 0, 0, 0.5, (b) => {
    const n = far ? 8 : 14
    b.kind = KIND.gloss
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU
      b.box(
        k % 2 ? '#dfe7ea' : ORANGE,
        Math.sin(a) * 2,
        Math.cos(a) * 2,
        0,
        0.62,
        2.3,
        0.07,
        { z: -a, y: 0.3 },
      )
    }
    ball(b, RED, 0, 0, 0.1, 0.4, undefined, 7, 4)
  }).name = 'rotor'
  return root
}

const HEAT = ['#fff3c4', '#ffdf73', '#ffbe35', '#ff9620', '#ff6d14', '#f04c10']

/** One lick of flame: round below, drawn out and bent at the tip. */
function tongue(
  b: Bag,
  x: number,
  y: number,
  z: number,
  r: number,
  tall: number,
  seed: number,
  n: number,
  lean = 0,
) {
  const from = b.pos.length
  lathe(
    b,
    (ring) => HEAT[ring] ?? HEAT[5],
    0,
    0,
    0,
    [
      [r * 0.55, -0.08],
      [r * 0.95, tall * 0.12],
      [r, tall * 0.28],
      [r * 0.78, tall * 0.48],
      [r * 0.46, tall * 0.68],
      [r * 0.2, tall * 0.86],
      [0, tall],
    ],
    n,
  )
  const way = seed * 2.4
  b.rework(from, (v) => {
    const u = Math.max(0, v.y / tall)
    const bend = Math.sin(u * 4 + seed) * 0.13 * u
    v.set(
      x + v.x + lean * u + Math.cos(way) * bend,
      y + v.y,
      z + v.z + Math.sin(way) * bend,
    )
  })
}

/** Fire in every smudge pot. Only the frost night lights them. */
const flames = (list: readonly Site[], at: Site) => () => {
  const root = joint(null, 0, 0, 0)
  for (let k = 0; k < 4; k++)
    joint(root, 0, 0, 0, (b) => {
      b.glow = 0.95
      list.forEach((q, i) => {
        if (i % 4 !== k) return
        const [x, y, z] = [q.x - at.x, q.y - at.y + 1.5, q.z - at.z]
        tongue(b, x, y, z, 0.27, 1.25, i, 10)
        for (const e of [-1, 1])
          tongue(
            b,
            x + e * 0.13,
            y,
            z + (hash(i + e) - 0.5) * 0.2,
            0.16,
            0.62 + hash(i * 3 + e) * 0.25,
            i + e * 3,
            7,
            e * 0.2,
          )
      })
      b.glow = 0
    }).name = `f${k}`
  return root
}

const lorry = (far: boolean) => {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b: Bag) => truck(b, far)).name = 'truck'
  return root
}

/** Places along the road every half metre, for things that ride along it. */
function line(stage: Stage, s0: number, s1: number, lat: number, up: number) {
  const n = Math.ceil((s1 - s0) * 2)
  const at = Array.from({ length: n + 1 }, (_, i) => {
    const p = sampleAt(stage.track, s0 + i / 2)
    return [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat] as const
  })
  return (
    o: T.Object3D,
    d: number,
    home: { x: number; y: number; z: number },
  ) => {
    const u = Math.max(0, Math.min(n - 1.001, d * 2))
    const i = Math.floor(u)
    const [p, q] = [at[i], at[i + 1]]
    const k = u - i
    o.position.set(
      p[0] + (q[0] - p[0]) * k - home.x,
      p[1] + (q[1] - p[1]) * k - home.y,
      p[2] + (q[2] - p[2]) * k - home.z,
    )
    const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    o.rotation.set(
      Math.atan2(dy, Math.hypot(dx, dz)),
      Math.atan2(-dx, -dz),
      0,
      'YXZ',
    )
  }
}

export function cast(stage: Stage, phone: boolean): Cast {
  const { track, land } = stage
  const mine: { a: Actor; play(f: Frame, o: T.Object3D): boolean | void }[] = []
  const stand = (
    make: (far: boolean) => T.Group,
    radius: number,
    at: { x: number; y: number; z: number; yaw: number },
    play: (f: Frame, o: T.Object3D) => boolean | void,
    reach?: number,
  ) => {
    const a = { ...actor(make, phone, radius), reach }
    a.rig.root.position.set(at.x, at.y, at.z)
    a.rig.root.rotation.y = -at.yaw
    a.at.set(at.x, at.y, at.z)
    mine.push({ a, play })
  }

  // ---- The packing house
  const well = wellAt(stage)
  const hall = { x: well.x, y: 30, z: well.z, yaw: 0 }
  const [e0, e1] = [198, 330]
  const fast = line(stage, e0, e1, 7.3, 0.06)
  const slow = line(stage, e0, e1, -7.3, 0.06)
  const long = e1 - e0
  stand(
    arrows,
    70,
    hall,
    (f, o) => {
      const gap = long / ARROWS
      for (let i = 0; i < ARROWS; i++) {
        fast(part(o, `e${i}`), (i * gap + f.t * 7) % long, hall)
        slow(part(o, `n${i}`), (i * gap + f.t * 1.4) % long, hall)
      }
    },
    70,
  )
  const hooks = line(stage, 206, 326, -11.5, 4.7)
  stand(
    chain,
    70,
    hall,
    (f, o) => {
      for (let i = 0; i < HOOKS; i++) {
        const g = part(o, `h${i}`)
        hooks(g, (i * (118 / HOOKS) + f.t * 3.2) % 118, hall)
        g.rotation.x = Math.sin(f.t * 2.4 + i) * 0.08
        g.rotation.z = Math.sin(f.t * 1.9 + i * 2) * 0.07
      }
    },
    60,
  )
  stand(
    rollers,
    24,
    { ...well, yaw: 0 },
    (f, o) => {
      for (let i = 0; i < ROLLERS; i++) {
        const u = (i / ROLLERS + f.t * 0.045) % 1
        const a = u * 3.6 * TAU
        const g = part(o, `o${i}`)
        g.position.set(
          Math.cos(a) * 5.8,
          29 * (1 - u) + 1 + hash(i) * 0.2,
          Math.sin(a) * 5.8,
        )
        g.rotation.set(f.t * 5 + i, 0, a)
      }
    },
    90,
  )
  stand(
    packerRig,
    15,
    roadSite(stage, LIPS),
    (f, o) => {
      const p = pressOf(track)
      chew(o, f.boarded?.(0) ?? Infinity, f.t, p.hungry)
    },
    130,
  )

  // ---- The xylophone
  MALLETS.forEach(({ s, side, color }, i) => {
    const p = sampleAt(track, s)
    const lat = side * ((side < 0 ? p.leftW : p.rightW) + 0.5)
    stand(
      mallet(color),
      6,
      roadSite(stage, s, lat, floorAt(p, lat) + 0.6),
      (f, o) => {
        // Up slowly, down at once, and a little bounce.
        const u = (f.t * 0.9 + i * 0.25) % 1
        const up =
          u < 0.7 ? 0.25 + 0.75 * Math.sin((u / 0.7) * (Math.PI / 2)) : 0
        const hit = u >= 0.7 ? Math.abs(Math.cos((u - 0.7) * 16)) * (1 - u) : 0
        const arm = part(o, 'arm')
        arm.rotation.y = side < 0 ? Math.PI : 0
        arm.rotation.z = -(up + hit * 0.7) * side + side * 0.3
      },
      150,
    )
  })

  // ---- The juicer
  const press = roadSite(stage, PRESS.s, 0, PRESS.up)
  stand(reamer, 24, press, (f, o) => {
    part(o, 'reamer').rotation.y = f.t * 2.4
    // It hangs high, comes down on whoever rolls in, and bounces back up.
    const { near, since } = pressOf(track)
    const idle = 0.12 + Math.sin(f.t * 1.7) * 0.08
    const kick = since < 0.5 ? 1 - since / 0.5 : 0
    const down = Math.min(1, Math.max(idle, near * 1.15, kick))
    const half = part(o, 'half')
    half.position.y =
      8.4 - down * 5.6 + (down > 0.8 ? Math.sin(f.t * 40) * 0.09 : 0)
    half.rotation.set(
      Math.sin(f.t * 5) * 0.05 * down,
      -f.t * 0.8 * down,
      Math.cos(f.t * 5) * 0.05 * down,
    )
  })

  stand(
    huggers,
    12,
    roadSite(stage, PRESS.s),
    (f, o) => {
      const { near, since } = pressOf(track)
      const tight = Math.max(near * 1.1, since < 0.35 ? 1 : 0)
      for (const e of [-1, 1]) {
        const g = part(o, e < 0 ? 'left' : 'right')
        g.position.x = e * (6.3 - Math.min(1, tight) * 1.9)
        g.rotation.y = e * f.t * (5 + tight * 9)
      }
    },
    150,
  )

  // The glass fills up kart by kart, and the last ones make it run over.
  let level = 0.4
  let over = 0
  stand(
    brew,
    14,
    stage.site(GLASS.s, GLASS.lat),
    (f, o) => {
      const { count, was } = pressOf(track)
      const rounds = count / Math.max(1, was.length)
      const drunk = Math.max(rounds, f.lap - 1) / 3
      const want = Math.min(1, 0.4 + drunk * 0.62)
      if (want < level - 0.1) level = want
      level += (want - level) * Math.min(1, f.dt * 1.4)
      over = want < 1 ? 0 : Math.min(1, over + f.dt * 0.12)
      pour(o, level, over, f.t)
    },
    320,
  )

  // ---- The town
  const top = lot(stage, TOWER_AT.s, TOWER_AT.lat)
  stand(
    crown,
    8,
    { ...top, y: top.y + TOWER.high + TOWER.r * 0.86 },
    (f, o) => {
      if (f.lap >= 3) return false
      // It breathes in its sleep, and wobbles on the second lap.
      const g = part(o, 'fruit')
      g.rotation.z = Math.sin(f.t * 1.4) * (f.lap === 2 ? 0.075 : 0.015)
      g.rotation.y = Math.sin(f.t * 0.5) * 0.12
      g.scale.y = 1 + Math.sin(f.t * 1.1) * 0.012
    },
  )
  const house = lot(stage, HOUSE_AT.s, HOUSE_AT.lat)
  const [d, out] = [-4.1, 2.2]
  stand(
    porch,
    4,
    {
      x: house.x + Math.cos(house.yaw) * d - Math.sin(house.yaw) * out,
      y: house.y + 0.95,
      z: house.z + Math.sin(house.yaw) * d + Math.cos(house.yaw) * out,
      yaw: house.yaw,
    },
    (f, o) => {
      part(o, 'swing').rotation.x = Math.sin(f.t * 1.6) * 0.16
      part(o, 'bill').rotation.z = 0.15 + Math.sin(f.t * 6) * 0.4
      part(o, 'carolyn').rotation.z = -0.15 + Math.sin(f.t * 6 + 1) * 0.4
    },
    90,
  )

  // ---- Railway and county road
  const t = railway(stage)
  const from = TRACK.from + 14
  const span = TRACK.to - from + WAGON * 2
  const cycle = Math.max(span, WAGON * WAGONS + 60)
  stand(
    train,
    150,
    { x: t.x, y: t.y + 0.2, z: t.z, yaw: Math.PI / 2 },
    (f, o) => {
      // It heads west into the depot, which swallows one train after another.
      const head = (f.t * 9) % cycle
      let any = false
      for (let i = 0; i < WAGONS; i++) {
        const g = part(o, `c${i}`)
        const gone = (((head - i * WAGON) % cycle) + cycle) % cycle
        const k = TRACK.to - gone
        const seen = k > from && k < TRACK.to - 1
        g.visible = seen
        any ||= seen
        g.position.set(0, Math.sin(f.t * 9 + i) * 0.02, -k)
      }
      return any
    },
    150,
  )
  const { x, z0, z1 } = COUNTY
  for (const [lane, way, speed, off] of [
    [1.9, 1, 13, 0],
    [-1.9, -1, 15, 0.45],
  ] as const) {
    const total = z1 - z0
    stand(
      lorry,
      6,
      { x: x + lane, y: 0, z: 0, yaw: 0 },
      (f, o) => {
        const u = (f.t * speed + off * total) % total
        const z = way > 0 ? z0 + u : z1 - u
        o.position.set(
          x + lane,
          Math.max(
            land.height(x - 3, z),
            land.height(x + 3, z),
            land.height(x, z),
          ) + 0.26,
          z,
        )
        o.rotation.y = way > 0 ? 0 : Math.PI
        part(o, 'truck').rotation.z = Math.sin(f.t * 9) * 0.012
      },
      260,
    )
  }

  // ---- The grove
  const middle = roadSite(stage, 968)
  stand(geese, 20, { ...middle, y: 26, yaw: 0 }, (f, o) => {
    const a = f.t * 0.2
    o.position.set(
      middle.x + Math.cos(a) * 40,
      27 + Math.sin(f.t * 0.4) * 2,
      middle.z + Math.sin(a) * 90,
    )
    o.rotation.set(0, Math.atan2(Math.sin(a) * 40, -Math.cos(a) * 90), 0)
    for (let i = 0; i < 8; i++) {
      const flap = Math.sin(f.t * (i === 7 ? 9 : 5.5) - i * 0.8) * 0.55
      part(o, `g${i}l`).rotation.z = -flap
      part(o, `g${i}r`).rotation.z = flap
    }
  })
  const base = MACHINES.map(([s, lat]) => stage.site(s, lat))
  const mill = roadSite(stage, PUMP.s, PUMP.lat, 0.3)
  const speed = { a: 0 }
  stand(blades, 170, { ...middle, y: 0, yaw: 0 }, (f, o) => {
    speed.a += f.dt * (f.lap >= 3 ? 11 : 1.2)
    base.forEach((m, i) => {
      const head = part(o, `head${i}`)
      head.position.set(m.x - middle.x, m.y + MACHINE, m.z - middle.z)
      // Each head looks slowly round, nodding down at the trees.
      head.rotation.set(0.1, -m.yaw + Math.sin(f.t * 0.18 + i) * 0.7, 0, 'YXZ')
      part(o, `prop${i}`).rotation.z = speed.a * (1 + (i % 3) * 0.08) + i
    })
    const vane = part(o, 'vane')
    vane.position.set(mill.x - middle.x, mill.y + HUB * 0.9, mill.z - middle.z)
    vane.rotation.y = -mill.yaw + Math.sin(f.t * 0.23) * 0.35
    part(o, 'rotor').rotation.z = f.t * 1.7
  })
  const fires = pots().map(({ s, lat }) => roadSite(stage, s, lat))
  for (const [a, b] of [
    [840, 902],
    [902, 960],
    [980, 1040],
    [1040, 1100],
  ]) {
    const list = fires.filter((q) => q.s >= a && q.s < b)
    if (!list.length) continue
    const at = roadSite(stage, (a + b) / 2)
    stand(
      flames(list, at),
      46,
      { ...at, yaw: 0 },
      (f, o) => {
        if (f.lap < 3) return false
        for (let k = 0; k < 4; k++) {
          const flick =
            Math.sin(f.t * (7 + k) + k * 2) * 0.12 +
            Math.sin(f.t * 17 + k * 5) * 0.08
          part(o, `f${k}`).scale.set(1, 1 + flick * 0.4, 1)
        }
      },
      150,
    )
  }

  for (const [a, b] of SNOWY) {
    const at = { ...roadSite(stage, (a + b) / 2), yaw: 0 }
    stand(drifts(stage, a, b, at), (b - a) / 2 + 8, at, (f) => f.lap >= 3, 170)
  }

  // Golden arrows lie in frames of old sleepers, in earth that karts laid bare.
  for (const lap of [1, 2, 3]) {
    const list = track.pads.filter((d) => d.lap0 === lap)
    if (!list.length) continue
    const mid = (list[0].s + list[list.length - 1].s) / 2
    const at = { ...roadSite(stage, mid), yaw: 0 }
    const here = (f: Frame) =>
      f.lap >= lap && f.lap <= (list[0].lap1 ?? Infinity)
    stand(frames(stage, list, at), 150, at, here, 190)
  }

  const ground = patches(stage, phone)
  return castRoles(track, phone, roles, {
    actors: [...mine, ...ground].map((m) => m.a).concat(tankWater(track)),
    play(f) {
      for (const m of ground) m.a.live = m.play(f)
      for (const m of mine) {
        m.a.live = m.play(f, m.a.rig.root) !== false
        m.a.at.copy(m.a.rig.root.position)
      }
    },
  })
}
