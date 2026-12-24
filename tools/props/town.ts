// What stands along a street: `node tools/gp-props.mjs town lamp,stall`.
import { type Bag, KIND } from '../../packages/view/gp/mesh'
import { balloon, stand } from '../../packages/view/gp/kit'
import {
  bench,
  boat,
  bungalow,
  bunting,
  hayBale,
  stall,
  streetLamp,
  stringLights,
  tires,
  trafficCone,
  umbrella,
} from '../../packages/view/gp/town'

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  lamp: (b, far) => streetLamp(b, far),
  bench: (b) => bench(b),
  boat: (b, far) => boat(b, far, '#fffaf0', '#2f7fd0', '#ffd9a0'),
  skiff: (b, far) => boat(b, far, '#e5533d', '#fff3dc'),
  bungalow: (b, far) => bungalow(b, far),
  hay: (b, far) => hayBale(b, far),
  stall: (b, far) => stall(b, far, '#e5533d', '#fff8ec', '#ff9a2e'),
  tires: (b, far) => tires(b, far, '#e5382f', 4),
  cone: (b) => trafficCone(b),
  rock: (b, far) => {
    b.kind = KIND.rock
    b.lump('#8d8474', 0, 1, 0, 1.6, 1.3, 1.4, 5, far ? 0 : 1, '#6f9f48')
    b.lump('#a0937f', 2.4, 0.4, 0.5, 0.9, 0.7, 0.8, 9, far ? 0 : 1)
    b.lump('#a0937f', -2, 0.2, 1, 0.5, 0.4, 0.5, 14, far ? 0 : 1)
  },
  yard: (b, far) =>
    bungalow(b, far, { wall: '#9fd0c8', roof: '#6d7f8c', door: '#e0603f' }),
  crag: (b, far) => {
    b.kind = KIND.rock
    b.lump('#8d8474', 0, 4, 0, 5, 4.6, 5, 11, far ? 0 : 1, '#6f9f48')
    b.lump('#a0937f', 6, 1.5, 1, 4, 3.4, 4, 3, far ? 0 : 1, '#6f9f48')
  },
  umbrella: (b, far) => umbrella(b, far, '#2f7fd0'),
  balloon: (b, far) => balloon(b, far, 1),
  stand: (b, far) => stand(b, far),
  flags: (b) => bunting(b, [-4, 3, 0], [4, 3, 0]),
  bulbs: (b) => stringLights(b, [-4, 3, 0], [4, 3, 0]),
}
