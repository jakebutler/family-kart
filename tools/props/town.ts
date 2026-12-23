import {
  bench,
  boat,
  broadleaf,
  bungalow,
  bunting,
  car,
  type CarLook,
  hayBale,
  palm,
  stall,
  streetLamp,
  stringLights,
  tires,
  trafficCone,
  umbrella,
} from '../../packages/view/gp/town'
import type { Props } from '../gp-props'

const cars = Object.fromEntries(
  (['sedan', 'van', 'pickup', 'beetle', 'fifties'] as CarLook[]).map(
    (look, i) => [
      look,
      (b, far) =>
        car(
          b,
          far,
          ['#e5382f', '#2f7fd0', '#6fbf73', '#ffc531', '#6fd0c4'][i],
          look,
        ),
    ],
  ),
) as Props

export const PROPS: Props = {
  palm: (b, far) => palm(b, far, 11, 3),
  datePalm: (b, far) => palm(b, far, 8, 5, 2, true),
  orange: (b, far) =>
    broadleaf(b, far, 5, 2, ['#2f7a35', '#4d9c3d'], '#ff8a1f'),
  oak: (b, far) => broadleaf(b, far, 9, 7),
  lamp: (b, far) => streetLamp(b, far),
  ...cars,
  bungalow: (b, far) => bungalow(b, far),
  stall: (b, far) => stall(b, far, '#e5382f', '#fff8ec', '#ff8a1f'),
  umbrella: (b, far) => umbrella(b, far, '#2fa7a0'),
  bench: (b) => bench(b),
  tires: (b, far) => tires(b, far, '#e5382f'),
  cone: (b) => trafficCone(b),
  hay: (b, far) => hayBale(b, far),
  boat: (b, far) => boat(b, far, '#fffaf0', '#2f7fd0', '#fff6e6'),
  strings: (b) => {
    stringLights(b, [-5, 4, 0], [5, 4, 0])
    bunting(b, [-5, 3, 0], [5, 3, 0])
  },
}
