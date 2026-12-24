import { bushFor, PLANTS } from './foliage'
import { type Bag, hash } from './mesh'

/**
 * Trees and plants for any course. Each stamps a model of foliage.ts in its own
 * size and colours. `far` no longer matters: a clone looks after its distance.
 */

const FIRS = [
  ['#17503c', '#5fae6e'],
  ['#1a5a48', '#62b487'],
  ['#2f5e30', '#8dbb5a'],
]
const FALL = [
  ['#b8451f', '#ffa24a'],
  ['#c98a1e', '#ffdc6a'],
  ['#a5321f', '#f98a5a'],
]

export function fir(
  b: Bag,
  tall: number,
  wide: number,
  tone: number,
  _far?: boolean,
) {
  const r = wide / 2.75
  b.stamp(PLANTS.fir, {
    turn: tone + tall,
    size: [r, tall / 10, r],
    hues: FIRS[tone % FIRS.length],
  })
}

export function maple(
  b: Bag,
  tall: number,
  tone: number,
  _far: boolean,
  seed: number,
) {
  b.stamp(PLANTS.maple, {
    turn: seed,
    size: tall / 8,
    hues: FALL[tone % FALL.length],
  })
}

export function cedar(
  b: Bag,
  tall: number,
  thick: number,
  _far: boolean,
  seed: number,
) {
  b.stamp(PLANTS.redwood, { turn: seed, size: [thick, tall / 26, thick] })
}

export function fern(b: Bag, size: number, seed: number) {
  b.stamp(PLANTS.fern, { turn: seed, size: size * 1.2 })
}

export function flower(b: Bag, seed: number) {
  const tones = ['#ff6f91', '#ffd23f', '#ffffff', '#b78cff', '#ff8a3d']
  const tone = Math.floor(hash(seed) * 5)
  b.stamp(PLANTS.flowers, {
    turn: seed,
    size: 1.1,
    hues: [
      undefined,
      undefined,
      tone === 1 ? '#8a4a1e' : '#ffd23f',
      tones[tone],
    ],
  })
}

export function weed(b: Bag, tall: number, seed: number) {
  const wide = 1.4 + tall * 0.5
  b.stamp(PLANTS.weed, { turn: seed, size: [wide, tall, wide] })
}

/** A bush of round leaves, `wide` metres from side to side and `high` tall. */
export function shrub(
  b: Bag,
  wide: number,
  high: number,
  seed: number,
  [shade, sun]: readonly [string, string] = ['#2f6b34', '#7dbb4c'],
  y = 0,
) {
  b.stamp(bushFor((wide + high) / 4), {
    y: y + high * 0.42,
    turn: seed,
    size: [wide / 2, high * 0.55, wide / 2],
    hues: [shade, sun],
  })
}
