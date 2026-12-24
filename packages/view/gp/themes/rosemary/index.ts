import type { Theme } from '../../theme'
import { Bag, KIND } from '../../mesh'
import { castSteps } from '../../cast'
import { airborne } from './cast-air'
import { HOME } from './cast-home'
import { fixtures, looseBall, PARK } from './cast-park'
import { TOWN } from './cast-town'
import { WILD } from './cast-wild'
import { YULE } from './cast-yule'
import { creek, rapids } from './creek'
import { drain, iron, trickle } from './drain'
import { lawn, pot } from './lawn'
import { nightlife } from './nightlife'
import { park } from './park'
import { poolWater, yard } from './yard'
import { row } from './row'
import { wayHome } from './wayhome'
import { fx } from './fx'
import { ground, land, look, rail, verge } from './ground'
import { LAP, R, ROOMS } from './layout'
import { LAWN, MEADOW, MUD } from './palette'
import { room } from './room'
import { sky } from './sky'

export const rosemary: Theme = {
  key: 'rosemary',
  land,
  tones: {
    grass: LAWN,
    woods: MEADOW,
    rock: ['#b98f66', '#c49b70', '#ad8459'],
    cliff: MUD,
  },
  look,
  verge,
  rail,
  ground,
  rooms: ROOMS,
  spans: [
    { s0: 0, s1: R.garage[1], body: 'none', aloft: true },
    { s0: R.shot[0] + 4, s1: R.shot[1] - 6, body: 'none', open: true },
    { s0: R.ramp[0] + 4, s1: R.roof[0], body: 'timber' },
    { s0: R.roof[0], s1: LAP, body: 'none', aloft: true },
  ],
  clearings: [],
  plant() {},
  build: [room, row, park, drain, creek, lawn, nightlife, yard, wayHome],
  mag: (ride, stage) => (ride.pipe ? iron(stage, ride) : undefined),
  deck: (d) =>
    d.s0 === R.branch[0]
      ? {
          tones: ['#8d6d50', '#866649', '#947456', '#7f6146'],
          edge: '#6f543e',
          kind: KIND.wood,
          bare: true,
          rail: false,
        }
      : undefined,
  block: pot,
  water: {
    front(sheet, stage) {
      rapids(sheet, stage)
      poolWater(sheet)
      trickle(sheet, stage)
    },
  },
  *cast(stage, phone) {
    const stands = fixtures(stage, phone)
    yield 'goals'
    return yield* castSteps(
      stage.track,
      phone,
      { ...HOME, ...TOWN, ...PARK, ...WILD, ...YULE },
      {
        actors: stands.map((v) => v.a),
        play(f) {
          for (const { a, play } of stands) {
            a.live = true
            play(a.rig.root, f)
          }
        },
      },
    )
  },
  toys: {
    ball: (d) => looseBall(d.look),
    debris: airborne,
    // The goals and their keeper are in the cast: they have joints.
    goal: () => new Bag(),
    keeper: () => new Bag(),
  },
  fx,
  sky,
}
