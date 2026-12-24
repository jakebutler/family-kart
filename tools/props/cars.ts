// Parked cars: `node tools/gp-props.mjs cars sedan,van`.
import { car, CARS, type CarLook } from '../../packages/view/gp/cars'
import type { Bag } from '../../packages/view/gp/mesh'

const PAINT = ['#e5533d', '#5fb8d0', '#3f8f6a', '#ffc531', '#6fd0c4']
export const PROPS: Record<string, (b: Bag, far: boolean) => void> =
  Object.fromEntries(
    (Object.keys(CARS) as CarLook[]).map((look, i) => [
      look,
      (b: Bag) => car(b, false, PAINT[i], look),
    ]),
  )
