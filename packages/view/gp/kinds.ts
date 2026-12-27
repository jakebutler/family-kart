import * as T from 'three'

/**
 * Surfaces the scenery shader can lay over a vertex colour. Set `bag.kind` and
 * every shape that follows gets it. Patterns are laid out in metres in world
 * space, so no texture coordinates are needed. Each has relief, roughness and
 * wear of its own: see `LOOKS` in paint.ts. Phones show the nearest of the
 * first sixteen.
 *
 * - `road` asphalt: chips, cracks and wear; puddles that mirror when it rains.
 *   A pale colour makes it concrete
 * - `leaf` meadow where it lies flat, leaves where it stands or has `sway`
 * - `rock` strata and cracks; packed dirt where it lies flat
 * - `wood` grain, and boards where it is the road. `plain` paint
 * - `snow` drifts with blue hollows, and sparks near the lens
 * - `wet` asphalt after rain: mirrors the sky, and lamps at night
 * - `brick` running bond with mortar. `tile` glazed squares, shiny
 * - `metal` panels with seams and rivets; bare metal if grey, else painted
 * - `glass` a window: rooms behind it, sky on it. At night it glows in its own
 *   colour. Give each window its own `phase` (0..1): a quarter stays dark
 * - `sand` ripples and bright grains
 * - `foam` white water that comes and goes: a strip along a shore
 * - `stucco` rough plaster for walls. `plaster` the same, smooth
 * - `gloss` lacquer under a clear coat: cars, ships and aircraft
 * - `room` the inside of a building. Floors are polished, and its `glow` is
 *   as strong by day as at night, because lamps there never go out
 * - `concrete` poured, with pores and hairline cracks. `dirt` packed earth
 * - `bark` ridges that run up a trunk. `planks` boards laid side by side
 * - `roof` clay tiles in rows that run level. `straw` thatch, baskets, hay
 * - `hedge` a wall of small leaves. `lawn` mown grass, without tufts
 * - `foliage` single leaves made of a few triangles: light shines through
 * - `fabric` woven cloth and canvas. `carpet` loops of wool
 * - `cardboard` with the ribs of its core. `rubber` dull and black
 * - `peel` the skin of an orange. `candy` hundreds and thousands
 * - `chrome` a mirror. `steel` brushed bare metal
 * - `flute` the cut edge of cardboard: waves between two liners, 12 cm for
 *   each board, along the longer side. `phase` shifts them
 * - `foil` crinkled metal wrap. `tape` clear parcel tape, glossy
 * - `bulb` glowing glass that breathes (`phase` below 0.5) or blinks
 *
 * `glow` works with every kind, and is three times as strong at night.
 */
export const KIND = {
  road: 0,
  leaf: 1,
  rock: 2,
  wood: 3,
  plain: 4,
  snow: 5,
  wet: 6,
  brick: 7,
  tile: 8,
  metal: 9,
  glass: 10,
  sand: 11,
  foam: 12,
  stucco: 13,
  gloss: 14,
  room: 15,
  concrete: 16,
  bark: 17,
  planks: 18,
  roof: 19,
  hedge: 20,
  fabric: 21,
  cardboard: 22,
  rubber: 23,
  peel: 24,
  carpet: 25,
  candy: 26,
  dirt: 27,
  plaster: 28,
  chrome: 29,
  lawn: 30,
  foliage: 31,
  straw: 32,
  steel: 33,
  flute: 34,
  foil: 35,
  tape: 36,
  bulb: 37,
} as const

const PLANTS: readonly number[] = [
  KIND.leaf,
  KIND.plain,
  KIND.bark,
  KIND.foliage,
]
/** Are trees, bushes and flowers made of it? */
export const plantlike = (kind: number) => PLANTS.includes(kind)

/** Kinds are kept in one byte of `fx`, as a share of this. */
export const KINDS = 64
/** The kind that a byte of `fx` stands for. */
export const kindOf = (byte: number) => Math.round((byte / 255) * KINDS)

export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function hash2(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 269.5) * 43758.5453
  return n - Math.floor(n)
}

/** Smooth value noise in 0..1. */
export function noise2(x: number, z: number) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export function clamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v
}

export function ease(a: number, b: number, v: number) {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

const paints = new Map<string, T.Color>()
/** A shared colour. Never write to the result. */
export function ink(c: string | T.Color) {
  if (typeof c !== 'string') return c
  let hit = paints.get(c)
  if (!hit) paints.set(c, (hit = new T.Color(c)))
  return hit
}

/** The same colour, `by` times as light. */
export const dimmed = (c: string | T.Color, by: number) =>
  ink(c).clone().multiplyScalar(by)

const mixed = new T.Color()
export function blendInk(a: string, b: string, u: number, out = mixed) {
  return out.copy(ink(a)).lerp(ink(b), u)
}

/**
 * Kinds that roll smoothly where they lie as open ground, instead of showing
 * their triangles.
 */
export const ROLLING: readonly number[] = [
  KIND.leaf,
  KIND.snow,
  KIND.sand,
  KIND.dirt,
  KIND.lawn,
]
