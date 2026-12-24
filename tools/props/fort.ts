// Boxes, landmarks and lost things of Jojo's box fort. See tools/gp-props.mjs.
import {
  bulbs,
  crate,
  deck,
  gift,
  post,
  ramp,
  stack,
  standOf,
  wall,
} from '../../packages/view/battle/looks/fort/boxes'
import {
  carton,
  gate,
  TOPS,
} from '../../packages/view/battle/looks/fort/clutter'
import { CORNERS } from '../../packages/view/battle/looks/fort/corners'
import { LANDMARKS } from '../../packages/view/battle/looks/fort/landmarks'
import type { Block } from '../../packages/battle'
import type { Bag } from '../../packages/view/gp/mesh'

const block = (o: Partial<Block>): Block => ({
  id: '',
  x: 0,
  z: 0,
  hx: 4,
  hz: 4,
  yaw: 0,
  r: 0,
  y0: 0,
  y1: 3,
  drive: false,
  look: '',
  ...o,
})
const here = (b: Bag) => standOf(b, { x: 0, z: 0, yaw: 0 })
const walls = Object.fromEntries(
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => [
    'wall' + i,
    (b: Bag, far: boolean) =>
      wall(b, far, here(b), 9, 2.95, 1.1, i, CORNERS[i % 4]),
  ]),
)

const marks = Object.fromEntries(
  CORNERS.map((c) => [
    c.key,
    (b: Bag, far: boolean) => LANDMARKS[c.key](b, far, here(b), c),
  ]),
)

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  ...walls,
  ...marks,
  ...Object.fromEntries(
    [0, 1, 2, 3].map((i) => [
      'carton' + i,
      (b: Bag, far: boolean) => carton(b, far, 5, 2, 3.4, i, CORNERS[i]),
    ]),
  ),
  ...Object.fromEntries(
    TOPS.map((draw, i) => [
      'top' + i,
      (b: Bag, far: boolean) => draw(b, far, i + 1, CORNERS[i % 4]),
    ]),
  ),
  gate: (b, far) => gate(b, far, 9.4, 2.6, 1.7, 3),
  crate: (b, far) => crate(b, far, 4, 2.4, 3, { seed: 3 }),
  open: (b, far) => crate(b, far, 4, 2.4, 3, { seed: 4, open: true }),
  gift: (b, far) => gift(b, far, 5, 2.6, 3, 3, CORNERS[1]),
  post1: (b, far) => post(b, far, block({ r: 0.85 }), 1, CORNERS[0]),
  post2: (b, far) => post(b, far, block({ r: 0.85 }), 2, CORNERS[1]),
  post3: (b, far) => post(b, far, block({ r: 0.85 }), 3, CORNERS[2]),
  post4: (b, far) => post(b, far, block({ r: 0.85 }), 5, CORNERS[3]),
  bulbs: (b, far) => bulbs(b, far, [-3, 2, 0], [3, 2, 0], CORNERS[0].bulbs, 2),
  deck: (b, far) => deck(b, far, block({ y0: 2.98, y1: 3.4 }), 3),
  ramp: (b, far) =>
    ramp(b, far, block({ hx: 3.6, y1: 0, y2: 3.4 }), 3, CORNERS[0]),
  stack: (b, far) => stack(b, far, here(b), block({ y1: 3.4 }), 3, CORNERS[0]),
}
