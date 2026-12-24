// Where Otto turns up along the course, and what he is up to. His stick grows
// from place to place.
import type { Actor } from '../../cast'
import { reach } from '../../land'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { LODGE, TERRACE } from './gorge'
import { MILL } from './mill'
import { play, type Pup, pup, toss } from './otto'
import { DOCK, perchOf } from './bridge'
import { from } from './woodland'
import { spot } from './parts'

const HALF = Math.PI / 2
const ease = (u: number) => u * u * (3 - 2 * u)
const clip = (u: number) => Math.max(0, Math.min(1, u))
/** A heading as roads have it, from a step across the map. */
const heading = (dx: number, dz: number) => Math.atan2(dx, -dz)

type P = { x: number; y: number; z: number }
const mixAt = (a: P, b: P, u: number): P => ({
  x: a.x + (b.x - a.x) * u,
  y: a.y + (b.y - a.y) * u,
  z: a.z + (b.z - a.z) * u,
})

/** Fetch, on the grass between the road and the old engine. */
function fetch(p: Pup, a: P, b: P, t: number) {
  const long = Math.hypot(b.x - a.x, b.z - a.z)
  const there = heading(b.x - a.x, b.z - a.z)
  const lap = 11.5
  const u = t % lap
  const catches = 4.3
  if (u < 1) {
    // He knows what comes next.
    const hop = Math.abs(Math.sin(u * 9)) * 0.7
    play(p, { ...a, t, yaw: there, joy: 1, hop, look: [0, 0.35] })
    toss(p, { x: a.x, y: a.y + 3.4 + Math.sin(u * 6) * 0.2, z: a.z }, 0)
    return
  }
  if (u < catches) {
    const go = clip((u - 1.25) / (catches - 1.25))
    const run = Math.pow(go, 1.15)
    const at = mixAt(a, b, run)
    // A leap at the end, and he has it.
    const jump = clip((go - 0.86) / 0.14)
    play(p, {
      ...at,
      t,
      yaw: there,
      run: run * long,
      pace: go > 0 ? 1 : 0.2,
      joy: 0.6,
      hop: Math.sin(jump * Math.PI * 0.5) * 1.6,
      pitch: jump * 0.4,
      look: [0, 0.2],
    })
    const fly = clip((u - 1) / (catches - 1))
    const f = mixAt(a, b, fly)
    const up = 4 * fly * (1 - fly) * 6 + 3.4 - fly * 0.2
    toss(p, { x: f.x, y: f.y + up, z: f.z }, u * 13)
    return
  }
  toss(p, null)
  const land = clip((u - catches) / 0.4)
  const back = clip((u - catches - 0.9) / (lap - catches - 1.3))
  const at = mixAt(b, a, ease(back))
  const turn = clip((u - catches - 0.3) / 0.5)
  const end = clip((u - lap + 0.4) / 0.4)
  play(p, {
    ...at,
    t,
    yaw: there + Math.PI * (turn + end),
    run: ease(back) * long,
    pace: back > 0 && back < 1 ? 0.75 : 0.1,
    joy: 1,
    hop: Math.cos(land * HALF) * 1.6,
    look: [Math.sin(t * 3) * 0.12, 0.12],
    holds: true,
  })
}

/** To and fro between two points, with a stick that is far too long. */
function patrol(p: Pup, a: P, b: P, t: number, pace: number, turnTo: number) {
  const long = Math.hypot(b.x - a.x, b.z - a.z)
  const half = long / pace + 1.2
  const lap = t % (half * 2)
  const way = lap < half
  const u = clip((lap % half) / (long / pace))
  const at = way ? mixAt(a, b, u) : mixAt(b, a, u)
  const face = heading(b.x - a.x, b.z - a.z) + (way ? 0 : Math.PI)
  // He stops at each end, turns and shows everybody what he has.
  const rest = clip(((lap % half) - long / pace) / 1.2)
  const show = Math.sin(rest * Math.PI)
  play(p, {
    ...at,
    t,
    yaw: face + rest * Math.PI * turnTo,
    run: u * long,
    pace: rest > 0 ? 0 : 0.8,
    joy: 0.5 + show * 0.5,
    hop: Math.abs(Math.sin(rest * Math.PI * 2)) * 0.7,
    look: [Math.sin(t * 2.4) * 0.16, 0.05],
    holds: true,
  })
}

export function* ottos(
  stage: Stage,
  phone: boolean,
): Steps<{ actors: Actor[]; play(f: Frame): void }> {
  const { land } = stage
  const ground = (x: number, z: number) => ({ x, y: land.height(x, z), z })
  // By the depot.
  const depot = yield* pup(
    phone,
    { half: 0.55, r: 0.07, twig: true },
    2.05,
    6,
    130,
  )
  yield 'Otto'
  // On the pavement, where every driver on the grid can see him.
  const run = [ground(-14.4, -9), ground(-14.6, -36)] as const
  // With Steve and Mary on their dock, where the pie is.
  const cabin = yield* pup(
    phone,
    { half: 0.8, r: 0.08, twig: true },
    1.7,
    6,
    130,
  )
  yield 'Otto'
  const dock = perchOf(stage, DOCK, -1)
  const sill = from(dock, 2.3, 0.04, 0.6)
  // On the terrace of the lodge.
  const lodge = yield* pup(phone, { half: 1.5, r: 0.12, twig: true }, 3, 8, 170)
  yield 'Otto'
  const inn = spot(stage, LODGE.x, LODGE.z, LODGE.yaw, LODGE.y)
  const deck = [
    from(inn, TERRACE.x0 + 4, TERRACE.y + 1.1, TERRACE.z),
    from(inn, TERRACE.x1 - 4, TERRACE.y + 1.1, TERRACE.z),
  ] as const
  // In the river, clear of the fast water in the middle.
  const river = yield* pup(
    phone,
    { half: 1.1, r: 0.1, twig: true },
    2.1,
    6,
    120,
  )
  yield 'Otto'
  const wet = [892, 900, 908, 916, 924, 932].map((s) => {
    const p = stage.sample(s)
    const q = stage.onRoad(s, -reach(p, -1) + 6)
    return { x: q.x, y: 0, z: q.z }
  })
  // At the mill, in charge of quality.
  const mill = yield* pup(phone, { half: 1.55, r: 0.24 }, 2.1, 9, 130)
  yield 'Otto'
  const hall = spot(stage, MILL.x, MILL.z, MILL.yaw, MILL.y)
  const yard = [from(hall, -7, 0, 15), from(hall, 11, 0, 13.5)].map((q) =>
    ground(q.x, q.z),
  )
  const all = [depot, cabin, lodge, river, mill]
  for (const p of all) toss(p, null)

  return {
    actors: all.map((p) => p.actor),
    play({ t }) {
      fetch(depot, run[0], run[1], t)
      // He sits, he hopes, he cannot sit any longer.
      {
        const u = t % 5
        const up = clip((u - 3) / 0.3) * clip((5 - u) / 0.3)
        play(cabin, {
          ...sill,
          t,
          yaw: dock.yaw - 2,
          sit: 1 - up,
          joy: 0.4 + up * 0.6,
          hop: up * Math.abs(Math.sin((u - 3) * 6.2)) * 1.2,
          look: [0.7 - up * 0.3, 0.35],
        })
      }
      patrol(lodge, deck[0], deck[1], t, 5.5, -1)
      // A long loop with the current and back along the bank.
      {
        const lap = 26
        const u = ((t % lap) / lap) * 2
        const k = u < 1 ? u : 2 - u
        const f = ease(k) * (wet.length - 1.001)
        const i = Math.floor(f)
        const at = mixAt(wet[i], wet[i + 1], f - i)
        const way = u < 1 ? 0 : Math.PI
        // He turns about at each end.
        const turn = 1 - clip(Math.min(k, 1 - k) / 0.08)
        const side = k < 0.5 ? 1 : -1
        play(river, {
          ...at,
          y: -0.16 + Math.sin(t * 2.6) * 0.07,
          t,
          yaw:
            heading(wet[i + 1].x - wet[i].x, wet[i + 1].z - wet[i].z) +
            way +
            turn * HALF * (u < 1 ? side : -side) * (k < 0.5 ? -1 : 1),
          swim: 1,
          joy: 0.4,
          look: [Math.sin(t * 1.3) * 0.2, 0.22],
          holds: true,
        })
      }
      patrol(mill, yard[0], yard[1], t, 4.6, 1)
    },
  }
}

/** Where he paddles at a given moment, for the ripples around him. */
export const RIPPLES = { s0: 892, s1: 932, lap: 26 }
