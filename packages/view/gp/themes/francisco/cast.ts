import * as T from 'three'
import type { GpHazardPose } from '../../../../gp/types'
import type { Frame } from '../../theme'
import {
  type Actor,
  actor,
  actorSteps,
  type Cast,
  castSteps,
  part,
  type Memory,
  type Role,
} from '../../cast'
import { stir } from '../../jojo'
import { reach } from '../../land'
import { hash } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import {
  awning,
  beat,
  bounceDrum,
  cranes,
  drummers,
  kites,
  shrine,
  skyLanterns,
} from './beasts'
import { tower } from './draw'
import { CAT } from './mall'
import { LUCKY } from './storeys'
import { STAGE } from './market'
import { TAIKO } from './plaza'
import {
  CABLES,
  cableHeight,
  JAPANTOWN,
} from '../../../../gp/courses/francisco'
import { cableCar } from './tram'
import { bayLife } from './bay'
import { fogLife } from './karl'
import { laySea } from './fog'
import {
  gulls,
  pigeons,
  daruma,
  dragon,
  fishCake,
  glowKoi,
  LINK,
  LINKS,
  luckyCat,
  paw,
  riceCake,
  SHOULDER,
  sushis,
  wrestlers,
} from './moulds'
import { onBridge } from './coast'
import { BELT, belt, bus, fuse, robot, traffic, whisk } from './machines'

const [BELT0, BELT1] = JAPANTOWN.belt

/** Seconds between two beats of the great drums. */
export const BEAT = 0.46
/** 1 when a stick lands, and gone soon after. */
export const thump = (t: number, shift = 0) => {
  const u = (((t / BEAT + shift) % 1) + 1) % 1
  return Math.max(0, 1 - u * 3.4)
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const v1 = new T.Vector3()
const v2 = new T.Vector3()
const ahead = new T.Vector3(0, 0, 1)

/** Points that belong to a site, as `Bag.place` would put them. */
const from = (
  at: { x: number; y: number; z: number; yaw: number },
  x: number,
  y: number,
  z: number,
) => ({
  x: at.x + x * Math.cos(at.yaw) - z * Math.sin(at.yaw),
  y: at.y + y,
  z: at.z + x * Math.sin(at.yaw) + z * Math.cos(at.yaw),
  yaw: at.yaw,
})

type Spot3 = { x: number; y: number; z: number }
/** Where an arm grows, where its paw waits, and how large it is. */
type Seat = { shoulder: Spot3; wave: Spot3; k: number }

/** A paw that waves, takes aim and comes down flat on the road. */
function pat(
  o: T.Object3D,
  p: GpHazardPose,
  f: Frame,
  m: Memory,
  { shoulder, wave, k }: Seat,
) {
  const swing = Math.sin(f.t * 2.4 + p.id)
  v1.set(wave.x, wave.y + swing * 0.9 * k, wave.z)
  const here = (o.userData.at ??= v1.clone()) as T.Vector3
  if (p.active) here.set(p.x, p.y, p.z)
  else {
    if (p.cue) {
      v2.set(p.x, p.y + Math.sin(f.t * 34) * 0.12, p.z)
      v1.lerp(v2, clamp(p.warn * 2.4))
    }
    here.lerp(v1, 1 - Math.exp(-f.dt * (p.cue ? 14 : 5)))
  }
  o.position.copy(here)
  o.scale.setScalar(k)
  // The pads look at whoever comes, then at the road.
  const down = p.active ? 1 : p.cue ? clamp(p.warn * 2.4) : 0
  m.a += (down - m.a) * Math.min(1, f.dt * 12)
  o.rotation.set((1 - m.a) * 1.25, -p.yaw + Math.PI * (1 - m.a), 0, 'YXZ')
  const flat = p.active ? clamp(1 - Math.abs(p.u - 0.24) * 14) : 0
  part(o, 'pad').scale.set(1 + flat * 0.24, 1 - flat * 0.34, 1 + flat * 0.24)
  // The sleeve stretches from the paw to the shoulder.
  o.updateMatrixWorld()
  v2.set(shoulder.x, shoulder.y, shoulder.z)
  o.worldToLocal(v2)
  v2.y -= 1.8
  const arm = part(o, 'arm')
  const long = v2.length()
  arm.quaternion.setFromUnitVectors(ahead, v2.normalize())
  arm.scale.set(1, 1, long)
  const cuff = part(o, 'cuff')
  cuff.position.set(0, 1.8, 0).addScaledVector(v2, Math.min(1.9, long * 0.5))
  cuff.quaternion.setFromUnitVectors(v1.set(0, 1, 0), v2)
}

/** Wheels on tarmac: a little sway, and in and out of the fog. */
function drive(o: T.Object3D, p: GpHazardPose, f: Frame) {
  const grow = p.active ? clamp(p.u * 40) * clamp((1 - p.u) * 40) : 0
  o.scale.setScalar(grow + 0.001)
  o.rotation.z = Math.sin(f.t * 3 + p.id) * 0.012
  o.position.y += Math.abs(Math.sin(f.t * 8 + p.id * 2)) * 0.03
}

export function* cast(stage: Stage, phone: boolean): Steps<Cast> {
  const { track } = stage
  /** How steep the road is under something that drives along it. */
  const pitchOf = (p: GpHazardPose) => {
    const [a, c] = [stage.sample(p.s + 3), stage.sample(p.s - 3)]
    const up = Math.atan2(a.y - c.y, 6)
    return p.vAlong < 0 ? -up : up
  }
  // Lucky cats sit against the wall of the fourth floor.
  const seats4 = new Map<number, Seat>()
  for (const c of LUCKY) {
    const def = track.hazards.find(
      (h) => h.look === 'catpaw' && Math.abs(h.s - c.s) < 1,
    )
    if (!def) continue
    const at = stage.site(c.s, c.lat, stage.sample(c.s).y)
    const body = { ...at, yaw: at.yaw }
    seats4.set(def.id, {
      shoulder: from(
        body,
        c.r * SHOULDER.x,
        c.r * SHOULDER.y,
        c.r * SHOULDER.z,
      ),
      wave: from(body, c.r * 1.2, c.r * 2.4, c.r * 0.7),
      k: 0.75,
    })
  }
  const seatOf = (p: GpHazardPose) =>
    seats4.get(p.id) ?? { shoulder, wave, k: 0.75 }

  // Where the arm of the great cat grows, and where its paw waits.
  const cat = stage.site(CAT.s, CAT.lat, stage.sample(CAT.s).y + 1.1)
  const body = { ...cat, yaw: cat.yaw + CAT.turn }
  const r = CAT.size
  const shoulder = from(body, r * SHOULDER.x, r * SHOULDER.y, r * SHOULDER.z)
  const wave = from(body, r * 1.35, r * 2.5, r * 0.7)

  /** Hazards of one look take turns with these models. */
  const turns = (list: readonly ((far: boolean) => T.Group)[]) => {
    let nth = -1
    return (far: boolean) => {
      if (!far || phone) nth++
      return list[nth % list.length](far)
    }
  }

  const roles: Record<string, Role> = {
    sushi: {
      make: turns(sushis),
      radius: 3,
      play(o, p, f) {
        // It pops out of the hatch and into the next one.
        const k = p.active ? clamp(Math.min(p.u, 1 - p.u) * 9) : 0.001
        o.scale.setScalar(k)
        o.position.y = p.y + 0.06 + Math.abs(Math.sin(f.t * 9)) * 0.1
        o.rotation.z = Math.sin(f.t * 9) * 0.05
      },
    },
    paw: {
      make: paw,
      radius: 14,
      always: true,
      play: (o, p, f, m) => pat(o, p, f, m, { shoulder, wave, k: 1 }),
    },
    cablecar: {
      make: cableCar,
      radius: 6,
      always: true,
      play(o, p, f) {
        // Out of its barn, over the hills, and into the next one.
        const grow = p.active
          ? clamp(p.u * 30) * clamp((1 - p.u) * 30)
          : clamp(p.warn * 0.5)
        o.scale.setScalar(grow + 0.001)
        o.position.y += 0.06 + Math.abs(Math.sin(f.t * 7)) * 0.03
        o.rotation.x = pitchOf(p)
        o.rotation.z = Math.sin(f.t * 5) * 0.015
        part(o, 'bell').rotation.z = Math.sin(f.t * 22) * 0.8
        for (const [i, n] of ['left', 'right'].entries())
          part(o, n).position.y = 0.95 + Math.abs(Math.sin(f.t * 6 + i)) * 0.1
      },
    },
    robot: {
      make: robot,
      radius: 2.4,
      play(o, p, f, m) {
        const grow = p.active ? clamp(p.u * 20) * clamp((1 - p.u) * 20) : 0
        o.scale.setScalar(grow + 0.001)
        for (let i = 0; i < 3; i++)
          for (const k of ['l', 'r'])
            part(o, `wheel${i}${k}`).rotation.x = -m.far / 0.3
        part(o, 'body').rotation.z = Math.sin(f.t * 9 + p.id) * 0.03
        part(o, 'flag').rotation.y = Math.sin(f.t * 7 + p.id) * 0.4 + 0.5
        // It blinks.
        part(o, 'eyes').scale.y = (f.t + p.id * 0.7) % 2.6 < 0.12 ? 0.1 : 1
      },
    },
    sumo: {
      make: wrestlers,
      radius: 5,
      always: true,
      play(o, _p, f) {
        // They have each other by the belt, and turn, and turn.
        const shove = Math.sin(f.t * 2.3) * 0.12
        for (const i of [0, 1]) {
          const side = i ? 1 : -1
          const one = part(o, `cat${i}`)
          const step = Math.sin(f.t * 11 + i * 2)
          // A spinner's bar lies along its own -z.
          one.position.set(0, 0, side * 1.72 + shove)
          one.rotation.y = i ? Math.PI : 0
          part(one, 'body').rotation.z = step * 0.08
          part(one, 'body').rotation.x = 0.2
          part(one, 'body').position.y = Math.abs(step) * 0.12
          for (const k of [0, 1]) {
            const w = f.t * 11 + k * Math.PI + i
            part(one, `hand${k}`).rotation.x = -0.25 + Math.sin(w) * 0.42
            part(one, `foot${k}`).position.y = Math.max(0, Math.sin(w)) * 0.4
          }
        }
      },
    },
    whisk: {
      make: whisk,
      radius: 5,
      always: true,
      play(o, _p, f) {
        // The model lies across; the bar of a spinner lies along.
        part(o, 'arms').rotation.y = Math.PI / 2
        o.position.y -= 0.1 + Math.sin(f.t * 12) * 0.03
      },
    },
    catpaw: {
      make: paw,
      radius: 12,
      always: true,
      play: (o, p, f, m) => pat(o, p, f, m, seatOf(p)),
    },
    car: { make: traffic(3), radius: 3.4, play: drive },
    bus: { make: bus, radius: 5, play: drive },
    fuse: {
      make: fuse,
      radius: 2,
      play(o, p, f) {
        const star = part(o, 'star')
        star.rotation.set(f.t * 9, f.t * 7, 0)
        const grow = p.active ? clamp(p.u * 20) * clamp((1 - p.u) * 20) : 0
        star.scale.setScalar(grow * (1 + Math.sin(f.t * 50) * 0.2) + 0.001)
      },
    },
    mochi: {
      make: riceCake,
      radius: 3.4,
      play(o, p, f) {
        const high = p.y - p.ground
        const squash = p.active ? clamp(1 - high * 1.6) * 0.3 : 0
        const grow = p.active ? clamp(p.u * 14) * clamp((1 - p.u) * 14) : p.warn
        o.scale.set(
          (1 + squash * 0.5) * grow + 0.001,
          (1 - squash) * grow + 0.001,
          (1 + squash * 0.5) * grow + 0.001,
        )
        const ball = part(o, 'ball')
        ball.position.y = 2
        ball.rotation.x = -p.turn
        const orange = part(o, 'orange')
        orange.position.y = 3.72 + clamp(high * 0.3) * 0.35
        orange.rotation.set(0, f.t * 1.2, Math.sin(f.t * 6) * 0.16)
      },
    },
    daruma: {
      make: daruma,
      radius: 1.6,
      play(o, p) {
        const ball = part(o, 'ball')
        ball.position.y = 1.2
        ball.rotation.x = -p.turn
        const grow = p.active ? clamp(p.u * 12) * clamp((1 - p.u) * 12) : 0
        o.scale.setScalar(grow + 0.001)
      },
    },
    pigeons: {
      make: pigeons,
      radius: 4,
      play(o, p, f) {
        beat(o, f.t, 17, 0.7)
        o.rotation.z = Math.sin(f.t * 2) * 0.08
        void p
      },
    },
    gulls: {
      make: gulls,
      radius: 6,
      play(o, _p, f) {
        beat(o, f.t, 6, 0.42)
      },
    },
    koi: {
      make: turns(glowKoi),
      radius: 6,
      play(o, p, f) {
        const wag = Math.sin(f.t * 4.2 + p.id)
        part(o, 'mid').rotation.y = wag * 0.32
        part(o, 'tail').rotation.y = Math.sin(f.t * 4.2 + p.id - 0.9) * 0.55
        for (const [i, n] of ['finL', 'finR'].entries())
          part(o, n).rotation.z = Math.sin(f.t * 3 + i * 3) * 0.3
        o.rotation.y -= wag * 0.07
        const grow = p.active ? clamp(p.u * 9) * clamp((1 - p.u) * 9) : 0
        o.scale.setScalar(grow + 0.001)
      },
    },
    naruto: {
      make: fishCake,
      radius: 2,
      play(o, p, f) {
        const disc = part(o, 'disc')
        disc.position.y = 1.55
        disc.rotation.x = -p.turn - (p.active ? 0 : f.t * 3)
        // A wobble shows the swirl to the drivers.
        o.rotation.y += 0.7 + Math.sin(f.t * 5) * 0.35
        const grow = p.active ? clamp((1 - p.u) * 9) : clamp(p.warn * 2)
        o.scale.setScalar(grow + 0.001)
      },
    },
    mikoshi: {
      make: shrine,
      radius: 5,
      play(o, p, f) {
        const step = Math.abs(Math.sin((f.t / BEAT) * Math.PI))
        o.position.y = p.y + 0.02
        part(o, 'house').position.y = step * 0.34
        part(o, 'house').rotation.z = Math.sin((f.t / BEAT) * Math.PI) * 0.07
        part(o, 'left').position.y = step * 0.14
        part(o, 'right').position.y = (1 - step) * 0.14
      },
    },
    taiko: {
      make: bounceDrum,
      radius: 2.6,
      always: true,
      play(o, _p, f) {
        const k = thump(f.t)
        o.scale.set(1 + k * 0.05, 1 - k * 0.16, 1 + k * 0.05)
      },
    },
    awning: {
      make: awning,
      radius: 4,
      always: true,
      play(o, p, f) {
        part(o, 'cloth').position.y = Math.sin(f.t * 5 + p.s) * 0.07
      },
    },
    dragon: {
      make: dragon,
      radius: 12,
      play(o, p, f) {
        const lit = f.lap >= 3
        // It dances along the way it goes, which is across the road.
        const come = p.active
          ? clamp(p.u * 9) * clamp((1 - p.u) * 9)
          : p.warn * 0.4
        for (let i = 0; i < LINKS; i++) {
          const link = part(o, `link${i}`)
          const w = f.t * 5 - i * 0.62
          const next = Math.cos(w)
          link.position.set(
            Math.sin(w) * 0.8,
            0.9 + Math.sin(f.t * 6.5 - i * 0.8) * 0.5 + (i ? 0 : 0.7),
            (i - (LINKS - 1) / 2) * LINK * 0.62,
          )
          link.rotation.set(
            Math.cos(f.t * 6.5 - i * 0.8) * 0.24,
            next * 0.5,
            next * 0.12,
            'YXZ',
          )
          link.scale.setScalar(0.8 * come + 0.001)
          // On the last night its hoops are lit.
          link.children[1].scale.setScalar(lit ? 1 : 0.001)
        }
      },
    },
  }

  // ---- Life that never gets in the way ----------------------------------

  const centre = tower(stage)
  const idle: { a: Actor; play(f: Frame): boolean | void }[] = []

  const band = (
    spots: Parameters<typeof drummers>[0],
    radius: number,
    x: number,
    z: number,
  ) => {
    const a = actor(drummers(spots), phone, radius)
    a.at.set(x, spots[0].y, z)
    idle.push({
      a,
      play(f) {
        spots.forEach((_, i) => {
          for (const hand of [0, 1]) {
            // Left, right, left; the big drum plays half as fast.
            const slow = spots[i].k > 1.3 ? 2 : 1
            const u = ((((f.t / BEAT / slow + hand * 0.5) % 1) + 1) %
              1) as number
            const lift = Math.sin(Math.PI * Math.min(1, u * 1.08)) ** 0.8
            const arm = a.rig.root.children[i].children.find(
              (c) => c.name === `arm${hand}`,
            )!
            arm.rotation.x = 1.25 + lift * 1.35
          }
          a.rig.root.children[i].position.y =
            spots[i].y + Math.abs(Math.sin((f.t / BEAT) * Math.PI)) * 0.07
        })
      },
    })
  }
  band(
    TAIKO.flatMap(([s, lat]) => {
      const at = stage.site(s, lat, stage.sample(s).y + 0.15 + 1.2)
      return [
        { ...from(at, 0.7, 0, 1.75), k: 1.35 },
        { ...from(at, -4.2, 0, 1.6), k: 1.2 },
        { ...from(at, 4.2, 0, 1.6), k: 1.2 },
      ]
    }),
    34,
    stage.sample(36).x,
    stage.sample(36).z,
  )
  {
    const p = stage.sample(STAGE.s)
    const at = stage.site(STAGE.s, STAGE.lat, p.y + 1.7)
    band(
      [
        { ...from(at, 1.1, 0, 1.6), k: 1.9 },
        { ...from(at, -5.9, 0, 1.8), k: 1.5 },
        { ...from(at, 5.9, 0, 1.8), k: 1.5 },
      ],
      12,
      at.x,
      at.z,
    )
  }

  // Players in the niches of the drum floor.
  {
    const seats = [494, 508, 522].map((s, i) => {
      const p = stage.sample(s)
      const at = stage.site(s, reach(p, 1), p.y)
      return { ...from(at, i % 2 ? -1 : 1, 0.05, -0.35), k: 1.32 }
    })
    const p = stage.sample(508)
    band(seats, 22, p.x, p.z)
  }

  // The maki belt never stops.
  const slats = actor(belt, phone, 34)
  {
    const p = stage.sample((BELT0 + BELT1) / 2)
    slats.at.set(p.x, p.y, p.z)
    slats.reach = 200
  }
  idle.push({
    a: slats,
    play(f) {
      const gap = (BELT1 - BELT0) / BELT
      slats.rig.root.children.forEach((o, i) => {
        const s =
          BELT0 +
          ((((i * gap + f.t * 7) % (BELT1 - BELT0)) + (BELT1 - BELT0)) %
            (BELT1 - BELT0))
        const q = stage.onRoad(s, -6.6)
        const end = clamp((s - BELT0) * 0.5) * clamp((BELT1 - s) * 0.5)
        o.position.set(q.x, q.y + 0.02, q.z)
        o.rotation.set(0, -q.yaw, 0)
        o.scale.set(1, 1, end + 0.001)
      })
    },
  })

  const KITES = 5
  const sail = actor(kites(KITES), phone, 34)
  {
    const p = stage.onRoad(792, 16)
    sail.at.set(p.x, p.y + 6, p.z)
  }
  const strings = Array.from({ length: KITES }, (_, i) =>
    stage.onRoad(774 + i * 8, 14 + (i % 2) * 6),
  )
  idle.push({
    a: sail,
    play(f) {
      for (let i = 0; i < KITES; i++) {
        const o = part(sail.rig.root, `kite${i}`)
        const w = f.t * 0.9 + i * 2.1
        const { x, y, z, yaw } = strings[i]
        o.position.set(
          x + Math.sin(w) * 1.8,
          y + 5.5 + (i % 3) * 2.2 + Math.sin(w * 2) * 1.1,
          z + Math.cos(w * 0.7) * 1.4,
        )
        o.rotation.set(-0.3, -yaw - 0.35, Math.cos(w) * 0.32, 'YXZ')
        o.scale.setScalar(1.25)
        for (const k of [0, 1, 2])
          part(o, `tail${k}`).rotation.set(
            Math.sin(f.t * 5 - k) * 0.3 + 0.2,
            0,
            Math.sin(f.t * 4 - k * 0.9 + i) * 0.34 - Math.cos(w) * 0.12,
          )
      }
    },
  })

  const FLOCK = 6
  const birds = actor(cranes(FLOCK), phone, 48)
  birds.at.set(centre.x, 86, centre.z)
  idle.push({
    a: birds,
    play(f) {
      beat(birds.rig.root, f.t, 4.2, 0.4)
      birds.rig.root.children.forEach((o, i) => {
        const a = f.t * 0.2 + i * 0.36
        const wide = 33 + Math.sin(i * 2.1) * 6
        o.position.set(
          centre.x + Math.cos(a) * wide,
          84 + Math.sin(f.t * 0.6 + i) * 2.4 + i * 1.7,
          centre.z + Math.sin(a) * wide,
        )
        o.rotation.set(0, -a + Math.PI, -0.2, 'YXZ')
      })
    },
  })

  const LIGHTS = 22
  const lights = actor(skyLanterns(LIGHTS), phone, 90)
  const bay = stage.sample(960)
  lights.at.set(bay.x, 40, bay.z)
  const seats = Array.from({ length: LIGHTS }, (_, i) => {
    const s = 860 + (i / LIGHTS) * 240
    const side = i % 2 ? 1 : -1
    return onBridge(stage, s, side * (16 + hash(i * 3) * 26), 0)
  })
  idle.push({
    a: lights,
    play(f) {
      if (f.lap < 3) return false
      lights.rig.root.children.forEach((o, i) => {
        const u = (f.t * 0.028 + hash(i * 7)) % 1
        o.position.set(
          seats[i].x + Math.sin(f.t * 0.3 + i) * 1.4 + u * 6,
          12 + u * 62,
          seats[i].z + Math.cos(f.t * 0.23 + i * 2) * 1.4,
        )
        o.scale.setScalar(clamp(u * 14) * clamp((1 - u) * 9) * 1.25 + 0.001)
      })
    },
  })

  // Mochi's cousins. A hazard does the waving for those that slap the road.
  const plaza = stage.site(4, -22, stage.sample(4).y + 1.3)
  for (const [at, girth, waves] of [
    [{ ...cat, yaw: cat.yaw + CAT.turn }, CAT.size, false],
    [plaza, 2, true],
    ...LUCKY.map(
      (c) => [stage.site(c.s, c.lat, stage.sample(c.s).y), c.r, false] as const,
    ),
  ] as const) {
    const a = yield* actorSteps(luckyCat(girth, waves), phone, girth * 4)
    a.at.set(at.x, at.y + girth * 1.8, at.z)
    a.rig.root.position.set(at.x, at.y, at.z)
    a.rig.root.rotation.y = -at.yaw
    idle.push({
      a,
      play(f) {
        stir(a.rig.root, f.t + at.x, { look: Math.sin(f.t * 0.6 + at.z) * 0.4 })
      },
    })
  }

  // A second dragon dances along the grid and sees everybody off.
  {
    const s0 = 16
    const p = stage.sample(s0)
    const lat = -(reach(p, -1) + 3.4)
    const a = actor(dragon, phone, 16)
    const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
    a.at.set(x, p.y, z)
    idle.push({
      a,
      play(f) {
        const o = a.rig.root
        o.position.set(x, p.y + 0.25, z)
        o.rotation.y = -p.yaw + Math.PI
        const lit = f.lap >= 3
        for (let i = 0; i < LINKS; i++) {
          const link = part(o, `link${i}`)
          const w = f.t * 3.4 - i * 0.62
          link.position.set(
            Math.sin(w) * 0.75,
            1.5 + Math.sin(f.t * 4.4 - i * 0.8) * 0.7 + (i ? 0 : 0.9),
            (i - (LINKS - 1) / 2) * LINK * 0.8,
          )
          link.rotation.set(
            Math.cos(f.t * 4.4 - i * 0.8) * 0.26,
            Math.cos(w) * 0.5,
            Math.cos(w) * 0.12,
            'YXZ',
          )
          link.children[1].scale.setScalar(lit ? 1 : 0.001)
        }
      },
    })
  }
  yield* laySea(stage)
  idle.push(...bayLife(stage, phone), ...fogLife(stage, phone))

  const all = yield* castSteps(track, phone, roles, {
    actors: idle.map((i) => i.a),
    play(f) {
      for (const i of idle) i.a.live = i.play(f) !== false
    },
  })
  // Lacquer, wet scales and polished brass shine; feathers do not.
  const shiny: Record<string, number> = {
    cablecar: 0.7,
    koi: 0.75,
    mochi: 0.3,
    daruma: 0.8,
    sushi: 0.55,
    taiko: 0.6,
    mikoshi: 0.8,
  }
  track.hazards
    .filter((h) => h.look && roles[h.look])
    .forEach((h, i) => {
      all.actors[i].rig.shine.value = shiny[h.look!] ?? 0.15
    })
  return all
}
