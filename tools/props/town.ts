// What stands along a street: `node tools/gp-props.mjs town lamp,stall`.
import type { Bag } from '../../packages/view/gp/mesh'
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
  umbrella: (b, far) => umbrella(b, far, '#2f7fd0'),
  balloon: (b, far) => balloon(b, far, 1),
  stand: (b, far) => stand(b, far),
  flags: (b) => bunting(b, [-4, 3, 0], [4, 3, 0]),
  bulbs: (b) => stringLights(b, [-4, 3, 0], [4, 3, 0]),
}
