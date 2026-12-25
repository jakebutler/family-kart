import * as T from 'three'
import type { Block, Room } from '../../../../battle'
import { type Bag, KIND, noise2 } from '../../../gp/mesh'
import { SKIES } from '../../../gp/skies'
import type { ArenaLook, Site } from '../../site'
import { castOf, mover } from '../../stock'
import { chimneys, follow, mantelFx } from './air'
import {
  drawBank,
  drawBoards,
  drawStand,
  drawWreath,
  sideOf,
  townsOf,
} from './globe'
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
import { blend, smooth } from './kit'
import { dressLindsay, LINDSAY } from './lindsay'
import { dressLongBeach, LONGBEACH } from './longbeach'
import { drawLanes, flake, type Lanes, rose, slice, star } from './lanes'
import { dressGround } from './litter'
import { depthAt } from './rim'
import { buildRoom } from './room'
import { dressSanFrancisco, SANFRANCISCO } from './sanfrancisco'
import { buildSheets } from './sheets'
import { shelfOf } from './shelf'
import { cabinSmoke, dressSnoqualmie, SNOQUALMIE } from './snoqualmie'
import { drawSpring, ruts } from './stuff'
import { drawCoaster, drawPump, drawRailway, drawWheel, toysOf } from './toys'

type Draw = (b: Bag, far: boolean, blk: Block, room: Room) => void
type Town = {
  /** Snow, more snow, the shore of water, and the ruts of wheels. */
  ground: [string, string, string, string]
  lanes: Lanes
  blocks: Record<string, Draw>
  /** What nobody can bump into, a part at a time. */
  dress: ((site: Site, i: number) => void | Generator<string, void>)[]
}
const TOWNS: Record<string, Town> = {
  snoqualmie: {
    ground: ['#e3e9f5', '#c3d6f1', '#7f93b4', '#cddcf6'],
    lanes: {
      stones: ['#7f8aa8', '#9aa3bb', '#6d7794', '#b0b6c8'],
      square: [-3, -17],
      picture: flake,
    },
    blocks: SNOQUALMIE,
    dress: [dressGround('snoqualmie'), dressSnoqualmie, drawRailway],
  },
  lindsay: {
    ground: ['#e8e5df', '#cdd8e0', '#a98a5a', '#ece6da'],
    lanes: {
      stones: ['#c46a45', '#b3573a', '#d6845a', '#a34a34'],
      square: [4, 18],
      picture: slice,
    },
    blocks: LINDSAY,
    dress: [dressGround('lindsay'), dressLindsay, drawPump],
  },
  longbeach: {
    ground: ['#ffe6b0', '#f7bf6c', '#b98d5c', '#eebd78'],
    lanes: {
      stones: ['#b98a5e', '#a5774d', '#cda274'],
      boards: true,
      square: [0, -19],
      picture: star,
    },
    blocks: LONGBEACH,
    dress: [dressGround('longbeach'), dressLongBeach, drawCoaster, drawWheel],
  },
  sanfrancisco: {
    ground: ['#e4e0ef', '#c1bfe3', '#6f6a86', '#d3cff0'],
    lanes: {
      stones: ['#8c4a3f', '#a35a4a', '#6f6a86', '#7a4038'],
      square: [0, 19],
      picture: rose,
    },
    blocks: SANFRANCISCO,
    dress: [dressSanFrancisco, dressGround('sanfrancisco')],
  },
}
const BLOCKS: Record<string, Draw> = Object.assign(
  {},
  ...Object.values(TOWNS).map((t) => t.blocks),
)

/**
 * The Mantelpiece: two great snow globes on a shelf above the fire, each with
 * two towns of the family in it, and the living room all around.
 */
export const MANTEL_LOOK: ArenaLook = {
  glare: 0.35,
  sky: [
    {
      ...SKIES.night,
      zenith: '#3a2230',
      horizon: '#7a4630',
      fog: '#4a2a22',
      near: 260,
      far: 900,
      sun: '#ffdfb8',
      sunPower: 1.48,
      at: [325, 44],
      hemiSky: '#9fb2ff',
      hemiGround: '#9a6a54',
      hemiPower: 1.15,
      cloud: '#ffce8a',
      cover: 0,
      night: 0.72,
      exposure: 0.92,
      bloom: 0.75,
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
    const { def } = site
    chimneys.length = 0
    // Shapes for afar say themselves how many sides they have.
    for (const b of site.plot.far) b.fine = 0
    for (const [i, room] of def.rooms.entries()) {
      const [one, two] = townsOf(room)
      const towns = [one, two].map((town) => ({ town, ...TOWNS[town] }))
      const near = (p: { x: number; z: number }) =>
        Math.hypot(p.x - room.x, p.z - room.z)
      const wet = def.patches.filter((p) => !p.flow && near(p) < room.r)
      site.floor(
        i,
        0.7,
        (x, z, gap) => {
          const n = noise2(x * 0.16 + i * 9, z * 0.16)
          // Strokes of a broad brush that went round and round.
          const [p, q] = [x - room.x, z - room.z]
          const d = Math.hypot(p, q)
          const m = noise2(Math.abs(Math.atan2(p, q)) * d * 0.13 + i, d * 1.25)
          const k = 0.4 * smooth(6, 18, d)
          const f = smooth(0.4, 0.66, n * (1.02 - k) + m * k)
          // Deep snow by the glass, and round water a darker shore.
          // Not too loud: karts have to stand out from it, in a small pane too.
          // Not quite white either: the sun burns it out, and the marks on a
          // pane have white rims.
          const side = sideOf(room, two, x, z) + (n - 0.5) * 9
          const w = smooth(-5, 5, side)
          const of = (k: number) =>
            blend(towns[0].ground[k], towns[1].ground[k], w)
          const c = blend(of(0), of(1), f * 0.55)
          const shore = Math.min(
            9,
            ...wet.map((p) => Math.hypot(p.x - x, p.z - z) - (p.r || p.hx)),
          )
          const by = shore < 1.6 ? 0.55 * smooth(1.6, 0, shore) : 0
          return blend(
            blend(c, of(2), by),
            '#eef2fa',
            smooth(3.4 + n * 2, 0.8, gap),
          )
        },
        KIND.snow,
        0.3,
      )
      yield 'floor'
      drawStand(site, i)
      yield 'stand'
      drawBank(site, i)
      // Where everybody has driven before: round by the rows of boxes.
      const stops: [number, number][] = []
      for (const p of def.boxes) {
        if (near(p) > room.r || p.y > 1) continue
        const at: [number, number] = [p.x - room.x, p.z - room.z]
        if (stops.some((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) < 8))
          continue
        stops.push(at)
      }
      stops.sort((p, q) => Math.atan2(...p) - Math.atan2(...q))
      if (stops.length > 2)
        ruts(site, i, [...stops, ...stops.slice(0, 2)], (x, z) =>
          blend(
            towns[0].ground[3],
            towns[1].ground[3],
            smooth(-5, 5, sideOf(room, two, x, z)),
          ),
        )
      yield `${room.id} snow`
      // A dusting of snow, or of sand, takes the edge off the stones.
      drawLanes(
        site,
        i,
        towns.map(({ town, lanes, ground }) => ({
          ...lanes,
          town,
          stones: lanes.stones.map((c) => blend(c, ground[0], 0.24)),
        })),
      )
      yield 'lanes'
      for (const [blk, , r] of site.still()) {
        if (r !== i || blk.look === 'gate') continue
        const draw = BLOCKS[blk.look]
        if (!draw) continue
        site.both(i, (b, far) => {
          const from = b.pos.length
          draw(b, far, blk, room)
          b.home()
          if (near(blk) + Math.min(blk.hx, blk.hz) < room.r) return
          // It ends where the glass begins.
          b.rework(from, (v) => {
            const d = Math.hypot(v.x - room.x, v.z - room.z)
            const most = room.r + Math.max(0.1, depthAt(site, i, v.y) - 0.2)
            if (d <= most) return
            v.x = room.x + ((v.x - room.x) * most) / d
            v.z = room.z + ((v.z - room.z) * most) / d
          })
        })
        if (blk.look === 'cabin')
          chimneys.push({ room: i, at: cabinSmoke(blk, room) })
        yield `${room.id} ${blk.look}`
      }
      for (const p of def.springs)
        if (near(p) < room.r) site.both(i, (b, far) => drawSpring(b, far, p))
      yield `${room.id} springs`
      for (const { dress } of towns)
        for (const part of dress) {
          yield* part(site, i) ?? []
          yield `${room.id} ${part.name}`
        }
    }
    for (const [i, p] of def.portals.entries()) {
      site.both(p.room, (b, far) => drawWreath(b, far, p, i))
      yield 'wreath'
    }
    drawBoards(site)
  },
  *around(site, plot) {
    const s = shelfOf(site.def)
    for (const b of plot.far) b.fine = 0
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
      {},
    )
  },
  extras(site) {
    const parts = [buildGlass(site), buildSheets(site)]
    const root = new T.Group()
    root.add(...parts.map((p) => p.root))
    return {
      root,
      update(f) {
        follow(
          f.battle,
          f.dt,
          f.race.gp?.recent ?? f.race.gp?.events ?? [],
          f.race.tick,
        )
        for (const p of parts) p.update(f)
      },
      view(cam, room) {
        for (const p of parts) p.view?.(cam, room)
      },
      dispose() {
        for (const p of parts) p.dispose()
      },
    }
  },
  // The next globe stands behind two panes of glass, and the room behind that.
  reach: (less) =>
    less ? { near: 8, far: 32, around: 0 } : { near: 26, far: 48, around: 45 },
  // The arrows of boost pads are among the sheets.
  pads: true,
  fx: mantelFx,
  cast(site, phone) {
    const s = shelfOf(site.def)
    const z = s.r * 1.1 + 14
    const clock = mover(phone, 26, () => clockWorks(), tellTime)
    clock.a.rig.root.position.set(s.gaps[1], s.top + CLOCK.y, z - 8.3)
    clock.a.rig.root.rotation.y = Math.PI
    const jack = mover(phone, 40, nutcracker, (o, { t }) => crack(o, t))
    jack.a.rig.root.position.set(s.gaps[2] - 12, s.top, z)
    jack.a.rig.root.rotation.y = Math.PI
    for (const { a } of [clock, jack]) a.pale = 'none'
    jack.a.fine = 90
    clock.a.fine = 90
    return castOf([clock, jack, ...toysOf(site, phone)])
  },
  mirror: (room) => new T.Vector3(room.x, room.y + 6, room.z),
}
