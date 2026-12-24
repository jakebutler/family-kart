import * as T from 'three'
import type { Block } from '../../battle'
import { groundAt } from '../../battle/space'
import { type Actor, actor, part } from '../gp/cast'
import { type Bag, hash, KIND } from '../gp/mesh'
import { joint } from '../gp/rig'
import { ball, lathe, plate } from '../gp/shapes'
import type { ArenaFrame, Site } from './site'

/** Shapes that every arena can use: each stands where its block stands. */

const HALF = Math.PI / 2

/** Sets the pen down at a block's middle: -z is ahead and +x to the right. */
export const at = (b: Bag, blk: Block, y = blk.y0) =>
  b.place(blk.x, y, blk.z, blk.yaw)

/** A wedge to drive up, or a box if it is level. `skirt` reaches below it. */
export function wedge(
  b: Bag,
  blk: Block,
  color: string,
  top = color,
  thick = 0,
  skirt = 0.3,
) {
  const { hx, hz, y1, y2 = y1 } = blk
  b.place(blk.x, 0, blk.z, blk.yaw - HALF)
  const foot = thick ? [y1 - thick, y2 - thick] : [-skirt, -skirt]
  plate(
    b,
    color,
    [
      [-hz, foot[0]],
      [hz, foot[1]],
      [hz, y2],
      [-hz, y1],
    ],
    -hx,
    hx,
    top,
  )
}

/** A box or a drum as tall as its block. */
export function solid(b: Bag, blk: Block, color: string, skirt = 0.3) {
  at(b, blk, 0)
  const y0 = blk.y0 > 0 ? blk.y0 : -skirt
  if (blk.r)
    lathe(
      b,
      color,
      0,
      0,
      0,
      [
        [blk.r, y0],
        [blk.r, blk.y1],
        [0, blk.y1],
      ],
      20,
    )
  else
    b.box(color, 0, (y0 + blk.y1) / 2, 0, 2 * blk.hx, blk.y1 - y0, 2 * blk.hz)
}

/** A leafy crown on a trunk, `tall` metres high. */
export function tree(
  b: Bag,
  far: boolean,
  tall: number,
  wide: number,
  leaf: string,
  top: string,
  seed: number,
) {
  b.kind = KIND.wood
  b.tube('#7a5638', 0, -0.2, 0, wide * 0.17, 0, tall * 0.55, 0, wide * 0.1, 7)
  b.kind = KIND.leaf
  b.sway = 0.25
  b.phase = hash(seed)
  const n = far ? 3 : 7
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed
    const r = i ? wide * 0.42 : 0
    const s = i ? 0.62 : 0.9
    b.lump(
      leaf,
      Math.cos(a) * r,
      tall * (0.62 + 0.2 * hash(seed + i * 3.1)),
      Math.sin(a) * r,
      wide * s,
      wide * s * 0.86,
      wide * s,
      seed + i,
      far ? 0 : 1,
      top,
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** One thing that moves, with what it does each frame. */
export type Mover = { a: Actor; play(o: T.Object3D, f: ArenaFrame): void }

/** Makes something that moves out of drawings for near and far. */
export function mover(
  phone: boolean,
  radius: number,
  make: (far: boolean) => T.Group,
  play: Mover['play'],
  lens?: number,
): Mover {
  const a = actor(make, phone, radius)
  a.lens = lens
  return { a, play }
}

/** A thing in one piece. */
export const whole = (draw: (b: Bag, far: boolean) => void) => (far: boolean) =>
  joint(null, 0, 0, 0, (b) => draw(b, far))

/** Runs a list of movers as an arena's cast. */
export function castOf(list: Mover[]) {
  return {
    actors: list.map((m) => m.a),
    play(f: ArenaFrame) {
      for (const { a, play } of list) {
        play(a.rig.root, f)
        // One that hides itself is not drawn at all.
        a.live = a.rig.root.visible
        a.at.copy(a.rig.root.position)
      }
    },
  }
}

/** Walls that slide: each one follows its block, and shivers before it goes. */
export function sliders(
  site: Site,
  phone: boolean,
  draw: (b: Bag, blk: Block, far: boolean) => void,
): Mover[] {
  const { space, def } = site
  return space.sliders.map((i) => {
    const blk = def.blocks[i]
    return mover(
      phone,
      Math.hypot(blk.hx, blk.hz) + 1,
      whole((b, far) => draw(b, blk, far)),
      (o, { battle, t }) => {
        const now = space.blocks[i]
        const warn = warned(battle.clock, battle.slide)
        const shiver = Math.max(warn, battle.slide >= 0 ? 0.5 : 0)
        o.position.set(
          now.x,
          Math.abs(Math.sin(t * 23 + i)) * 0.07 * shiver,
          now.z,
        )
        o.rotation.set(
          0,
          -now.yaw + Math.sin(t * 31 + i * 2) * 0.012 * shiver,
          0,
        )
      },
    )
  })
}

/** 0 to 1 while the walls are about to slide. */
export function warned(clock: number, slide: number) {
  if (clock < 0 || slide >= 0) return 0
  const left = SLIDE_EVERY - (clock % SLIDE_EVERY)
  return left < SLIDE_WARN ? 1 - left / SLIDE_WARN : 0
}

/** Doors on hinges at the top. They swing on for a while. */
export function flaps(
  site: Site,
  phone: boolean,
  draw: (b: Bag, w: number, h: number, far: boolean) => void,
): Mover[] {
  return site.def.flaps.flatMap((f, i) =>
    f.look !== 'flap'
      ? []
      : [
          mover(
            phone,
            f.w,
            (far) => {
              const root = new T.Group()
              const hinge = joint(root, 0, f.h, 0, (b) => {
                draw(b, f.w, f.h, far)
              })
              hinge.name = 'hinge'
              return root
            },
            (o, { race, battle }) => {
              o.position.set(f.x, f.y, f.z)
              o.rotation.y = -f.yaw
              const s = (race.tick - battle.flapTick[i]) / 60
              // Pushed wide open until the lens is through as well, then it
              // swings back and forth to rest.
              const down = Math.max(0, s - 0.85)
              const swing =
                s < 0 || s > 5
                  ? 0
                  : Math.exp(-down * 1.4) *
                    Math.cos(down * 7) *
                    1.62 *
                    Math.min(1, s * 14 + 0.25)
              part(o, 'hinge').rotation.x = -battle.flapDir[i] * swing
            },
          ),
        ],
  )
}

/** Any thing that turns with its block, such as a carousel. */
export function spinners(
  site: Site,
  phone: boolean,
  make: (blk: Block, i: number) => (far: boolean) => T.Group,
): Mover[] {
  return site.def.blocks.flatMap((blk, i) =>
    blk.spin
      ? [
          mover(phone, (blk.r || blk.hx) + 4, make(blk, i), (o, { battle }) => {
            o.position.set(blk.x, 0, blk.z)
            o.rotation.y =
              -blk.yaw - (Math.max(0, battle.clock) / 60) * blk.spin!
          }),
        ]
      : [],
  )
}

/** Rubber drums that jump when somebody runs into them. */
export function drums(
  site: Site,
  phone: boolean,
  draw: (b: Bag, blk: Block, far: boolean) => void,
): Mover[] {
  return site.def.blocks.flatMap((blk, i) => {
    if (!blk.bumper) return []
    let last = -99
    return [
      mover(
        phone,
        blk.r + 1,
        whole((b, far) => draw(b, blk, far)),
        (o, { race, t }) => {
          for (const e of race.gp!.recent ?? race.gp!.events)
            if (e.kind === 'bump' && e.a === -1 && e.b === i) last = e.tick
          const s = (race.tick - last) / 60
          const jump =
            s < 0 || s > 1.2 ? 0 : Math.exp(-s * 5) * Math.cos(s * 32)
          const idle = 0.012 * Math.sin(t * 3 + i)
          o.position.set(blk.x, 0, blk.z)
          const wide = 1 + jump * 0.2 + idle
          o.scale.set(wide, 1 - jump * 0.18 - idle, wide)
        },
      ),
    ]
  })
}

/** Everything drawn plainly, to try an arena before anybody has painted it. */
export function plain(
  b: Bag,
  blk: Block,
  far: boolean,
  color: string,
  kind: number = KIND.plain,
) {
  b.kind = kind
  if (blk.y2 !== undefined) wedge(b, blk, color, color, blk.y0 > 0 ? 0.4 : 0)
  else solid(b, blk, color)
  if (far) return
  b.kind = KIND.plain
}

export { ball, groundAt, lathe, plate }

import { SLIDE_EVERY, SLIDE_WARN } from '../../battle'
