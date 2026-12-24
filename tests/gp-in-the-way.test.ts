// Big things that a kart overtakes end up between it and its lens. Each view
// leaves them out for that moment, or the driver sees nothing else.
import * as T from 'three'
import { expect, it } from 'vitest'
import { inTheWay } from '../packages/view/gp/cast'

const lens = new T.Vector3(0, 3, 0)
const facing = new T.Vector3(0, -0.2, -1).normalize()
const at = (x: number, y: number, z: number, radius: number) =>
  inTheWay({ at: new T.Vector3(x, y, z), radius }, lens, facing)

it('leaves out what stands between the lens and the kart', () => {
  // The roller in the packing house, and a rubber duck in the space lab.
  expect(at(-1, 2.5, -4, 2)).toBe(true)
  expect(at(0, 3, 0.5, 1.5)).toBe(true)
})

it('keeps what does not hide the kart', () => {
  expect(at(0, 1, -12, 2)).toBe(false) // ahead of the kart
  expect(at(4, 1, -4, 2)).toBe(false) // in the next lane
  expect(at(0, 0.5, -5, 0.6)).toBe(false) // a duckling
  expect(at(0, 2, -4, 20)).toBe(false) // a dragon along the road
  expect(at(0, 3, 6, 2)).toBe(false) // behind the lens
})
