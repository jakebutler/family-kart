import * as T from 'three'
import { KIND, noise2 } from '../../../gp/mesh'
import { SKIES } from '../../../gp/skies'
import type { ArenaLook } from '../../site'
import { castOf, mover } from '../../stock'
import { drawBank, drawStand, drawWreath } from './globe'
import { buildGlass } from './glass'
import {
  CLOCK,
  clockFace,
  clockWorks,
  crack,
  drawClock,
  nutcracker,
  tellTime,
} from './keepsakes'
import { blend } from './kit'
import { draw } from './old'
import { buildRoom } from './room'
import { shelfOf } from './shelf'

/**
 * The Mantelpiece: four snow globes on a shelf above the fire, each with a town
 * of the family in it, and the living room all around.
 */
export const MANTEL_LOOK: ArenaLook = {
  sky: [
    {
      ...SKIES.night,
      zenith: '#3a2230',
      horizon: '#7a4630',
      fog: '#4a2a22',
      near: 260,
      far: 900,
      sun: '#ffdcae',
      sunPower: 1.9,
      at: [325, 44],
      hemiSky: '#aeb4e6',
      hemiGround: '#8a5a48',
      hemiPower: 0.95,
      cloud: '#ffce8a',
      cover: 0,
      night: 0.72,
      exposure: 1.06,
      bloom: 1.15,
      saturation: 1.12,
      lift: '#0a0410',
    },
    {
      ...SKIES.night,
      zenith: '#1a1226',
      horizon: '#4a2a2a',
      fog: '#2a1a20',
      near: 240,
      far: 860,
      sun: '#ffc48a',
      sunPower: 1.3,
      at: [325, 40],
      hemiSky: '#7f8ad0',
      hemiGround: '#6a3f36',
      hemiPower: 0.72,
      cloud: '#d08a4a',
      cover: 0,
      night: 1,
      bloom: 1.3,
    },
  ],
  *build(site) {
    for (const [i, room] of site.def.rooms.entries()) {
      const road = [
        ['#eaf1fa', '#cfdcf0'],
        ['#e9dcb8', '#d7c08c'],
        ['#f1dfb4', '#e3c98e'],
        ['#d6d8de', '#bfc3cc'],
      ][i % 4]
      site.floor(
        i,
        0.8,
        (x, z, gap) => {
          const n = noise2(x * 0.35 + i * 9, z * 0.35)
          const m = noise2(x * 1.3, z * 1.3 + i)
          return gap < 1.6 + n
            ? '#f2f6ff'
            : blend(road[0], road[1], n * 0.7 + m * 0.3)
        },
        KIND.snow,
        0.3,
      )
      yield 'floor'
      drawStand(site, i)
      yield 'stand'
      drawBank(site, i)
      yield `${room.id} snow`
    }
    let n = 0
    for (const [blk, , r] of site.still()) {
      site.both(r, (b, far) => draw(b, blk, far))
      if (++n % 6 === 0) yield 'blocks'
    }
    for (const [i, p] of site.def.portals.entries()) {
      site.both(p.room, (b, far) => drawWreath(b, far, p, i))
      yield 'wreath'
    }
  },
  *around(site, plot) {
    const s = shelfOf(site.def)
    yield* buildRoom(site, plot)
    // The clock in the middle, whose face is painted on the sign atlas.
    const x = s.gaps[1]
    const z = s.r * 1.1 + 14
    for (const b of [plot.near[1], plot.far[1]]) {
      b.place(x, s.top, z, Math.PI)
      drawClock(b, b === plot.far[1])
      b.home()
    }
    site.signs.picture(
      'mantel-clock',
      4,
      clockFace,
      x,
      s.top + CLOCK.y,
      z - 8.1,
      Math.PI,
      CLOCK.r * 2,
      CLOCK.r * 2,
      { lit: true },
    )
  },
  extras: buildGlass,
  cast(site, phone) {
    const s = shelfOf(site.def)
    const z = s.r * 1.1 + 14
    const clock = mover(phone, 26, () => clockWorks(), tellTime)
    clock.a.rig.root.position.set(s.gaps[1], s.top + CLOCK.y, z - 8.3)
    clock.a.rig.root.rotation.y = Math.PI
    const jack = mover(phone, 40, nutcracker, (o, { t }) => crack(o, t))
    jack.a.rig.root.position.set(s.gaps[2] - 12, s.top, z)
    jack.a.rig.root.rotation.y = Math.PI
    return castOf([clock, jack])
  },
  mirror: (room) => new T.Vector3(room.x, room.y + 6, room.z),
}
