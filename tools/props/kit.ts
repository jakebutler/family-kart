// The shared shapes on their own: `node tools/gp-props.mjs kit`.
import { type Bag, KIND } from '../../packages/view/gp/mesh'
import * as shapes from '../../packages/view/gp/shapes'
import * as T from 'three'

const SKIN = ['#f2700f', '#ff8a1e', '#ff9b34']

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  boxes(b) {
    b.box('#d9534f', -2.4, 0.6, 0, 1.2, 1.2, 1.2)
    b.box('#e8c38a', 0, 0.75, 0, 2.4, 0.18, 0.9)
    for (const x of [-1, 1]) b.box('#c79d63', x, 0.33, 0, 0.14, 0.66, 0.7)
    b.box('#4f8fd0', 2.4, 0.5, 0, 0.8, 1, 0.5, { y: 0.6 })
    b.bevel = 0.16
    b.box('#f3f0e8', 0, 1.35, 0, 1, 0.9, 0.7)
    b.bevel = undefined
  },
  round(b) {
    shapes.ball(
      b,
      (r, k) => SKIN[(r * 5 + k * 3) % 3],
      -2.6,
      1,
      0,
      1,
      1,
      16,
      10,
    )
    b.tube('#c9ced6', -1, 0, 0, 0.4, -0.9, 2, 0, 0.3, 6)
    b.cone('#ff7a2f', 0.6, 0, 0, 0.5, 1.4, 6)
    shapes.lathe(
      b,
      '#7ab6d9',
      2.4,
      0,
      0,
      [
        [0.35, 0],
        [0.75, 0.35],
        [0.8, 0.9],
        [0.4, 1.4],
        [0.35, 1.8],
        [0.5, 1.95],
      ],
      8,
    )
    shapes.hoop(b, '#2a2c33', 4, 0.8, 0, 0.8, 0.28, 0.4, 12)
    shapes.pipe(
      b,
      '#d23b3b',
      [
        [-3.6, 0, 0.8],
        [-3.6, 1.4, 0.8],
        [-2.2, 1.9, 1.2],
        [0, 1.6, 1.4],
        [1.4, 2.4, 1],
        [1.4, 0.1, 1],
      ],
      0.09,
    )
  },
  plates(b) {
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const r = i % 2 ? 0.45 : 1
      return [Math.cos(a) * r - 1.4, Math.sin(a) * r + 1.1] as const
    })
    shapes.plate(b, '#ffd23f', star, -0.12, 0.12, '#e0a21a')
    const egg = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      return [Math.cos(a) * 0.8 + 1.2, Math.sin(a) * 1.1 + 1.1] as const
    })
    shapes.plate(b, '#5cb85c', egg, -0.1, 0.1, '#ffffff')
  },
  rocks(b) {
    b.kind = KIND.rock
    b.lump('#8f8a83', -2, 0.7, 0, 1.3, 1, 1.1, 4, 1, '#a9a49a')
    b.lump('#7d786f', 0.6, 0.4, 0.4, 0.7, 0.6, 0.8, 9, 0)
    b.kind = KIND.leaf
    b.lump('#4d8f3a', 2.6, 0.8, 0, 1, 0.9, 1, 7, 1, '#78b54a')
  },
  solids(b) {
    b.geo(
      new T.IcosahedronGeometry(0.8, 0),
      '#e07bb0',
      new T.Matrix4().makeTranslation(-2, 0.9, 0),
    )
    b.geo(
      new T.CylinderGeometry(0.5, 0.7, 1.5, 7),
      '#5aa9e6',
      new T.Matrix4().makeTranslation(0, 0.8, 0),
    )
    b.geo(
      new T.SphereGeometry(0.8, 8, 6),
      '#8bd17c',
      new T.Matrix4().makeTranslation(2, 0.9, 0),
    )
  },
}
