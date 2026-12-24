// The people of Lindsay: round heads, rosy cheeks and a smile for everyone.
import { type Bag, hash } from '../../mesh'
import { type Figure, figure, person } from '../../people'
import type { Stage } from '../../stage'

const SKINS = ['#f3d0ae', '#e3b288', '#c48a5e', '#8f5c3e', '#f7dfc6']
const SHIRTS = [
  '#e5533d',
  '#2f86c9',
  '#ffc531',
  '#46a35b',
  '#f08a2a',
  '#fff6e4',
  '#e77fa6',
]
const HAIRS = ['#3a2a22', '#6b4226', '#d9a441', '#a8a29a', '#1f1c22', '#8c4a2a']

export type Folk = {
  x?: number
  y?: number
  z?: number
  turn?: number
  seed?: number
  skin?: string
  shirt?: string
  pants?: string
  hair?: string
  /** A long style, a short one or a bun. */
  cut?: 'short' | 'bob' | 'bun'
  hat?: string
  /** Straw with a wide brim, or a cap. */
  brim?: number
  skirt?: boolean
  apron?: string
  /** 1 is grown up, 0.7 a child. */
  size?: number
  /** Where the hands are. */
  pose?: 'wave' | 'cheer' | 'hips' | 'stand' | 'hold' | 'none'
  sit?: boolean
  /** How high it hops, 0 to 1. */
  hop?: number
  glasses?: boolean
  /** Braid, buttons, white gloves and a tall hat, in the colour of `shirt`. */
  uniform?: boolean
  /** Where the left (+x) and the right hand hold something. */
  hands?: Figure['hands']
}

/** One person, 1.75 m tall, on y = 0 and facing +z. */
export function folk(b: Bag, _far: boolean, o: Folk = {}) {
  const seed = o.seed ?? 1
  const pick = (list: readonly string[], k: number) =>
    list[Math.floor(hash(seed * k) * list.length)]
  const hair = o.hair ?? pick(HAIRS, 7)
  figure(b, {
    x: o.x,
    y: o.y,
    z: o.z,
    turn: o.turn,
    seed,
    size: o.size ?? (hash(seed * 3.1) > 0.74 ? 0.7 : 1),
    skin: o.skin ?? pick(SKINS, 5),
    top: o.shirt ?? pick(SHIRTS, 1),
    pants: o.pants ?? (hash(seed * 11) > 0.5 ? '#3d5a86' : '#5a4a44'),
    hair: o.hat ?? hair,
    under: hair,
    cut: o.cut ?? (o.skirt ? 'bob' : 'short'),
    hat: !o.hat ? undefined : o.uniform ? 'shako' : o.brim ? 'straw' : 'cap',
    legs: o.skirt ? 'skirt' : 'long',
    shirt: o.uniform ? 'uniform' : 'plain',
    gloves: o.uniform ? '#ffffff' : undefined,
    apron: o.apron,
    glasses: o.glasses,
    sits: o.sit,
    hop: o.hop,
    hands: o.hands,
    pose:
      o.pose ??
      (['wave', 'cheer', 'cheer', 'hips'] as const)[
        Math.floor(hash(seed * 13) * 4)
      ],
  })
}

/**
 * Draws something and moves it. Clones that were there before stay where they
 * are, which `Bag.rework` alone cannot promise.
 */
export function moved(
  b: Bag,
  draw: () => void,
  turn: Parameters<Bag['rework']>[1],
) {
  const old = b.stamps.splice(0)
  const from = b.pos.length
  draw()
  b.rework(from, turn)
  b.stamps.unshift(...old)
}

/** People in a loose line beside the road, all facing it. */
export function crowd(
  stage: Stage,
  s: number,
  lat: number,
  many: number,
  gap = 1.15,
  rows = 1,
) {
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < many; k++) {
      const seed = s * 1.7 + lat + k * 3.1 + r * 57
      if (hash(seed * 1.9) < 0.12) continue
      const at = stage.site(
        s + (k - (many - 1) / 2) * gap + hash(seed) * 0.5 + r * 0.6,
        lat + Math.sign(lat) * (r * 1.1 + hash(seed * 3) * 0.6),
      )
      stage.stand(
        at,
        (b) => person(b, seed),
        1.12,
        (hash(seed * 41) - 0.5) * 0.6,
      )
    }
}
