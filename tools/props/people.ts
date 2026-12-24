// Everybody at the fence: `node tools/gp-props.mjs people dad,gran`.
import type { Bag } from '../../packages/view/gp/mesh'
import { PEOPLE, person, SEATED } from '../../packages/view/gp/people'

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  ...Object.fromEntries(
    Object.keys(PEOPLE).map((who, i) => [
      who,
      (b: Bag) => person(b, i * 3 + 1, { who, size: 1 }),
    ]),
  ),
  seated: (b: Bag) =>
    Object.keys(SEATED).forEach((who, i) =>
      person(b, i * 5 + 2, { who, sits: true, y: 0.5, x: i * 0.8 }),
    ),
  group: (b: Bag) => {
    for (let i = 0; i < 16; i++)
      person(b, i * 7.3, { x: (i % 8) * 0.8, z: -Math.floor(i / 8) * 0.9 })
  },
}
