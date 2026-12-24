// The Mantelpiece's models: `node tools/gp-props.mjs mantel cabin,falls`.
import type { Block } from '../../packages/battle'
import type { Site } from '../../packages/view/battle/site'
import { bigTree } from '../../packages/view/battle/looks/mantel/room'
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
  set: Record<string, (b: Bag, far: boolean, blk: Block) => void>,
  sizes: Record<string, Partial<Block>>,
): Record<string, Prop> =>
  Object.fromEntries(
    Object.entries(set).map(([key, draw]) => [
      key,
      (b: Bag, far: boolean) => {
        draw(b, far, block(sizes[key] ?? {}))
        b.home()
      },
    ]),
  )

export const PROPS: Record<string, Prop> = {
  tree: (b, far) => bigTree(b, far, 20),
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
    fir: { r: 0.8, y1: 5 },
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
    tower: { r: 1.9, y1: 5 },
  }),
}
void nutcracker
