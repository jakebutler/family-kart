import type { ArenaDef, Swat } from '../types'
import { Builder, finish, room } from './build'

/**
 * Jojo's Box Fort: a town of huge parcels with streets 14 m wide or more between them,
 * and a wide court in the middle where the cat sleeps. The parcels stand in
 * two rows, and the sledge hills between them, so that no street leads straight
 * from one end to the other through the town. Whoever drives round a corner
 * meets somebody.
 *
 * Only the half to the north is written down. The other one is the same turned
 * round by 180 degrees, so that every start is as good as the next.
 */
const HX = 55
const HZ = 41
/** Height of the hills. */
export const DECK = 2.2
const CAT = 5.6

/** A parcel with round corners, seen from above. */
export type Parcel = {
  /** What the children made of it. */
  kind: 'tower' | 'gift' | 'hatbox' | 'chest'
  x: number
  z: number
  /** Across and along, and the radius of the corners. */
  w: number
  l: number
  r: number
  h: number
}

/** The same turned round for the other half. */
const twice = <P extends { x: number; z: number }>(list: P[]) =>
  list.flatMap((p) => [p, { ...p, x: -p.x || 0, z: -p.z || 0 }])

export const PARCELS: Parcel[] = twice([
  { kind: 'tower', x: -35, z: -21.6, w: 10, l: 5.4, r: 2.6, h: 4.4 },
  { kind: 'gift', x: -11, z: -20.8, w: 10, l: 6, r: 2.9, h: 3.4 },
  { kind: 'hatbox', x: 12.5, z: -20.6, w: 7.6, l: 7.6, r: 3.8, h: 3.2 },
  { kind: 'chest', x: 35.5, z: -21.6, w: 9, l: 5.4, r: 2.6, h: 3.8 },
])

/**
 * A hill to drive up from the outside, with a round nose towards the cat, as
 * places on the x axis: where it begins, where it is level, the middle of the
 * nose, and the springboard on it.
 */
export const HILL = {
  foot: 41,
  top: 31,
  nose: 26,
  /** Half its width, and the radius of the nose. */
  half: 5,
  board: [27.2, 24] as const,
  boardHalf: 3.4,
  lip: DECK + 0.75,
}

/** Beside the ways that lead to her, so that the paw is a joke, not a gate. */
const SWATS: Swat[] = twice([{ x: -7.6, z: -7.6, r: 3.5 }]).map((s) => ({
  ...s,
  holeX: s.x * 0.5,
  holeZ: s.z * 0.5,
}))

/** Boxes side by side, `gap` apart, along x or across. */
const row = (x: number, z: number, n: number, along: 'x' | 'z', y = 0) =>
  Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * 3.4
    return along === 'x' ? { x: x + d, z, y } : { x, z: z + d, y }
  })

function layFort(): ArenaDef {
  const b = new Builder()
  PARCELS.forEach((p, style) => {
    const { x, z, w, l, r, h } = p
    // All parts of one parcel share a number: it is drawn as one thing.
    if (w === 2 * r && l === w) b.disc('parcel', x, z, r, h, { style })
    else {
      b.box('parcel', x, z, w, l - 2 * r, h, { style })
      if (w > 2 * r) b.box('side', x, z, w - 2 * r, l, h, { style })
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          b.disc('corner', x + sx * (w / 2 - r), z + sz * (l / 2 - r), r, h, {
            style,
          })
    }
  })
  for (const s of [1, -1]) {
    const style = s > 0 ? 0 : 1
    const yaw = (-s * Math.PI) / 2
    const wide = 2 * HILL.half
    const on = { drive: true, style }
    const { foot, top, nose, board } = HILL
    b.ramp('ramp', (s * (foot + top)) / 2, 0, wide, foot - top, yaw, 0, DECK, {
      style,
    })
    b.box('hill', (s * (top + nose)) / 2, 0, wide, top - nose, DECK, {
      ...on,
      yaw,
    })
    b.disc('nose', s * nose, 0, HILL.half, DECK, on)
    // Whoever is quick flies from here onto the cat.
    b.ramp(
      'board',
      (s * (board[0] + board[1])) / 2,
      0,
      2 * HILL.boardHalf,
      board[0] - board[1],
      yaw,
      DECK,
      HILL.lip,
      { style, kick: 12.5 },
    )
    b.pad(s * 29.2, 0, yaw, DECK)
  }
  b.disc('cat', 0, 0, CAT, 2.5, { springy: 9.5, drive: false })
  return finish(b, {
    key: 'fort',
    name: 'Jojo’s Box Fort',
    tag: 'A town of boxes with a very big cat in it',
    pace: 0.58,
    rooms: [
      room({
        id: 'fort',
        name: 'Box Fort',
        hx: HX,
        hz: HZ,
        corner: 14,
        ceil: 16,
        look: 'fort',
      }),
    ],
    boxes: twice([
      // Across the long streets, between the parcels, and round the hills.
      ...row(-28.5, -32.5, 3, 'z'),
      ...row(28.5, -32.5, 3, 'z'),
      ...row(0.8, -20.6, 3, 'x'),
      ...row(47.2, 0, 2, 'x'),
      ...row(30.6, 0, 2, 'z', DECK).map((p) => ({ ...p, z: p.z * 1.75 })),
    ]),
    // Everybody keeps to the right, so that nobody meets nose to nose.
    spawns: [
      { x: -42, z: -30.2, y: 0, yaw: Math.PI / 2 },
      { x: 42, z: 30.2, y: 0, yaw: -Math.PI / 2 },
      { x: 42, z: -34.8, y: 0, yaw: -Math.PI / 2 },
      { x: -42, z: 34.8, y: 0, yaw: Math.PI / 2 },
    ],
    springs: [],
    swats: SWATS,
    cat: { x: 0, z: 0, r: CAT },
    patterns: 1,
    shakes: false,
    sudden: { kind: 'close', x: 0, z: 0, from: 66, to: 19 },
  })
}

export const FORT = layFort()
