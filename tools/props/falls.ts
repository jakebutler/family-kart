import * as station from '../../packages/view/gp/themes/falls/station'
import * as town from '../../packages/view/gp/themes/falls/town'
import * as trees from '../../packages/view/gp/themes/falls/trees'
import type { Props } from '../gp-props'

export const PROPS: Props = {
  // Trees and what grows below them.
  spruce: (b, far) => trees.spruce(b, 12, 3.4, 0, far ? 0 : 2, 3),
  spruceMid: (b, far) => trees.spruce(b, 12, 3.4, 1, far ? 0 : 1, 7),
  giant: (b, far) => trees.giant(b, 32, 1.3, far, 4),
  maple: (b, far) => trees.maple(b, 8, 0, far ? 1 : 2, 2),
  birch: (b, far) => trees.birch(b, 9, far ? 1 : 2, 5),
  nurseLog: (b) => trees.nurseLog(b, 7, 0.75, 3),
  stump: (b) => trees.stump(b, 1.2, 2),
  toadstools: (b) => trees.toadstools(b, 0, 0, 0, 5, 3),
  mossRock: (b) => trees.mossRock(b, 1.2, 3),
  swordFern: (b) => trees.swordFern(b, 1, 2),
  bush: (b) => trees.bush(b, 1, 5, '#e5382f'),
  roots: (b) => trees.roots(b, 5, 3),
  // The railway.
  depot: station.depot,
  platform: (b, far) => station.platform(b, far, 26),
  engine: station.engine,
  tender: station.tender,
  caboose: station.caboose,
  roundhouse: station.roundhouse,
  waterTower: station.waterTower,
  tunnel: station.tunnel,
  handcar: station.handcar,
  // Main Street.
  ...Object.fromEntries(
    town.SHOPS.map((o, i): [string, Props[string]] => [
      `shop${i}`,
      (b, far) => town.shop(b, far, o, i + 1),
    ]),
  ),
  hall: town.hall,
  house: (b, far) => town.house(b, far, 2),
  church: town.church,
  bandstand: town.bandstand,
  statue: town.statue,
}
