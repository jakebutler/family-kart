// Pieces of Balloon Park. See tools/gp-props.mjs.
import type { Block } from '../../packages/battle'
import { standOf } from '../../packages/view/battle/looks/fort/boxes'
import * as beyond from '../../packages/view/battle/looks/park/beyond'
import * as piece from '../../packages/view/battle/looks/park/pieces'
import type { Bag } from '../../packages/view/gp/mesh'

const block = (o: Partial<Block>): Block => ({
  id: '',
  x: 0,
  z: 0,
  hx: 4,
  hz: 4,
  yaw: 0,
  r: 0,
  y0: 0,
  y1: 3,
  drive: false,
  look: '',
  ...o,
})
const here = (b: Bag) => standOf(b, { x: 0, z: 0, yaw: 0 })

export const PROPS: Record<string, (b: Bag, far: boolean) => void> = {
  bandstand(b, far) {
    piece.bandfloor(b, far, block({ r: 7, y1: 0.5 }))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      here(b)(Math.cos(a) * 6, Math.sin(a) * 6)
      piece.pillar(b, far, block({ r: 0.45, y0: 0.5, y1: 5.2 }))
    }
    b.home()
    piece.bandroof(b, far, block({ r: 7, y0: 5.2, y1: 6 }))
  },
  fountain: (b, far) => piece.fountain(b, far, block({ r: 3, y1: 0.8 })),
  bed: (b, far) => piece.bed(b, far, block({ hx: 3.4, hz: 1.6, y1: 0.35 }), 1),
  roundbed: (b, far) => piece.bed(b, far, block({ r: 2.6, y1: 0.35 }), 2),
  hedge: (b, far) => piece.hedge(b, far, block({ hx: 4, hz: 0.8, y1: 1.5 }), 1),
  picnic: (b, far) => piece.picnic(b, far, block({ hx: 2, hz: 1.4, y1: 1.2 })),
  stall: (b, far) => piece.stall(b, far, block({ hx: 1.8, hz: 1.1 }), 1),
  ramp: (b, far) =>
    piece.ramp(b, far, block({ hx: 3.2, hz: 3.5, y1: 0, y2: 1.9 }), 1),
  bridge: (b, far) =>
    piece.bridge(b, far, block({ hx: 3.4, hz: 5, y0: 3, y1: 3.4 })),
  bench: (b, far) => piece.bench(b, far, 4.4, 1.7, 1.2),
  tent: (b, far) => beyond.tent(b, far, 6, 5, piece.RED),
  ship0: (b, far) => beyond.airship(b, far, [piece.RED, piece.CREAM], 0),
  ship1: (b, far) =>
    beyond.airship(
      b,
      far,
      [piece.SKY, piece.CREAM, piece.GOLD, piece.CREAM],
      1,
    ),
  kite: (b) => beyond.kite(b, [piece.RED, piece.GOLD, piece.GOLD, piece.RED]),
  wheel(b, far) {
    b.place(0, 21, 0)
    beyond.wheel(b, far, 17)
    b.home()
    beyond.legs(b, 21, 17)
  },
  cabin: (b) => beyond.cabin(b, piece.RED),
  terrace: (b, far) =>
    beyond.terrace(b, far, { x: 0, z: 0, yaw: 0, wide: 14 }, 1),
}
