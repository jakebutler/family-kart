// Puts everybody on the course and tells them how to behave.
import * as T from 'three'
import { colors } from '../../../../contracts/index'
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import type { GpHazardPose } from '../../../../gp/types'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { balloon } from '../../kit'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { INFIELD } from './draw'
import { coming, live, raced } from './live'
import * as M from './mascots'
import { BOARD } from './park'

const R = ROSEMARY
const { sin, cos, abs, PI, min, max } = Math

/** Rolls the ball at a joint called `roll`. */
const rolls = (o: T.Object3D, p: GpHazardPose) => {
  part(o, 'roll').rotation.x = -p.turn
}
const legs = (o: T.Object3D, far: number, pace: number, reach: number) => {
  const a = sin(far * pace) * reach
  part(o, 'legL').rotation.x = a
  part(o, 'legR').rotation.x = -a
}
/** Things that throw karts pulse, so that children know. */
const springy = (o: T.Object3D, _p: GpHazardPose, f: Frame) => {
  const near = live.karts.some(
    (k) =>
      Math.hypot(k.x - o.position.x, k.z - o.position.z) < 4 &&
      k.y - o.position.y < 4,
  )
  const m = part(o, 'mat')
  const want = near ? 0.5 : 1 + 0.12 * sin(f.t * 5)
  m.scale.y += (want - m.scale.y) * min(1, f.dt * 18)
  const a = part(o, 'arrow')
  a.position.y = -0.6 + abs(sin(f.t * 3.2)) * 0.9
  a.rotation.y = f.t * 1.4
}
const flap = (o: T.Object3D, t: number, reach: number, base = 0) => {
  part(o, 'wingL').rotation.z = -base - sin(t) * reach
  part(o, 'wingR').rotation.z = base + sin(t) * reach
}

function roles(): Record<string, Role> {
  return {
    ornament: { make: M.ornament, radius: 2, play: rolls },
    train: {
      make: M.train,
      radius: 6,
      play: (o, p, f) => {
        o.position.y += abs(sin(f.t * 14)) * 0.05
        void p
      },
    },
    vacuum: {
      make: M.vacuum,
      radius: 2.6,
      always: true,
      play: (o, p, f) => {
        o.rotation.y = -p.yaw + sin(f.t * 1.3) * 0.5
        part(o, 'brush').rotation.y = f.t * 9
      },
    },
    sofa: { make: M.sofa, radius: 5, always: true, play: springy },
    sprinkler: {
      make: M.sprinkler,
      radius: 6,
      always: true,
      play: (o, p, f) => {
        part(o, 'head').rotation.y = p.active ? f.t * 7 : f.t * 0.6
      },
    },
    dog: {
      make: M.dog,
      radius: 3.4,
      always: true,
      play: (o, p, f, m) => {
        // Looks where it rolls, and turns round at the kerb with a wheelie.
        const way = p.vLat < 0 ? -1 : 1
        const turn = -(p.yaw - PI) - (way * PI) / 2
        m.a += (turn - m.a) * min(1, f.dt * 9)
        o.rotation.y = m.a
        const slow = 1 - min(1, abs(p.vLat) / 5)
        o.rotation.x = slow * 0.4
        part(o, 'body').rotation.z = sin(f.t * 3) * 0.08
        part(o, 'head').rotation.y = -way * (0.5 + sin(f.t * 1.7) * 0.4)
        part(o, 'earL').rotation.x = part(o, 'earR').rotation.x =
          0.3 + sin(f.t * 11) * 0.25
        part(o, 'tail').rotation.z = sin(f.t * 14) * 0.7
      },
    },
    bin: {
      make: M.binRun,
      radius: 3.6,
      play: (o, p, f) => {
        rolls(o, p)
        const r = part(o, 'raccoon')
        r.rotation.z = sin(f.t * 5) * 0.25
        r.position.y = 2.32 + abs(sin(f.t * 12)) * 0.12
        legs(o, f.t, 16, 0.9)
      },
    },
    trampoline: { make: M.trampoline, radius: 5, always: true, play: springy },
    keeper: {
      make: M.keeper,
      radius: 8,
      always: true,
      play: (o, p, f) => {
        // He throws himself wherever he is going.
        const lean = part(o, 'lean')
        const v = max(-1, min(1, p.vLat / 9))
        lean.rotation.z = v * 0.75
        lean.position.y = abs(v) * 0.5 + abs(sin(f.t * 6)) * 0.14 * (1 - abs(v))
        part(o, 'armL').rotation.z = -0.35 - v * 0.7 + sin(f.t * 5) * 0.12
        part(o, 'armR').rotation.z = 0.35 - v * 0.7 - sin(f.t * 5) * 0.12
        legs(o, f.t, 6, 0.3 + abs(v) * 0.3)
        // After a goal he cannot look.
        if (live.goal < 1.6) {
          part(o, 'armL').rotation.z = 0.9
          part(o, 'armR').rotation.z = -0.9
        }
      },
    },
    baseball: { make: M.pitch, radius: 2, play: rolls },
    lostball: { make: M.stray, radius: 2.2, play: rolls },
    pumpkin: { make: M.gourd, radius: 2.4, play: rolls },
    beachball: { make: M.beachball, radius: 2.6, play: rolls },
    sauces: {
      make: M.sauces,
      radius: 6,
      play: (o, p, f) => {
        for (let i = 0; i < 3; i++) {
          const one = part(o, `run${i}`)
          one.position.y = abs(sin(f.t * 9 + i)) * 0.5
          one.rotation.z = sin(f.t * 9 + i) * 0.14
          one.rotation.x = p.active ? -0.16 : sin(f.t * 5 + i) * 0.2
          legs(one, f.t, 9, p.active ? 1.1 : 0.2)
          // Every race has another leader.
          one.position.x = [0, -0.7, 0.87][i] + sin(f.t * 1.1 + i * 2) * 0.5
        }
      },
    },
    bats: {
      make: M.bats,
      radius: 6,
      play: (o, _p, f) => {
        for (let i = 0; i < 3; i++) {
          const one = part(o, `bat${i}`)
          one.position.y = (i % 2) * 0.9 + sin(f.t * 4 + i * 2) * 0.5
          flap(one, f.t * 17 + i, 0.8, 0.2)
        }
      },
    },
    gull: {
      make: M.gull,
      radius: 4.5,
      play: (o, p, f) => {
        flap(o, f.t * (p.cue ? 12 : 5), p.cue ? 0.7 : 0.25, 0.15)
        o.rotation.z = sin(f.t * 1.4) * 0.2
      },
    },
    ducks: {
      make: M.ducks,
      radius: 6,
      play: (o, _p, f) => {
        for (let i = 0; i < 5; i++) {
          const d = part(o, `d${i}`)
          d.position.y = sin(f.t * 3.4 - i) * 0.1
          d.rotation.z = sin(f.t * 5 - i * 1.3) * 0.16
        }
        part(o, 'mum').rotation.y = sin(f.t * 1.4) * 0.2
      },
    },
    turtle: {
      make: M.turtle,
      radius: 3.6,
      play: (o, _p, f) => {
        for (let i = 0; i < 4; i++)
          part(o, `fin${i}`).rotation.z =
            (i % 2 ? 1 : -1) * sin(f.t * 4 + i) * 0.6
        o.rotation.z = sin(f.t * 1.6) * 0.12
      },
    },
    crawdad: {
      make: M.crawdad,
      radius: 5,
      always: true,
      play: (o, p, f) => {
        const hit = coming(p.s, 16)
        const angry = hit !== undefined && hit > 0 ? 1 : 0.35
        for (const [n, s] of [
          ['armL', -1],
          ['armR', 1],
        ] as const) {
          const a = part(o, n)
          a.rotation.x = 0.2 + sin(f.t * 6 * (0.6 + angry) + s) * 0.5 * angry
          part(a, 'claw').rotation.y =
            -s * (0.35 + 0.35 * sin(f.t * 15 * angry + s))
        }
        o.rotation.z = sin(f.t * 9) * 0.05
      },
    },
    frog: {
      make: M.frog,
      radius: 3,
      always: true,
      play: (o, p, f) => {
        // Faces where it leaps, in hops of a second.
        const hop = (f.t * 1.5) % 1
        const up = max(0, sin(hop * PI * 2)) * 1.1
        o.position.y += up
        o.rotation.y = -(p.yaw - PI) - (p.vLat < 0 ? -1 : 1) * PI * 0.35
        o.scale.y = 1 + (up > 0 ? 0.15 : -0.12 * abs(sin(hop * PI * 2)))
        part(o, 'legL').rotation.x = part(o, 'legR').rotation.x = up * 0.9
      },
    },
    plank: { make: M.plank, radius: 5, always: true, play: springy },
    scarecrow: { make: M.scarecrow, radius: 6, always: true },
    roadrunner: {
      make: M.sage,
      radius: 3.4,
      play: (o, p, f) => {
        legs(o, f.t, p.cue ? 8 : 26, 1.1)
        part(o, 'body').position.y = 1.2 + abs(sin(f.t * 26)) * 0.12
        part(o, 'body').rotation.x = p.cue ? 0.1 : -0.2
      },
    },
  }
}

/** Where hot-air balloons hang: x, y, z, size and the pace of their drift. */
const SKY = [
  [206, 34, -118, 1.5, 0.2],
  [282, 41, -74, 1.8, 0.16],
  [190, 27, -34, 1.35, 0.24],
  [262, 30, 6, 1.6, 0.18],
] as const

export function cast(stage: Stage, phone: boolean): Cast {
  const actors: Actor[] = []
  const plays: ((f: Frame) => void)[] = []
  const add = (
    make: (far: boolean) => T.Group,
    radius: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    play: (o: T.Object3D, f: Frame, a: Actor) => void | boolean,
  ) => {
    const a = actor(make, phone, radius)
    const o = a.rig.root
    o.position.set(x, y, z)
    o.rotation.y = -yaw
    a.at.set(x, y, z)
    actors.push(a)
    plays.push((f) => {
      a.live = play(o, f, a) !== false
    })
    return a
  }

  // The bat waits behind the plate, and swings when somebody comes.
  const post = stage.onRoad(R.bat, -17)
  let turn = 0
  add(M.bigBat, 17, post.x, INFIELD + 1.7, post.z, post.yaw, (o, f) => {
    const d = coming(
      R.bat - 5,
      46,
      (k) => k.y > INFIELD - 1 && k.wrapS < R.bat + 14,
    )
    // 0 points across the plate, negative points back at the drivers.
    let want = -1.9 + sin(f.t * 2.2) * 0.12
    if (d !== undefined && d < 20)
      want = d > 5 ? -2.25 : d > -8 ? 1.5 - ((d + 8) / 13) * 3.6 : 1.5
    turn += (want - turn) * min(1, f.dt * (want > turn ? 26 : 5))
    const swing = part(o, 'swing')
    swing.rotation.y = turn
    swing.rotation.z = max(0, -turn - 1.4) * 0.5
  })

  // Who leads? The board knows.
  const rows = [0, 1, 2, 3]
  add(
    M.ranks(colors),
    14,
    BOARD.x + 1.7,
    BOARD.y,
    BOARD.z + 0.35,
    0,
    (o, f) => {
      const order = [...live.karts].sort((a, b) => raced(b) - raced(a))
      for (let seat = 0; seat < 4; seat++) {
        const bar = part(o, `r${seat}`)
        const at = order.findIndex((k) => k.seat === seat)
        bar.visible = at >= 0
        if (at < 0) continue
        rows[seat] += (at - rows[seat]) * min(1, f.dt * 5)
        const up = BOARD.high * (1 - (0.44 + rows[seat] * 0.145)) - 0.2
        const beat = at === 0 ? 1 + 0.05 * sin(f.t * 7) : 0.9
        bar.position.set(1.2, up, at === 0 ? 0.3 : 0)
        bar.scale.setScalar(beat)
      }
    },
  )

  // The umpire has seen everything.
  const second = stage.site(R.second, -13.8)
  add(
    M.squirrel,
    5,
    second.x,
    second.y + 2.3,
    second.z,
    second.p.yaw + PI + 0.5,
    (o, f) => {
      const d = coming(R.second - 4, 26)
      const safe = d !== undefined && d < 14
      o.rotation.y =
        -(second.p.yaw + PI + 0.5) +
        (d === undefined ? sin(f.t * 0.7) * 0.4 : d * 0.03)
      part(o, 'head').rotation.y = sin(f.t * 1.3) * 0.3
      // Arms out means safe. Otherwise he counts strikes.
      part(o, 'armL').rotation.z = safe ? sin(f.t * 16) * 0.2 : 1.1
      part(o, 'armR').rotation.z = safe
        ? -sin(f.t * 16) * 0.2
        : -1.1 + max(0, sin(f.t * 2)) * 1.9
      o.position.y = second.y + 2.3 + (safe ? abs(sin(f.t * 9)) * 0.4 : 0)
    },
  )

  // On the last lap the whole neighbourhood does the wave.
  for (const [s, lat, wide] of [
    [452, 17.6, 28],
    [577, 17.2, 28],
    [289, -21, 28],
  ] as const) {
    const at = stage.site(s, lat)
    const n = 12
    add(M.waver(n, s), 18, at.x, at.y, at.z, at.yaw + PI, (o, f) => {
      if (f.lap < 3) return false
      // It follows the first kart that comes by.
      const d = coming(s, 40)
      const side = lat > 0 ? -1 : 1
      for (let i = 0; i < n; i++) {
        const c = part(o, `c${i}`)
        const along = (i / (n - 1) - 0.5) * wide
        const lead = d === undefined ? ((f.t * 14) % 70) - 35 : -d + 6
        const hit = max(0, 1 - abs(along * side - lead) / 7)
        c.position.set(
          -along,
          1.9 + hit * 2.1 + abs(sin(f.t * 5 + i)) * 0.18,
          -0.6,
        )
        c.rotation.y = PI
        c.scale.y = 1 + hit * 0.25
      }
      return true
    })
  }

  // The band plays on the infield, for the finale only.
  add(M.band, 10, 270, INFIELD - 0.2, -238, PI, (o, f) => {
    if (f.lap < 3) return false
    const beat = f.t * 3.6
    o.position.x = 270 + sin(f.t * 0.24) * 9
    for (let i = 0; i < 8; i++) {
      const m = part(o, `m${i}`)
      m.position.y = abs(sin(beat + (i % 2) * 1.57)) * 0.35
      m.rotation.z = sin(beat + (i % 2) * 3.1) * 0.12
    }
    return true
  })

  add(M.balloons(balloon), 95, 236, 34, -56, 0, (o, f) => {
    SKY.forEach(([x, y, z, size, pace], i) => {
      const b = part(o, `b${i}`)
      b.position.set(
        x - 236 + sin(f.t * pace + i * 2) * 7,
        y - 34 + sin(f.t * pace * 1.7 + i) * 2,
        z + 56,
      )
      b.scale.setScalar(size)
      b.rotation.y = f.t * pace * 0.5
    })
  })

  // Goldfish circle in the deep part of the creek.
  const deep = stage.onRoad(900, 0.4)
  add(M.shoal, 14, deep.x, -2.9, deep.z, 0, (o, f) => {
    for (let i = 0; i < 9; i++) {
      const a = f.t * (0.42 + (i % 3) * 0.05) + i * 0.62
      const r = 4.4 + (i % 3) * 1.4
      const g = part(o, `f${i}`)
      g.position.set(
        cos(a) * r,
        sin(f.t * 0.9 + i) * 0.7 - (i % 3) * 0.5,
        sin(a) * r * 1.7,
      )
      g.rotation.y = -a + PI + sin(f.t * 9 + i) * 0.16
    }
  })

  return castRoles(stage.track, phone, roles(), {
    actors,
    play(f) {
      for (const p of plays) p(f)
    },
  })
}
