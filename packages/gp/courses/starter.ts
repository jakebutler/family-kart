import { buildPlan, coinRows, PLAIN } from './kit'

/** A plain loop that stands in for a course until it is built. */
export function starter(key: string, name: string) {
  const lap = 1000
  const { coins, row } = coinRows()
  row(5, 60, 6, () => 0)
  return buildPlan({
    key,
    name,
    lap,
    legs: [
      { len: 180 },
      { r: 45, deg: 90 },
      { len: 110, flex: true },
      { r: 45, deg: 90 },
      { len: 180, flex: true },
      { r: 45, deg: 90 },
      { len: 110 },
      { r: 45, deg: 90 },
      { len: 20 },
    ],
    y: [
      [0, 0.6],
      [lap, 0.6],
    ],
    soft: [
      [0, 9],
      [lap, 9],
    ],
    left: [
      [0, 8],
      [lap, 8],
    ],
    right: [
      [0, 8],
      [lap, 8],
    ],
    attr: () => PLAIN,
    fittings: {
      ramps: [],
      glide: [],
      updrafts: [],
      rings: [],
      pads: [],
      water: [],
      falls: [],
      boxes: [{ id: 0, s: 90, lanes: [-5, -1.7, 1.7, 5] }],
      coins,
      checkpoints: [
        { s: 0, kind: 'arm' },
        { s: 250, kind: 'split' },
        { s: 500, kind: 'split' },
        { s: 750, kind: 'split' },
        { s: 0, kind: 'lap' },
      ],
      hazards: [],
      decks: [],
      blocks: [],
      currents: [],
      air: [],
      sections: [{ key: 'home', name: 'Home', s0: 0, s1: lap }],
    },
    tour: [{ s: 0, back: 20, side: 6, up: 8 }],
  })
}
