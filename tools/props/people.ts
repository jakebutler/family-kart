// Everybody at the fence: `node tools/gp-props.mjs people dad,gran`.
import type { Bag } from '../../packages/view/gp/mesh'
import { figure, PEOPLE, person, SEATED } from '../../packages/view/gp/people'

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
  band: (b: Bag) => {
    figure(b, {
      seed: 4,
      shirt: 'uniform',
      hat: 'shako',
      gloves: '#ffffff',
      top: '#d8382e',
      hair: '#d8382e',
      pants: '#fff6e4',
      hands: [
        [0.16, 1.2, 0.36],
        [-0.12, 1.22, 0.38],
      ],
    })
  },
  cook: (b: Bag) =>
    figure(b, {
      seed: 9,
      hat: 'chef',
      hair: '#ffffff',
      top: '#fff8ec',
      apron: '#d8443a',
      sleeves: 'long',
      belly: 1.25,
      pose: 'hips',
    }),
  sailor: (b: Bag) =>
    figure(b, {
      seed: 12,
      hat: 'sailor',
      hair: '#ffffff',
      shirt: 'stripes',
      pose: 'wave',
    }),
  builder: (b: Bag) =>
    figure(b, {
      seed: 15,
      hat: 'hard',
      hair: '#ffc22e',
      top: '#f58a2a',
      gloves: '#c9a24a',
      pose: 'hold',
    }),
  keeper: (b: Bag) =>
    figure(b, { seed: 21, cut: 'bun', legs: 'skirt', apron: '#fff1d8' }),
  group: (b: Bag) => {
    for (let i = 0; i < 16; i++)
      person(b, i * 7.3, { x: (i % 8) * 0.8, z: -Math.floor(i / 8) * 0.9 })
  },
}
