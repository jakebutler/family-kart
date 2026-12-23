import {
  birch,
  bush,
  giant,
  maple,
  mossRock,
  nurseLog,
  roots,
  spruce,
  stump,
  swordFern,
  toadstools,
} from '../../packages/view/gp/themes/falls/trees'
import type { Props } from '../gp-props'

export const PROPS: Props = {
  spruce: (b, far) => spruce(b, 12, 3.4, 0, far ? 0 : 2, 3),
  spruceMid: (b, far) => spruce(b, 12, 3.4, 1, far ? 0 : 1, 7),
  giant: (b, far) => giant(b, 32, 1.3, far, 4),
  maple: (b, far) => maple(b, 8, 0, far ? 1 : 2, 2),
  birch: (b, far) => birch(b, 9, far ? 1 : 2, 5),
  nurseLog: (b) => nurseLog(b, 7, 0.75, 3),
  stump: (b) => stump(b, 1.2, 2),
  toadstools: (b) => toadstools(b, 0, 0, 0, 5, 3),
  mossRock: (b) => mossRock(b, 1.2, 3),
  swordFern: (b) => swordFern(b, 1, 2),
  bush: (b) => bush(b, 1, 5, '#e5382f'),
  roots: (b) => roots(b, 5, 3),
}
