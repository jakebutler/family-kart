import { PLANTS } from '../../foliage'
import { type Bag, blendInk, dimmed, hash, ink, KIND } from '../../mesh'
import { one } from './draw'
import { CHERRY } from './palette'

/** A cherry tree in full bloom. */
export function cherry(b: Bag, _far: boolean, tall: number, seed: number) {
  const k = tall / 6.4
  const c = one(CHERRY, seed)
  b.stamp(PLANTS.cherry, {
    turn: seed * 3,
    size: [k * 1.05, k, k * 1.05],
    hues: [dimmed(c, 0.86), blendInk(c, '#ffffff', 0.62)],
  })
}

/** A garden pine: a bent trunk and flat green clouds. */
export function pine(b: Bag, _far: boolean, tall: number, seed: number) {
  b.stamp(PLANTS.pine, { turn: hash(seed) * 6.28, size: tall / 6 })
}

/** A clump of bamboo that bends in the wind. */
export function bamboo(b: Bag, _far: boolean, tall: number, seed: number) {
  const k = tall / 8
  b.stamp(PLANTS.bamboo, { turn: seed * 5, size: [k, k, k] })
}

const FLORET = ['#b4c6f8', '#e2b6e6', '#a3b6f4'] as const

/** Hydrangeas, blue to pink. */
export function hydrangea(
  b: Bag,
  far: boolean,
  size: number,
  seed: number,
  /** With small flowers on every head, for bushes right beside the road. */
  close = false,
) {
  const tones = ['#6f8fe8', '#9a7ae0', '#e88ac0', '#7ab8f0', '#c79af0']
  b.kind = KIND.leaf
  b.lump(
    '#3f7f45',
    0,
    size * 0.34,
    0,
    size,
    size * 0.6,
    size,
    seed,
    0,
    '#57994f',
  )
  b.kind = KIND.plain
  // Lanterns stand all along the lane: the heads catch their light.
  if (close) b.glow = 0.05
  if (!far)
    for (let i = close ? 0 : 1; i < 6; i++) {
      const a = seed + i * (close ? 1.05 : 1.57)
      const r = i === 5 ? 0 : size * 0.72
      b.lump(
        tones[Math.floor(seed + i / 2) % 5],
        Math.cos(a) * r,
        size * (i === 5 ? 0.98 : 0.66),
        Math.sin(a) * r,
        size * 0.36,
        size * 0.3,
        size * 0.36,
        seed + i,
        0,
        tones[Math.floor(seed + i / 2 + 1) % 5],
      )
      if (close)
        for (let k = 0; k < 13; k++) {
          // Spread evenly over the upper half of the head, as flat diamonds.
          const up = 1 - (k + 0.4) / 14.5
          const w = Math.sqrt(1 - up * up)
          const t = k * 2.39996 + i
          const [ct, st] = [Math.cos(t), Math.sin(t)]
          const q = size * 0.35
          const h = size * 0.075
          const c = ink(FLORET[(k + i) % 3])
          const at = (u: number, v: number) =>
            b.vert(
              Math.cos(a) * r + ct * w * q - st * u * h - ct * up * v * h,
              size * (i === 5 ? 0.98 : 0.66) + up * q * 0.86 + w * v * h,
              Math.sin(a) * r + st * w * q + ct * u * h - st * up * v * h,
              c,
            )
          b.quad(at(-1, 0), at(0, 1), at(0, -1), at(1, 0))
        }
    }
  else
    b.lump(
      tones[Math.floor(seed) % 5],
      0,
      size * 0.75,
      0,
      size * 0.75,
      size * 0.35,
      size * 0.75,
      seed,
      0,
    )
  b.glow = 0
  b.kind = KIND.plain
}
