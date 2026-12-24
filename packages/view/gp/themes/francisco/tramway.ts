import { reach } from '../../land'
import { actor, part, type Actor } from '../../cast'
import { pick } from '../../course'
import { hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Act, Frame } from '../../theme'
import { strip, type Rib } from './draw'
import { person, puppet } from './festival'
import { traffic } from './machines'
import { BRASS, CREAM, DUSK, GOLD, ORANGE, PAPER, RED } from './palette'
import { cableCar } from './tram'

// A second deck beside the Fog Bridge. Whoever drives through the fog has
// company: lamps that come towards them, and a cable car full of people who
// wave. Nobody can run into any of it.

const [FROM, TO] = [1130, 1258]
/** Metres from the rail of the bridge to the near edge, and how wide it is. */
const [GAP, WIDE] = [1.7, 8.6]
const edge = (stage: Stage, s: number) => -(reach(stage.sample(s), -1) + GAP)
const DARK = '#a83a20'

/** A place on the second deck, `out` metres from its near edge. */
function onDeck(stage: Stage, s: number, out: number) {
  const { samples } = stage.track
  const n = samples.length
  const f = s / 2
  const i = Math.floor(f)
  const [p, q] = [samples[i % n], samples[(i + 1) % n]]
  const u = f - i
  const lat = edge(stage, s) - out
  const mix = (a: number, b: number) => a + (b - a) * u
  return {
    x: mix(p.x, q.x) - mix(p.nx, q.nx) * lat,
    // The road leans in its bends, and this deck with it.
    y: mix(p.y, q.y) - mix(p.ny, q.ny) * lat,
    z: mix(p.z, q.z) - mix(p.nz, q.nz) * lat,
    yaw:
      p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * u,
    pitch: p.pitch,
    s,
    p,
  }
}

function* deck(stage: Stage) {
  for (let s = FROM; s < TO; s += 4) {
    if (s % 40 < 4) yield 'tramway'
    const p = stage.sample(s)
    const q = stage.sample(s + 4)
    const [near, far] = stage.plot.at(s)
    const k = Math.round(s / 4)
    const [a, b] = [edge(stage, s), edge(stage, s + 4)]
    const ribs = (r: number): Rib[] => [
      [r - WIDE, -1.2, DARK, KIND.steel, 0.04],
      [r - WIDE, 0.1, ORANGE, KIND.steel, 0.06],
      [r - WIDE + 0.3, 0.1, pick(['#747b88', '#6d7481'], k), KIND.planks],
      [r - WIDE + 1.2, 0, '#c9d0d8', KIND.steel, 0.06],
      [r - WIDE + 1.34, 0, pick(['#747b88', '#6d7481'], k), KIND.planks],
      [r - WIDE + 2.6, 0, '#c9d0d8', KIND.steel, 0.06],
      [r - WIDE + 2.74, 0, pick(['#69707d', '#646b78'], k), KIND.road],
      [r - 0.3, 0, ORANGE, KIND.steel, 0.06],
      [r, 0, ORANGE, KIND.steel, 0.06],
      [r, -1.2, DARK, KIND.steel, 0.04],
      [r - WIDE, -1.2, DARK],
    ]
    for (const bag of [near, far]) strip(bag, p, q, ribs(a), ribs(b))
    // One rail on each side, low enough to see the wheels.
    const beam = (r: number, y: number, h: number): Rib[] => [
      [r - 0.09, y, ORANGE, KIND.steel, 0.08],
      [r - 0.09, y + h, ORANGE, KIND.steel, 0.1],
      [r + 0.09, y + h, ORANGE, KIND.steel, 0.08],
      [r + 0.09, y, ORANGE],
    ]
    for (const off of [0.1, WIDE - 0.1]) {
      strip(near, p, q, beam(a - off, 0.72, 0.16), beam(b - off, 0.72, 0.16))
      const at = onDeck(stage, s, off)
      near.kind = KIND.steel
      near.place(at.x, at.y, at.z, at.yaw)
      near.box(DARK, 0, 0.4, 0, 0.2, 0.8, 0.24)
      near.home()
      near.kind = KIND.plain
    }
    if (k % 5 === 0) {
      // Piers stand in the water, and nobody sees how deep.
      const at = onDeck(stage, s, WIDE / 2)
      stage.stand(at, (g, away) => {
        g.kind = KIND.steel
        for (const x of [-3, 3])
          g.tube(
            DARK,
            x,
            -1.2,
            0,
            0.5,
            x * 1.25,
            -at.y - 3,
            0,
            0.7,
            away ? 5 : 14,
          )
        g.box(DARK, 0, -1.7, 0, 8, 0.9, 1)
        g.box(DARK, 0, -at.y * 0.55, 0, 6.6, 0.6, 0.7)
        g.kind = KIND.plain
      })
    }
  }
}

/** People at the rail, who came out for the race and see half of it. */
const PARTIES = [
  { s: 1152, many: 4 },
  { s: 1206, many: 5 },
  { s: 1238, many: 4 },
]
function people(stage: Stage) {
  for (const { s, many } of PARTIES) {
    for (let k = 0; k < many; k++) {
      const at = onDeck(stage, s + k * 1.15, 0.75)
      stage.plot.at(at.s).forEach((b, level) => {
        b.place(at.x, at.y, at.z, at.yaw + Math.PI / 2)
        person(b, 0, 0, 0, s + k * 5, undefined, k % 2)
        b.home()
      })
    }
    const lamp = onDeck(stage, s - 1.4, 0.5)
    stage.stand(lamp, (b, far) => {
      b.kind = KIND.steel
      b.tube(DUSK, 0, 0, 0, 0.09, 0, 3.6, 0, 0.07, far ? 4 : 10)
      b.box(DUSK, 0, 3.6, 0, 0.7, 0.12, 0.7)
      b.kind = KIND.gloss
      b.glow = 0.7
      b.box('#ffe2a0', 0, 3.2, 0, 0.44, 0.66, 0.44)
      b.glow = 0
      b.kind = KIND.plain
    })
    stage.lamp(lamp, '#ffbf6a', 13, 1.3, 3)
  }
}

export const tramway: Act = [deck, people]

// ---- What drives on it ------------------------------------------------------

const CARS = 9
const TRAMS = 3
/** Headlamps of the cars, for the beams that the effects draw. */
export const LAMPS = Array.from({ length: CARS + TRAMS }, () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  on: 0,
}))

/** Everybody waves. Local -z is where the car goes, +x is the race. */
const RIDERS = [
  { x: 1.36, z: -2.9, top: '#e2472d', hat: 'cap', skin: '#8a5636' },
  { x: 1.36, z: -1.9, top: '#ffcf4a', hat: 'none', skin: '#e2a878' },
  { x: 1.36, z: -0.8, top: '#4aa3b8', hat: 'none', skin: '#c98a5c' },
] as const

function carsOf(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < CARS; i++) {
    const one = traffic(i + 2)(far)
    one.name = `car${i}`
    root.add(one)
  }
  for (let i = 0; i < TRAMS; i++) {
    const one = joint(root, 0, 0, 0)
    one.name = `tram${i}`
    one.add(cableCar(far))
    RIDERS.forEach((r, k) => {
      const who = joint(one, r.x, 0.71, r.z)
      who.name = `rider${i}${k}`
      who.rotation.y = -Math.PI / 2
      puppet(
        who,
        far,
        {
          skin: r.skin,
          top: r.top,
          pants: ['#26386a', '#6d3b6b', '#5b6270'][k],
          hair: ['#2a1c16', '#c98d52', '#3a2430'][(k + i) % 3],
          seed: k + i * 3 + 2,
          size: [1, 0.92, 0.72][(k + i) % 3],
        },
        (b, side) => {
          if (side < 0 || k === 1) return
          // A paper flag.
          b.kind = KIND.wood
          b.tube(
            '#c98d52',
            0.02,
            -0.5,
            -0.04,
            0.012,
            0.02,
            -1.05,
            -0.04,
            0.01,
            5,
          )
          b.kind = KIND.fabric
          b.box(k ? GOLD : PAPER, 0.02, -0.92, -0.24, 0.015, 0.26, 0.38)
          b.box(RED, 0.02, -0.92, -0.24, 0.02, 0.13, 0.13)
          b.kind = KIND.plain
        },
      )
    })
    // Lanterns along its roof.
    joint(one, 0, 0, 0, (b) => {
      b.glow = 0.35
      for (let k = 0; k < 7; k++)
        for (const x of [-1.5, 1.5])
          b.lump(
            k % 2 ? CREAM : RED,
            x,
            2.86,
            -3.6 + k * 1.2,
            0.15,
            0.18,
            0.15,
            k,
            far ? 0 : 1,
          )
      b.glow = 0.9
      b.lump('#fff2c8', 0, 1.35, -4.12, 0.24, 0.24, 0.12, 3, far ? 0 : 1)
      b.glow = 0
      b.kind = KIND.steel
      b.box(BRASS, 0, 1.35, -4.02, 0.56, 0.56, 0.1)
      b.kind = KIND.plain
    })
  }
  return root
}

export function tramLife(stage: Stage, phone: boolean) {
  const a: Actor = actor(carsOf, phone, 90)
  const mid = onDeck(stage, (FROM + TO) / 2, 4)
  a.at.set(mid.x, mid.y, mid.z)
  const long = TO - FROM - 8
  const fade = (u: number) => Math.max(0.001, Math.min(1, u * 16, (1 - u) * 16))
  const put = (
    name: string,
    k: number,
    u: number,
    out: number,
    back: boolean,
  ) => {
    const o = part(a.rig.root, name)
    const at = onDeck(stage, FROM + 4 + (back ? 1 - u : u) * long, out)
    o.position.set(at.x, at.y, at.z)
    o.rotation.set(0, -at.yaw + (back ? Math.PI : 0), 0)
    o.scale.setScalar(fade(u))
    const lamp = LAMPS[k]
    lamp.x = at.x
    lamp.y = at.y
    lamp.z = at.z
    lamp.yaw = back ? at.yaw + Math.PI : at.yaw
    lamp.on = fade(u) > 0.9 ? 1 : 0
    return o
  }
  return {
    a,
    play(f: Frame) {
      for (let i = 0; i < CARS; i++) {
        // Bumper to bumper here, a gap there, as on any evening.
        const u = ((f.t * 11) / long + (i + hash(i * 3.7) * 0.5) / CARS) % 1
        put(`car${i}`, i, u, 3.3, true)
      }
      for (let i = 0; i < TRAMS; i++) {
        const u = ((f.t * 13) / long + i / TRAMS) % 1
        const o = put(`tram${i}`, CARS + i, u, 6.55, false)
        o.rotation.z = Math.sin(f.t * 5 + i) * 0.012
        RIDERS.forEach((_, k) => {
          const who = part(o, `rider${i}${k}`)
          who.position.y = 0.71 + Math.abs(Math.sin(f.t * 5 + k * 1.3)) * 0.05
          // One arm holds on, the other says hello.
          part(who, 'arm0').rotation.set(0.5, 0, -0.25)
          part(who, 'arm1').rotation.set(
            2.9,
            0,
            0.35 + Math.sin(f.t * 9 + k * 1.9 + i) * 0.42,
          )
          part(who, 'body').rotation.z = Math.sin(f.t * 4.5 + k) * 0.05
        })
      }
    },
  }
}
