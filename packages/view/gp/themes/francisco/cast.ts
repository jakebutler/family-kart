import * as T from 'three'
import { keyed, at as roadAt } from '../../../../gp/track'
import type { GpAtPose } from '../../../../gp/track'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { reach } from '../../land'
import { hash } from '../../mesh'
import type { Stage } from '../../stage'
import {
  awning,
  beat,
  bounceDrum,
  cableCar,
  cranes,
  daruma,
  dragon,
  drummers,
  fishCake,
  gulls,
  kites,
  koi,
  LINK,
  LINKS,
  paperDoors,
  paw,
  pigeons,
  riceCake,
  shrine,
  skyLanterns,
  slide,
  sushi,
  wrestlers,
} from './beasts'
import { tower } from './draw'
import { CAT } from './mall'
import { STAGE } from './market'
import { TAIKO } from './plaza'
import { DOORS, opened, RING } from './storeys'

/** Seconds between two beats of the great drums. */
export const BEAT = 0.46
/** 1 when a stick lands, and gone soon after. */
export const thump = (t: number, shift = 0) => {
  const u = (((t / BEAT + shift) % 1) + 1) % 1
  return Math.max(0, 1 - u * 3.4)
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const spot: GpAtPose = {
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
}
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

export function cast(stage: Stage, phone: boolean): Cast {
  const { track } = stage

  // Where the arm of the great cat grows, and where its paw waits.
  const cat = stage.site(CAT.s, CAT.lat, stage.sample(CAT.s).y + 1.1)
  const body = { ...cat, yaw: cat.yaw + CAT.turn }
  const r = CAT.size
  const shoulder = from(body, r * 0.62, r * 1.36, r * 0.25)
  const wave = from(body, r * 1.35, r * 2.5, r * 0.7)

  const roles: Record<string, Role> = {
    sushi: {
      make: sushi,
      radius: 3,
      play(o, p, f) {
        for (let i = 0; i < 3; i++)
          part(o, `kind${i}`).scale.setScalar(p.id % 3 === i ? 1 : 0)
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
      play(o, p, f, m) {
        const swing = Math.sin(f.t * 2.4)
        v1.set(wave.x, wave.y + swing * 0.9, wave.z)
        const pos = o.userData.at as T.Vector3 | undefined
        const here = pos ?? (o.userData.at = v1.clone())
        if (p.active) here.set(p.x, p.y, p.z)
        else {
          if (p.cue) {
            v2.set(p.x, p.y + Math.sin(f.t * 34) * 0.12, p.z)
            v1.lerp(v2, clamp(p.warn * 2.4))
          }
          here.lerp(v1, 1 - Math.exp(-f.dt * (p.cue ? 14 : 5)))
        }
        o.position.copy(here)
        // The pads look at whoever comes, then at the road.
        const down = p.active ? 1 : p.cue ? clamp(p.warn * 2.4) : 0
        m.a += (down - m.a) * Math.min(1, f.dt * 12)
        o.rotation.set((1 - m.a) * 1.25, -p.yaw + Math.PI * (1 - m.a), 0, 'YXZ')
        const flat = p.active ? clamp(1 - Math.abs(p.u - 0.24) * 14) : 0
        part(o, 'pad').scale.set(
          1 + flat * 0.24,
          1 - flat * 0.34,
          1 + flat * 0.24,
        )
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
        cuff.position
          .set(0, 1.8, 0)
          .addScaledVector(v2, Math.min(1.9, long * 0.5))
        cuff.quaternion.setFromUnitVectors(v1.set(0, 1, 0), v2)
      },
    },
    cablecar: {
      make: cableCar,
      radius: 6,
      always: true,
      play(o, p, f, m) {
        // It comes down the side street, crosses, and goes on up the hill.
        const pace = 7.5
        const data = o.userData as { end?: T.Vector3; yaw?: number }
        const [fx, fz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
        if (p.active) {
          ;(data.end ??= new T.Vector3()).set(p.x, p.y, p.z)
          m.b = f.t
        } else if (p.cue || !data.end || f.t - m.b > 5 || f.t < m.b) {
          const back = p.cue ? (1 - p.warn) * 15 : 15
          o.position.x -= fx * back
          o.position.z -= fz * back
        } else {
          const on = (f.t - m.b) * pace
          o.position.set(data.end.x + fx * on, data.end.y, data.end.z + fz * on)
        }
        m.a = p.active || p.cue ? 1 : m.a * 0.95
        o.position.y += 0.1 + Math.abs(Math.sin(f.t * 7)) * 0.03
        o.rotation.z = Math.sin(f.t * 5) * 0.015
        part(o, 'bell').rotation.z = Math.sin(f.t * 22) * 0.8 * m.a
        for (const [i, n] of ['left', 'right'].entries())
          part(o, n).position.y = 0.95 + Math.abs(Math.sin(f.t * 6 + i)) * 0.1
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
      make: koi,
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
      radius: 14,
      play(o, p, f) {
        const def = track.hazards[p.id]
        const lit = f.lap >= 3
        o.rotation.set(0, 0, 0)
        // It dives in past the rail and leaves over the roofs.
        const come = p.active ? clamp(p.u * 26 + 0.3) : p.warn * 0.3
        const grow = Math.min(come * 1.4, p.active ? clamp((1 - p.u) * 16) : 1)
        const base = p.s + (LINKS / 2) * LINK
        for (let i = 0; i < LINKS; i++) {
          const s = base - i * LINK * 0.96
          const lat = keyed(def.sway!, s)
          const q = roadAt(track, s, lat, spot)
          const up = keyed(def.path!, s) - (1 - come) * 9
          const link = part(o, `link${i}`)
          const w = f.t * 3.1 + i * 0.62
          const side = Math.sin(w) * 0.42
          link.position.set(
            q.x + Math.cos(q.yaw) * side - o.position.x,
            q.y + up + Math.cos(w * 0.8) * 0.4 - o.position.y,
            q.z + Math.sin(q.yaw) * side - o.position.z,
          )
          link.rotation.set(
            Math.sin(w * 0.8) * 0.16,
            -q.yaw + Math.cos(w) * 0.2,
            0,
            'YXZ',
          )
          link.scale.setScalar(grow + 0.001)
          link.children[0].scale.setScalar(lit ? 0.001 : 1)
          link.children[1].scale.setScalar(lit ? 1 : 0.001)
        }
      },
    },
  }

  // ---- Life that never gets in the way ----------------------------------

  const centre = tower(stage)
  const idle: { a: Actor; play(f: Frame): boolean | void }[] = []
  type Frame = Parameters<NonNullable<Cast['idle']>>[0]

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
    stage.sample(35).x,
    stage.sample(35).z,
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
    const seats = [534, 550, 566].map((s, i) => {
      const p = stage.sample(s)
      const at = stage.site(s, -reach(p, -1), p.y)
      return { ...from(at, i % 2 ? -1 : 1, 0.05, -0.35), k: 1.32 }
    })
    const p = stage.sample(550)
    band(seats, 22, p.x, p.z)
  }

  const doors = actor(paperDoors(DOORS.map((s) => stage.onRoad(s))), phone, 26)
  {
    const p = stage.sample(DOORS[1])
    doors.at.set(p.x, p.y, p.z)
    doors.reach = 130
  }
  idle.push({
    a: doors,
    play() {
      DOORS.forEach((_, d) => {
        const u = opened[d]
        for (let i = 0; i < 4; i++)
          part(doors.rig.root, `d${d}l${i}`).position.x =
            (i - 1.5) * 3.86 + slide(i, u)
      })
    },
  })

  // The match of the day. It has gone on for a very long time.
  const match = actor(wrestlers, phone, 6)
  match.reach = 120
  {
    const at = stage.onRoad(RING.s, RING.lat)
    match.at.set(at.x, stage.sample(RING.s).y + 0.9, at.z)
    match.rig.root.position.copy(match.at)
    match.rig.root.rotation.y = -stage.site(RING.s, RING.lat).yaw
  }
  idle.push({
    a: match,
    play(f) {
      // They bow, charge, and shove each other to and fro.
      const u = (f.t % 9) / 9
      const met = clamp((u - 0.16) * 12) * clamp((1 - u) * 14)
      const shove = met * Math.sin(f.t * 1.7) * 1.15
      for (const i of [0, 1]) {
        const s = i ? 1 : -1
        const one = part(match.rig.root, `cat${i}`)
        const step = Math.sin(f.t * 13 + i * 2)
        one.position.x = s * (2.9 - met * 1.28) + shove
        one.rotation.y = -s * (Math.PI / 2) * (0.35 + met * 0.5)
        part(one, 'body').rotation.z = step * 0.07 * met
        part(one, 'body').rotation.x = met * 0.2 + (1 - met) * 0.12
        part(one, 'body').position.y = Math.abs(step) * 0.1 * met
        for (const k of [0, 1]) {
          const w = f.t * 13 + k * Math.PI + i
          part(one, `hand${k}`).rotation.x = -0.25 + Math.sin(w) * 0.42 * met
          part(one, `foot${k}`).position.y =
            Math.max(0, Math.sin(w)) * 0.34 * met
        }
      }
    },
  })

  const KITES = 5
  const sail = actor(kites(KITES), phone, 34)
  {
    const p = stage.onRoad(892, 22)
    sail.at.set(p.x, p.y + 6, p.z)
  }
  const strings = Array.from({ length: KITES }, (_, i) =>
    stage.onRoad(862 + i * 14, 17 + (i % 2) * 7),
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
  birds.at.set(centre.x, 60, centre.z)
  idle.push({
    a: birds,
    play(f) {
      beat(birds.rig.root, f.t, 4.2, 0.4)
      birds.rig.root.children.forEach((o, i) => {
        const a = f.t * 0.2 + i * 0.36
        const wide = 33 + Math.sin(i * 2.1) * 6
        o.position.set(
          centre.x + Math.cos(a) * wide,
          60 + Math.sin(f.t * 0.6 + i) * 2.4 + i * 1.7,
          centre.z + Math.sin(a) * wide,
        )
        o.rotation.set(0, -a + Math.PI, -0.2, 'YXZ')
      })
    },
  })

  const LIGHTS = 22
  const lights = actor(skyLanterns(LIGHTS), phone, 90)
  const bay = stage.sample(1110)
  lights.at.set(bay.x, 14, bay.z)
  const seats = Array.from({ length: LIGHTS }, (_, i) => {
    const s = 1040 + (i / LIGHTS) * 170
    const side = i % 2 ? 1 : -1
    return stage.onRoad(s, side * (9 + hash(i * 3) * 13))
  })
  idle.push({
    a: lights,
    play(f) {
      if (f.lap < 3) return false
      lights.rig.root.children.forEach((o, i) => {
        const u = (f.t * 0.028 + hash(i * 7)) % 1
        o.position.set(
          seats[i].x + Math.sin(f.t * 0.3 + i) * 1.4 + u * 6,
          0.6 + u * 38,
          seats[i].z + Math.cos(f.t * 0.23 + i * 2) * 1.4,
        )
        o.scale.setScalar(clamp(u * 14) * clamp((1 - u) * 9) * 1.25 + 0.001)
      })
    },
  })

  const all = castRoles(track, phone, roles, {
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
