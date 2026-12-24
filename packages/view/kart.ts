import * as T from 'three'
import { driverOf, outfitOf } from '../contracts/crew'
import { HZ } from '../sim'
import { ANIMALS } from './cast/animals'
import { limb } from './cast/clay'
import type { Beat } from './cast/figure'
import { trimForHolidays } from './cast/festive'
import { WARDROBE } from './cast/outfits'
import { flames, helm, RIDES } from './cast/rides'
import { type PartDetail, withDetail } from './geometry'
import { Doll } from './gp/doll'

const shadowTx = (() => {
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
  return new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
})()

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
}
const CALM: Mood = {}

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

/** The parts of a driver in a kart, before a `Doll` makes one mesh of them. */
export function modelKart(look: number, holiday = false) {
  const who = driverOf(look)
  const ride = RIDES[who]
  const wear = WARDROBE[who][outfitOf(look)] ?? WARDROBE[who][0]
  const kart = new T.Group()
  const shadow = new T.Mesh(new T.PlaneGeometry(2.935, 3.145), shadowTx)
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
        ride.tire(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), r, width),
      )
      if (z < 0) pivots.push(pivot)
      spins.push(spin)
      radii.push(r)
    }

  // Everything above the wheels. A heavy driver tips it.
  const [aside, tip] = ride.sag ?? [0, 0]
  const tub = limb(body, 0, 0, 0, (c) => {
    ride.body(c)
  })
  const wheel = helm(tub, aside, ride.wheel)
  const seat = limb(tub, aside, 0, 0)
  seat.userData.wheel = wheel
  const figure = ANIMALS[who](seat, wear)
  wear.dress?.(figure)
  tub.rotation.z = tip
  ride.parts?.(tub, figure.moves)
  if (holiday) trimForHolidays(who, ride, figure, tub)
  const jets = limb(tub, 0, ride.jets[1], ride.jets[2], (c) =>
    flames(c, ride.jets),
  )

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
    last = tick
    wheel.rotation.y = -beat.turn * 1.15
    for (const move of figure.moves) move(beat)
    for (const move of figure.late) move(beat)
    jets.visible = boost
    jets.scale.z = 0.86 + 0.12 * Math.sin(24 * beat.t)
  }
  animate(0, 0, 0, false)
  return { kart, body, wheels, animate, pivots, spins, radii, figure }
}
