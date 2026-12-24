import * as T from 'three'
import { START_BALLOONS } from '../../battle'
import { crew } from '../../contracts/crew'
import type { Race } from '../../sim'
import { Balloons } from './balloons'
import { colorOf } from './colors'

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

  update(race: Race, t: number, dt: number) {
    const { battle, gp } = race
    if (!battle || !gp) return
    const looks = race.looks ?? crew
    for (const k of gp.karts) {
      const d = battle.drivers[k.seat]
      const { x, y, z, vx, vy, vz, yaw } = k
      const count = gp.flow === 'countdown' ? START_BALLOONS : d.balloons
      this.of(k.seat, looks[k.seat]).update({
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
    }
  }

  /** Hides the balloons of karts that this lens leaves out. */
  view(hidden: T.Vector4) {
    this.all.forEach((one, seat) =>
      one?.b.show(hidden.getComponent(seat) < 0.5),
    )
  }

  dispose() {
    for (const one of this.all) one?.b.dispose()
  }
}
