import { PAW_BACK, PAW_HIT, PAW_WARN } from '../../../battle'
import { DECK, HILL, type Parcel, PARCELS } from '../../../battle/arenas/fort'
import { part } from '../../gp/cast'
import { grab, jojoLoaf, jojoReach, nap } from '../../gp/jojo'
import { type Bag, hash, ink, KIND } from '../../gp/mesh'
import type { Plot } from '../../gp/scenery'
import { ball, hang, lathe, pipe } from '../../gp/shapes'
import { SKIES } from '../../gp/skies'
import type { ArenaLook, Site } from '../site'
import { castOf, type Mover, mover } from '../stock'
import { joint } from '../../gp/rig'
import { air } from './fort/air'
import {
  against,
  boards,
  canopy,
  CLOCK,
  clockCase,
  FIRE,
  fireplace,
  floorLamp,
  heap,
  pane,
  pictures,
  roomOf,
  shell,
  shelves,
  sofa,
  spotAt,
  supper,
  swags,
  tree,
} from './fort/beyond'
import { bulbs, crate, kraft, standOf } from './fort/boxes'
import {
  arch,
  card,
  type Frame,
  lying,
  type P2,
  ragged,
  rect,
  ring,
  tape,
  upright,
  type V3,
} from './fort/card'
import { print, TOPS } from './fort/clutter'
import { type Corner, cornerAt, CORNERS, MIDDLE_LAMP } from './fort/corners'
import { LANDMARKS } from './fort/landmarks'
import { LABEL_COUNT, stick, WORD_COUNT } from './fort/paper'
import { PATTERNS, rug } from './fort/rugs'
import { pennants } from './park/beyond'

const CREAM = '#fff2d6'
const GOLD = '#f2b632'

/**
 * A way round something with round corners, seen from outside: it starts in the
 * middle of the front, which looks along +z, and goes to the right.
 */
class Walk {
  /** Metres all round, and to the middle of each of the four faces. */
  readonly long: number
  readonly mid: readonly number[]
  private a: number
  private c: number
  private arc: number

  constructor(
    readonly w: number,
    readonly l: number,
    readonly r: number,
  ) {
    this.a = w / 2 - r
    this.c = l / 2 - r
    this.arc = (r * Math.PI) / 2
    const side = this.a + this.arc + this.c
    this.long = 4 * side
    this.mid = [0, side, 2 * side, 3 * side]
  }

  /** The place `s` metres on, `out` in front of it, and the way out there. */
  at(s: number, out = 0) {
    const { a, c, r, arc, long } = this
    s = (((s + a) % long) + long) % long
    for (let k = 0; ; k++) {
      const turn = (k * Math.PI) / 2
      const [half, deep] = k % 2 ? [c, a + r] : [a, c + r]
      const [n, m] = [Math.sin(turn), Math.cos(turn)]
      if (s <= 2 * half || k === 4) {
        const u = s - half
        const d = deep + out
        return { x: n * d + m * u, z: m * d - n * u, turn }
      }
      s -= 2 * half
      if (s < arc) {
        const f = turn + s / r
        // The middle that this corner turns round.
        const x = m * half + n * (deep - r)
        const z = m * (deep - r) - n * half
        return {
          x: x + Math.sin(f) * (r + out),
          z: z + Math.cos(f) * (r + out),
          turn: f,
        }
      }
      s -= arc
    }
  }

  /** A frame to draw in on the outside, `y` up. */
  frame(s: number, y: number, out = 0): Frame {
    const { x, z, turn } = this.at(s, out)
    return upright(x, y, z, turn)
  }
}

type Wrap = {
  out?: number
  /** Metres to the right for each metre up. */
  lean?: number
  /** How long one flat piece is on a bend. */
  step?: number
  shade?: number
}

/** Paper round the outside, from s0 to s1 and from y0 to y1. */
function wrap(
  b: Bag,
  walk: Walk,
  [s0, s1]: P2,
  [y0, y1]: P2,
  tone: string,
  { out = 0, lean = 0, step = 0.55, shade = 1 }: Wrap = {},
) {
  const nx = Math.max(1, Math.ceil((s1 - s0) / step))
  const ny = lean ? Math.max(1, Math.ceil((y1 - y0) / 0.5)) : 1
  const c = ink(tone)
  let old: number[] = []
  for (let j = 0; j <= ny; j++) {
    const y = y0 + ((y1 - y0) * j) / ny
    const row = Array.from({ length: nx + 1 }, (_, i) => {
      const s = s0 + ((s1 - s0) * i) / nx + lean * (y - y0)
      const { x, z } = walk.at(s, out)
      return b.vert(x, y, z, c, shade)
    })
    if (j)
      for (let i = 0; i < nx; i++)
        b.quad(old[i], old[i + 1], row[i], row[i + 1])
    old = row
  }
}

/** A band all round between two edges: `[out, y]` of the lower or outer one. */
function hoop(
  b: Bag,
  walk: Walk,
  [o0, y0]: P2,
  [o1, y1]: P2,
  tone: string | ((s: number, i: number) => string | undefined),
  step = 0.55,
) {
  const n = Math.ceil(walk.long / step)
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [(i / n) * walk.long, ((i + 1) / n) * walk.long]
    const t = typeof tone === 'string' ? tone : tone((s0 + s1) / 2, i)
    if (!t) continue
    const c = ink(t)
    const put = (s: number, out: number, y: number) => {
      const { x, z } = walk.at(s, out)
      return b.vert(x, y, z, c)
    }
    b.quad(put(s0, o0, y0), put(s1, o0, y0), put(s0, o1, y1), put(s1, o1, y1))
  }
}

/** The level top of something, or a shape on the floor. */
function lid(
  b: Bag,
  walk: Walk,
  y: number,
  tone: string,
  out = 0,
  step = 0.55,
) {
  const n = Math.ceil(walk.long / step)
  const c = ink(tone)
  const mid = b.vert(0, y, 0, c)
  const rim = Array.from({ length: n }, (_, i) => {
    const { x, z } = walk.at((i / n) * walk.long, out)
    return b.vert(x, y, z, c)
  })
  rim.forEach((v, i) => b.tri(mid, v, rim[(i + 1) % n]))
}

const walks = PARCELS.map((p) => new Walk(p.w, p.l, p.r))

/** Is there something solid at this place on the ground? */
const solidAt = (site: Site, x: number, z: number) =>
  site.def.blocks.some((b) => {
    const [dx, dz] = [x - b.x, z - b.z]
    if (b.r) return Math.hypot(dx, dz) < b.r
    const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]
    return Math.abs(dx * c + dz * s) < b.hx && Math.abs(dz * c - dx * s) < b.hz
  })

function* build(site: Site): Generator<string, void> {
  yield* ground(site)
  for (const [i, p] of PARCELS.entries()) {
    const c = cornerAt(p.x, p.z)
    // Whatever is on the north side looks north, and the other half south.
    const at = { x: p.x, z: p.z, yaw: p.z < 0 ? 0 : Math.PI }
    site.both(0, (b, far) => {
      standOf(b, at)()
      DRAW[p.kind](b, far, p, walks[i], c, i)
    })
    for (const u of [-1, 1])
      site.lamps.add(p.x + u * 8, 4, p.z, c.lamp, 11, 0.7)
    yield p.kind + i
  }
  for (const s of [1, -1]) {
    site.both(0, (b, far) => hill(b, far, s))
    yield 'hill'
  }
  site.both(0, (b, far) => {
    b.home()
    cushion(b, far, site.def.cat!.r)
  })
  papers(site)
  yield* rim(site)
  yield* festoons(site)
  for (const s of [1, -1]) {
    site.both(0, (b, far) => {
      b.place(s * 0.75, 0, s * -21.3, s > 0 ? 0 : Math.PI)
      archway(b, far)
    })
    // Read by those who come from outside, and by those who leave her.
    const z = s * -21.3
    const yaw = s > 0 ? Math.PI : 0
    const { signs } = site
    stick(signs, 'word2', s * 0.75, 9.1, z - s * 0.32, yaw, 1.65)
    stick(signs, 'word1', s * 0.75, 9.1, z + s * 0.32, yaw + Math.PI, 1.65)
  }
  yield 'arches'
  litter(site)
}

/** How high things lie on the floor. Each layer is well above the last. */
const LAYER = { rug: 0.045, tape: 0.075 }

/** Boards, a street of felt all round, a rug in each quarter and a round one. */
function* ground(site: Site): Generator<string, void> {
  const { def } = site
  const [room] = def.rooms
  const past = 7
  site.both(0, (b, far) => {
    b.home()
    boards(
      b,
      far,
      [-room.hx - past, room.hx + past],
      [-room.hz - past, room.hz + past],
    )
  })
  yield 'boards'
  const round = new Walk(2 * room.hx, 2 * room.hz, room.corner)
  site.both(0, (b, far) => {
    b.home()
    street(b, far, round)
  })
  yield 'street'
  // The rounder the street, the smaller are the rugs, with their fringe.
  const bend = room.corner - 12.3
  let less = 0
  while (
    less < 9 &&
    Math.hypot(
      Math.max(0, 41.7 - less - room.hx + room.corner),
      Math.max(0, 26.4 - less - room.hz + room.corner),
    ) >
      bend - 0.2
  )
    less += 0.1
  for (const c of CORNERS) {
    site.both(0, (b, far) => {
      b.home()
      const up = (p: number, q: number) => p - q
      const x = [19.6, 40.6 - less].map((v) => v * c.sx).sort(up)
      const z = [7.2, 26.4 - less].map((v) => v * c.sz).sort(up)
      const paint = PATTERNS[c.key]({ ...c, ...WOOL[c.key] })
      rug(b, far, [x[0], x[1]], [z[0], z[1]], paint, LAYER.rug)
    })
    yield 'rug'
  }
  site.both(0, (b, far) => {
    b.home()
    court(b, far)
    // Prints in the wool where her paw comes down now and then.
    for (const { x, z, r } of def.swats) {
      const f = lying(x, LAYER.tape, z, Math.atan2(x, z))
      b.kind = KIND.carpet
      card(b, CREAM, f, ring(0, 0, r, r, 48), {
        thick: 0.01,
        flat: true,
        holes: [ring(0, 0, r - 0.3, r - 0.3, 48)],
      })
      print(b, f, CREAM, r * 0.52)
    }
    if (far) return
    // A line of tape round whatever is solid, so that one sees where it ends.
    for (const [i, p] of PARCELS.entries()) {
      b.place(p.x, 0, p.z)
      b.kind = KIND.tape
      const y = LAYER.tape
      hoop(b, walks[i], [0.62, y], [0.3, y], CREAM, 0.7)
    }
    b.home()
    // Arrows lead from the street through the arches to the court.
    for (const s of [1, -1])
      for (let k = 0; k < 3; k++)
        arrow(
          b,
          (u, v) => [s * (0.75 - u), LAYER.tape, s * (v + k * 2.4 - 24.9)],
          CREAM,
        )
  })
  yield 'floor'
}

/** Darker wool where the parcels on a rug have its own colour. */
const WOOL: Partial<Record<Corner['key'], Partial<Corner>>> = {
  castle: { hue: '#7a2a48', pale: '#d9a58c', deep: '#4c1a34' },
}

/** An arrow of matt felt: `at` says where a place across and ahead of it is. */
function arrow(
  b: Bag,
  at: (across: number, ahead: number) => V3,
  tone: string,
) {
  const { kind } = b
  b.kind = KIND.carpet
  const c = ink(tone)
  const put = (u: number, v: number) => b.vert(...at(u, v), c)
  const [near, far] = [put(0, -0.15), put(0, 0.85)]
  b.quad(put(-1.9, -1.5), near, put(-1.9, -0.5), far)
  b.quad(near, put(1.9, -1.5), far, put(1.9, -0.5))
  b.kind = kind
}

/** The street that runs round the town, in felt, with a line in its middle. */
function street(b: Bag, far: boolean, round: Walk) {
  const y = LAYER.rug
  const tint = (s: number, pick: (c: Corner) => string) => {
    const { x, z } = round.at(s)
    return pick(cornerAt(x, z))
  }
  const step = far ? 2.4 : 1
  b.kind = KIND.carpet
  const edge = (from: number, to: number) => {
    hoop(b, round, [from, y], [to, y], (s) => tint(s, (c) => c.hue), step)
  }
  edge(-1.7, -2.5)
  edge(-11.5, -12.3)
  const pale = (from: number, to: number) =>
    hoop(b, round, [from, y], [to, y], CREAM, step)
  pale(-2.5, -2.8)
  pale(-11.2, -11.5)
  // An even number of dashes, so that they meet.
  const two = Math.round(round.long / 4.4) * 2
  hoop(b, round, [-2.8, y], [-6.8, y], ROAD, step)
  hoop(b, round, [-7.2, y], [-11.2, y], ROAD, step)
  hoop(
    b,
    round,
    [-6.8, y],
    [-7.2, y],
    (s) => (Math.floor((s / round.long) * two) % 2 ? CREAM : ROAD),
    round.long / two / (far ? 1 : 2),
  )
}
const ROAD = '#7f8bab'

/** The round rug that she lies on: a compass with a point for each quarter. */
function court(b: Bag, far: boolean) {
  const y = LAYER.rug
  const n = far ? 32 : 96
  b.kind = KIND.carpet
  const at = (r: number, a: number, h: number, c: string, k = 1) =>
    b.vert(Math.sin(a) * r, h, -Math.cos(a) * r, ink(c), k)
  const band = (r0: number, r1: number, tone: string) => {
    const rings = far ? 1 : Math.max(1, Math.round((r1 - r0) / 0.6))
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < n; i++) {
        const [p, q] = [0, 1].map((k) => r0 + ((r1 - r0) * (j + k)) / rings)
        const [a0, a1] = [0, 1].map((k) => ((i + k) / n) * Math.PI * 2)
        const k = far ? 1 : (i + j) % 2 ? 1.04 : 0.94
        b.quad(
          at(q, a1, y, tone, k),
          at(q, a0, y, tone, k),
          at(p, a1, y, tone, k),
          at(p, a0, y, tone, k),
        )
      }
  }
  band(4, 14.4, '#2d8088')
  band(14.4, 15.2, CREAM)
  band(15.2, 16.4, '#c9452f')
  band(16.4, 17, CREAM)
  band(17, 18.5, '#1f5f70')
  // Eight points, each folded in the middle: one half is in the shade.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const c = i % 2 ? cornerAt(Math.sin(a), -Math.cos(a)) : null
    const [r, inner] = [i % 2 ? 12.4 : 13.8, 6.4]
    for (const s of [-1, 1]) {
      const tone = c ? (s > 0 ? c.hue : c.pale) : s > 0 ? GOLD : CREAM
      const h = y + 0.02
      const v = [
        at(5, a, h, tone),
        at(r, a, h, tone),
        at(inner, a + (s * Math.PI) / 8, h, tone),
      ]
      if (s > 0) b.tri(v[0], v[2], v[1])
      else b.tri(v[0], v[1], v[2])
    }
  }
}

type Draw = (
  b: Bag,
  far: boolean,
  p: Parcel,
  walk: Walk,
  c: Corner,
  seed: number,
) => void

/** A soft edge between the side of a parcel and its top. */
function brim(b: Bag, walk: Walk, h: number, tone: string, step: number) {
  hoop(b, walk, [0, h - 0.16], [-0.05, h - 0.05], tone, step)
  hoop(b, walk, [-0.05, h - 0.05], [-0.16, h], tone, step)
  lid(b, walk, h, tone, -0.16, step)
}

/** A keep of cardboard: bricks in paint, battlements and lights inside. */
const tower: Draw = (b, far, { h }, walk, c, seed) => {
  const step = far ? 1.6 : 0.5
  b.kind = KIND.cardboard
  const wall = far ? c.hue : '#f1dcb8'
  wrap(b, walk, [0, walk.long], [-0.05, h], wall, { step })
  lid(b, walk, h, kraft(seed), 0, step)
  // Battlements.
  const n = 16
  for (let i = 0; i < n; i++) {
    const { x, z, turn } = walk.at(((i + 0.5) / n) * walk.long, -0.24)
    const wide = (walk.long / n) * 0.6
    b.box(i % 2 ? c.hue : c.deep, x, h + 0.42, z, wide, 1, 0.42, { y: turn })
  }
  if (!far) {
    b.kind = KIND.plaster
    const rows = 6
    const each = Math.round(walk.long / 1.5)
    const long = walk.long / each
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < each; i++) {
        const k = hash(seed * 7 + j * 31 + i * 1.7)
        const s = (i + (j % 2) / 2) * long
        const y = 0.36 + (j * (h - 0.5)) / rows
        const tone = k > 0.82 ? c.pale : k > 0.6 ? c.deep : c.hue
        wrap(
          b,
          walk,
          [s + 0.05, s + long - 0.05],
          [y + 0.04, y + (h - 0.5) / rows - 0.05],
          tone,
          { out: 0.025, shade: 0.94 + 0.12 * k },
        )
      }
  }
  b.kind = KIND.plain
  wrap(b, walk, [0, walk.long], [-0.05, 0.3], c.deep, { out: 0.05, step })
  hoop(b, walk, [0.05, 0.3], [0, 0.34], c.deep, step)
  if (far) return
  // Windows with somebody's lamp behind them, too high to be a door.
  for (const k of [0, 1, 2, 3])
    for (const u of k % 2 ? [0] : [-1.5, 1.5]) {
      const f = walk.frame(walk.mid[k] + u, 2, 0.06)
      const g = { ...f, o: walk.frame(walk.mid[k] + u, 2, 0.085).o }
      b.kind = KIND.plain
      card(b, CREAM, f, arch(-0.72, -0.12, 1.44, 1.94), {
        thick: 0.05,
        folded: true,
      })
      b.glow = 0.6
      card(b, '#ffd27a', g, arch(-0.55, 0, 1.1, 1.65), {
        thick: 0.02,
        flat: true,
      })
      b.glow = 0
      const bar = { ...f, o: walk.frame(walk.mid[k] + u, 2, 0.11).o }
      card(b, c.deep, bar, rect(0.1, 1.6, -0.05, 0), {
        thick: 0.02,
        flat: true,
      })
      card(b, c.deep, bar, rect(1.1, 0.1, -0.55, 0.8), {
        thick: 0.02,
        flat: true,
      })
    }
}

/** A present as big as a house, in striped paper with a bow. */
const present: Draw = (b, far, { w, l, h }, walk, c) => {
  const step = far ? 1.6 : 0.5
  const n = Math.round(walk.long / 1.7 / 4) * 4
  const wide = walk.long / n
  b.kind = KIND.gloss
  const tones = [c.hue, CREAM, c.hue, c.pale]
  if (far) wrap(b, walk, [0, walk.long], [-0.05, h - 0.16], c.hue, { step })
  else
    for (let i = 0; i < n; i++)
      wrap(
        b,
        walk,
        [i * wide, (i + 1) * wide],
        [-0.05, h - 0.16],
        tones[i % 4],
        {
          lean: 0.7,
          step,
        },
      )
  brim(b, walk, h, c.hue, step)
  // Ribbon down the middle of all four sides and across the top.
  const ribbon = c.key === 'castle' ? '#2f9e58' : '#d8392c'
  for (const k of [0, 1, 2, 3])
    wrap(
      b,
      walk,
      [walk.mid[k] - 0.7, walk.mid[k] + 0.7],
      [-0.05, h + 0.02],
      ribbon,
      {
        out: 0.045,
        step,
      },
    )
  b.box(ribbon, 0, h + 0.02, 0, w + 0.06, 0.06, 1.4)
  b.box(ribbon, 0, h + 0.025, 0, 1.4, 0.07, l + 0.06)
  if (far) {
    ball(b, ribbon, 0, h + 0.8, 0, 1.5, 0.8)
    return
  }
  bow(b, ribbon, h + 0.05, 1)
}

/** A bow of wide ribbon on top of something: two loops each way, and a knot. */
function bow(b: Bag, tone: string, y: number, size: number) {
  b.kind = KIND.fabric
  const c = ink(tone)
  // One loop from above, from the knot and back to it.
  const LOOP = Array.from({ length: 19 }, (_, i): P2 => {
    const a = (i / 18) * Math.PI
    return [0.1 + 2.8 * Math.sin(a) ** 0.8, 1.05 * Math.sin(2 * a)]
  })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const k = size * (i % 2 ? 0.72 : 1)
    const at = ([u, v]: P2, h: number, shade: number) =>
      b.vert(
        (Math.cos(a) * u - Math.sin(a) * v) * k,
        y + h * k,
        (Math.sin(a) * u + Math.cos(a) * v) * k,
        c,
        shade,
      )
    // Gathered at the knot, wide and lifted at the far end.
    const low = ([u]: P2) =>
      0.45 -
      0.36 * Math.sin(Math.min(1, u / 2) * Math.PI * 0.5) +
      (u / 3.6) ** 5
    const high = ([u]: P2) => 0.85 + 1.15 * Math.sin(u * 1.02) ** 0.8
    for (let j = 0; j + 1 < LOOP.length; j++) {
      const [p, q] = [LOOP[j], LOOP[j + 1]]
      const put = (shade: number) => [
        at(p, low(p), shade * 0.84),
        at(q, low(q), shade * 0.84),
        at(p, high(p), shade),
        at(q, high(q), shade),
      ]
      const [e, f, g, h] = put(1)
      b.quad(f, e, h, g)
      // The inside is in the shade.
      const [m, n, o, r] = put(0.62)
      b.quad(m, n, o, r)
    }
  }
  b.kind = KIND.gloss
  ball(b, tone, 0, y + 0.66 * size, 0, 0.6 * size, 0.62 * size)
}

const SASH: Partial<Record<Corner['key'], string>> = {
  rocket: '#f07ab0',
  dinosaur: '#d8392c',
}

/** A box for a hat of somebody very large. */
const hatbox: Draw = (b, far, { h }, walk, c) => {
  const step = far ? 1.8 : 0.5
  const n = 24
  const wide = walk.long / n
  const [foot, neck] = [0.5, h - 0.95]
  b.kind = KIND.gloss
  for (let i = 0; i < n; i++)
    wrap(
      b,
      walk,
      [i * wide, (i + 1) * wide],
      [foot, neck],
      i % 2 ? CREAM : c.hue,
      { step, out: -0.06 },
    )
  wrap(b, walk, [0, walk.long], [-0.05, foot], c.deep, { step })
  hoop(b, walk, [0, foot], [-0.06, foot + 0.03], c.deep, step)
  // Its lid, with dots along the rim.
  hoop(b, walk, [-0.06, neck], [0.03, neck], c.deep, step)
  wrap(b, walk, [0, walk.long], [neck, h - 0.12], c.deep, { step, out: 0.03 })
  hoop(b, walk, [0.03, h - 0.12], [-0.12, h], c.deep, step)
  lid(b, walk, h, c.pale, -0.12, step)
  b.kind = KIND.plain
  if (!far)
    for (let i = 0; i < n; i++) {
      const f = walk.frame(i * wide, neck + 0.4, 0.05)
      card(b, i % 2 ? GOLD : CREAM, f, ring(0, 0, 0.22, 0.22, 16), {
        thick: 0.02,
        flat: true,
      })
    }
  b.kind = KIND.gloss
  wrap(b, walk, [0, walk.long], [1, 1.45], GOLD, { step, out: -0.02 })
  if (far) {
    ball(b, SASH[c.key] ?? GOLD, 0, h + 0.7, 0, 1.4, 0.7)
    return
  }
  bow(b, SASH[c.key] ?? GOLD, h, 0.95)
}

/** A parcel by air: stripes at both edges, string, and a seal of wax. */
const chest: Draw = (b, far, { w, l, h }, walk, c) => {
  const step = far ? 1.6 : 0.5
  const brown = '#c99a62'
  b.kind = KIND.cardboard
  wrap(b, walk, [0, walk.long], [-0.05, h - 0.16], brown, { step })
  brim(b, walk, h, brown, step)
  b.kind = KIND.plain
  for (const y of [0.3, h - 0.95]) {
    wrap(b, walk, [0, walk.long], [y, y + 0.62], '#fbf6ea', { step, out: 0.02 })
    const n = Math.round(walk.long / 1.5) * 2
    const wide = walk.long / n
    if (!far)
      for (let i = 0; i < n; i++)
        wrap(
          b,
          walk,
          [i * wide, i * wide + wide * 0.55],
          [y, y + 0.62],
          i % 2 ? '#d8392c' : '#2f6fd6',
          { out: 0.036, lean: 0.55 },
        )
  }
  b.kind = KIND.cardboard
  tape(b, [-w / 2 + 0.4, h, 0], [w / 2 - 0.4, h, 0], [0, 1, 0], 1.3, '#a8713a')
  if (far) return
  // String over the top, under a seal of wax.
  b.kind = KIND.fabric
  const twine = '#f0e2c0'
  for (const u of [-2.4, 2.4]) {
    const down = (z: number): V3 => [u, 0, z]
    const e = l / 2 + 0.06
    pipe(
      b,
      twine,
      [
        down(e),
        [u, h - 0.1, e],
        [u, h + 0.07, e - 0.2],
        [u, h + 0.07, 0.2 - e],
        [u, h - 0.1, -e],
        down(-e),
      ],
      0.085,
      8,
    )
  }
  b.kind = KIND.gloss
  for (const s of [-1, 1])
    b.tube(c.hue, s * 2.4, h + 0.04, 0, 0.7, s * 2.4, h + 0.24, 0, 0.62, 28)
}

const DRAW: Record<Parcel['kind'], Draw> = {
  tower,
  gift: present,
  hatbox,
  chest,
}

const QUILT: Record<number, readonly string[]> = {
  1: ['#2f6fd6', '#f0a01e', '#9cc8ff', '#d8392c', '#ffdf8a', '#3f9fb0'],
  [-1]: ['#d8392c', '#3fa050', '#ff9a80', '#f0a01e', '#a8e08a', '#8a4fa8'],
}

/** A hill of boxes under a patchwork quilt: whatever is quilted is a road. */
function hill(b: Bag, far: boolean, s: number) {
  const { foot, top, nose, half, board, boardHalf, lip } = HILL
  const high = DECK
  b.place(s * foot, 0, 0, (-s * Math.PI) / 2)
  const flat = foot - top
  const end = foot - nose
  const up = (u: number) => 0.035 + high * Math.min(1, u / flat)
  const tones = QUILT[s]
  const pick = (i: number, j: number) =>
    tones[Math.floor(hash(i * 5.3 + j * 11.9 + s) * tones.length)]
  // Each patch is two triangles, one of them in cream.
  b.kind = KIND.fabric
  const [nu, nv] = [12, 8]
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [u0, u1] = [(i / nu) * end, ((i + 1) / nu) * end]
      const [v0, v1] = [0, 1].map((k) => ((j + k) / nv - 0.5) * 2 * half)
      // The ramp ends on a seam.
      const p: V3[] = [
        [v0, up(u0), -u0],
        [v1, up(u0), -u0],
        [v0, up(u1), -u1],
        [v1, up(u1), -u1],
      ]
      // A plain runner in the middle of the ramp, for the arrows.
      const plain = u1 <= flat + 0.01 && j > 1 && j < nv - 2
      patch(b, p, plain ? CREAM : pick(i, j), (i + j) % 2 === 0, far)
    }
  const at = (r: number, a: number): V3 => [
    Math.sin(a) * r,
    up(end),
    -end - Math.cos(a) * r,
  ]
  const [rings, parts] = [3, 12]
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < parts; j++) {
      const [r0, r1] = [i, i + 1].map((k) => (k / rings) * half)
      const [a0, a1] = [0, 1].map((k) => ((j + k) / parts - 0.5) * Math.PI)
      const p = [at(r0, a0), at(r0, a1), at(r1, a0), at(r1, a1)]
      patch(b, p, pick(i + 20, j), (i + j) % 2 === 0, far)
    }
  // The boxes below it, seen from both sides and round the nose.
  const rim: [V3, V3][] = []
  const n = far ? 6 : 12
  for (let i = 0; i <= n; i++) {
    const u = 0.4 + ((end - 0.4) * i) / n
    rim.push([
      [half - 0.03, up(u), -u],
      [1, 0, 0],
    ])
  }
  const bend = far ? 8 : 20
  for (let i = bend; i-- > 0;) {
    const a = ((i / bend) * 2 - 1) * (Math.PI / 2)
    const [x, y, z] = at(half - 0.03, a)
    rim.push([
      [x, y, z],
      [Math.sin(a), 0, -Math.cos(a)],
    ])
  }
  for (let i = 1; i <= n; i++) {
    const u = end - ((end - 0.4) * i) / n
    rim.push([
      [0.03 - half, up(u), -u],
      [-1, 0, 0],
    ])
  }
  b.kind = KIND.cardboard
  const side = ink('#d9b27a')
  const low = rim.map(([[x, , z]]) => b.vert(x, -0.05, z, side, 0.86))
  const high1 = rim.map(([[x, y, z]]) => b.vert(x, y, z, side))
  for (let i = 0; i + 1 < rim.length; i++)
    b.quad(low[i], low[i + 1], high1[i], high1[i + 1])
  // The quilt hangs over the edge in points.
  b.kind = KIND.fabric
  let run = 0
  for (let i = 0; i + 1 < rim.length; i++) {
    const [[p, m], [q, k]] = [rim[i], rim[i + 1]]
    run++
    const drop = (y: number, d: number) => Math.max(0.04, y - d)
    const out = 0.07
    const [x0, z0] = [p[0] + m[0] * out, p[2] + m[2] * out]
    const [x1, z1] = [q[0] + k[0] * out, q[2] + k[2] * out]
    const put = (x: number, y: number, z: number, c: string) =>
      b.vert(x, y, z, ink(c))
    const c = tones[run % tones.length]
    const [y0, y1] = [p[1] + 0.01, q[1] + 0.01]
    b.quad(
      put(x0, drop(y0, 0.34), z0, CREAM),
      put(x1, drop(y1, 0.34), z1, CREAM),
      put(x0, y0, z0, CREAM),
      put(x1, y1, z1, CREAM),
    )
    const y = (y0 + y1) / 2
    if (y > 0.6)
      b.sheet(
        put(x0, drop(y0, 0.34), z0, c),
        put((x0 + x1) / 2, drop(y, 0.95), (z0 + z1) / 2, c),
        put(x1, drop(y1, 0.34), z1, c),
      )
  }
  springboard(b, foot - board[0], foot - board[1], boardHalf, up(end), lip)
  for (const u of [2.1, 4.7, 7.3])
    arrow(
      b,
      (x, v) => [x, up(u + v) + 0.035, -u - v],
      s > 0 ? '#2456c8' : '#d8392c',
    )
}

/** Four corners as in `quad`: one half in a colour, the other in cream. */
function patch(b: Bag, p: V3[], tone: string, flip: boolean, far: boolean) {
  const put = (i: number, c: string) => b.vert(...p[i], ink(c), far ? 0.95 : 1)
  const [c, d] = [tone, CREAM]
  if (flip) {
    b.tri(put(0, c), put(1, c), put(3, c))
    b.tri(put(0, d), put(3, d), put(2, d))
  } else {
    b.tri(put(0, c), put(1, c), put(2, c))
    b.tri(put(1, d), put(3, d), put(2, d))
  }
}

/** A wedge in stripes at the end of the hill. */
function springboard(
  b: Bag,
  u0: number,
  u1: number,
  half: number,
  y0: number,
  y1: number,
) {
  b.kind = KIND.gloss
  const n = 6
  const y = (k: number) => y0 + 0.02 + ((y1 - y0) * k) / n
  const u = (k: number) => u0 + ((u1 - u0) * k) / n
  for (let i = 0; i < n; i++) {
    const c = ink(i % 2 ? '#fff6e4' : '#e23a2e')
    const put = (x: number, h: number, z: number, k = 1) =>
      b.vert(x, h, z, c, k)
    b.quad(
      put(-half, y(i), -u(i)),
      put(half, y(i), -u(i)),
      put(-half, y(i + 1), -u(i + 1)),
      put(half, y(i + 1), -u(i + 1)),
    )
    const low = y0 - 0.1
    b.quad(
      put(half, low, -u(i), 0.8),
      put(half, low, -u(i + 1), 0.8),
      put(half, y(i), -u(i), 0.9),
      put(half, y(i + 1), -u(i + 1), 0.9),
    )
    b.quad(
      put(-half, low, -u(i + 1), 0.8),
      put(-half, low, -u(i), 0.8),
      put(-half, y(i + 1), -u(i + 1), 0.9),
      put(-half, y(i), -u(i), 0.9),
    )
  }
  const red = ink('#c42b1c')
  const front = [half, -half].flatMap((x) => [
    b.vert(x, y0 - 0.1, -u1, red, 0.8),
    b.vert(x, y(n), -u1, red),
  ])
  b.quad(front[0], front[2], front[1], front[3])
}

/** Something to read on the flat sides, low enough for a driver. */
function papers(site: Site) {
  const { signs } = site
  const PAGES: Record<Parcel['kind'], [key: string, size: number][]> = {
    tower: [],
    gift: [],
    hatbox: [],
    chest: [
      ['label7', 1.15],
      ['label1', 1.15],
      ['sleigh', 0.62],
      ['queen', 0.6],
    ],
  }
  for (const [i, p] of PARCELS.entries()) {
    const half = p.z < 0 ? 0 : Math.PI
    const [c, s] = [Math.cos(half), Math.sin(half)]
    PAGES[p.kind].forEach(([key, size], k) => {
      // The long sides first, then both ends.
      const { x, z, turn } = walks[i].at(walks[i].mid[[2, 0, 1, 3][k]], 0.07)
      const at = [p.x + c * x - s * z, p.z + s * x + c * z] as const
      const yaw = half - turn
      const name = p.z > 0 && k < 2 ? ['label0', 'label5'][k] : key
      stick(signs, name, at[0], p.h * 0.5, at[1], yaw, size)
    })
  }
  // On the walls below the hills, where they are high enough.
  for (const s of [1, -1])
    for (const [k, key] of [
      [1, s > 0 ? 'word0' : 'word9'],
      [-1, s > 0 ? 'word3' : 'word4'],
    ] as const) {
      const x = s * (HILL.top + HILL.nose) * 0.5
      stick(
        signs,
        key,
        x,
        0.72,
        k * (HILL.half + 0.02),
        k > 0 ? 0 : Math.PI,
        0.86,
      )
    }
}

/** The outer wall: the boxes that everything came in. */
function* rim(site: Site): Generator<string, void> {
  const { def, lamps, signs } = site
  const [room] = def.rooms
  const c = room.corner
  const round = new Walk(2 * room.hx, 2 * room.hz, c)
  // Along the straight sides in all sizes, round the bends in even ones.
  const spans: [from: number, to: number, bend: boolean][] = []
  const bend = (c * Math.PI) / 2
  for (const k of [0, 1, 2, 3]) {
    const half = (k % 2 ? room.hz : room.hx) - c
    const mid = round.mid[k]
    spans.push([mid - half, mid + half, false])
    spans.push([mid + half, mid + half + bend, true])
  }
  let seed = 200
  for (const [from, to, bent] of spans) {
    for (let s = from; s < to - 0.1;) {
      seed++
      let w = bent ? (to - from) / 5 : 5 + 4.5 * hash(seed)
      if (!bent && to - s - w < 4) w = to - s
      const { x, z, turn } = round.at(s + w / 2)
      const l = 5 + 2 * hash(seed * 3)
      const h = 5.6 + 2.8 * hash(seed * 5)
      const corner = cornerAt(x, z)
      const q = hash(seed * 7)
      // Seen from the inside, the way out is ahead.
      const yaw = Math.atan2(Math.sin(turn), -Math.cos(turn))
      const at = (u: number, out: number): P2 => [
        x + Math.cos(yaw) * u - Math.sin(yaw) * out,
        z + Math.sin(yaw) * u + Math.cos(yaw) * out,
      ]
      const color =
        bent && seed % 2
          ? corner.hue
          : q > 0.8
            ? corner.deep
            : q < 0.14
              ? '#e6dcc8'
              : undefined
      site.both(0, (b, far) => {
        standOf(b, { x, z, yaw })(0, -l / 2)
        crate(b, far, w - 0.04, h, l, {
          seed,
          rough: true,
          open: !color && q > 0.5,
          color,
          tapeColor: color ? corner.pale : undefined,
        })
        b.place(x, 0, z, yaw)
        // The foot of the wall is as dark as that of all parcels.
        b.kind = KIND.plain
        b.box(corner.deep, 0, 0.17, 0.01, w, 0.36, 0.08)
        bulbs(
          b,
          far,
          [0.1 - w / 2, 5.1, 0.16],
          [w / 2 - 0.1, 5.1, 0.16],
          corner.bulbs,
          seed,
          { size: 1.25, gap: 0.95 },
        )
      })
      const [lx, lz] = at(0, 1.4)
      lamps.add(lx, 3.4, lz, corner.lamp, 10, 0.75)
      if (w > 4) {
        const keys = [
          'label' + (seed % LABEL_COUNT),
          'racer',
          'word' + (seed % WORD_COUNT),
          'fragile',
          'plan',
          'care',
          'family',
        ]
        const key = keys[seed % keys.length]
        const size = key[0] === 'w' ? Math.min(1.2, w / 5.4) : 1.15
        const [px, pz] = at((hash(seed) - 0.5) * Math.max(0, w - 4.2), 0.03)
        stick(signs, key, px, 1.95, pz, yaw, size)
      }
      s += w
      if (seed % 2) yield 'rim ' + seed
    }
  }
}

/** How high the strings are tied, so that all of them hang above 6.5 m. */
const TIED = 8.8

/** Lights and small flags high above the streets, from pencil to pencil. */
function* festoons(site: Site): Generator<string, void> {
  const { def, lamps } = site
  const [room] = def.rooms
  let q = 0
  const string = (from: V3, to: V3, c: Corner) => {
    q++
    if (q % 3 === 0) {
      const [near] = site.bags(0)
      near.home()
      pennants(near, from, to, q, { sag: 0.9, gap: 0.85, size: 0.78 })
    } else
      site.both(0, (b, far) => {
        b.home()
        bulbs(b, far, from, to, c.bulbs, q, {
          hooks: 20,
          gap: 0.95,
          sag: 1,
          size: 1.4,
        })
      })
    lamps.add(
      (from[0] + to[0]) / 2,
      4.5,
      (from[2] + to[2]) / 2,
      c.lamp,
      10,
      0.55,
    )
  }
  const tips = PARCELS.map((p, i) =>
    [-1, 1].map((u): V3 => {
      const [x, z] = [p.x + u * (p.w / 2 - 1), p.z]
      site.both(0, (b, far) => pencil(b, far, { x, y: p.h, z }, i * 2 + u))
      return [x, TIED, z]
    }),
  )
  yield 'pencils'
  PARCELS.forEach((p, i) => {
    const c = cornerAt(p.x, p.z)
    const way = Math.sign(p.z)
    for (const [k, tip] of tips[i].entries()) {
      // Over the street, to a pencil in one of the boxes outside.
      const [x] = tip
      const past = Math.max(0, Math.abs(x) - (room.hx - room.corner))
      const bend = room.corner - Math.sqrt(room.corner ** 2 - past ** 2)
      const z = way * (room.hz - bend + 0.6)
      site.both(0, (b, far) => pencil(b, far, { x, y: 4.5, z }, i * 2 + k + 1))
      string(tip, [x, TIED, z], c)
    }
    // To the next one on the same side, but for the gate with the arch.
    const next = PARCELS.findIndex(
      (o) => o.z * p.z > 0 && o.x > p.x && o.x - p.x < 26 && o.x * p.x > 0,
    )
    if (next >= 0) string(tips[i][1], tips[next][0], c)
  })
  yield 'strings'
}

/** One that stands on its end and reaches up to the strings. */
function pencil(
  b: Bag,
  far: boolean,
  { x, y, z }: { x: number; y: number; z: number },
  seed: number,
) {
  const c = [GOLD, '#d8352a', '#2f7ad6', '#2f9e58'][((seed % 4) + 4) % 4]
  b.place(x, y - 0.1, z, seed)
  const n = far ? 5 : 6
  const long = TIED - y - 0.4
  b.kind = KIND.gloss
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.24, long],
    ],
    n,
  )
  b.kind = KIND.wood
  lathe(
    b,
    (i) => (i ? c : '#ecc894'),
    0,
    long,
    0,
    [
      [0.24, 0],
      [0.08, 0.36],
      [0, 0.54],
    ],
    n,
  )
  b.home()
}

/** An arch of card from one parcel to the next, far above everybody. */
function archway(b: Bag, far: boolean) {
  const n = far ? 10 : 28
  const [half, leg] = [7.1, 10]
  const line: P2[] = [
    [leg, 3.1],
    [leg, 7.3],
    [7.4, 9.8],
    [2.6, 10.6],
    [-2.6, 10.6],
    [-7.4, 9.8],
    [-leg, 7.3],
    [-leg, 3.1],
  ]
  // Steep at the sides and flat above: it is high over the whole street.
  const under = (a: number, grow = 0): P2 => [
    Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * (half + grow),
    3.1 + grow + 4.6 * Math.abs(Math.sin(a)) ** 0.5,
  ]
  for (let i = 0; i <= n; i++) line.push(under(Math.PI * (1 - i / n)))
  b.kind = KIND.cardboard
  card(b, '#e3bd84', upright(0, 0, 0.26), line, { thick: 0.52 })
  if (far) return
  for (const turn of [0, Math.PI]) {
    const s = turn ? -1 : 1
    for (const k of [-1, 1]) {
      print(b, upright(k * 6.3, 8.6, s * 0.275, turn), '#c9452f', 0.62)
      print(b, upright(k * 8.6, 6.3, s * 0.275, turn), '#2d8088', 0.5)
    }
    // Lights along the lower edge.
    const arc = Array.from({ length: 13 }, (_, i): V3 => {
      const [x, y] = under((Math.PI * i) / 12, 0.22)
      return [x, y, s * 0.42]
    })
    for (let i = 0; i < 12; i++)
      bulbs(
        b,
        false,
        arc[i],
        arc[i + 1],
        ['#ffd98a', '#fff4d8', '#ff9a5a'],
        i,
        {
          hooks: 9,
          gap: 0.9,
          size: 1.2,
          sag: 0.05,
        },
      )
  }
}

/** Where she walked along the walls, and who stands on the parcels. */
function litter(site: Site) {
  const [near] = site.bags(0)
  const [room] = site.def.rooms
  const round = new Walk(2 * room.hx, 2 * room.hz, room.corner)
  near.home()
  // Flat on the boards between the street and the wall, a few steps at a time.
  const steps = Math.floor(round.long / 1.7)
  for (let k = 0; k < steps; k++) {
    if (hash(Math.floor(k / 9) * 2.3) > 0.45) continue
    const side = k % 2 ? 0.27 : -0.27
    const { x, z, turn } = round.at(k * 1.7, -0.85 + side)
    const f = lying(x, LAYER.rug, z, turn + Math.PI / 2)
    print(near, f, cornerAt(x, z).pale, 0.36)
  }
  // Guards on the keeps and the chests, and what they took along.
  PARCELS.forEach((p, i) => {
    if (p.kind !== 'tower' && p.kind !== 'chest') return
    const c = cornerAt(p.x, p.z)
    const top = p.kind === 'tower' ? TOPS[1] : TOPS[[2, 6][i % 2]]
    site.both(0, (b, far) => {
      // They look to the court.
      b.place(p.x, p.h, p.z, Math.atan2(p.x, -p.z) + Math.PI / 24, 1.5)
      top(b, far, i + 1, c)
    })
  })
}

/** Her cushion: velvet, with a cord round it and a tassel at each corner. */
function cushion(b: Bag, far: boolean, r: number) {
  b.kind = KIND.fabric
  const n = far ? 18 : 44
  lathe(
    b,
    '#a02335',
    0,
    0,
    0,
    [
      [r * 0.9, 0.02],
      [r * 0.99, 0.28],
      [r, 0.55],
      [r * 0.96, 0.86],
      [r * 0.78, 1.05],
      [r * 0.4, 0.95],
      [0, 0.86],
    ],
    n,
  )
  if (far) return
  b.kind = KIND.gloss
  const cord = Array.from({ length: 61 }, (_, i): V3 => {
    const a = (i / 60) * Math.PI * 2
    return [Math.cos(a) * r, 0.55 + 0.03 * Math.sin(a * 60), Math.sin(a) * r]
  })
  pipe(b, '#e0b24a', cord, 0.13, 8)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const [x, z] = [Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05)]
    ball(b, '#e0b24a', x, 0.5, z, 0.26)
    b.cone('#e0b24a', x, 0.04, z, 0.3, 0.5, 14)
  }
}

/** The rest of the living room. */
function* around(site: Site, plot: Plot): Generator<string, void> {
  const { def, lamps, signs } = site
  const [room] = def.rooms
  const r = roomOf(room.hx, room.hz)
  const bags: [Bag, boolean][] = [
    [plot.near[0], false],
    [plot.far[0], true],
  ]
  const both = (draw: (b: Bag, far: boolean) => void) => {
    for (const [b, far] of bags) {
      draw(b, far)
      b.home()
    }
  }
  both((b, far) => shell(b, far, r))
  yield 'walls'
  const [ix, iz] = [room.hx + 7, room.hz + 7]
  both((b, far) => {
    boards(b, far, [-r.X, r.X], [-r.Z, -iz])
    boards(b, far, [-r.X, r.X], [iz, r.Z])
    boards(b, far, [-r.X, -ix], [-iz, iz])
    boards(b, far, [ix, r.X], [-iz, iz])
  })
  yield 'floor'
  both((b, far) => fireplace(b, far, r))
  both((b, far) => pane(b, far, r))
  yield 'fire'
  const fir = { x: r.X * 0.52, z: -r.Z + 21, yaw: 0 }
  both((b, far) => tree(b, far, standOf(b, fir), 46))
  yield 'tree'
  both((b, far) => sofa(b, far, against(b, r, 'east', 4, 3)))
  both((b, far) => floorLamp(b, far, against(b, r, 'east', 36, 9)))
  both((b, far) => floorLamp(b, far, against(b, r, 'south', -52, 8)))
  both((b, far) => shelves(b, far, against(b, r, 'south', 34, 0.4), 30, 44))
  both((b, far) => clockCase(b, far, against(b, r, 'south', CLOCK.along, 0.4)))
  both((b, far) => supper(b, far, against(b, r, 'north', -34, 14)))
  yield 'sofa'
  both((b, far) => pictures(b, far, signs, r))
  yield 'pictures'
  both((b, far) => swags(b, far, r))
  yield 'swags'
  both((b, far) => canopy(b, far, 15, 11, 19, r.high))
  yield 'canopy'
  for (const c of CORNERS) {
    both((b, far) => {
      const [x, z] = [c.sx * (room.hx + 9), c.sz * (room.hz + 8)]
      LANDMARKS[c.key](b, far, standOf(b, { x, z, yaw: Math.atan2(x, -z) }), c)
    })
    yield c.key
  }
  const heaps: [number, number][] = [
    [r.X * 0.52 - 14, -r.Z + 30],
    [r.X * 0.52 + 15, -r.Z + 32],
    [-room.hx - 14, 6],
    [16, room.hz + 16],
  ]
  heaps.forEach(([x, z], i) =>
    both((b, far) => heap(b, far, { x, z, yaw: i }, i * 7)),
  )
  // Fire, tree, moon and lamps light the room and the tops of the walls.
  lamps.add(FIRE.along, 9, -r.Z + 12, '#ff8a3a', 62, 2.6)
  lamps.add(fir.x, 22, fir.z, '#ffd9a0', 44, 1.5)
  const lampA = spotAt(r, 'east', 36, 9)
  const lampB = spotAt(r, 'south', -52, 8)
  for (const { x, z } of [lampA, lampB]) lamps.add(x, 26, z, '#ffcf94', 48, 1.7)
  lamps.add(-r.X + 8, 26, 0, '#9ab8ff', 44, 1.2)
  for (const c of CORNERS)
    lamps.add(c.sx * (room.hx + 6), 9, c.sz * (room.hz + 5), c.lamp, 24, 1.3)
  lamps.add(0, 8, 0, MIDDLE_LAMP, 19, 1.1)
}

/**
 * Her paw, which comes from where she lies through the door that she chose. How
 * far it is out, 0 to 1, while it feels about, strikes and goes home.
 */
function reach(n: number, wait: number) {
  if (n < PAW_WARN) return wait
  if (n < PAW_WARN + PAW_HIT)
    return wait + ((1 - wait) * (n - PAW_WARN)) / PAW_HIT
  const u = (n - PAW_WARN - PAW_HIT) / PAW_BACK
  return 1 - (1 - wait) * smooth(u * 1.6)
}
const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}

function paws(site: Site, phone: boolean): Mover[] {
  const { swats, cat } = site.def
  return swats.map((s, i) => {
    const [dx, dz] = [s.x - s.holeX, s.z - s.holeZ]
    const far = Math.hypot(dx, dz)
    const [ux, uz] = [dx / far, dz / far]
    // The arm is 2.6 long before nought and 2.4 behind, which she hides.
    const back = Math.hypot(s.holeX, s.holeZ) - cat!.r * 0.6
    const size = Math.max(2.4, (far + back) / 5)
    const root = far - 2.6 * size
    const wait = Math.max(0.15, Math.min(0.6, 1 - (far - 1) / (2.75 * size)))
    return mover(phone, 9, jojoReach, (o, { battle, t }) => {
      const now = battle.cat
      o.visible = now.swat === i
      if (!o.visible) return
      const n = now.t
      const gone = PAW_WARN + PAW_HIT + PAW_BACK - n
      const away = 7 * (1 - smooth(Math.min(n / 16, gone / 18)))
      const d = root - away
      o.position.set(s.holeX + ux * d, 0.05, s.holeZ + uz * d)
      o.rotation.set(0, -Math.atan2(ux, -uz), 0)
      o.scale.setScalar(size)
      grab(o, reach(n, wait), t, n < PAW_WARN ? 1 : 0)
    })
  })
}

/** It goes, as a clock should on this night, and it is nearly twelve. */
function clock(site: Site, phone: boolean): Mover {
  const [room] = site.def.rooms
  const at = spotAt(roomOf(room.hx, room.hz), 'south', CLOCK.along, 0.4)
  return mover(
    phone,
    12,
    (far) => {
      const root = joint(null, 0, 0, 0, () => {})
      const hand = (name: string, l: number, w: number) => {
        joint(root, 0, CLOCK.y, 6.45, (b) => {
          b.kind = KIND.plain
          card(
            b,
            '#2a160b',
            upright(0, 0, 0),
            [
              [-w, -0.6],
              [w, -0.6],
              [w, l * 0.8],
              [0, l],
              [-w, l * 0.8],
            ],
            { thick: 0.08, folded: true },
          )
        }).name = name
      }
      hand('hour', CLOCK.r * 0.5, 0.2)
      hand('minute', CLOCK.r * 0.76, 0.14)
      joint(root, 0, 25, 2.4, (b) => {
        b.kind = KIND.steel
        b.tube('#d8b45c', 0, 0, 0, 0.14, 0, -13, 0, 0.14, 8)
        b.kind = KIND.gloss
        if (!far) b.tube('#e0b24a', 0, -14, -0.2, 1.7, 0, -14, 0.2, 1.7, 28)
      }).name = 'bob'
      return root
    },
    (o, { t }) => {
      o.position.set(at.x, 0, at.z)
      o.rotation.y = -at.yaw
      part(o, 'bob').rotation.z = 0.13 * Math.sin(t * 2.4)
      const m = 0.905 + (t % 330) / 3600
      part(o, 'minute').rotation.z = -m * Math.PI * 2
      part(o, 'hour').rotation.z = -((11 + m) / 12) * Math.PI * 2
    },
  )
}

const NIGHT = {
  ...SKIES.night,
  // The moon stands in the window.
  at: [262, 30] as [number, number],
  zenith: '#0a1238',
  horizon: '#33457f',
  fog: '#2b2440',
  near: 60,
  far: 420,
  sun: '#a8c0ff',
  sunPower: 1.15,
  hemiSky: '#c4b6cc',
  hemiGround: '#94705a',
  hemiPower: 1.9,
  cover: 0.15,
  exposure: 1.3,
  bloom: 0.8,
  dust: 0.12,
  lift: '#05040c',
}

export const FORT_LOOK: ArenaLook = {
  sky: [
    NIGHT,
    { ...NIGHT, hemiSky: '#cf9aa4', hemiGround: '#94584a', fog: '#3a1c2c' },
  ],
  build,
  around,
  fx: air,
  cast(site, phone) {
    const { cat } = site.def
    let hit = 0
    return castOf([
      ...paws(site, phone),
      clock(site, phone),
      mover(phone, 8, jojoLoaf, (o, { battle, race, t, dt }) => {
        o.position.set(cat!.x, 0.8, cat!.z)
        o.scale.setScalar(cat!.r * 0.78)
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
