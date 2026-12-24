import type { Block } from '../../../battle'
import { type Bag, hash, KIND } from '../../gp/mesh'
import { jojoLoaf, jojoReach, grab, nap } from '../../gp/jojo'
import { SKIES } from '../../gp/skies'
import { PAW_BACK, PAW_HIT, PAW_WARN } from '../../../battle'
import type { ArenaLook, Site } from '../site'
import {
  at,
  castOf,
  flaps,
  type Mover,
  mover,
  sliders,
  solid,
  wedge,
} from '../stock'

const CARD = ['#c99a62', '#bf8d55', '#d0a36c', '#c4935a', '#b98650']
const DARK = '#8a6238'
const TAPE = '#d9c08a'
const tone = (seed: number) => CARD[Math.floor(hash(seed * 3.7) * CARD.length)]

/** A cardboard panel or box, taped along its top. */
function carton(b: Bag, blk: Block, far: boolean) {
  const seed = (blk.style ?? 0) + blk.x * 0.1
  b.kind = KIND.plain
  solid(b, blk, tone(seed))
  if (far || blk.r) return
  at(b, blk, 0)
  const y0 = blk.y0 > 0 ? blk.y0 : 0
  const long = blk.hx > blk.hz
  const [w, l] = long ? [2 * blk.hx, 0.5] : [0.5, 2 * blk.hz]
  if (blk.hx > 1 && blk.hz > 1) {
    b.box(TAPE, 0, blk.y1 + 0.005, 0, w, 0.03, l)
    b.box(DARK, 0, blk.y1 + 0.002, 0, long ? w : 0.05, 0.025, long ? 0.05 : l)
  }
  for (const s of [-1, 1]) {
    b.box(
      DARK,
      long ? 0 : s * (blk.hx + 0.005),
      y0 + 0.12,
      long ? s * (blk.hz + 0.005) : 0,
      long ? 2 * blk.hx - 0.2 : 0.02,
      0.1,
      long ? 0.02 : 2 * blk.hz - 0.2,
    )
  }
}

function build(site: Site) {
  const [room] = site.def.rooms
  site.floor(
    0,
    2.5,
    (x, z) =>
      (Math.round(z / 2.5) % 2 ? '#a87446' : '#b27d4c') + (x > 1e9 ? '' : ''),
    KIND.wood,
    1.5,
  )
  for (const [blk, , r] of site.still()) {
    if (blk.look === 'cat') continue
    site.both(r, (b, far) => {
      if (blk.y2 !== undefined) {
        wedge(b, blk, tone(blk.x), '#dcb27c')
        if (!far)
          for (let i = -3; i <= 3; i++) {
            const u = (i / 3.5 + 1) / 2
            const y = blk.y1 + (blk.y2 - blk.y1) * u
            at(b, blk, y + 0.015)
            b.box(
              '#f4e4c0',
              0,
              0,
              -i * (blk.hz / 3.5),
              2 * blk.hx - 1.4,
              0.03,
              0.22,
              {
                x: Math.atan2(blk.y2 - blk.y1, 2 * blk.hz),
              },
            )
          }
      } else carton(b, blk, far)
    })
  }
  // The outer wall is one great box, taller than the rest.
  site.both(0, (b) => {
    b.kind = KIND.plain
    for (const s of [-1, 1]) {
      b.box('#b98650', 0, 2.3, s * (room.hz + 0.5), room.hx * 2 + 2, 5.2, 1)
      b.box('#c08e57', s * (room.hx + 0.5), 2.3, 0, 1, 5.2, room.hz * 2 + 2)
    }
  })
}

/** Holes in the boxes, and the paw that comes out of the one she chose. */
function paws(site: Site, phone: boolean): Mover[] {
  return site.def.swats.map((s, i) =>
    mover(phone, 7, jojoReach, (o, { battle, t }) => {
      const { cat } = battle
      const on = cat.swat === i
      const n = cat.t
      const yaw = Math.atan2(s.x - s.holeX, -(s.z - s.holeZ))
      o.position.set(s.holeX, 0.05, s.holeZ)
      o.rotation.set(0, -yaw, 0)
      o.scale.setScalar(2)
      o.visible = on
      if (!on) return
      const out =
        n < PAW_WARN
          ? 0.16 * Math.min(1, n / 20)
          : n < PAW_WARN + PAW_HIT
            ? 0.16 + (0.84 * (n - PAW_WARN)) / PAW_HIT
            : Math.max(0, 1 - (n - PAW_WARN - PAW_HIT) / PAW_BACK)
      grab(o, out, t, n < PAW_WARN ? 1 : 0)
    }),
  )
}

export const FORT_LOOK: ArenaLook = {
  sky: [
    {
      ...SKIES.noon,
      hemiSky: '#ffeed8',
      horizon: '#ffe9cc',
      zenith: '#f3d3a6',
      fog: '#ffe3c0',
      cover: 0,
      near: 90,
      far: 330,
    },
    { ...SKIES.sunset, near: 70, far: 300, cover: 0 },
  ],
  build,
  cast(site, phone) {
    const { cat } = site.def
    let hit = 0
    return castOf([
      ...sliders(site, phone, (b, blk, far) =>
        carton(b, { ...blk, x: 0, z: 0, yaw: 0 }, far),
      ),
      ...flaps(site, phone, (b, w, h) => {
        b.kind = KIND.plain
        b.box('#e0b981', 0, -h / 2 + 0.03, 0, w - 0.12, h - 0.1, 0.09)
        b.box('#ff8a5c', 0, -h * 0.45, 0, 0.9, 0.7, 0.13)
      }),
      ...paws(site, phone),
      mover(phone, 8, jojoLoaf, (o, { battle, race, t, dt }) => {
        o.position.set(cat!.x, 0, cat!.z)
        o.scale.setScalar(3.6)
        for (const e of race.gp!.recent ?? race.gp!.events)
          if (e.kind === 'spring' && e.a === -1 && race.tick - e.tick < 4)
            hit = 1
        hit *= Math.exp(-dt * 9)
        const who = race
          .gp!.karts.filter((k) => battle.drivers[k.seat].balloons > 0)
          .sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0]
        nap(o, { mood: battle.cat.mood, t, dt, look: who, squash: hit })
      }),
    ])
  },
}
