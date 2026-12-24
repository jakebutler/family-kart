import * as T from 'three'
import {
  BAIL,
  BARREL,
  BUMP,
  LANES,
  PIPE0,
  PIPE1,
  PLUNGER,
  TOP,
} from '../../../../gp/courses/longbeach'
import { blankFrame, type GpFrame, sampleAt } from '../../../../gp/track'
import type {
  GpHazardPose,
  GpKart,
  GpSample,
  GpTrack,
} from '../../../../gp/types'
import { limb } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { withDetail } from '../../../geometry'
import {
  type Actor,
  actorSteps,
  type Cast,
  castSteps,
  part,
  type Role,
} from '../../cast'
import { Doll } from '../../doll'
import { jojoLoaf, jojoMouth, jojoReach, jojoSurf, nap, stir } from '../../jojo'
import { onMag } from '../../mag'
import { type Bag, KIND } from '../../mesh'
import { swingFlipper } from '../../pinball'
import { joint, type Rig } from '../../rig'
import { ball, hoop } from '../../shapes'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { airship } from './airship'
import { dolphin, flyingFish, ghosts, jelly, seal, thief } from './beasts'
import { bowling, carriage, CARS, disc, lowrider, mattress } from './cars'
import { alongTwin, twinAt, twinOf, YAWN, YAWN_SIZE } from './coaster'
import { Paint } from './floor'
import { folk, type Look } from './folk'
import { GLASS, LAMPS, letterTube, WHEEL } from './pike'
import { ROOF, SHOWS } from './places'
import {
  bumper,
  ferris,
  flipper,
  pinball,
  plunger,
  reels,
  sling,
  target,
} from './toys'
import { karts, splashes, surfing } from './watch'
import { veil } from './wave'
import { onRail, RAIL } from './wireform'

const TAU = Math.PI * 2
const { sin, cos, min, max, floor } = Math

/** A model of clay, in less detail for those far away and for phones. */
const clay = (make: () => T.Object3D) => (far: boolean) =>
  withDetail(far ? 3 : 0, make) as T.Group

/** Shows a joint or folds it away. */
const lit = (o: T.Object3D, on: boolean) => o.scale.setScalar(on ? 1 : 0.0001)

const m4 = new T.Matrix4()
const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
/**
 * Stands a model on a road that may hang upside down. Its -z looks along the
 * road, or against it with `back`.
 */
function stand(o: T.Object3D, f: GpFrame, back = false) {
  const k = back ? -1 : 1
  o.position.set(f.x, f.y, f.z)
  m4.makeBasis(
    v[0].set(f.rx * k, f.ry * k, f.rz * k),
    v[1].set(f.ux, f.uy, f.uz),
    v[2].set(-f.fx * k, -f.fy * k, -f.fz * k),
  )
  o.quaternion.setFromRotationMatrix(m4)
}

// ------------------------------------------------------------------ people

const SKATER: Look = {
  skin: '#8d5a3c',
  hair: '#22161a',
  cut: 'curls',
  hat: 'band',
  hatTone: '#ffd23c',
  top: '#ff4fa0',
  stripe: '#ffd23c',
  pants: '#2fc4bd',
  legs: 'bell',
  shoes: '#ffffff',
  skates: true,
}
const PAINTER: Look = {
  skin: '#e8b98e',
  hair: '#7a4a28',
  cut: 'short',
  hat: 'cap',
  hatTone: '#fbf7ee',
  top: '#fbf7ee',
  stripe: '#ff7a63',
  sleeves: 'long',
  pants: '#fbf7ee',
  shoes: '#6b4a30',
  beard: true,
}
const SURFERS: readonly (Look & { board: string; stripe2: string })[] = [
  {
    skin: '#f0c9a4',
    hair: '#e8c060',
    cut: 'tail',
    top: '#20304f',
    stripe: '#ff7a63',
    sleeves: 'long',
    pants: '#20304f',
    legs: 'suit',
    shoes: '#f0c9a4',
    board: '#ffd23c',
    stripe2: '#ee2f5b',
  },
  {
    skin: '#8d5a3c',
    hair: '#22161a',
    cut: 'curls',
    top: '#8d5a3c',
    sleeves: 'none',
    pants: '#ff5a7a',
    legs: 'shorts',
    shoes: '#8d5a3c',
    board: '#fbf7ee',
    stripe2: '#2f7fd6',
  },
  {
    skin: '#d9a47c',
    hair: '#2a1d1a',
    cut: 'short',
    top: '#ffffff',
    stripe: '#2fc4bd',
    pants: '#2f7fd6',
    legs: 'shorts',
    shoes: '#d9a47c',
    board: '#ff8a2a',
    stripe2: '#fff4dc',
  },
]

/** They had the promenade to themselves. */
const STROLLERS: readonly Look[] = [
  {
    skin: '#f0c9a4',
    hair: '#e9e4dc',
    cut: 'bob',
    hat: 'straw',
    hatTone: '#f3dfa8',
    top: '#ff9ec2',
    pants: '#fbf7ee',
    legs: 'bell',
    shoes: '#e2413a',
    mouth: 'oh',
  },
  {
    skin: '#8d5a3c',
    hair: '#22161a',
    cut: 'short',
    hat: 'sailor',
    top: '#fbf7ee',
    stripe: '#2f7fd6',
    sleeves: 'long',
    pants: '#20304f',
    legs: 'bell',
    shoes: '#22161a',
    mouth: 'scream',
  },
  {
    skin: '#d9a47c',
    hair: '#7a3b22',
    cut: 'tail',
    top: '#2fc4bd',
    stripe: '#fff4dc',
    pants: '#ffb53a',
    legs: 'shorts',
    shoes: '#fbf7ee',
    mouth: 'oh',
  },
]

/** Bends both knees, by how deep. */
function crouch(o: T.Object3D, deep: number, lift = 0) {
  part(o, 'hips').position.y = 0.82 + lift - deep * 0.2
  for (const i of [0, 1]) {
    part(o, `leg${i}`).rotation.x = deep * 0.95
    part(o, `shin${i}`).rotation.x = -deep * 1.6
  }
}

/** On roller skates: long strokes, and a twirl after a bump. */
const skater: Role = {
  radius: 2,
  always: true,
  reach: 150,
  make: clay(() => folk(null, [0, 0, 0], SKATER).root),
  play(o, p, f) {
    const hit = f.struck?.(p.id) ?? 0
    o.rotateY(p.vLat >= 0 ? -Math.PI / 2 : Math.PI / 2)
    const go = min(1, Math.abs(p.vLat) / 3)
    if (hit) o.rotateY((1 - hit) * TAU * 2)
    const w = f.t * 4.2
    crouch(o, 0.35, 0.1)
    const stroke = sin(w) * go
    part(o, 'leg0').rotation.set(
      0.35 - max(0, stroke) * 0.9,
      0,
      -max(0, stroke) * 0.5,
    )
    part(o, 'leg1').rotation.set(
      0.35 - max(0, -stroke) * 0.9,
      0,
      max(0, -stroke) * 0.5,
    )
    part(o, 'chest').rotation.set(-0.3 * go, stroke * 0.3, stroke * 0.12)
    part(o, 'head').rotation.set(0.2 * go, -stroke * 0.3, 0)
    for (const [i, s] of [-1, 1].entries()) {
      part(o, `arm${i}`).rotation.set(
        s * stroke * 0.9,
        0,
        s * (0.6 + hit * 1.6),
      )
      part(o, `fore${i}`).rotation.set(0.5, 0, 0)
    }
  },
}

/** Works along the planks with a wide brush and no idea of the time. */
const painter: Role = {
  radius: 2,
  always: true,
  reach: 130,
  make: clay(() => {
    const { root } = folk(null, [0, 0, 0], PAINTER, (where, c, side) => {
      if (where !== 'hand') return
      if (side > 0) {
        c.as(MAT.wood, 0.4).rod(
          '#c79a5c',
          [0, 0.05, 0.3],
          [0, -0.05, -0.7],
          0.018,
        )
        c.as(MAT.metal, 0.8).rod(
          '#cfdbe2',
          [0, -0.05, -0.7],
          [0, -0.07, -0.8],
          0.02,
        )
        c.as(MAT.fur, 0.3, 0.02).ball(
          '#ff7a63',
          0,
          -0.08,
          -0.86,
          0.17,
          0.06,
          0.07,
        )
      } else {
        c.as(MAT.metal, 0.85).lathe('#cfdbe2', 0, -0.38, 0, [
          [0.11, 0],
          [0.14, 0.02],
          [0.16, 0.28],
          [0.14, 0.28],
          [0.13, 0.24],
        ])
        c.as(MAT.paint, 1).disc('#ff7a63', 0, -0.13, 0, 0.14, 0.02, 'y')
        c.as(MAT.paint, 1).skin('#ff7a63', [
          [0.14, -0.1, 0.05, 0.03],
          [0.165, -0.2, 0.05, 0.028],
          [0.16, -0.3, 0.05, 0.035],
        ])
        c.as(MAT.metal, 0.8).hoop(
          '#cfdbe2',
          0,
          -0.1,
          0,
          0.15,
          0.01,
          {
            x: Math.PI / 2,
          },
          Math.PI,
        )
      }
    })
    return root
  }),
  play(o, p, f, m) {
    const hit = f.struck?.(p.id) ?? 0
    o.rotateY(p.vLat >= 0 ? -Math.PI / 2 : Math.PI / 2)
    const w = m.far * 3.4
    const k = min(1, Math.abs(p.vLat) / 1.2)
    for (const [i, s] of [-1, 1].entries()) {
      part(o, `leg${i}`).rotation.x = sin(w) * s * 0.5 * k
      part(o, `shin${i}`).rotation.x = -max(0, -sin(w + 0.6) * s) * 0.9 * k
    }
    part(o, 'arm1').rotation.set(1.1 + sin(f.t * 5) * 0.45 + hit, 0, 0.12)
    part(o, 'fore1').rotation.set(0.3 + sin(f.t * 5 + 0.7) * 0.25, 0, 0)
    part(o, 'arm0').rotation.set(sin(w) * 0.25 * k + hit * 2.4, 0, -0.1)
    part(o, 'chest').rotation.set(-0.08, sin(f.t * 2.5) * 0.1, 0)
    part(o, 'head').rotation.set(-0.12, sin(f.t * 0.7) * 0.4, 0)
  },
}

// ------------------------------------------------------------------ wheels

/** Three-wheel motion: `beat` is how far through its dance it is. */
export function hop(o: T.Object3D, t: number, far: number, wild = 1) {
  const u = (t * 0.9) % 4
  const nose = u < 2 ? Math.abs(sin(u * TAU)) * 0.24 : 0
  const tail = u >= 2 && u < 3 ? Math.abs(sin(u * TAU)) * 0.24 : 0
  const lean = u >= 3 ? sin((u - 3) * TAU) * 0.11 : 0
  const tub = part(o, 'tub')
  tub.position.y = 0.02 + (nose + tail) * 0.5 * wild
  tub.rotation.set((nose - tail) * 0.42 * wild, 0, lean * wild)
  for (let i = 0; i < 4; i++) {
    const w = part(o, `wheel${i}`)
    w.rotation.x = -far / 0.35
    w.position.y = 0.35 + (i < 2 ? nose : tail) * 0.55 * wild
  }
}

const lowriders: Role = {
  radius: 4,
  always: true,
  reach: 220,
  make: clay(() => lowrider(...CARS[0])),
  play(o, p, f, m) {
    hop(o, f.t * 1.5, m.far, 1.3 + (f.struck?.(p.id) ?? 0) * 2)
  },
}

const springy: Role = {
  radius: 3,
  always: true,
  reach: 170,
  make: clay(mattress),
  play(o, p, f) {
    const hit = f.struck?.(p.id) ?? 0
    const u = 1 - hit
    // Down at once, then a few swings up.
    const y = hit ? cos(u * TAU * 1.6) * hit * -0.32 : sin(f.t * 3) * 0.02
    part(o, 'coils').scale.y = 0.55 * (1 + y * 1.7)
    part(o, 'top').position.y = 0.75 + y
  },
}

const runaway: Role = {
  radius: 3.4,
  lens: 5.6,
  make: clay(() => carriage('#e2413a', true, false)),
  play(o, _p, f) {
    // It rolls backwards, and rattles.
    o.rotateY(Math.PI)
    o.position.y += Math.abs(sin(f.t * 31)) * 0.035
    o.rotateZ(sin(f.t * 23) * 0.012)
  },
}

const strike: Role = {
  radius: 2.6,
  lens: 6.2,
  make: clay(bowling),
  play(o, p) {
    part(o, 'ball').rotation.x = -p.turn
    part(o, 'ball').rotation.y = 0.4
  },
}

const slide: Role = {
  radius: 1.4,
  always: true,
  reach: 130,
  make: clay(() => disc(0)),
  play(o, p, f) {
    o.position.y += 0.05
    part(o, 'disc').rotation.y = p.lateral * 0.7 + p.id
    o.position.y += (f.struck?.(p.id) ?? 0) * 0.3
  },
}

// ------------------------------------------------------------------ beasts

const mopper: Role = {
  radius: 2.4,
  always: true,
  reach: 170,
  lens: 5,
  make: clay(seal),
  play(o, p, f) {
    const hit = f.struck?.(p.id) ?? 0
    o.rotateY(p.vLat >= 0 ? -Math.PI / 2 : Math.PI / 2)
    const w = f.t * 5
    // It gallops on its belly, as seals do.
    part(o, 'body').position.y = Math.abs(sin(w)) * 0.12 + hit * 0.5
    part(o, 'body').rotation.set(sin(w) * 0.09, 0, sin(w * 0.5) * 0.05)
    part(o, 'head').rotation.set(-sin(w) * 0.1, sin(f.t * 1.3) * 0.4, 0.08)
    part(o, 'mop').rotation.set(sin(w) * 0.35, 0, -0.12)
    part(o, 'fin0').rotation.set(sin(w) * 0.5, 0, -0.2 + hit)
    part(o, 'fin1').rotation.set(sin(w) * 0.35, 0, 0.1)
  },
}

const waltz: Role = {
  radius: 3.4,
  lens: 5.6,
  make: clay(ghosts),
  play(o, p, f) {
    const pair = part(o, 'pair')
    pair.rotation.y = f.t * 1.5
    pair.position.y = 0.2 + sin(f.t * 1.5) * 0.16
    pair.scale.setScalar(1.35 + (f.struck?.(p.id) ?? 0) * 0.5)
    for (const i of [0, 1]) {
      const h = part(o, `hem${i}`)
      h.rotation.set(sin(f.t * 2.2 + i) * 0.16, sin(f.t * 0.9) * 0.5, 0.12)
      h.scale.set(1 + sin(f.t * 3 + i) * 0.06, 1, 1 + cos(f.t * 3) * 0.06)
    }
  },
}

/** It leaps out of the wall of water and lands in it again. */
const leaper: Role = {
  radius: 5,
  lens: 6.6,
  make: clay(dolphin),
  play(o, _p, f, m) {
    // Its nose follows the bow of its leap: `a` keeps its height, `b` the tilt.
    const up = o.position.y
    m.b += (max(-0.9, min(0.9, (up - m.a) * 4.2)) - m.b) * 0.3
    m.a = up
    o.rotateX(m.b)
    o.scale.setScalar(1.25)
    const w = f.t * 9
    part(o, 'body').rotation.x = sin(w) * 0.08
    part(o, 'fluke').rotation.x = sin(w - 0.9) * 0.42
    part(o, 'fin0').rotation.z = 0.2 + sin(w * 0.5) * 0.15
    part(o, 'fin1').rotation.z = -0.2 - sin(w * 0.5) * 0.15
  },
}

const wobble: Role = {
  radius: 3,
  always: true,
  reach: 160,
  make: clay(jelly),
  play(o, p, f) {
    const hit = f.struck?.(p.id) ?? 0
    const u = 1 - hit
    const y = hit
      ? 1 - cos(u * TAU * 1.5) * hit * 0.5
      : 1 + sin(f.t * 2.4 + p.id) * 0.07
    part(o, 'bell').scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y))
    for (let i = 0; i < 6; i++) {
      const h = part(o, `hair${i}`)
      h.rotation.set(sin(f.t * 2 + i) * 0.25, 0, cos(f.t * 1.7 + i * 2) * 0.25)
    }
  },
}

const snatch: Role = {
  radius: 3,
  make: clay(thief),
  play(o, p, f) {
    const w = f.t * 9
    const dive = p.active ? 0.35 : 1
    for (const [i, s] of [-1, 1].entries())
      part(o, `wing${i}`).rotation.set(0, 0, s * (sin(w) * 0.6 * dive + 0.15))
    o.position.y += -sin(w) * 0.1 * dive
    o.scale.setScalar(1.2)
    part(o, 'head').rotation.x = 0.2
  },
}

// --------------------------------------------------------------- the table

/** Points that the score board shows. It goes on counting all day. */
const board = { points: 12400, shown: 12400, last: new Map<number, number>() }
function score(p: GpHazardPose, f: Frame, worth: number) {
  const hit = f.struck?.(p.id) ?? 0
  if (hit > (board.last.get(p.id) ?? 0)) board.points += worth
  board.last.set(p.id, hit)
  return hit
}

/** When each bumper was last run into, by the number of the hazard. */
const woken = new Map<number, number>()
const bumpers: Role = {
  radius: 3,
  always: true,
  make: clay(bumper),
  play(o, p, f) {
    const hit = score(p, f, 1000)
    // Without a hit they still wink at each other in turn.
    const wink = floor(f.t * 3) % 8 === p.id % 8
    part(o, 'ring').position.y = 1.02 - sin(min(1, hit * 1.6) * Math.PI) * 0.55
    part(o, 'cap').position.y = 1.66 + hit * 0.28
    o.scale.setScalar(1.18)
    // She is woken with a jolt, and nods off again.
    const up = hit > 0 ? f.t : (woken.get(p.id) ?? -9)
    woken.set(p.id, up)
    const awake = f.t - up < 1.6 && f.t >= up
    lit(part(o, 'woke'), awake)
    lit(part(o, 'nap'), !awake)
    part(o, 'head').rotation.set(
      0.96 + (awake ? -0.1 : sin(f.t * 1.4 + p.id) * 0.05) + hit * 0.3,
      0,
      awake ? sin(f.t * 22) * 0.12 * max(0, 1 - (f.t - up)) : 0,
    )
    lit(part(o, 'flash'), hit > 0.12 || wink)
  },
}

const slings: Role = {
  radius: 4,
  always: true,
  make: clay(sling),
  play(o, p, f) {
    const hit = score(p, f, 500)
    // The long side, at +x, looks to the middle of the table.
    if ((p.side ?? 1) > 0) o.rotateY(Math.PI)
    part(o, 'band').scale.x = 1 + hit * 0.45
    lit(part(o, 'flash'), hit > 0.1 || (f.t * 2 + p.id) % 3 < 0.25)
  },
}

const flips = (len: number, tone: string): Role => ({
  radius: len,
  always: true,
  make: clay(() => flipper(len, tone)),
  play(o, p, f) {
    score(p, f, 2500)
    swingFlipper(o, p, f, len)
  },
})

const eye: Role = {
  radius: 3,
  always: true,
  make: clay(target),
  play(o, p, f) {
    const hit = score(p, f, 5000)
    part(o, 'board').rotation.set(-hit * 1.15, 0, sin(f.t * 5) * 0.06)
  },
}

const steelball: Role = {
  radius: 2.6,
  // It is slower than a kart. Once it is behind one it would hide that.
  lens: 6.4,
  make: clay(pinball),
  play(o, p, f) {
    score(p, f, 10000)
    o.scale.setScalar(1.27)
    part(o, 'ball').rotation.x = -p.turn / 1.27
  },
}

export const roles: Record<string, Role> = {
  lowrider: lowriders,
  hopper: springy,
  coaster: runaway,
  painter,
  bowling: strike,
  disc: slide,
  seal: mopper,
  ghosts: waltz,
  dolphin: leaper,
  jelly: wobble,
  bumper: bumpers,
  sling: slings,
  flipper: flips(6.4, '#ee2f5b'),
  longflipper: flips(8, '#ff8a2a'),
  target: eye,
  pinball: steelball,
  skater,
  gull: snatch,
}

// ------------------------------------------------------ what moves by itself

type Mover = Actor & { play(o: T.Object3D, f: Frame): void }

/** Models take a while to knead, so there is a pause after each. */
function* mover(
  phone: boolean,
  radius: number,
  make: (far: boolean) => T.Object3D,
  play: Mover['play'],
  reach?: number,
  /** Nearer to a lens than this it is left out, or it hides the kart. */
  lens?: number,
): Steps<Mover> {
  const model = make as (far: boolean) => T.Group
  return {
    ...(yield* actorSteps(model, phone, radius, make.name || 'mover')),
    reach,
    lens,
    play,
  }
}

const TRAIN = ['#e2413a', '#2fc4bd', '#ffb21f', '#8a5fd6', '#ff6fa0']

/** The train on the other track, and everybody on it. */
function train(track: GpTrack, phone: boolean): Steps<Mover>[] {
  const twin = twinOf(track)
  const f0 = blankFrame()
  return TRAIN.map((tone, i) =>
    mover(
      phone,
      4,
      clay(() => carriage(tone, i === 0, true, i)),
      (o, f) => {
        const at = twinAt(twin, f.t) - i * 3.35
        stand(o, alongTwin(twin, at, f0))
        o.position.x += f0.ux * 0.02
        // Down go the noses, up go the arms.
        const fall = max(0, min(1, -f0.fy * 1.6 + 0.3))
        const crew = part(o, 'crew')
        crew.position.y = 0.78 + sin(f.t * 9 + i) * 0.035 * (0.4 + fall)
        crew.rotation.set(-0.06 - fall * 0.1, 0, sin(f.t * 5 + i * 1.4) * 0.05)
      },
    ),
  )
}

/** Her head, painted and lit, with the first drop of the coaster through it. */
function yawn(track: GpTrack, phone: boolean): Steps<Mover>[] {
  const deep = 0.3 * YAWN_SIZE
  const paws = [-1, 1].map((s) =>
    mover(phone, 22, jojoReach, (o, f) => {
      // They hold on to the track on both sides of her chin.
      const at = onMag(track, YAWN - YAWN_SIZE * 0.36, s * 12.6, -1.2)
      stand(o, at, true)
      o.scale.setScalar(10)
      o.rotateY(s * 0.12)
      stir(o, f.t)
    }),
  )
  return [
    mover(phone, 30, jojoMouth, (o, f) => {
      stand(o, onMag(track, YAWN, 0, deep - 0.35), true)
      o.scale.setScalar(YAWN_SIZE)
      // She has seen karts before. Now and then she thinks of closing it.
      const u = (f.t % 11) / 1.6
      stir(o, f.t, {
        gape: u < 1 ? sin(u * Math.PI) * 0.16 : 0,
        look: sin(f.t * 0.5) * 0.4,
      })
    }),
    ...paws,
  ]
}

/**
 * Jojo rides the wave beside whoever plays, on a board, and has seen better
 * waves. She waits near its mouth, goes along a little ahead, and stays behind
 * where it runs out.
 */
function companion(track: GpTrack, phone: boolean): Steps<Mover>[] {
  const [home, last] = [PIPE0 + 44, PIPE1 - 30]
  let s = home
  let lat = 9
  let bank = 0
  const here = { x: 0, y: 0, z: 0, on: false }
  surfing.set(track, here)
  let coat: Doll['look'] | undefined
  const it = mover(
    phone,
    8,
    jojoSurf,
    (o, f) => {
      let k: GpKart | undefined
      for (const e of karts.get(track) ?? [])
        if (e.wrapS > PIPE0 - 40 && e.wrapS < PIPE1 && (!k || e.seat < k.seat))
          k = e
      const go = k ? max(home, min(last, k.wrapS + 9.5)) : home
      // As fast as the kart, and faster while she catches up.
      const v = go > home && go < last && k ? Math.hypot(k.vx, k.vz) : 0
      if (Math.abs(go - s) > 90) s = go
      s += (v + (go - s) * 1.8) * f.dt
      // On the wall to the right of whoever comes, wherever that is.
      // At night she keeps out of the headlights, and her fur is dark with water:
      // a dry white belly would shine like a lamp.
      const late = f.lap >= 3
      if (coat) coat.uWet.value = late ? 1 : 0
      const beside = (late ? 11.4 : 9.6) + sin(f.t * 0.55) * 1.6
      const want = (k ? around(track, k) : 0) + beside
      const drift = turned(want - lat) * min(1, f.dt * 2.6)
      lat = turned(lat + drift)
      bank += (max(-1, min(1, drift / max(f.dt, 0.001) / 4)) - bank) * 0.06
      stand(o, onMag(track, s, lat, 0.12 + sin(f.t * 2.3) * 0.08))
      o.scale.setScalar(2.6)
      Object.assign(here, onMag(track, s, lat, 3.4), { on: !!k })
      // The board goes forward. She does not: somebody might be watching.
      part(o, 'body').parent!.rotation.y = 2.62 + sin(f.t * 0.7) * 0.22
      o.rotateY(0.12)
      o.rotateZ(-bank * 0.35 + sin(f.t * 1.7) * 0.05)
      o.rotateX(sin(f.t * 1.3) * 0.05 + 0.05)
      // Now and then she looks across at you, and away again.
      stir(o, f.t, { turn: bank, look: sin(f.t * 0.6) * 0.9 - 0.3, bump: 0.3 })
    },
    undefined,
    6.4,
  )
  const dressed = function* (): Steps<Mover> {
    const she = yield* it
    if (she.rig instanceof Doll) coat = she.rig.look
    return she
  }
  return [dressed(), ...leaps(track, phone), shoal(track, phone)]
}

/** Metres round the hollow of the wave, by the shorter way. */
const turned = (lat: number) => {
  const all = TAU * BARREL
  return lat - all * Math.round(lat / all)
}

/** How far round the hollow a kart is, from its floor to the right. */
function around(track: GpTrack, k: GpKart) {
  const q = sampleAt(track, k.wrapS, near)
  const r = q.pipe || 40
  const h = Math.hypot(q.nx, q.nz) || 1
  const u = -((k.x - q.x) * q.nx + (k.z - q.z) * q.nz) / h
  return Math.atan2(u, r - (k.y - q.y)) * BARREL
}

/** The first who drives in the wave, or nobody. */
const inside = (track: GpTrack) => {
  let first: GpKart | undefined
  for (const k of karts.get(track) ?? [])
    if (k.wrapS > PIPE0 + 4 && k.wrapS < PIPE1 - 46)
      if (!first || k.seat < first.seat) first = k
  return first
}

/** Two dolphins who leap from wall to wall over whoever drives below. */
function leaps(track: GpTrack, phone: boolean): Steps<Mover>[] {
  const LONG = 1.75
  return [0, 1].map((i) => {
    let from = -10
    let s0 = PIPE0 + 60
    let way = 1
    let wet = 0
    let floor0 = 0
    return mover(
      phone,
      5,
      clay(dolphin),
      (o, f) => {
        const k = inside(track)
        if (f.t < from) from = f.t - 9
        if (f.t - from > 4.6 && k) {
          from = f.t + i * 0.34
          s0 = k.wrapS + 38 + i * 3.4
          floor0 = around(track, k)
          way = floor(f.t) % 2 ? 1 : -1
          wet = 0
        }
        const u = (f.t - from) / LONG
        if (u <= 0 || u >= 1) return void o.scale.setScalar(0.0001)
        const x = way * (u * 2 - 1) * 8.2
        const y = 2.6 + 7.6 * (1 - (u * 2 - 1) ** 2)
        const p = onMag(track, s0 + u * 9, floor0, 0)
        const [vx, vy] = [way * 16.4, -30.4 * (u * 2 - 1)]
        const v = Math.hypot(vx, vy, 9)
        const at = (a: number, b: number, c: number, k: 'x' | 'y' | 'z') =>
          a * p[`r${k}`] + b * p[`u${k}`] + c * p[`f${k}`]
        const nose = (k: 'x' | 'y' | 'z') => -at(vx, vy, 9, k) / v
        const w = Math.hypot(vx, vy)
        // Its back is on the outside of the bow.
        const top = (k: 'x' | 'y' | 'z') =>
          at((-vy / w) * way, (vx / w) * way, 0, k)
        LEAP[2].set(nose('x'), nose('y'), nose('z'))
        LEAP[1].set(top('x'), top('y'), top('z'))
        LEAP[0].crossVectors(LEAP[1], LEAP[2]).normalize()
        LEAP[1].crossVectors(LEAP[2], LEAP[0])
        o.quaternion.setFromRotationMatrix(
          m4.makeBasis(LEAP[0], LEAP[1], LEAP[2]),
        )
        o.position.set(
          p.x + at(x, y, 0, 'x'),
          p.y + at(x, y, 0, 'y'),
          p.z + at(x, y, 0, 'z'),
        )
        o.scale.setScalar(1.5)
        const beat = f.t * 9 + i
        part(o, 'body').rotation.x = sin(beat) * 0.1
        part(o, 'fluke').rotation.x = sin(beat - 0.9) * 0.45
        // Out of one wall, and into the other.
        if ((wet < 1 && u > 0.04) || (wet < 2 && u > 0.93)) {
          wet++
          const { x, y, z } = o.position
          splashes.push({ x, y, z, big: 1 })
        }
      },
      170,
      6.6,
    )
  })
}
const LEAP = [new T.Vector3(), new T.Vector3(), new T.Vector3()]

/** Flying fish, a dozen, who hop along the other wall beside a kart. */
function shoal(track: GpTrack, phone: boolean): Steps<Mover> {
  const N = phone ? 7 : 14
  let s = PIPE0 + 50
  let lat = 0
  const fish = (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < N; i++)
      joint(root, 0, 0, 0, (b) => {
        flyingFish(b, far, i)
      }).name = `f${i}`
    return root as T.Group
  }
  return mover(
    phone,
    16,
    fish,
    (o, f) => {
      const k = inside(track)
      const go = k ? k.wrapS + 19 : PIPE0 + 50
      if (Math.abs(go - s) > 60) s = go
      const v = k ? Math.hypot(k.vx, k.vz) : 0
      s += (v + (go - s) * 1.4) * f.dt
      if (k) lat += turned(around(track, k) - lat) * min(1, f.dt * 1.5)
      const mid = onMag(track, s, 0, 0)
      o.position.set(mid.x, mid.y, mid.z)
      for (let i = 0; i < N; i++) {
        const one = part(o, `f${i}`)
        const u = (f.t * (0.62 + (i % 5) * 0.05) + i * 0.377) % 1
        const air = u / 0.72
        if (air >= 1 || !k) {
          lit(one, false)
          continue
        }
        const p = onMag(
          track,
          s + ((i * 5.3) % 17) - 8 + air * 3,
          turned(lat - 6.5 - ((i * 3.7) % 7) + air * 1.6),
          0.1 + sin(air * Math.PI) * 1.9,
        )
        stand(one, p)
        one.rotateX(cos(air * Math.PI) * 0.75)
        one.position.set(p.x - mid.x, p.y - mid.y, p.z - mid.z)
        one.scale.setScalar(1.25)
      }
    },
    150,
  )
}

/** Hides the sides of the wave that nobody can see: see `veil`. */
function* mask(track: GpTrack): Steps<Mover> {
  const m = track.samples[floor((PIPE0 + PIPE1) / 4)]
  const mid: [number, number, number] = [m.x, m.y, m.z]
  const it = yield* mover(
    true,
    420,
    () => joint(null, 0, 0, 0, (b) => veil(track, b, mid)),
    (o) => void o.position.set(...mid),
  )
  const rig = it.rig as Rig
  for (const mesh of rig.meshes) {
    mesh.material = new T.MeshBasicMaterial({
      colorWrite: false,
      // After all that is solid, and before the water.
      transparent: true,
    }) as unknown as typeof mesh.material
    mesh.renderOrder = 0.5
  }
  // It is no thing, so it throws no shadow.
  const show = rig.show.bind(rig)
  rig.show = (level) => show(level, false)
  return it
}

/** On boards, high on the wall of the wave or outside on its face. */
function surfers(track: GpTrack, phone: boolean): Steps<Mover>[] {
  return SURFERS.map((look, i) => {
    const body = (): T.Object3D => {
      const root = limb(null, 0, 0, 0, (c) => {
        c.as(MAT.paint, 1).skin(
          (_u, _a, x) => (Math.abs(x) < 0.06 ? look.stripe2 : look.board),
          [
            [0, 0.2, -1.5, 0.02, 0.01],
            [0, 0.09, -1.2, 0.22, 0.035],
            [0, 0.03, -0.4, 0.31, 0.05],
            [0, 0.03, 0.5, 0.29, 0.05],
            [0, 0.05, 1.2, 0.13, 0.03],
          ],
          { square: 2.4, steps: 20 },
        )
        for (const x of [-0.14, 0.14])
          c.as(MAT.rubber, 0.6).skin('#20304f', [
            [x, 0.02, 0.95, 0.012, 0.1],
            [x, -0.14, 1.12, 0.006, 0.05],
          ])
      })
      const side = limb(root, 0, 0.08, 0)
      side.name = 'side'
      side.rotation.y = i % 2 ? 1.35 : -1.35
      folk(side, [0, 0, 0], look)
      return root
    }
    return mover(
      phone,
      3,
      clay(body),
      (o, f) => {
        // Each goes along with the wave for a while, then starts again.
        const long = PIPE1 - PIPE0 - 90
        const s = PIPE0 + 50 + ((f.t * 5.5 + (i * long) / 3) % long)
        const lat = [-17, 21, 26][i] + sin(f.t * 0.7 + i * 2) * 2.6
        stand(o, onMag(track, s, lat, 0.12))
        const lean = cos(f.t * 0.7 + i * 2)
        o.rotateY(-lean * 0.35)
        o.rotateZ(-lean * 0.16)
        o.scale.setScalar(1.35)
        crouch(o, 0.75 + sin(f.t * 1.4 + i) * 0.15)
        const legs: [number, number][] = [
          [-0.42, 0],
          [0.42, 1],
        ]
        for (const [z, n] of legs) part(o, `leg${n}`).rotation.z = z
        part(o, 'chest').rotation.set(-0.35, 0.3, lean * 0.2)
        part(o, 'head').rotation.set(0.25, i % 2 ? -1 : 1, 0)
        for (const [n, k] of [-1, 1].entries()) {
          part(o, `arm${n}`).rotation.set(
            0.2,
            0,
            k * (1.35 + sin(f.t * 2 + n + i) * 0.2),
          )
          part(o, `fore${n}`).rotation.set(0.3, 0, k * 0.2)
        }
      },
      260,
    )
  })
}

/** Passengers in the way, who leap for the rail when a kart comes. */
function strollers(track: GpTrack, phone: boolean): Steps<Mover>[] {
  return STROLLERS.map((look, i) => {
    const home = BAIL + [44, 73, 96][i]
    let fear = 0
    return mover(
      phone,
      2,
      clay(() => folk(null, [0, 0, 0], look).root),
      (o, f) => {
        const s = home + sin(f.t * 0.16 + i * 2) * 5
        let near = 0
        for (const k of karts.get(track) ?? [])
          if (k.wrapS > s - 26 && k.wrapS < s + 3) near = 1
        // Quickly out of the way, and back when all is quiet.
        fear += (near - fear) * (1 - Math.exp(-f.dt * (near ? 9 : 1.1)))
        const leap = sin(min(1, fear * 1.05) * Math.PI) * (near ? 1 : 0.15)
        stand(o, onMag(track, s, 9.1 + fear * 2.9, leap * 1.1))
        const walk = (1 - fear) * sin(f.t * 5 + i)
        o.rotateY(
          (cos(f.t * 0.16 + i * 2) > 0 ? 0 : Math.PI) * (1 - fear) - fear * 1.9,
        )
        crouch(o, leap * 0.7)
        part(o, 'leg0').rotation.x += walk * 0.5
        part(o, 'leg1').rotation.x -= walk * 0.5
        part(o, 'chest').rotation.set(-fear * 0.12, 0, 0)
        for (const [n, k] of [-1, 1].entries()) {
          part(o, `arm${n}`).rotation.set(
            -k * walk * 0.5,
            0,
            k * (0.1 + fear * (2.3 + sin(f.t * 16 + n) * 0.25)),
          )
          part(o, `fore${n}`).rotation.set(0.25, 0, k * fear * 0.3)
        }
      },
      140,
    )
  })
}

/** P, I, K and E on the bridge, and the lamps in the floor of the table. */
function lights(stage: Stage, phone: boolean): Steps<Mover>[] {
  const { track } = stage
  const q = sampleAt(track, LANES - 3, {} as GpSample)
  const tones = ['#ff4f8f', '#ffb53a', '#37d8ee', '#8cf05a']
  const word = (far: boolean) => {
    const root = joint(null, 0, 0, 0, (b) => {
      for (const [i, c] of 'PIKE'.split('').entries()) {
        // The channel that the tube of light lies in shines a little always.
        b.home()
        b.glow = 0.3
        put(b, c, '#fff1d6', i, 0.4, far, 0.55)
        b.glow = 0
      }
    })
    'PIKE'.split('').forEach((c, i) => {
      joint(root, 0, 0, 0, (b) => {
        b.glow = 1
        put(b, c, tones[i], i, 0.25, far, 0.92)
        b.glow = 0
      }).name = c
    })
    return root
  }
  const put = (
    b: Bag,
    c: string,
    tone: string,
    i: number,
    thick: number,
    far: boolean,
    z: number,
  ) => {
    const from = b.pos.length
    b.kind = KIND.plain
    letterTube(b, c, tone, 3.05, thick, far ? 5 : 12, z)
    b.rework(from, (at) => at.set(at.x + (i - 1.5) * 6.2, at.y + 8.1, at.z))
  }
  const bridge = mover(phone, 18, word, (o, f) => {
    o.position.set(q.x, q.y, q.z)
    o.rotation.set(0, -q.yaw, 0)
    // They burn. Now and then one after the other goes out for a beat, and
    // then all of them blink twice.
    const u = floor(f.t * 3) % 24
    'PIKE'
      .split('')
      .forEach((c, i) => lit(part(o, c), u !== i && u !== 5 && u !== 7))
  })
  // The lamps stand in the world's own axes, in bands from wall to wall. They
  // light up one after the other before whoever comes first.
  const mid =
    track.samples[floor(((BUMP + 50) / track.lapLength) * track.samples.length)]
  const BANDS = 16
  const DEEP = 13
  let head = 0
  const chase = mover(
    phone,
    110,
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (let k = 0; k < BANDS; k++)
        joint(root, 0, 0, 0, (b) => {
          const a = new Paint(stage, b, LANES)
          a.layer = 12
          a.glow = 1
          LAMPS.forEach(({ d, lat, color }) => {
            if (min(BANDS - 1, max(0, floor(d / DEEP))) !== k) return
            a.disc(color, d, lat, 0.52, 0.9, far ? 8 : 20)
            a.layer = 13
            a.disc('#fffbe8', d, lat, 0.24, 0.42, far ? 6 : 14)
            a.layer = 12
          })
          a.glow = 0
          b.rework(0, (at) => at.set(at.x - mid.x, at.y - mid.y, at.z - mid.z))
        }).name = `l${k}`
      return root
    },
    (o, f) => {
      o.position.set(mid.x, mid.y, mid.z)
      let first = -1
      for (const k of karts.get(track) ?? []) {
        const d = k.wrapS - LANES
        if (d > -60 && d < BANDS * DEEP) first = max(first, d)
      }
      const all = f.t % 13 > 12.2 && floor(f.t * 8) % 2 === 0
      // Alone it runs down the table by itself.
      head = first > -1 ? first : (f.t * 46) % (BANDS * DEEP + 60)
      for (let k = 0; k < BANDS; k++) {
        const ahead = (k + 0.5) * DEEP - head
        const wave = (f.t * 5.5 - k * 0.34) % 1
        lit(
          part(o, `l${k}`),
          all || (ahead > -DEEP && ahead < 66 && wave < 0.62),
        )
      }
    },
  )
  return [bridge, chase, marbles(track, phone), spinners(track, phone)]
}

/** Steel balls that roll along the wires over the table, one after another. */
function marbles(track: GpTrack, phone: boolean): Steps<Mover> {
  const N = phone ? 3 : 6
  const mid = onMag(track, BUMP + 50, 0, 0)
  const [x, y, z] = [mid.x, mid.y, mid.z]
  const LONG = RAIL.d1 - RAIL.d0
  return mover(
    phone,
    125,
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (let i = 0; i < N; i++)
        joint(root, 0, 0, 0, (b) => {
          b.kind = KIND.chrome
          ball(b, '#f4f8fc', 0, 0, 0, 0.6, 0.6, far ? 12 : 28, far ? 8 : 18)
          // A dull stripe, or nobody would see it roll.
          b.kind = KIND.gloss
          hoop(b, '#7f8b99', 0, 0, 0, 0.606, 0.02, 0.14, far ? 12 : 28)
        }).name = `m${i}`
      return root as T.Group
    },
    (o, f) => {
      o.position.set(x, y, z)
      for (let i = 0; i < N; i++) {
        const one = part(o, `m${i}`)
        const u = (f.t / 17 + i / N + sin(f.t * 0.9 + i) * 0.006) % 1
        const { p, f: way } = onRail(track, RAIL.d0 + u * LONG)
        one.position.set(p[0] - x, p[1] + 0.5 - y, p[2] - z)
        one.rotation.set(0, Math.atan2(-way[0], -way[2]), 0)
        one.rotateX((-u * LONG) / 0.6)
      }
    },
    260,
  )
}

/** A gate with a plate in each of the four lanes, which whirl as karts pass. */
function spinners(track: GpTrack, phone: boolean): Steps<Mover> {
  const at = onMag(track, LANES + 12, 0, 0)
  const LATS = [-9.6, -3.2, 3.2, 9.6]
  const TONE = ['#ff4fa0', '#ff8a2a', '#3fd0c9', '#7be04a']
  const turn = [0, 0, 0, 0]
  const speed = [0, 0, 0, 0]
  const HIGH = 4.1
  return mover(
    phone,
    15,
    (far) => {
      const root = joint(null, 0, 0, 0, (b) => {
        const n = far ? 6 : 14
        b.kind = KIND.chrome
        b.tube('#e9f0f7', -12.8, HIGH, 0, 0.09, 12.8, HIGH, 0, 0.09, n)
        for (const x of [-12.8, -6.4, 0, 6.4, 12.8]) {
          b.tube('#dfe7ef', x, 0, 0, 0.17, x, HIGH + 0.3, 0, 0.15, n)
          b.kind = KIND.gloss
          b.glow = 0.5
          ball(b, '#ffd23c', x, HIGH + 0.5, 0, 0.34, 0.34, far ? 8 : 18, 10)
          b.glow = 0
          b.kind = KIND.chrome
        }
      })
      LATS.forEach((x, i) => {
        joint(root, x, HIGH, 0, (b) => {
          b.kind = KIND.gloss
          b.box(TONE[i], 0, 0, 0, 4.6, 1.5, 0.14)
          b.box('#20204a', 0, 0, 0, 4.2, 1.16, 0.18)
          b.glow = 0.8
          b.kind = KIND.plain
          for (const s of [-1, 1]) {
            const from = b.pos.length
            letterTube(b, 'PIKE'[i], TONE[i], 0.92, 0.1, far ? 4 : 8)
            // The other side has it too, upside down, as spinners do.
            b.rework(from, (v) =>
              v.set(v.x, (v.y - 0.46) * s, (v.z * 0.4 + 0.14) * s),
            )
          }
          for (const s of [-1, 1])
            for (const x of [-1.5, 1.5])
              ball(b, '#fff3b8', x, 0, s * 0.12, 0.22, 0.22, far ? 6 : 14, 8)
          b.glow = 0
        }).name = `s${i}`
      })
      return root as T.Group
    },
    (o, f) => {
      stand(o, at)
      for (const k of karts.get(track) ?? []) {
        const d = k.wrapS - LANES - 12
        if (d < 0 || d > 3) continue
        const q = sampleAt(track, k.wrapS, near)
        const lat = -((k.x - q.x) * q.nx + (k.z - q.z) * q.nz)
        speed[max(0, min(3, floor(lat / 6.4 + 2)))] = 26
      }
      for (let i = 0; i < 4; i++) {
        speed[i] = max(0.9, speed[i] * Math.exp(-f.dt * 0.9))
        turn[i] -= speed[i] * f.dt
        part(o, `s${i}`).rotation.x = turn[i]
      }
    },
    240,
  )
}
const near = {} as GpSample

/** The airship hangs in the sky where the lift hill points. */
function ship(track: GpTrack, phone: boolean): Steps<Mover> {
  const p = track.samples[Math.floor(TOP / 2)]
  const h = Math.hypot(p.tx, p.tz) || 1
  const [fx, fz] = [p.tx / h, p.tz / h]
  return mover(phone, 24, airship, (o, f) => {
    const a = f.t * 0.045
    // To and fro across what a driver sees on the way up.
    const across = sin(a) * 24 + 42
    const ahead = 80 + cos(a) * 20
    o.position.set(
      p.x + fx * ahead - fz * across,
      p.y + 21 + sin(f.t * 0.4) * 0.9,
      p.z + fz * ahead + fx * across,
    )
    // Her nose goes first, all the way round.
    const [va, vb] = [cos(a) * 24, -sin(a) * 20]
    const dx = fx * vb - fz * va
    const dz = fz * vb + fx * va
    o.rotation.set(sin(f.t * 0.5) * 0.02, Math.atan2(-dx, -dz), 0)
    part(o, 'tail').rotation.set(0, 0, sin(f.t * 1.1) * 0.22)
    part(o, 'p0').rotation.z = f.t * 9
    part(o, 'p1').rotation.z = -f.t * 9
  })
}

/** The plunger's coil round the way in: it is drawn back, and let go. */
function shot(track: GpTrack, phone: boolean): Steps<Mover> {
  return mover(
    phone,
    22,
    plunger,
    (o, f) => {
      stand(o, onMag(track, PLUNGER - 2, 0, 0))
      const u = f.t % 3.2
      const back = u < 2.2 ? (u / 2.2) ** 1.6 : 0
      const ring = u >= 2.2 ? sin((u - 2.2) * 34) * Math.exp((2.2 - u) * 5) : 0
      const long = 1 - back * 0.55 + ring * 0.16
      part(o, 'coil').scale.z = long
      part(o, 'coil').position.z = -16 * (1 - long)
      part(o, 'plate').position.z = -16 * (1 - long)
    },
    320,
  )
}

/** Seven wheels with digits, which turn to the score. */
function counter(phone: boolean): Steps<Mover> {
  const seen = [0, 0, 0, 0, 0, 0, 0]
  return mover(phone, 12, reels, (o, f) => {
    o.position.set(GLASS.x + 3.9, 10.15, -GLASS.n)
    o.rotation.set(0, -Math.PI / 2, 0)
    o.scale.setScalar(0.9)
    // Somebody plays on when no kart is about.
    board.points += f.dt * 140
    board.shown += (board.points - board.shown) * (1 - Math.exp(-f.dt * 5))
    for (let k = 0; k < 7; k++) {
      const n = floor(board.shown / 10 ** (6 - k)) % 10
      // The long way round is never the way back.
      const ahead = (((n - (seen[k] % 10)) % 10) + 10) % 10
      seen[k] += ahead * (1 - Math.exp(-f.dt * 9))
      part(o, `w${k}`).rotation.x = (seen[k] / 10) * TAU
    }
  })
}

function wheel(phone: boolean): Steps<Mover> {
  return mover(phone, 34, ferris, (o, f) => {
    o.position.set(WHEEL.x, WHEEL.y, -WHEEL.n)
    o.rotation.set(0, -((WHEEL.face + 180) * Math.PI) / 180, 0)
    const a = f.t * 0.13
    part(o, 'rim').rotation.z = a
    for (let i = 0; i < 16; i++) {
      const b = a + (i / 16) * TAU
      const c = part(o, `c${i}`)
      c.position.set(cos(b) * WHEEL.r, sin(b) * WHEEL.r, 0)
      c.rotation.z = sin(f.t * 0.9 + i) * 0.06
    }
    lit(part(o, 'a'), floor(f.t * 2) % 2 === 0)
    lit(part(o, 'b'), floor(f.t * 2) % 2 === 1)
  })
}

function row(track: GpTrack, phone: boolean): Steps<Mover>[] {
  const y = (x: number, n: number) => {
    let best = track.samples[0]
    let d = Infinity
    for (const p of track.samples) {
      const e = (p.x - x) ** 2 + (p.z + n) ** 2
      if (e < d && p.y < 9) [best, d] = [p, e]
    }
    return best.y
  }
  return [
    ...SHOWS.map(([x, n, face, tone]) => {
      const h = y(x, n)
      return mover(
        phone,
        4,
        clay(() => lowrider(...CARS[tone])),
        (o, f) => {
          o.position.set(x, h + 0.12, -n)
          o.rotation.set(0, (-face * Math.PI) / 180, 0)
          hop(o, f.t * 1.4 + x, 0, 1.5)
        },
        200,
      )
    }),
    mover(
      phone,
      6,
      jojoLoaf,
      (o, f) => {
        o.position.set(ROOF.x, ROOF.y, -ROOF.n)
        o.rotation.set(0, (-ROOF.face * Math.PI) / 180, 0)
        o.scale.setScalar(ROOF.size)
        nap(o, { mood: f.t % 17 > 14 ? 'stir' : 'sleep', t: f.t, dt: f.dt })
      },
      260,
    ),
  ]
}

export function* cast(stage: Stage, phone: boolean): Steps<Cast> {
  const { track } = stage
  const movers: Mover[] = []
  for (const late of [
    ...train(track, phone),
    ...yawn(track, phone),
    ...surfers(track, phone),
    ...strollers(track, phone),
    ...companion(track, phone),
    mask(track),
    ...lights(stage, phone),
    ship(track, phone),
    shot(track, phone),
    counter(phone),
    wheel(phone),
    ...row(track, phone),
  ])
    movers.push(yield* late)
  return yield* castSteps(track, phone, roles, {
    actors: movers,
    play(f) {
      for (const m of movers) {
        m.live = true
        m.play(m.rig.root, f)
        m.at.copy(m.rig.root.position)
      }
    },
  })
}
