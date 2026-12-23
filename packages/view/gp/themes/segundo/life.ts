// Everybody who is here for the day: in the hall, along the runway, on the
// beach and in the bay. Each place is one model with many joints.
import * as T from 'three'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { at } from '../../../../gp/track'
import { type Actor, actor, part } from '../../cast'
import { type Bag, clamp, ease, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { HOME, sandy } from './beachlife'
import { cap } from './critters'
import { across, between, C, hull } from './draw'
import { blockText } from './movers'
import { FLEET, jet } from './planes'
import { dolphin, PODS } from './story'

type Show = { a: Actor; play(f: Frame): void }

const TURN = Math.PI * 2
const SKINS = ['#f3d2b0', '#c98d62', '#8d5a3c', '#e9b98f', '#6b4630']
const WEAR = [C.orange, '#ffd24a', C.teal, '#ff6fa0', '#4aa8e0', '#8fdc5a']

/** Somebody the size of a door, arms apart from the body. */
function person(
  parent: T.Object3D,
  name: string,
  seed: number,
  size: number,
  hold?: (b: Bag) => void,
) {
  const skin = SKINS[seed % 5]
  const top = WEAR[seed % 6]
  const g = joint(parent, 0, 0, 0, (b) => {
    for (const s of [-1, 1])
      b.box(
        skin,
        s * 0.17 * size,
        0.4 * size,
        0,
        0.2 * size,
        0.8 * size,
        0.22 * size,
      )
    b.box(
      WEAR[(seed + 2) % 6],
      0,
      0.8 * size,
      0,
      0.62 * size,
      0.36 * size,
      0.38 * size,
    )
    b.box(top, 0, 1.2 * size, 0, 0.66 * size, 0.6 * size, 0.38 * size)
    b.box(skin, 0, 1.78 * size, 0, 0.46 * size, 0.48 * size, 0.44 * size)
    b.box(
      ['#3a2a20', '#e2b04a', '#20242c', '#a8502a'][seed % 4],
      0,
      2.04 * size,
      -0.04 * size,
      0.52 * size,
      0.18 * size,
      0.52 * size,
    )
    for (const s of [-1, 1])
      b.box(
        '#1d2333',
        s * 0.11 * size,
        1.82 * size,
        0.23 * size,
        0.07 * size,
        0.1 * size,
        0.03,
      )
  })
  g.name = name
  const arms = joint(g, 0, 1.44 * size, 0, (b) => {
    for (const s of [-1, 1])
      b.box(
        skin,
        s * 0.46 * size,
        0.3 * size,
        0,
        0.17 * size,
        0.76 * size,
        0.18 * size,
        {
          z: -s * 0.3,
        },
      )
    hold?.(b)
  })
  arms.name = `${name}arms`
  return g
}

// ---- The hall ---------------------------------------------------------------

/** A dog in a travel box, on top of the carousel. He would like to drive. */
function hall(stage: Stage, phone: boolean): Show {
  const planes = [
    [132, -3.2, 14.2],
    [150, 4.4, 14.4],
    [204, 9, 14.8],
  ] as const
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      const box = joint(root, 0, 0, 0, (b) => {
        b.box('#4aa8e0', 0, 0.5, 0, 3.4, 1, 3)
        b.box('#4aa8e0', 0, 2.7, 0, 3.4, 0.5, 3)
        b.box('#2f7fd0', 0, 1.6, -1.4, 3.4, 1.8, 0.2)
        for (const s of [-1, 1]) b.box('#2f7fd0', s * 1.6, 1.6, 0, 0.2, 1.8, 3)
        for (let i = 0; i < (far ? 3 : 7); i++)
          b.box(
            '#eef2f5',
            -1.5 + i * (far ? 1.5 : 0.5),
            1.6,
            1.45,
            0.09,
            1.7,
            0.09,
          )
        b.box('#20262f', 0, 3.1, 0, 1.4, 0.3, 0.4)
        b.box('#ffd24a', 1.1, 0.5, 1.53, 0.8, 0.5, 0.06)
      })
      box.name = 'box'
      joint(box, 0, 1.3, 1.5, (b) => {
        ball(b, '#e8a052', 0, 0.3, 0, 0.9, 0.8, far ? 6 : 10, far ? 4 : 7)
        ball(b, '#fff3dc', 0, 0.05, 0.75, 0.46, 0.36, 7, 5)
        b.lump('#20262f', 0, 0.26, 1.16, 0.18, 0.14, 0.14, 1)
        for (const s of [-1, 1]) {
          b.box('#8a5530', s * 0.86, 0.3, 0, 0.2, 1, 0.56, { z: s * 0.36 })
          b.lump('#14181f', s * 0.32, 0.5, 0.72, 0.13, 0.16, 0.1, 2)
        }
        b.box('#ff6f7f', 0.1, -0.26, 1, 0.24, 0.4, 0.08)
      }).name = 'dog'
      joint(root, 0, 0, 0, (b) => {
        b.glow = 0.9
        blockText(b, 'WOOF', '#ffe14a', 0.36, 0)
        b.glow = 0
      }).name = 'woof'
      planes.forEach((_, i) => {
        joint(root, 0, 0, 0, (b) => {
          const c = [C.orange, C.teal, '#ffd24a'][i]
          b.tube('#5b6675', 0, 0, 0, 0.03, 0, 4, 0, 0.03, 3)
          // Folded paper, enlarged.
          plate(
            b,
            c,
            [
              [0, 0],
              [-2.2, 0.5],
              [0, 0.24],
              [2.2, 0.5],
            ],
            1.6,
            1.5,
          )
          hull(
            b,
            [
              [-2.8, 0.05, 0.05, 0],
              [1.6, 2.2, 0.16, 0.2],
              [1.7, 0.1, 0.05, 0.2],
            ],
            4,
            () => c,
          )
          b.box('#fffaf0', 0, -0.4, 0.4, 0.1, 0.8, 2.6)
        }).name = `p${i}`
      })
      return root
    },
    phone,
    50,
  )
  const seat = across(stage, 167.6, 0, 2.6)
  a.at.set(seat.x, seat.y, seat.z)
  return {
    a,
    play(f) {
      a.live = true
      const box = part(a.rig.root, 'box')
      // Three barks, then a rest.
      const t = f.t % 2.6
      const bark = t < 1.35 ? Math.max(0, Math.sin(t * 14)) : 0
      box.position.set(seat.x, seat.y + bark * 0.14, seat.z)
      box.rotation.set(0, -seat.yaw + Math.sin(f.t * 1.1) * 0.12, bark * 0.05)
      const dog = part(box, 'dog')
      dog.position.z = 1 + bark * 0.7
      dog.rotation.z = t > 1.35 ? 0.34 : 0
      dog.rotation.x = -bark * 0.2
      const woof = part(a.rig.root, 'woof')
      woof.position.set(seat.x, seat.y + 4.5 + bark * 0.3, seat.z)
      woof.rotation.set(0, -seat.yaw, 0.08)
      woof.scale.setScalar(0.001 + bark)
      planes.forEach(([s, lat, y], i) => {
        const p = part(a.rig.root, `p${i}`)
        const q = between(stage, s)
        p.position.set(
          q.x - q.nx * lat,
          y + Math.sin(f.t + i) * 0.2,
          q.z - q.nz * lat,
        )
        p.rotation.set(0, Math.sin(f.t * 0.4 + i) * 0.9 - q.yaw, 0)
      })
    },
  }
}

// ---- The runway -------------------------------------------------------------

const RABBIT = 19

/** Lights that run ahead of every take-off, and four people who mean it. */
function runway(stage: Stage, phone: boolean): Show {
  const [s0, s1] = [SEGUNDO.runway + 2, SEGUNDO.lip - 4]
  const crew = [
    [530, -14.6],
    [530, 14.6],
    [604, -14.6],
    [604, 14.6],
  ] as const
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (let i = 0; i < RABBIT * 2; i++)
        joint(root, 0, 0, 0, (b) => {
          b.glow = 1
          b.box(i % 2 ? '#8ff0ff' : '#fff6d0', 0, 0.14, 0, 1.5, 0.28, 2.2)
          b.glow = 0
        }).name = `l${i}`
      crew.forEach((_, i) => {
        person(root, `m${i}`, i + 1, 1.7)
        const arms = part(root, `m${i}arms`)
        for (const s of [-1, 1])
          joint(arms, s * 1.02, 1.02, 0, (b) => {
            b.glow = 1
            b.tube('#ff7a1e', 0, 0, 0, 0.12, s * 0.4, 1.5, 0, 0.1, far ? 4 : 6)
            b.glow = 0
          }).name = `m${i}w${s}`
      })
      return root
    },
    phone,
    84,
  )
  const mid = between(stage, 574)
  a.at.set(mid.x, mid.y, mid.z)
  const spots = Array.from({ length: RABBIT * 2 }, (_, i) => {
    const s = s0 + ((s1 - s0) * Math.floor(i / 2)) / (RABBIT - 1)
    const side = i % 2 ? 1 : -1
    const p = at(stage.track, s, 0)
    const w = side < 0 ? p.leftW : p.rightW
    const q = across(stage, s, side * (w - 1.1))
    const n = at(stage.track, s + 2, 0)
    return { q, pitch: Math.atan2(n.y - p.y, 2), k: Math.floor(i / 2) }
  })
  const posts = crew.map(([s, lat]) => across(stage, s, lat, 0.1))
  return {
    a,
    play(f) {
      a.live = true
      // Two waves of light run to the lip, faster than any kart.
      spots.forEach(({ q, pitch, k }, i) => {
        const o = part(a.rig.root, `l${i}`)
        const behind = (((f.t * 17 - k) % 9.5) + 9.5) % 9.5
        o.position.set(q.x, q.y, q.z)
        o.rotation.order = 'YXZ'
        o.rotation.set(pitch, -q.yaw, 0)
        o.scale.setScalar(clamp(1.25 - behind * 0.42, 0.2, 1.25))
      })
      posts.forEach((q, i) => {
        const m = part(a.rig.root, `m${i}`)
        const w = f.t * 7 + i * 1.6
        m.position.set(q.x, q.y + Math.abs(Math.sin(w)) * 0.2, q.z)
        m.rotation.y = -q.yaw
        // They wave everybody on, both arms, straight at the sea.
        part(m, `m${i}arms`).rotation.x = -0.5 + Math.sin(w) * 1.1
      })
    },
  }
}

/** A heavy jet follows the runway out to sea, right over everybody's heads. */
function heavy(phone: boolean): Show {
  const a = actor(jet(FLEET[2]), phone, 44)
  a.rig.shine.value = 0.6
  const { root } = a.rig
  const EVERY = 13
  return {
    a,
    play(f) {
      const t = (f.t + 3) % EVERY
      const x = 190 - 58 * t
      if (x < -420) return
      a.live = true
      // It clears the parked jumbo, sinks over the runway and climbs away.
      const low = ease(70, -90, x) * (1 - ease(-190, -400, x))
      root.position.set(x, 80 - 27 * low + 26 * ease(-250, -420, x), -128)
      root.rotation.order = 'YXZ'
      root.rotation.set(0, Math.PI / 2, 0)
      root.scale.setScalar(1.7)
      part(root, 'body').rotation.set(
        0.07 + 0.12 * ease(-170, -260, x),
        0,
        Math.sin(f.t * 1.1) * 0.05,
      )
      const gear = part(root, 'gear')
      gear.visible = x > -230
      part(root, 'beacon').visible = (f.t * 1.4) % 1 < 0.45
      for (let i = 0; i < 4; i++) {
        const prop = root.getObjectByName(`prop${i}`)
        if (prop) prop.rotation.z = f.t * 24
      }
      a.at.copy(root.position)
    },
  }
}

// ---- The beach ---------------------------------------------------------------

/** A sea lion who has been picked for the team. */
function player(root: T.Object3D, name: string, far: boolean, shade: string) {
  const g = joint(root, 0, 0, 0, (b) => {
    lathe(
      b,
      (j) => (j === 1 ? shade : j > 2 ? '#7a6353' : '#5d4a3e'),
      0,
      0,
      0,
      [
        [0.9, 0],
        [1.05, 0.6],
        [0.9, 1.5],
        [0.62, 2.3],
        [0.6, 2.7],
        [0.3, 3.1],
        [0.02, 3.2],
      ],
      far ? 6 : 11,
    )
    b.box('#5d4a3e', 0, 0.12, -0.9, 1.7, 0.2, 0.9)
    ball(b, '#cdb9a2', 0, 2.62, 0.52, 0.34, 0.24, 7, 5)
    b.lump('#14181f', 0, 2.76, 0.84, 0.13, 0.1, 0.1, 1)
    for (const s of [-1, 1])
      b.lump('#14181f', s * 0.27, 2.9, 0.5, 0.1, 0.12, 0.08, 2)
    b.box(shade, 0, 3, 0, 1.2, 0.2, 1.2)
  })
  g.name = name
  joint(g, 0, 1.7, 0, (b) => {
    for (const s of [-1, 1])
      b.box('#5d4a3e', s * 1.1, 0.3, 0.1, 0.9, 1.3, 0.24, { z: -s * 0.7 })
  }).name = `${name}arms`
}

const KITES: readonly (readonly [number, number, number])[] = [
  [1048, 34, 19],
  [1072, 40, 24],
  [1098, 33, 18],
  [1120, 38, 23],
  [1036, 44, 26],
]

/** Volleyball, drums, kites and three gulls who came for the fries. */
function shore(stage: Stage, phone: boolean): Show {
  const net = { ...sandy(stage, 1062, 20.4), yaw: between(stage, 1062).yaw }
  const ring = sandy(stage, 1093, -19)
  const hut = sandy(stage, 1054, -18.6)
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (let i = 0; i < 4; i++)
        if (i < 2) player(root, `v${i}`, far, i ? '#e5382f' : '#ffd24a')
        else person(root, `v${i}`, i + 3, 1.5)
      joint(root, 0, 0, 0, (b) =>
        ball(
          b,
          (j, k) =>
            ['#ffffff', '#ffd24a', '#2f7fd0'][(k + (j > 3 ? 1 : 0)) % 3],
          0,
          0,
          0,
          0.55,
          0.55,
          far ? 6 : 12,
          far ? 4 : 7,
        ),
      ).name = 'ball'
      for (let i = 0; i < 6; i++) {
        person(root, `d${i}`, i * 3 + 1, 1.45)
        joint(root, 0, 0, 0, (b) => {
          lathe(
            b,
            (j) => (j === 2 ? '#fff3dc' : j % 2 ? WEAR[i] : '#b5703c'),
            0,
            0,
            0,
            [
              [0.42, 0],
              [0.34, 0.5],
              [0.62, 1.3],
              [0.02, 1.32],
            ],
            far ? 6 : 10,
          )
        }).name = `t${i}`
      }
      KITES.forEach((_, i) => {
        const k = joint(root, 0, 0, 0, (b) => kite(b, far, i))
        k.name = `k${i}`
        let tail: T.Object3D = k
        for (let j = 0; j < 3; j++) {
          tail = joint(tail, 0, j ? -2.2 : -1.9, 0, (b) => {
            b.box('#fff3dc', 0, -1.1, 0, 0.1, 2.2, 0.06)
            for (const s of [-1, 1])
              b.box(WEAR[(i + j) % 6], s * 0.4, -1.2, 0, 0.8, 0.5, 0.08, {
                z: s * 0.4,
              })
          })
          tail.name = `k${i}t${j}`
        }
      })
      for (let i = 0; i < 4; i++) {
        const g = joint(root, 0, 0, 0, (b) => {
          hull(
            b,
            [
              [-1, 0.06, 0.06, 0.12],
              [-0.7, 0.26, 0.26, 0.14],
              [0.2, 0.34, 0.3, 0],
              [1, 0.1, 0.05, 0.04],
            ],
            far ? 5 : 8,
            (j) => (j > 1 ? '#aab4c0' : '#ffffff'),
          )
          b.box('#ffa62e', 0, 0.1, -1.15, 0.12, 0.1, 0.4)
          // What it came for.
          b.box('#e5382f', 0, -0.2, -1.4, 0.5, 0.5, 0.3)
          for (let j = 0; j < 4; j++)
            b.box('#ffd86a', -0.18 + j * 0.12, 0.18, -1.4, 0.09, 0.5, 0.09)
        })
        g.name = `g${i}`
        for (const s of [-1, 1])
          joint(g, s * 0.2, 0.1, 0, (b) =>
            b.box('#eef2f6', s * 0.9, 0, 0, 1.8, 0.08, 0.6, { y: s * -0.12 }),
          ).name = s < 0 ? 'l' : 'r'
      }
      return root
    },
    phone,
    64,
  )
  a.at.set((net.x + ring.x) / 2, 8, 88)
  // Local places on the court: across the net is local x.
  const court = (x: number, z: number) => {
    const [c, s] = [Math.cos(net.yaw), Math.sin(net.yaw)]
    return [net.x + x * c - z * s, net.z + x * s + z * c] as const
  }
  const homes = [
    [-3.4, 2.4],
    [3.6, -1.6],
    [-4, -3],
    [4.2, 3],
  ]
  return {
    a,
    play(f) {
      a.live = true
      const { root } = a.rig
      // The ball goes to each player in turn: 1.3 seconds a flight.
      const n = Math.floor(f.t / 1.3)
      const u = (f.t / 1.3) % 1
      const order = [0, 1, 2, 3]
      const from = homes[order[n % 4]]
      const to = homes[order[(n + 1) % 4]]
      const [bx, bz] = court(
        from[0] + (to[0] - from[0]) * u,
        from[1] + (to[1] - from[1]) * u,
      )
      const o = part(root, 'ball')
      o.position.set(bx, net.y + 4 + 16 * u * (1 - u), bz)
      o.rotation.set(f.t * 5, f.t * 3, 0)
      homes.forEach(([x, z], i) => {
        const v = part(root, `v${i}`)
        const soon = order[(n + 1) % 4] === i ? ease(0.6, 1, u) : 0
        const just = order[n % 4] === i ? 1 - ease(0, 0.4, u) : 0
        const hop = Math.max(soon, just)
        const [px, pz] = court(x, z)
        v.position.set(
          px,
          net.y + hop * 1.1 + Math.abs(Math.sin(f.t * 5 + i)) * 0.1,
          pz,
        )
        v.rotation.y = -net.yaw + (x < 0 ? Math.PI / 2 : -Math.PI / 2)
        const arms = part(v, `v${i}arms`)
        arms.rotation.x = i < 2 ? -hop * 0.7 : hop * 0.5
        arms.position.y = (i < 2 ? 1.7 : 2.16) + hop * 0.24
      })
      for (let i = 0; i < 6; i++) {
        const w = 0.5 + ((i + 0.5) / 6) * TURN
        const [c, s] = [Math.cos(w), Math.sin(w)]
        const d = part(root, `d${i}`)
        // Everybody keeps time, more or less.
        const beat = Math.sin(f.t * 8 + (i % 3) * 1.3)
        d.position.set(
          ring.x + c * 4.6,
          ring.y + Math.abs(Math.sin(f.t * 4)) * 0.16,
          ring.z + s * 4.6,
        )
        d.rotation.y = -Math.atan2(c, -s) + Math.PI
        d.rotation.z = Math.sin(f.t * 4 + i) * 0.07
        part(d, `d${i}arms`).rotation.x = 1.35 + beat * 0.5
        const t = part(root, `t${i}`)
        t.position.set(ring.x + c * 3.4, ring.y, ring.z + s * 3.4)
        t.scale.setScalar(1.25 + Math.max(0, beat) * 0.06)
      }
      KITES.forEach(([s, lat, y], i) => {
        const p = across(stage, s, lat)
        const k = part(root, `k${i}`)
        k.position.set(
          p.x + Math.sin(f.t * 0.7 + i * 2) * 5,
          y + Math.sin(f.t * 1.1 + i) * 2.4,
          p.z,
        )
        // They face the drivers, more or less.
        k.rotation.set(
          -0.3,
          -p.yaw + Math.sin(f.t * 0.9 + i) * 0.4,
          Math.sin(f.t * 1.3 + i * 1.7) * 0.4,
        )
        for (let j = 0; j < 3; j++)
          part(k, `k${i}t${j}`).rotation.z =
            Math.sin(f.t * 3 + i - j * 0.9) * 0.36
      })
      for (let i = 0; i < 4; i++) {
        const g = part(root, `g${i}`)
        const w = f.t * 0.9 + (i / 4) * TURN
        const r = 5.5 + (i % 2) * 3
        const [x, z] = [hut.x + Math.cos(w) * r, hut.z + 3 + Math.sin(w) * r]
        g.position.set(x, hut.y + 9 + Math.sin(w * 2 + i) * 2.4, z)
        g.rotation.order = 'YXZ'
        g.rotation.set(0, -w + Math.PI, -0.3)
        g.scale.setScalar(1.5)
        const flap = Math.sin(f.t * 9 + i * 2) * 0.6 + 0.2
        part(g, 'l').rotation.z = -flap
        part(g, 'r').rotation.z = flap
      }
    },
  }
}

function kite(b: Bag, far: boolean, i: number) {
  const [c, d] = [WEAR[i % 6], WEAR[(i + 3) % 6]]
  if (i % 3 === 0) {
    // A diamond in four fields.
    plate(
      b,
      c,
      [
        [0, 2.6],
        [0, 0],
        [-2, 0.5],
      ],
      0.06,
      -0.06,
    )
    plate(
      b,
      d,
      [
        [0, 2.6],
        [2, 0.5],
        [0, 0],
      ],
      0.06,
      -0.06,
    )
    plate(
      b,
      d,
      [
        [-2, 0.5],
        [0, 0],
        [0, -2],
      ],
      0.06,
      -0.06,
    )
    plate(
      b,
      c,
      [
        [2, 0.5],
        [0, -2],
        [0, 0],
      ],
      0.06,
      -0.06,
    )
  } else if (i % 3 === 1) {
    // A jet, because of course.
    ball(b, c, 0, 0.6, 0, 0.6, 2.2, far ? 6 : 10, far ? 4 : 7)
    plate(
      b,
      d,
      [
        [-3.4, -0.6],
        [0, 1.4],
        [3.4, -0.6],
        [0, 0],
      ],
      0.08,
      -0.08,
    )
    plate(
      b,
      d,
      [
        [-1.4, -1.9],
        [0, -0.9],
        [1.4, -1.9],
        [0, -1.6],
      ],
      0.08,
      -0.08,
    )
  } else {
    // A crab with a smile.
    ball(b, '#ff6a4a', 0, 0.3, 0, 1.9, 1.2, far ? 7 : 12, far ? 4 : 6)
    for (const s of [-1, 1]) {
      pipe(
        b,
        '#ff6a4a',
        [
          [s * 1.7, 0.6, 0],
          [s * 2.6, 1.4, 0],
          [s * 2.3, 2.3, 0],
        ],
        0.22,
        4,
      )
      b.lump('#ff8f6a', s * 2.3, 2.6, 0, 0.62, 0.5, 0.3, 1)
      b.lump('#ffffff', s * 0.6, 1.6, 0.2, 0.36, 0.4, 0.3, 2)
      b.lump('#14181f', s * 0.6, 1.66, 0.46, 0.16, 0.2, 0.12, 2)
    }
    b.box('#7c1f2b', 0, 0.1, 1.86, 1.1, 0.16, 0.1)
  }
}

// ---- The bay -----------------------------------------------------------------

const FLOATS: readonly (readonly [number, number, number])[] = [
  // Station, lateral, and which.
  [826, -13, 0],
  [838, 15, 1],
  [852, -17, 2],
  [872, 18, 0],
  [890, 14, 2],
  [918, -14, 1],
  [934, 17, 0],
  [952, -16, 2],
  [972, 15, 1],
  [988, -14, 0],
]
const LINE_UP = 9

/** Dolphins, pelicans, floats and a line of surfers who wait for the wave. */
function bay(stage: Stage, phone: boolean): Show {
  const count = PODS * 3
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      const n = far ? 6 : 10
      for (let i = 0; i < count; i++) {
        const g = joint(root, 0, 0, 0, (b) => {
          hull(
            b,
            [
              [-2.7, 0.05, 0.05, -0.1],
              [-2, 0.22, 0.18, -0.08],
              [-1.7, 0.5, 0.5, 0.04],
              [-0.6, 0.76, 0.78, 0.1],
              [0.8, 0.6, 0.62, 0],
            ],
            n,
            (_, w) => (Math.sin(w) < -0.35 ? '#eaf4fa' : '#5f8fb8'),
          )
          plate(
            b,
            '#4a7aa4',
            [
              [0, 0],
              [0.9, 0],
              [0.3, 0.9],
            ],
            0.06,
            -0.06,
          )
          for (const s of [-1, 1]) {
            b.box('#4a7aa4', s * 0.9, -0.24, -0.5, 1, 0.1, 0.5, {
              z: s * -0.4,
              y: s * -0.4,
            })
            b.lump('#14181f', s * 0.42, 0.2, -1.8, 0.08, 0.1, 0.1, 1)
          }
          // The fin on its back stands along the body.
          b.box('#4a7aa4', 0, 0.98, 0.1, 0.12, 0.7, 0.7, { x: 0.5 })
        })
        g.name = `d${i}`
        joint(g, 0, 0, 0.7, (b) => {
          hull(
            b,
            [
              [0, 0.58, 0.6, 0],
              [1.6, 0.18, 0.16, 0],
              [1.9, 0.12, 0.1, 0],
            ],
            n,
            () => '#5f8fb8',
          )
          for (const s of [-1, 1])
            b.box('#4a7aa4', s * 0.5, 0, 2.1, 1.1, 0.1, 0.6, { y: s * 0.5 })
        }).name = `d${i}t`
      }
      for (let i = 0; i < 7; i++) {
        const g = joint(root, 0, 0, 0, (b) => {
          hull(
            b,
            [
              [-1.6, 0.14, 0.14, 0.5],
              [-1.1, 0.3, 0.3, 0.55],
              [-0.7, 0.3, 0.3, 0.3],
              [0, 0.6, 0.55, 0],
              [1.3, 0.2, 0.12, 0.1],
            ],
            n,
            () => '#a98f78',
          )
          b.box('#ffb03a', 0, 0.4, -2.4, 0.26, 0.2, 1.8, { x: 0.12 })
          b.box('#e58a4a', 0, 0.14, -2.2, 0.3, 0.34, 1.3, { x: 0.12 })
        })
        g.name = `p${i}`
        for (const s of [-1, 1])
          joint(g, s * 0.4, 0.2, 0, (b) => {
            b.box('#8f7763', s * 1.3, 0, 0, 2.6, 0.12, 0.9, { y: s * -0.1 })
            b.box('#4a3b32', s * 2.7, 0, 0.3, 1, 0.1, 0.7, { y: s * -0.4 })
          }).name = s < 0 ? 'l' : 'r'
      }
      FLOATS.forEach(([, , look], i) => {
        joint(root, 0, 0, 0, (b) => floaty(b, far, look, i)).name = `f${i}`
      })
      for (let i = 0; i < LINE_UP; i++) {
        const g = person(root, `s${i}`, i * 2 + 1, 1.3)
        joint(g, 0, 0.5, 0, (b) =>
          hull(
            b,
            [
              [-2.4, 0.05, 0.05, 0.16],
              [-1.6, 0.5, 0.1, 0.06],
              [0.6, 0.62, 0.12, 0],
              [2, 0.2, 0.08, 0.04],
            ],
            far ? 5 : 8,
            (j) => (j === 1 ? '#fff8ec' : WEAR[(i + 1) % 6]),
          ),
        ).name = `s${i}b`
      }
      return root
    },
    phone,
    118,
  )
  const mid = between(stage, 900)
  a.at.set(mid.x, 0, mid.z)
  return {
    a,
    play(f) {
      a.live = true
      const { root } = a.rig
      for (let i = 0; i < count; i++) {
        const d = dolphin(i, f.t)
        const g = part(root, `d${i}`)
        const p = across(stage, d.s, d.lat)
        g.position.set(p.x, d.y, p.z)
        g.rotation.order = 'YXZ'
        g.rotation.set(d.pitch, -p.yaw, 0)
        g.scale.setScalar(1.25)
        part(g, `d${i}t`).rotation.x =
          -d.pitch * 0.5 + Math.sin(f.t * 9 + i) * 0.2
      }
      // Pelicans in a line, a hand above the water, up and over the karts.
      const lead = 1000 - ((f.t * 11) % 230)
      for (let i = 0; i < 7; i++) {
        const s = lead + Math.abs(i - 3) * 3.4
        const g = part(root, `p${i}`)
        const p = across(
          stage,
          Math.max(780, Math.min(1000, s)),
          7 + (i - 3) * 3.2,
        )
        const edge = ease(1000, 985, s) * ease(778, 795, s)
        g.position.set(
          p.x,
          3.4 + Math.sin(f.t * 1.1 + i * 0.3) * 0.7 + (1 - edge) * 6,
          p.z,
        )
        g.rotation.order = 'YXZ'
        g.rotation.set(0, -p.yaw + Math.PI, 0)
        g.scale.setScalar(1.35 * Math.max(0.001, edge))
        // Six beats, then a long glide.
        const flap =
          (f.t + i * 0.18) % 3.4 < 1.7
            ? Math.sin((f.t + i * 0.18) * 11) * 0.5
            : 0.1
        part(g, 'l').rotation.z = -flap
        part(g, 'r').rotation.z = flap
      }
      FLOATS.forEach(([s, lat], i) => {
        const g = part(root, `f${i}`)
        const p = across(stage, s, lat)
        g.position.set(p.x, Math.sin(f.t * 1.4 + i) * 0.22 - 0.1, p.z)
        g.rotation.set(
          Math.sin(f.t * 1.2 + i * 2) * 0.08,
          f.t * 0.12 * (i % 2 ? 1 : -1) + i,
          Math.sin(f.t + i) * 0.08,
        )
      })
      for (let i = 0; i < LINE_UP; i++) {
        const g = part(root, `s${i}`)
        const p = across(
          stage,
          962 + (i % 5) * 7.5,
          -19 - Math.floor(i / 5) * 6 - (i % 3) * 1.6,
        )
        // One wave lifts them all in turn. They sit and paddle with one hand.
        const wave = Math.sin(f.t * 1.5 - i * 0.7)
        g.position.set(p.x, -0.7 + wave * 0.34, p.z)
        g.rotation.set(wave * 0.12, -p.yaw - 0.7, 0)
        part(g, `s${i}arms`).rotation.x =
          i % 3 === 0 ? Math.sin(f.t * 5 + i) * 0.4 : 0.9
      }
    },
  }
}

/** A flamingo, a doughnut or a duck, all full of air. */
function floaty(b: Bag, far: boolean, look: number, seed: number) {
  const n = far ? 8 : 16
  const ringOf = (r: number, tube: number, color: (i: number) => string) => {
    for (let i = 0; i < n; i++) {
      const [a, z] = [(i / n) * TURN, ((i + 1) / n) * TURN]
      b.tube(
        color(i),
        Math.cos(a) * r,
        0.5,
        Math.sin(a) * r,
        tube,
        Math.cos(z) * r,
        0.5,
        Math.sin(z) * r,
        tube,
        far ? 5 : 8,
        false,
      )
    }
  }
  if (look === 0) {
    ringOf(1.9, 0.75, () => '#ff7fb2')
    pipe(
      b,
      '#ff7fb2',
      [
        [0, 0.6, -1.9],
        [0, 2.4, -2.5],
        [0, 3.7, -2.1],
        [0, 4, -3],
      ],
      (u) => 0.5 - u * 0.1,
      far ? 5 : 8,
    )
    b.cone('#20262f', 0, 3.4, -3.5, 0.3, 0.7, 5)
    ball(b, '#ff9ecb', 0, 1.4, 2.2, 0.7, 0.9, 7, 5)
  } else if (look === 1) {
    ringOf(1.7, 0.95, (i) =>
      i % 4 === 1 ? '#fff3dc' : i % 4 === 3 ? '#8fe8ff' : '#ff9ecb',
    )
    if (!far)
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4
        const r = 1.4 + hash(i) * 0.7
        b.box(
          WEAR[i % 6],
          Math.cos(a) * r,
          1.42,
          Math.sin(a) * r,
          0.12,
          0.1,
          0.4,
          { y: i },
        )
      }
  } else {
    ringOf(1.8, 0.8, () => '#ffd83a')
    ball(b, '#ffd83a', 0, 2.3, -1.8, 1.05, 1, far ? 7 : 11, far ? 5 : 7)
    b.box('#ff8b3d', 0, 2.1, -2.95, 0.9, 0.26, 0.7)
    for (const s of [-1, 1])
      b.lump('#14181f', s * 0.5, 2.7, -2.6, 0.16, 0.2, 0.12, 1)
    b.box('#ffd83a', 0, 1.4, 2.2, 1, 0.9, 0.4, { x: -0.5 })
  }
  // Somebody asleep in it.
  b.box(SKINS[seed % 5], 0, 0.9, 0.6, 0.6, 0.3, 1.6)
  b.box(WEAR[seed % 6], 0, 1, -0.3, 0.7, 0.36, 0.9)
  ball(b, SKINS[seed % 5], 0, 1.3, -1, 0.34, 0.34, 7, 5)
  b.box('#20262f', 0, 1.42, -0.72, 0.5, 0.14, 0.1)
}

// ---- Main Street ----------------------------------------------------------------

const SHOW: readonly (readonly [number, number, number])[] = [
  // Station, lateral and height over the road.
  [58, -9.5, 15.5],
  [1246, 13, 15],
]

/** Two balloons from the parade: a jet with a smile, and its biggest fan. */
function parade(stage: Stage, phone: boolean): Show {
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      const n = far ? 8 : 14
      const face = (b: Bag, y: number, z: number, wide: number) => {
        for (const s of [-1, 1]) {
          ball(b, '#ffffff', s * wide, y, z, 0.62, 0.8, 8, 6)
          ball(b, '#20262f', s * wide * 0.92, y, z + 0.44, 0.34, 0.46, 7, 5)
        }
        pipe(
          b,
          '#7c1f2b',
          [
            [-wide, y - 1.5, z + 0.36],
            [0, y - 2.1, z + 0.6],
            [wide, y - 1.5, z + 0.36],
          ],
          0.16,
          5,
        )
      }
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.gloss
        ball(b, C.orange, 0, 0, 0, 3.1, 2.8, n, far ? 6 : 10)
        ball(b, '#fff3dc', 0, -1, 0.5, 2.8, 2.1, n, far ? 5 : 8)
        for (const s of [-1, 1]) {
          ball(b, C.teal, s * 3.8, 0.1, -0.5, 2, 0.5, n, 5)
          ball(b, '#ffd24a', s * 3.6, -0.8, 0.3, 0.7, 0.7, 8, 5)
        }
        b.box(C.teal, 0, 3, -1.8, 0.5, 2.4, 1.8, { x: -0.3 })
        b.kind = KIND.plain
        face(b, 0.8, 2.6, 1)
        b.tube('#eef2f5', 0, -2.7, 0, 0.05, 0, -14, 0, 0.05, 3)
      }).name = 'b0'
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.gloss
        ball(b, '#8a6f5c', 0, -0.6, 0, 2.5, 3, n, far ? 6 : 10)
        ball(b, '#8a6f5c', 0, 2.6, 0.5, 1.9, 1.7, n, far ? 5 : 8)
        ball(b, '#d8c4ab', 0, 2, 2, 1, 0.66, 9, 6)
        ball(b, '#20262f', 0, 2.5, 2.9, 0.36, 0.28, 7, 5)
        for (const s of [-1, 1])
          ball(b, '#6f5747', s * 2.9, 0.2, 0.2, 1.3, 0.5, 8, 5)
        // A pilot's cap, and goggles pushed up on it.
        ball(b, '#a04a26', 0, 3.5, 0.2, 1.8, 1.2, n, 6)
        b.box('#ffd24a', 0, 3.6, 1.9, 2.5, 0.8, 0.3)
        b.kind = KIND.plain
        for (const s of [-1, 1])
          ball(b, '#14181f', s * 0.86, 3, 1.95, 0.26, 0.32, 7, 5)
        b.tube('#eef2f5', 0, -3.4, 0, 0.05, 0, -14, 0, 0.05, 3)
      }).name = 'b1'
      return root
    },
    phone,
    70,
  )
  const mid = between(stage, 4)
  a.at.set(mid.x, mid.y + 14, mid.z)
  return {
    a,
    play(f) {
      a.live = true
      SHOW.forEach(([s, lat, up], i) => {
        const p = across(stage, s, lat)
        const o = part(a.rig.root, `b${i}`)
        const w = f.t * 0.8 + i * 2
        o.position.set(p.x + Math.sin(w) * 0.8, p.y + up, p.z)
        // They look back at whoever is coming, and rock on their ropes.
        o.rotation.set(Math.sin(w * 1.3) * 0.06, -p.yaw, Math.cos(w) * 0.1)
      })
    },
  }
}

// ---- Steve and Mary ------------------------------------------------------------

/** They wave from their balcony on every lap. */
function hosts(stage: Stage, phone: boolean): Show {
  const home = stage.site(HOME.s, HOME.lat)
  const yaw = home.yaw - 0.42
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      person(root, 'steve', 0, 1.75)
      person(root, 'mary', 7, 1.65, (b) => {
        // A flag that says it all.
        b.tube('#e8edf2', 0.8, 0.9, 0, 0.05, 1, 2.6, 0, 0.05, 4)
        for (let i = 0; i < 8; i++)
          b.box(
            (i + (i >> 2)) % 2 ? '#20262f' : '#ffffff',
            1.3 + (i % 4) * 0.4,
            i < 4 ? 2.5 : 2.1,
            0,
            0.4,
            0.4,
            0.05,
          )
      })
      joint(part(root, 'steve'), 0, 3.5, 0, (b) => {
        const from = b.pos.length
        cap(b, 0, 0, 0, 0.5)
        b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
        if (!far) b.box('#c9ccd2', 0, -0.52, 0.42, 0.5, 0.12, 0.06)
      })
      return root
    },
    phone,
    8,
  )
  const put = (x: number, z: number) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
    return [
      home.x + x * c - z * s,
      home.y + HOME.porch,
      home.z + x * s + z * c,
    ] as const
  }
  a.at.set(...put(0, 1))
  return {
    a,
    play(f) {
      a.live = true
      for (const [name, x, w] of [
        ['steve', -1.4, 0],
        ['mary', 3, 1.4],
      ] as const) {
        const o = part(a.rig.root, name)
        const [px, py, pz] = put(x, 0.9)
        o.position.set(px, py + Math.abs(Math.sin(f.t * 5 + w)) * 0.3, pz)
        o.rotation.y = -yaw
        part(o, `${name}arms`).rotation.z = Math.sin(f.t * 6 + w) * 0.42
      }
    },
  }
}

export function life(stage: Stage, phone: boolean): Show[] {
  return [
    hall(stage, phone),
    runway(stage, phone),
    heavy(phone),
    shore(stage, phone),
    bay(stage, phone),
    parade(stage, phone),
    hosts(stage, phone),
  ]
}
