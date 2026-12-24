import * as T from 'three'
import { driverOf } from '../../contracts/crew'
import { RIDES } from '../cast/rides'
import type { KartView } from './karts'

/** The ends of a kart's exhaust, left and right, for the fire out of them. */
export const pipes: { at: [T.Vector3, T.Vector3] }[] = []

/** Notes where this kart's exhaust ends now. Call it once a frame. */
export function notePipes(seat: number, view: KartView) {
  const { at } = (pipes[seat] ??= { at: [new T.Vector3(), new T.Vector3()] })
  const [x] = RIDES[driverOf(view.look)].jets
  const { matrixWorld } = view.kart.jets
  at[0].set(-x, 0, 0).applyMatrix4(matrixWorld)
  at[1].set(x, 0, 0).applyMatrix4(matrixWorld)
}
