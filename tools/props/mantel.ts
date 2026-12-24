// The Mantelpiece's models: `node tools/gp-props.mjs mantel cabin,falls`.
import type { Block, Room } from '../../packages/battle'
import type { Site } from '../../packages/view/battle/site'
import { armchair, bigTree } from '../../packages/view/battle/looks/mantel/room'
import {
  castle,
  combed,
  shell,
  starfish,
  towel,
  twigs,
} from '../../packages/view/battle/looks/mantel/litter'
import {
  drawBooks,
  drawCandles,
  drawClock,
  drawCocoa,
  drawFrame,
  nutcracker,
} from '../../packages/view/battle/looks/mantel/keepsakes'
import {
  cabin,
  drawFalls,
  lodge,
  SNOQUALMIE,
} from '../../packages/view/battle/looks/mantel/snoqualmie'
import {
  drawGrove,
  farmhouse,
  LINDSAY,
} from '../../packages/view/battle/looks/mantel/lindsay'
import { LONGBEACH } from '../../packages/view/battle/looks/mantel/longbeach'
import { SANFRANCISCO } from '../../packages/view/battle/looks/mantel/sanfrancisco'
import {
  carols,
  fiddler,
  pickers,
  sled,
  surfer,
} from '../../packages/view/battle/looks/mantel/folk'
import { lantern, pine } from '../../packages/view/battle/looks/mantel/kit'
import { drawWreath } from '../../packages/view/battle/looks/mantel/globe'
import { snowman } from '../../packages/view/battle/looks/mantel/stuff'
import type { Bag } from '../../packages/view/gp/mesh'

type Prop = (b: Bag, far: boolean) => void

const block = (o: Partial<Block>): Block => ({
  id: '',
  look: '',
  x: 0,
  z: 0,
  yaw: 0,
  r: 0,
  hx: 2,
  hz: 3,
  y0: 0,
  y1: 3.2,
  drive: true,
  ...o,
})
const HOME = { id: '', x: 0, z: 28, y: 0, r: 28 } as unknown as Room
/** A globe of its own around one bag, 28 m wide, seen from its middle. */
const globe = (b: Bag) =>
  ({
    def: {
      rooms: [{ x: 0, z: 28, y: 0, r: 28 }],
      portals: [],
      flaps: [],
    },
    bags: () => [b],
    lamps: { add() {} },
  }) as unknown as Site

const all = (
  set: Record<string, (b: Bag, far: boolean, blk: Block, room: Room) => void>,
  sizes: Record<string, Partial<Block>>,
): Record<string, Prop> =>
  Object.fromEntries(
    Object.entries(set).map(([key, draw]) => [
      key,
      (b: Bag, far: boolean) => {
        draw(b, far, block(sizes[key] ?? {}), HOME)
        b.home()
      },
    ]),
  )

export const PROPS: Record<string, Prop> = {
  tree: (b, far) => bigTree(b, far, 20),
  armchair: (b, far) => {
    armchair(b, far)
    b.rework(0, (v) => v.multiplyScalar(0.05))
  },
  castle,
  towel: (b) => towel(b, 0),
  starfish: (b) => starfish(b, '#ff7a4a', 0.34),
  shell: (b) => shell(b, '#ffb7a6', 0.17),
  twigs: (b) => twigs(b, 3),
  combed: (b) => combed(b, 3),
  books: drawBooks,
  frame: (b, far) => drawFrame(b, far, 27, 34),
  candles: (b, far) => drawCandles(b, far, 1),
  cocoa: drawCocoa,
  clock: drawClock,
  pine: (b, far) => pine(b, far, 5.4, 1.9, 3, 0.75, undefined, true),
  lantern: (b, far) => lantern(b, far, 2.1),
  snowman: (b, far) => snowman(b, far, 0, 0),
  hut: (b, far) => cabin(b, far, 4, 3.4, 3.4, 2),
  lodge,
  carols,
  sled,
  pickers,
  surfer,
  fiddler,
  falls: (b) => drawFalls(globe(b), 0, 0),
  grove: (b) => drawGrove(globe(b), 0, 0),
  farmhouse,
  wreath: (b, far) =>
    drawWreath(
      b,
      far,
      { x: 0, y: 0, z: 0, yaw: 0, w: 5.2, h: 4.4, color: '#35d368' } as never,
      1,
    ),
  ...all(SNOQUALMIE, {
    path: { y1: 0, y2: 3.2, hx: 2.5, hz: 4 },
    rock: { r: 2.4, y1: 2.6 },
    ledge: { hx: 5, hz: 2.5, y0: 2.6 },
    boulder: { r: 1.5, y1: 1.5 },
    log: { hx: 2, hz: 0.5, y1: 0.9 },
    fir: { r: 0.8, y1: 6 },
    cabin: { hx: 2.2, hz: 2, y1: 3.6 },
    trestle: { hx: 2, hz: 6, y0: 2.6 },
    trestleleg: { r: 0.4, y1: 2.6 },
  }),
  ...all(LINDSAY, {
    orange: { r: 0.8, y1: 4 },
    shedwall: { hx: 0.4, hz: 5, y1: 2.6 },
    shedroof: { hx: 4.2, hz: 5, y0: 2.6 },
    crates: { hx: 2.3, hz: 4, y1: 0, y2: 3.2 },
    crate: { hx: 1.1, hz: 0.8, y1: 1.6 },
    truck: { hx: 1.1, hz: 2.4, y1: 1.8 },
    conveyor: { hx: 1.6, hz: 5, y0: 2.6 },
    towerring: { r: 4, y0: 2.7 },
    tower: { r: 1.9, y1: 9.5 },
  }),
  ...all(LONGBEACH, {
    pier: { hx: 3, hz: 7, y0: 2.8 },
    pile: { r: 0.3, y1: 2.8 },
    booth: { hx: 1.7, hz: 1.7 },
    hut: { hx: 2.5, hz: 1.6, y1: 2.9 },
    palm: { r: 0.6, y1: 6 },
    planks: { hx: 3, hz: 5, y1: 0, y2: 3.2 } as never,
    track: { hx: 2.7, hz: 5.5, y0: 2.8 },
  }),
  ...all(SANFRANCISCO, {
    street: { hx: 3, hz: 5, y1: 0, y2: 3.2 } as never,
    bridge: { hx: 3, hz: 10, y0: 2.8 },
    bridgetower: { r: 0.6, y1: 11 },
    steps: { hx: 2.5, hz: 4.5, y0: 2.8 },
    pillar: { r: 0.5, y1: 8.2 },
    pagoda: { hx: 4.2, hz: 4.2, y0: 0, y1: 4.2 },
    house: { hx: 2.2, hz: 2.7, y1: 4 },
    cablecar: { hx: 1.4, hz: 3.3, y1: 2.8 },
  }),
}
void nutcracker
