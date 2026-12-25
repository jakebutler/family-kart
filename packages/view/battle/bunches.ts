import * as T from 'three'
import { START_BALLOONS } from '../../battle'
import { crew } from '../../contracts/crew'
import type { Race } from '../../sim'
import { Balloons } from '../gp/balloons'
import { colorOf } from './colors'

/** Where a balloon burst, what colour it had, and whether it was the last. */
export type Burst = { at: T.Vector3; color: string; last: boolean }

/** Everybody's balloons. */
export class Bunches {
  readonly root = new T.Group()
  private all: { look: number; b: Balloons }[] = []

  constructor(private phone: boolean) {
    this.root.matrixAutoUpdate = false
  }

  private of(seat: number, look: number) {
    const old = this.all[seat]
    if (old?.look === look) return old.b
    old?.b.dispose()
    const b = new Balloons(colorOf(look), this.phone)
    b.addTo(this.root)
    this.all[seat] = { look, b }
    return b
  }

  /** Moves them, and says where one has just burst. */
  update(race: Race, t: number, dt: number): Burst[] {
    const { battle, gp } = race
    const burst: Burst[] = []
    if (!battle || !gp) return burst
    const looks = race.looks ?? crew
    for (const k of gp.karts) {
      const d = battle.drivers[k.seat]
      const { x, y, z, vx, vy, vz, yaw } = k
      const count = gp.flow === 'countdown' ? START_BALLOONS : d.balloons
      const popped = this.of(k.seat, looks[k.seat]).update({
        x,
        y,
        z,
        vx,
        vy,
        vz,
        yaw,
        t,
        dt,
        count,
      })
      const color = colorOf(looks[k.seat])
      for (const at of popped) burst.push({ at, color, last: !count })
    }
    return burst
  }

  /**
   * Hides the balloons of karts that this lens leaves out. `own` is the seat
   * that it follows from behind, or -1. `less` is for a small picture.
   */
  view(hidden: T.Vector4, own: number, eye: T.Vector3, less: boolean) {
    this.all.forEach((one, seat) => {
      if (!one) return
      one.b.own(seat === own)
      one.b.from(eye, less)
      // A balloon right before the lens would fill the picture.
      const room = seat === own ? 1 : one.b.room(eye)
      one.b.show(Math.min(room, 1 - hidden.getComponent(seat)))
    })
  }

  dispose() {
    for (const one of this.all) one?.b.dispose()
  }
}
