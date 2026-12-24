import * as T from 'three'
import { driverOf, outfitOf } from '../contracts/crew'
import { HZ } from '../sim'
import { ANIMALS } from './cast/animals'
import { limb } from './cast/clay'
import { CUES, type Cues, noCues, ONE_HANDED } from './cast/cues'
import type { Beat } from './cast/figure'
import { Swing } from './cast/swing'
import { trimForHolidays } from './cast/festive'
import { WARDROBE } from './cast/outfits'
import { caliper, coil, wishbone } from './cast/parts'
import { flames, helm, RIDES } from './cast/rides'
import { type PartDetail, withDetail } from './geometry'
import { Doll } from './gp/doll'
import { rush } from './gp/steps'

let shadowTx: T.MeshBasicMaterial | undefined
/** Painted when the first kart needs it, so that tools without a page can load this. */
function shadowSkin() {
  if (shadowTx) return shadowTx
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64)
  g.addColorStop(0, 'rgba(7,14,49,.94)')
  g.addColorStop(0.6, 'rgba(7,14,49,.76)')
  g.addColorStop(1, 'rgba(7,14,49,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const texture = new T.CanvasTexture(el)
  texture.colorSpace = T.SRGBColorSpace
  shadowTx = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
  return shadowTx
}

/** How a driver feels about it: each runs from 0 to 1. */
export type Mood = {
  /** Cheers after a trick or a win. */
  joy?: number
  /** Slumps after a hit. */
  woe?: number
  /** Off the ground. */
  air?: number
  /** An angle to look at, away from the road: right is more. */
  look?: number
  /** Thrown back by a boost, or forward by the brakes: 1 to -1. */
  push?: number
  /** Just landed. */
  bump?: number
  dizzy?: number
  squint?: number
  gape?: number
  /** About to land. */
  brace?: number
  /** Shaken about. */
  rattle?: number
  /** What the hands are up to, and which of them does it: 1 is the right. */
  cue?: Partial<Cues>
  hand?: number
}
const CALM: Mood = {}
/** How fast each of these comes and goes. */
const QUICK = [
  ['push', 0.2],
  ['bump', 0.5],
  ['dizzy', 0.2],
  ['squint', 0.12],
  ['gape', 0.2],
  ['brace', 0.3],
  ['rattle', 0.2],
] as const

/** Takes a kart away for good. */
export function dropKart(kart: T.Object3D) {
  kart.removeFromParent()
  ;(kart.userData.drop as (() => void) | undefined)?.()
  kart.traverse((node) => {
    if (node instanceof T.Mesh) node.geometry.dispose()
  })
}

/**
 * A driver in a kart, ready to stand in any scene that has lamps. `look` says
 * who, and in which outfit. Level 2 is right for several of them on stage.
 */
export function buildKart(
  look: number,
  holiday = false,
  level: PartDetail = 2,
  ghost = false,
) {
  const make = (d: PartDetail) => withDetail(d, () => modelKart(look, holiday))
  const model = make(level)
  const furry = level < 3 && !ghost
  const doll = new Doll(model.kart, [model.kart], {
    studio: true,
    ghost,
    furry: furry ? 1 : 0,
    // Hair needs no more corners than this.
    pelt: furry && level < 2 ? () => make(level ? 2 : 1).kart : undefined,
  })
  for (const m of doll.all) model.kart.add(m)
  doll.show(0, true, [16, 9, 7][level] ?? 0)
  model.kart.userData.drop = () => doll.dispose()
  return { ...model, doll }
}

/**
 * The parts of a driver in a kart, before a `Doll` makes one mesh of them. In a
 * race the fire of a boost is made of particles, so it has no flames.
 */
export const modelKart = (look: number, holiday = false, race = false) =>
  rush(kartSteps(look, holiday, race))
export type KartModel =
  ReturnType<typeof kartSteps> extends Generator<string, infer M> ? M : never

export function* kartSteps(look: number, holiday = false, race = false) {
  const who = driverOf(look)
  const ride = RIDES[who]
  const wear = WARDROBE[who][outfitOf(look)] ?? WARDROBE[who][0]
  const kart = new T.Group()
  const shadow = new T.Mesh(new T.PlaneGeometry(2.935, 3.145), shadowSkin())
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.065
  kart.add(shadow)
  const body = limb(kart, 0, 0, 0)
  const wheels = limb(kart, 0, 0, 0)

  const pivots: T.Group[] = []
  const spins: T.Group[] = []
  const radii: number[] = []
  const { x, front, rear, width } = ride.wheels
  for (const s of [-1, 1])
    for (const z of [-1, 1]) {
      const r = z > 0 ? rear : front
      const pivot = limb(wheels, s * x, r + 0.013, z * 0.626)
      const spin = limb(pivot, 0, 0, 0, (c) =>
        ride.tire(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), r, width, z > 0),
      )
      if (ride.springs)
        limb(pivot, 0, 0, 0, (c) =>
          caliper(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), r),
        )
      if (z < 0) pivots.push(pivot)
      spins.push(spin)
      radii.push(r)
      yield 'wheel'
    }

  // Arms and springs between the wheels and the body.
  const springs: { g: T.Object3D; s: number; z: number; tall: number }[] = []
  if (ride.springs) {
    const { tone, top, in: inner = 0.56 } = ride.springs
    const from = x - width / 2 - 0.03
    limb(wheels, 0, 0, 0, (c) =>
      c.both((p) => {
        wishbone(p, from, front, -0.626)
        wishbone(p, from, rear, 0.626)
      }),
    )
    for (const s of [-1, 1])
      for (const z of [-1, 1]) {
        const y = (z > 0 ? rear : front) - 0.02
        const [dx, dy] = [from * (inner - 0.86), top + 0.1 - y]
        const tall = Math.hypot(dx, dy)
        const g = limb(wheels, s * from * 0.86, y, z * (0.626 - 0.13), (c) =>
          coil(c, tall, 0.05, tone),
        )
        g.rotation.z = Math.atan2(-s * dx, dy)
        springs.push({ g, s, z, tall })
      }
  }

  // Everything above the wheels. A heavy driver tips it.
  const [aside, tip] = ride.sag ?? [0, 0]
  const tub = limb(body, 0, 0, 0, (c) => {
    ride.body(c)
  })
  yield 'body'
  const wheel = helm(tub, aside, ride.wheel)
  const seat = limb(tub, aside, 0, 0)
  seat.userData.wheel = wheel
  const figure = ANIMALS[who](seat, wear)
  yield 'driver'
  wear.dress?.(figure)
  yield 'clothes'
  tub.rotation.z = tip
  ride.parts?.(tub, figure.moves)
  if (ride.motor) {
    // It shakes on its mounts: slowly at rest, and finely at speed.
    const { at, draw } = ride.motor
    const motor = limb(tub, ...at, draw)
    const jolt = new Swing(0.05, 0.12)
    figure.moves.push((b) => {
      const w = 34 + 60 * b.pace
      const k = 0.0035 + 0.003 * b.pace + 0.006 * b.boost
      motor.position.set(
        at[0] + k * Math.sin(b.t * w),
        at[1] +
          k * Math.sin(b.t * w * 1.31 + 1) +
          0.03 * jolt.step(b.bump ?? 0, b),
        at[2],
      )
      motor.rotation.z = k * 3 * Math.sin(b.t * w * 0.71)
    })
  }
  if (holiday) trimForHolidays(who, ride, figure, tub)
  const jets = limb(tub, 0, ride.jets[1], ride.jets[2], (c) => {
    if (!race) flames(c, ride.jets)
  })

  // What hangs loose follows a moment later. It is stepped by the race's
  // clock, so several cameras in one frame cannot hurry it.
  const beat: Beat = {
    t: 0,
    pace: 0,
    turn: 0,
    lag: 0,
    boost: 0,
    joy: 0,
    woe: 0,
    air: 0,
    look: 0,
    steps: 0,
    fresh: true,
    push: 0,
    bump: 0,
    dizzy: 0,
    squint: 0,
    gape: 0,
    brace: 0,
    rattle: 0,
    cue: noCues(),
    hand: 1,
  }
  let last = -1
  function animate(
    tick: number,
    speed: number,
    turn: number,
    boost: boolean,
    mood = CALM,
  ) {
    const steps = tick - last
    const fresh = last < 0 || steps < 0 || steps > 40
    const ease = (per: number) => (fresh ? 1 : 1 - Math.exp(-steps * per))
    const side = Math.max(-1, Math.min(1, turn * 2.4))
    beat.t = tick / HZ
    beat.steps = fresh ? 0 : steps
    beat.fresh = fresh
    beat.pace = Math.min(1, Math.abs(speed) / 17)
    beat.turn += (side - beat.turn) * ease(0.25)
    beat.lag += (side - beat.lag) * ease(0.055)
    beat.boost += (+boost - beat.boost) * ease(0.2)
    beat.joy += ((mood.joy ?? 0) - beat.joy) * ease(0.14)
    beat.woe += ((mood.woe ?? 0) - beat.woe) * ease(0.12)
    beat.air += ((mood.air ?? 0) - beat.air) * ease(0.12)
    beat.look += ((mood.look ?? 0) - beat.look) * ease(0.13)
    for (const [k, per] of QUICK)
      beat[k]! += ((mood[k] ?? 0) - beat[k]!) * ease(per)
    const cue = beat.cue!
    let busy = 0
    for (const c of CUES) {
      const to = mood.cue?.[c] ?? 0
      cue[c] += (to - cue[c]) * ease(to > cue[c] ? 0.17 : 0.12)
    }
    for (const c of ONE_HANDED) busy = Math.max(busy, cue[c])
    // The other hand takes over only when this one is back.
    if (fresh || busy < 0.12) beat.hand = mood.hand ?? 1
    last = tick
    wheel.rotation.y = -beat.turn * 1.15
    for (const move of figure.moves) move(beat)
    for (const move of figure.late) move(beat)
    jets.visible = boost
    jets.scale.z = 0.86 + 0.12 * Math.sin(24 * beat.t)
  }
  animate(0, 0, 0, false)
  /** Stretches the springs to wherever the body is now. */
  function settle() {
    for (const { g, s, z, tall } of springs) {
      const up =
        body.position.y +
        body.rotation.z * s * x * 0.5 -
        body.rotation.x * z * 0.6
      g.scale.y = Math.max(0.6, Math.min(1.5, 1 + up / tall))
    }
  }
  return {
    kart,
    body,
    wheels,
    animate,
    settle,
    pivots,
    spins,
    radii,
    figure,
    jets,
  }
}
