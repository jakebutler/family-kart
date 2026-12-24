import {
  type ArenaDef,
  type Block,
  PAW_BACK,
  PAW_HIT,
  PAW_WARN,
} from '../../../battle'
import { part } from '../../gp/cast'
import { grab, jojoLoaf, jojoReach, nap } from '../../gp/jojo'
import { type Bag, hash, ink, KIND } from '../../gp/mesh'
import type { Plot } from '../../gp/scenery'
import { ball, hang, lathe, pipe } from '../../gp/shapes'
import { SKIES } from '../../gp/skies'
import type { ArenaLook, Site } from '../site'
import { castOf, flaps, type Mover, mover, warned } from '../stock'
import { joint } from '../../gp/rig'
import { air, alarmOf } from './fort/air'
import {
  boards,
  canopy,
  CLOCK,
  clockCase,
  FIRE,
  fireplace,
  floorLamp,
  heap,
  against,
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
import {
  bulbs,
  crate,
  deck,
  doodle,
  hump,
  kraft,
  post,
  ramp,
  stack,
  standOf,
  wall,
  wallLook,
} from './fort/boxes'
import { card, type P2, rect, ring, tape, upright, type V3 } from './fort/card'
import {
  BITS,
  carton,
  chain,
  dashes,
  gate,
  print,
  scratches,
  TOPS,
} from './fort/clutter'
import {
  type Corner,
  cornerAt,
  CORNERS,
  depthOf,
  MIDDLE_LAMP,
} from './fort/corners'
import { LANDMARKS } from './fort/landmarks'
import { LABEL_COUNT, PAPERS, stick, WORD_COUNT } from './fort/paper'
import { mat, PATTERNS, rug } from './fort/rugs'
import { pennants } from './park/beyond'

/** Is there something solid at this place, `y` metres up? */
function solidAt(def: ArenaDef, x: number, z: number, y = 1, but?: Block) {
  return def.blocks.some((b) => {
    if (b === but || b.slide || b.look === 'cat' || b.y0 > y) return false
    if (Math.max(b.y1, b.y2 ?? 0) < y) return false
    const [dx, dz] = [x - b.x, z - b.z]
    if (b.r) return Math.hypot(dx, dz) < b.r
    const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]
    return Math.abs(dx * c + dz * s) < b.hx && Math.abs(dz * c - dx * s) < b.hz
  })
}

/** The two long faces of a wall: where one stands who reads them. */
const FACES = [
  { s: 1, turn: 0 },
  { s: -1, turn: Math.PI },
]

type Face = { x: number; z: number; yaw: number; w: number; h: number }

/** A face of a block, `out` metres in front of it, looked at from outside. */
function faceOf(blk: Block, side: 0 | 1 | 2 | 3, out = 0): Face {
  const turn = (side * Math.PI) / 2
  const wide = side % 2 ? blk.hz : blk.hx
  const deep = (side % 2 ? blk.hx : blk.hz) + out
  const yaw = blk.yaw + turn
  return {
    x: blk.x - Math.sin(yaw) * deep,
    z: blk.z + Math.cos(yaw) * deep,
    yaw,
    w: 2 * wide,
    h: blk.y1,
  }
}

/** Is there room for a kart in front of a face? */
const free = (def: ArenaDef, f: Face, y = 1) => {
  const [r] = def.rooms
  const x = f.x - Math.sin(f.yaw) * 1.6
  const z = f.z + Math.cos(f.yaw) * 1.6
  return (
    Math.abs(x) < r.hx - 0.4 &&
    Math.abs(z) < r.hz - 0.4 &&
    !solidAt(def, x, z, y)
  )
}

const slope = (blk: Block) => blk.y2 !== undefined

function* build(site: Site): Generator<string, void> {
  const { def } = site
  const still = [...site.still()]
  yield* ground(site)
  let n = 0
  for (const [blk, i, r] of still) {
    const c = cornerAt(blk.x, blk.z)
    const seed = (blk.style ?? i) + 1
    site.both(r, (b, far) => {
      const stand = standOf(b, blk)
      stand()
      const [w, l] = [2 * blk.hx, 2 * blk.hz]
      switch (blk.look) {
        case 'cat':
          return cushion(b, far, blk.r)
        case 'post':
          return post(b, far, blk, i, c)
        case 'stack':
          return stack(b, far, stand, blk, seed, c)
        case 'deck':
          deck(b, far, blk, seed)
          if (!far) tunnel(b, def, blk, i)
          return
        case 'hump':
          return hump(b, far, blk, seed, c)
        case 'carton':
          return carton(b, far, w, blk.y1, l, seed, c)
        case 'lintel':
          return lintel(b, far, blk, seed, c)
        case 'jamb':
          crate(b, far, w, blk.y1 - 0.02, l, { seed, tape: 0 })
          if (!far)
            for (const s of [-1, 1])
              doodle(b, w, blk.y1, (s * l) / 2, c, i * 2.3 + s * 1.7)
          return
        default:
          if (slope(blk)) ramp(b, far, blk, seed, c)
          else wall(b, far, stand, w, blk.y1, l, seed, c)
      }
    })
    if (++n % 2 === 0) yield 'box ' + n
  }
  yield 'boxes'
  yield* dress(site, still)
  yield* rim(site)
  yield* festoons(site)
  // Over the open doorways of the cat's room.
  for (const { holeX: x, holeZ: z } of def.swats) {
    if (Math.hypot(x, z) < 2 * def.cat!.r) continue
    if (def.flaps.some((f) => Math.hypot(f.x - x, f.z - z) < 1)) continue
    const yaw = Math.atan2(x, -z)
    const top = Math.max(
      ...def.blocks.filter((b) => b.look === 'wall').map((b) => b.y1),
    )
    site.both(0, (b, far) => {
      b.place(x, 0, z, yaw)
      gate(b, far, 9.4, top - 0.35, 1.7, x)
      b.home()
    })
    for (const s of [-1, 1]) {
      const [px, pz] = [
        x + Math.sin(yaw) * s * 0.2,
        z - Math.cos(yaw) * s * 0.2,
      ]
      const turn = s > 0 ? yaw + Math.PI : yaw
      stick(site.signs, 'word1', px, top + 1.02, pz, turn, 0.94)
    }
  }
  yield 'gates'
  litter(site)
}

/** Boards, carpets and the marks where walls slide. */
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
  for (const c of CORNERS) {
    site.both(0, (b, far) => {
      b.home()
      const x = [0.36 * room.hx, room.hx - 1.2].map((v) => v * c.sx)
      const z = [0.34 * room.hz, room.hz - 1.2].map((v) => v * c.sz)
      const up = (a: number, d: number) => a - d
      rug(
        b,
        far,
        x.sort(up) as unknown as [number, number],
        z.sort(up) as unknown as [number, number],
        PATTERNS[c.key](c),
      )
    })
    yield 'rug'
  }
  const wide = (def.cat?.r ?? 5) * 2.1
  site.both(0, (b, far) => {
    b.home()
    mat(b, far, wide, ['#7c2433', '#d9b27c', '#7c2433', '#f0e4c8', '#33547c'])
    if (far) return
    // Tape shows both places of a wall that slides, and which way it goes.
    for (const { slide, ...blk } of def.blocks) {
      if (!slide) continue
      const long = blk.yaw === 0 ? [blk.hx, 0] : [0, blk.hx]
      const side = blk.yaw === 0 ? [0, blk.hz + 0.25] : [blk.hz + 0.25, 0]
      const tones = ['#ffd21f', '#1c1a20']
      for (const k of [0, 1]) {
        const [x, z] = [blk.x + slide.dx * k, blk.z + slide.dz * k]
        for (const s of [-1, 1])
          dashes(
            b,
            [x - long[0] + side[0] * s, z - long[1] + side[1] * s],
            [x + long[0] + side[0] * s, z + long[1] + side[1] * s],
            0.36,
            tones,
            0.07,
          )
      }
      const d = Math.hypot(slide.dx, slide.dz)
      const [ux, uz] = [slide.dx / d, slide.dz / d]
      const steps = Math.floor(d / 3)
      for (let i = 1; i < steps; i++) {
        const [x, z] = [blk.x + ux * i * 3, blk.z + uz * i * 3]
        if (solidAt(def, x, z)) continue
        const tip: P2 = [x + ux * 0.6, z + uz * 0.6]
        for (const s of [-1, 1])
          dashes(
            b,
            [x - ux * 0.5 - uz * s * 1.1, z - uz * 0.5 + ux * s * 1.1],
            tip,
            0.34,
            ['#ffd21f'],
            0.07,
            9,
          )
      }
    }
  })
  yield 'floor'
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

/** The strip above a door, with the name of the house on it. */
function lintel(b: Bag, far: boolean, blk: Block, seed: number, c: Corner) {
  const h = blk.y1 - blk.y0
  b.kind = KIND.cardboard
  b.box(kraft(seed), 0, blk.y0 + h / 2, 0, 2 * blk.hx, h, 2 * blk.hz - 0.04)
  if (far) return
  for (const { s, turn } of FACES) {
    // A paint pot was here: a row of paws over the door.
    for (let i = -2; i < 3; i++) {
      const [x, y] = [i * 0.8 * s, blk.y0 + h * (i % 2 ? 0.4 : 0.6)]
      const f = upright(x, y, s * (blk.hz + 0.012), turn)
      print(b, f, i % 2 ? c.hue : c.deep, Math.min(0.2, h * 0.42))
    }
  }
}

/** Crinkly foil on hoops, like the tunnels that cats are given. */
function tunnel(b: Bag, def: ArenaDef, blk: Block, seed: number) {
  // Something at the edge or behind it closes a side.
  const shut = (sx: number, sz: number) =>
    [0.2, 1.5].some((out) =>
      solidAt(def, blk.x + sx * (blk.hx + out), blk.z + sz * (blk.hz + out)),
    )
  const [ew, ns] = [
    shut(1, 0) && shut(-1, 0) && !shut(0, 1) && !shut(0, -1),
    shut(0, 1) && shut(0, -1) && !shut(1, 0) && !shut(-1, 0),
  ]
  if (!ew && !ns) return
  const along = ew ? 'z' : 'x'
  const [half, long] = along === 'z' ? [blk.hx, blk.hz] : [blk.hz, blk.hx]
  b.place(blk.x, 0, blk.z, along === 'z' ? 0 : Math.PI / 2)
  const tone = ['#dccdff', '#ffe2a0', '#bdf3e8', '#ffcbd8'][seed % 4]
  const top = blk.y0 - 0.05
  const r = 1.1
  // Half a hoop: up one side, round the corner and to the middle.
  const hoop = (s: number, k: number): V3[] =>
    [
      [half - 0.02, 0],
      [half - 0.02, top - r],
      ...[1, 2, 3, 4].map((i) => {
        const a = (i / 4) * (Math.PI / 2)
        return [half - 0.02 - r + Math.cos(a) * r, top - r + Math.sin(a) * r]
      }),
      [0, top],
    ].map(([x, y]) => [x * s, y, k] as const)
  const steps = Math.round((2 * long) / 0.42)
  // Sheets that let the light of the bulbs through: a tunnel is never dark.
  b.kind = KIND.fabric
  for (const s of [-1, 1]) {
    let old: number[] = []
    for (let i = 0; i <= steps; i++) {
      const line = hoop(s, -long + (i / steps) * 2 * long)
      const now = line.map(([x, y, z], j) => {
        const q = 0.07 * (hash(i * 13 + j * 5 + seed) - 0.5)
        return b.vert(
          x * (1 - (0.02 + q) / half),
          y * (1 - 0.02) + q * 0.6,
          z,
          ink(tone),
          0.86 + 0.28 * hash(i * 3 + j * 7),
        )
      })
      if (i)
        for (let j = 0; j + 1 < now.length; j++) {
          if (s > 0) b.quad(old[j], now[j], old[j + 1], now[j + 1])
          else b.quad(now[j], old[j], now[j + 1], old[j + 1])
        }
      old = now
    }
  }
  b.kind = KIND.gloss
  for (const k of [-long + 0.12, 0, long - 0.12]) {
    const full = [...hoop(-1, k), ...hoop(1, k).reverse().slice(1)]
    pipe(
      b,
      '#2a2430',
      full.map(([x, y, z]) => [x * 0.985, y, z] as const),
      0.075,
      8,
    )
  }
  for (const s of [-1, 1]) {
    const [x, y] = [s * (half - 0.75), top - 0.42]
    bulbs(
      b,
      false,
      [x, y, -long + 0.2],
      [x, y, long - 0.2],
      ['#ffd98a', '#fff4d8', '#ffb35a'],
      seed + s,
    )
  }
}

/** Lights, papers and chains on everything that stands in a corridor. */
function* dress(
  site: Site,
  still: readonly [Block, number, number][],
): Generator<string, void> {
  const { def, lamps, signs } = site
  let paper = 0
  const pictures = ['racer', 'plan', 'family', 'queen', 'sleigh']
  const keys = [
    ...pictures,
    ...Array.from({ length: LABEL_COUNT }, (_, i) => 'label' + i),
    'care',
    'fragile',
    ...Array.from({ length: WORD_COUNT }, (_, i) => 'word' + i),
  ]
  // Every fifth of them, over and over, so that kinds are well mixed.
  const next = () => keys[(paper++ * 7) % keys.length]
  for (const [n, [blk, i]] of still.entries()) {
    if (n % 3 === 2) yield 'dress ' + n
    if (!['wall', 'diag', 'stack', 'carton'].includes(blk.look)) continue
    if (slope(blk)) continue
    const c = cornerAt(blk.x, blk.z)
    const deep = depthOf(def, blk.x, blk.z)
    const warm = deep > 0.32 ? c.lamp : MIDDLE_LAMP
    const tones = deep > 0.32 ? c.bulbs : ['#ffcf8a', '#ff9a5a', '#fff0d0']
    const seed = (blk.style ?? i) + 1
    for (const side of [0, 1, 2, 3] as const) {
      const f = faceOf(blk, side)
      if (f.w < 2 || !free(def, f)) continue
      const right: P2 = [Math.cos(f.yaw), Math.sin(f.yaw)]
      const out: P2 = [-Math.sin(f.yaw), Math.cos(f.yaw)]
      const at = (u: number, y: number, k: number): V3 => [
        f.x + right[0] * u + out[0] * k,
        y,
        f.z + right[1] * u + out[1] * k,
      ]
      const [lit, hangs] = [hash(seed * 3 + side), hash(seed * 7 + side)]
      const half = f.w / 2
      const tall = blk.look === 'carton' ? 0 : f.h
      if (tall && (side + seed) % 2 === 0) {
        site.both(0, (b, far) => {
          b.home()
          bulbs(
            b,
            far,
            at(-half + 0.1, tall - 0.1, 0.16),
            at(half - 0.1, tall - 0.1, 0.16),
            tones,
            seed + side,
          )
        })
        for (const u of f.w > 5 ? [-half * 0.5, half * 0.5] : [0]) {
          const [x, y, z] = at(u, tall - 0.5, 0.9)
          lamps.add(x, y, z, warm, 8.5, 0.62)
        }
      } else if (tall && hangs > 0.45) {
        const arcs = Math.max(1, Math.round(f.w / 3.4))
        site.bags(0).forEach((b, far) => {
          if (far) return
          b.home()
          for (let k = 0; k < arcs; k++)
            chain(
              b,
              hang(
                at(-half + (k * f.w) / arcs + 0.1, tall - 0.12, 0.2),
                at(-half + ((k + 1) * f.w) / arcs - 0.1, tall - 0.12, 0.2),
                0.5,
                12,
              ),
              [c.hue, '#fff2d8', '#3fae5a', c.pale],
            )
        })
      }
      // Something to read, low enough for a driver.
      const plainWall =
        blk.look !== 'wall' || !['sheets', 'gift'].includes(wallLook(seed))
      if (!plainWall || lit < 0.25) continue
      const key = next()
      const p = PAPERS[key]
      const size = Math.min(1, (f.w - 0.5) / p.wide, (f.h - 0.55) / p.high)
      if (size < 0.4) continue
      const u =
        (hash(seed + side * 5) - 0.5) * Math.max(0, f.w - p.wide * size - 0.4)
      const y = Math.max(
        (p.high * size) / 2 + 0.15,
        Math.min(f.h - 0.5 - (p.high * size) / 2, 1.35),
      )
      const [x, , z] = at(u, 0, 0.02)
      stick(signs, key, x, y, z, f.yaw, size)
    }
  }
}

/** The outer wall: the boxes that everything came in. */
function* rim(site: Site): Generator<string, void> {
  const { def, lamps, signs } = site
  const [room] = def.rooms
  let seed = 200
  for (const side of [0, 1, 2, 3]) {
    const yaw = (side * Math.PI) / 2
    const [half, far] = side % 2 ? [room.hz, room.hx] : [room.hx, room.hz]
    const base = { x: Math.sin(yaw) * far, z: -Math.cos(yaw) * far, yaw }
    let x = -half - 1
    while (x < half + 1) {
      seed++
      let w = 5 + 4.5 * hash(seed)
      if (half + 1 - x - w < 3) w = half + 1 - x
      const l = 5 + 2 * hash(seed * 3)
      const h = 4.6 + 2.6 * hash(seed * 5)
      const mid = x + w / 2
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
      const at = (u: number, out: number): P2 => [
        base.x + c * u - s * out,
        base.z + s * u + c * out,
      ]
      const [px, pz] = at(mid, 1)
      const corner = cornerAt(px, pz)
      const q = hash(seed * 7)
      site.both(0, (b, distant) => {
        standOf(b, base)(mid, -l / 2)
        if (q > 0.86)
          crate(b, distant, w - 0.04, h, l, {
            seed,
            rough: true,
            color: corner.hue,
            tapeColor: corner.pale,
          })
        else
          crate(b, distant, w - 0.04, h, l, {
            seed,
            rough: true,
            open: q > 0.55,
            color: q < 0.1 ? '#e6dcc8' : undefined,
          })
        b.home()
        const wire = 3.2 + 0.5 * hash(seed)
        const [ax, az] = at(x + 0.1, 0.16)
        const [bx, bz] = at(x + w - 0.1, 0.16)
        bulbs(b, distant, [ax, wire, az], [bx, wire, bz], corner.bulbs, seed, {
          size: 1.15,
        })
      })
      lamps.add(px, 3, pz, corner.lamp, 9.5, 0.7)
      const [sx, sz] = at(mid + (hash(seed) - 0.5) * (w - 3.5), 0.02)
      const keys = [
        'care',
        'label' + (seed % LABEL_COUNT),
        'word' + (seed % WORD_COUNT),
        'racer',
        'fragile',
        'plan',
        'label' + ((seed * 3) % LABEL_COUNT),
      ]
      if (Math.abs(sx) < room.hx - 1 || Math.abs(sz) < room.hz - 1)
        stick(signs, keys[seed % keys.length], sx, 1.65, sz, yaw, 1.05)
      x += w
      if (seed % 2) yield 'rim ' + seed
    }
    yield 'rim'
  }
}

/**
 * Lights and small flags high across the aisles, from pencils that stand on
 * the corners of the walls to the big boxes all round.
 */
function* festoons(site: Site): Generator<string, void> {
  const { def, lamps } = site
  const [room] = def.rooms
  const cell = 9
  type Mast = { x: number; z: number; y: number }
  const masts: Mast[] = []
  for (let x = cell - room.hx; x < room.hx - 1; x += cell)
    for (let z = cell - room.hz; z < room.hz - 1; z += cell) {
      if (Math.hypot(x, z) < 16) continue
      const on = def.blocks.find(
        (b) =>
          ['wall', 'stack', 'deck', 'post'].includes(b.look) &&
          solidAt({ ...def, blocks: [b] }, x + 0.05, z + 0.05, b.y1 - 0.2),
      )
      if (on) masts.push({ x, z, y: on.y1 })
    }
  const tip = (m: Mast): V3 => [m.x, m.y + 1.5, m.z]
  for (const [i, m] of masts.entries()) {
    const c = cornerAt(m.x, m.z)
    site.both(0, (b, far) => pencil(b, far, m, i))
    const across: V3[] = []
    // To the wall outside, if this one is next to it.
    if (Math.abs(m.x) > room.hx - cell - 1)
      across.push([Math.sign(m.x) * (room.hx - 0.1), 4.5, m.z])
    if (Math.abs(m.z) > room.hz - cell - 1)
      across.push([m.x, 4.5, Math.sign(m.z) * (room.hz - 0.1)])
    for (const o of masts.slice(i + 1)) {
      const d = Math.hypot(o.x - m.x, o.z - m.z)
      if (d > cell + 0.5) continue
      if (!solidAt(def, (m.x + o.x) / 2, (m.z + o.z) / 2, 2))
        across.push(tip(o))
    }
    across.forEach((to, k) => {
      const q = i * 7 + k
      const mid = [(m.x + to[0]) / 2, (m.z + to[2]) / 2]
      if (hash(q * 1.7) > 0.6) {
        const [near] = site.bags(0)
        near.home()
        pennants(near, tip(m), to, q, { sag: 0.7, gap: 0.7, size: 0.6 })
        return
      }
      site.both(0, (b, far) => {
        b.home()
        bulbs(b, far, tip(m), to, c.bulbs, q, {
          hooks: 20,
          gap: 0.85,
          sag: 0.8,
          size: 1.1,
        })
      })
      lamps.add(mid[0], 3.6, mid[1], c.lamp, 8, 0.5)
    })
    if (i % 3 === 2) yield 'festoon ' + i
  }
}

/** One that stands on its end, two metres long. */
function pencil(
  b: Bag,
  far: boolean,
  { x, y, z }: { x: number; y: number; z: number },
  seed: number,
) {
  const c = ['#f2b21c', '#d8352a', '#2f7ad6', '#2f9e58'][seed % 4]
  b.place(x, y - 0.1, z, seed)
  const n = far ? 5 : 6
  b.kind = KIND.gloss
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [0.13, 0],
      [0.13, 1.36],
    ],
    n,
  )
  b.kind = KIND.wood
  lathe(
    b,
    (i) => (i ? c : '#ecc894'),
    0,
    1.36,
    0,
    [
      [0.13, 0],
      [0.045, 0.24],
      [0, 0.36],
    ],
    n,
  )
  b.home()
}

/** Small things at the foot of the walls, and large ones on top of them. */
function litter(site: Site) {
  const { def } = site
  const tops = def.blocks.filter((b) => b.look === 'wall' && !b.slide)
  let k = 0
  for (const blk of def.blocks) {
    if (
      !['wall', 'stack', 'diag'].includes(blk.look) ||
      blk.slide ||
      slope(blk)
    )
      continue
    for (const side of [0, 1, 2, 3] as const) {
      const f = faceOf(blk, side, 0.55)
      if (f.w < 3 || !free(def, f)) continue
      for (let i = 0; i < 2; i++) {
        k++
        if (hash(k * 1.9) > 0.62) continue
        const u = (hash(k * 2.3) - 0.5) * (f.w - 2.6)
        const [near] = site.bags(0)
        near.place(
          f.x + Math.cos(f.yaw) * u,
          0.05,
          f.z + Math.sin(f.yaw) * u,
          f.yaw + (hash(k * 3.1) - 0.5) * 0.9,
        )
        BITS[Math.floor(hash(k * 4.7) ** 1.3 * BITS.length)](near, k)
        near.home()
      }
    }
  }
  tops.forEach((blk, i) => {
    if (hash(i * 2.9 + 1) > 0.55) return
    const top = TOPS[i % TOPS.length]
    const c = cornerAt(blk.x, blk.z)
    site.both(0, (b, far) => {
      standOf(b, blk)(
        (hash(i) - 0.5) * blk.hx,
        0,
        hash(i * 3) * 6,
        blk.y1 - 0.04,
      )
      top(b, far, i + 1, c)
    })
    if (top !== TOPS[0]) return
    // The torch lights a patch of the floor.
    const [cos, sin] = [Math.cos(blk.yaw), Math.sin(blk.yaw)]
    const u = (hash(i) - 0.5) * blk.hx
    const way = blk.yaw + hash(i * 3) * 6
    const [x, z] = [
      blk.x + cos * u + Math.cos(way) * 5,
      blk.z + sin * u + Math.sin(way) * 5,
    ]
    site.lamps.add(x, 1.5, z, '#fff0c0', 5.5, 1.3)
  })
  // Light in the tunnels, so that everybody sees where the way goes on.
  for (const { look, x, z } of def.blocks)
    if (look === 'deck') site.lamps.add(x, 1.9, z, '#ffdfae', 8.5, 1.25)
  const [near] = site.bags(0)
  def.blocks.forEach((blk, i) => {
    if (blk.look !== 'stack' || hash(i * 5.3) > 0.5) return
    const side = Math.floor(hash(i) * 4) as 0
    const f = faceOf(blk, side)
    if (!free(def, f)) return
    near.place(f.x, 0, f.z, f.yaw)
    scratches(near, (hash(i * 3) - 0.5) * f.w * 0.6, 0.4, i)
    near.home()
  })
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
      const [x, z] = [c.sx * (room.hx + 12), c.sz * (room.hz + 11)]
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

/** Doors for cats. The one that her paw comes through is held up by it. */
function doors(site: Site, phone: boolean): Mover[] {
  const { def } = site
  return flaps(site, phone, door).map((m, i) => {
    const f = def.flaps[i]
    const paw = def.swats.findIndex(
      (s) => Math.hypot(s.holeX - f.x, s.holeZ - f.z) < 1,
    )
    if (paw < 0) return m
    const { x, z, holeX, holeZ } = def.swats[paw]
    // Which way is out for one who looks along the door's yaw?
    const out = Math.sign(
      (x - holeX) * Math.sin(f.yaw) - (z - holeZ) * Math.cos(f.yaw),
    )
    return {
      ...m,
      play(o, frame) {
        m.play(o, frame)
        const { swat, t } = frame.battle.cat
        if (swat !== paw) return
        const gone = PAW_WARN + PAW_HIT + PAW_BACK - t
        const open = smooth(Math.min(t / 16, gone / 18))
        const shiver = 0.06 * Math.sin(frame.t * 15)
        part(o, 'hinge').rotation.x = out * open * (1.25 + shiver)
      },
    }
  })
}

/** A wall that slides, with stripes, arrows and a siren on top. */
function moving(b: Bag, blk: Block, far: boolean) {
  const [w, h, l] = [2 * blk.hx, blk.y1, 2 * blk.hz]
  b.kind = KIND.cardboard
  b.box('#d9b27a', 0, h / 2 + 0.03, 0, w, h - 0.06, l)
  for (const { s, turn } of FACES) {
    const z = s * (l / 2 + 0.012)
    const f = upright(-s * (w / 2), 0, z, turn)
    b.kind = KIND.gloss
    // Red and white tape along the top and the foot.
    const step = 0.8
    for (const [y, tall] of [
      [0.12, 0.5],
      [h - 0.62, 0.5],
    ]) {
      card(b, '#f6f1e6', f, rect(w - 0.04, tall, 0.02, y), {
        thick: 0.02,
        flat: true,
      })
      for (let x = 0.1; x < w - step; x += step)
        card(
          b,
          '#d8281e',
          { ...f, o: [f.o[0], f.o[1], f.o[2] + s * 0.006] },
          [
            [x, y],
            [x + step / 2, y],
            [x + step / 2 + 0.3, y + tall],
            [x + 0.3, y + tall],
          ],
          { thick: 0.02, flat: true },
        )
    }
    if (far) continue
    // It says itself that it moves: arrows to both sides and a face.
    for (const k of [-1, 1]) {
      const x = w / 2 + k * w * 0.24
      const y = h * 0.5
      card(
        b,
        '#1c1a20',
        f,
        [
          [x + k * 1.35, y],
          [x + k * 0.35, y + 0.62],
          [x + k * 0.35, y + 0.24],
          [x - k * 1.1, y + 0.24],
          [x - k * 1.1, y - 0.24],
          [x + k * 0.35, y - 0.24],
          [x + k * 0.35, y - 0.62],
        ],
        { thick: 0.02, flat: true },
      )
    }
    const [x, y] = [w / 2, h * 0.5]
    const spot = (dx: number, dy: number, r: number, c: string, ry = r) =>
      card(
        b,
        c,
        { ...f, o: [f.o[0], f.o[1], f.o[2] + s * 0.004] },
        ring(x + dx, y + dy, r, ry, 18),
        { thick: 0.02, flat: true },
      )
    spot(0, 0, 0.72, '#ffd21f')
    b.kind = KIND.plain
    for (const k of [-1, 1]) spot(k * 0.25, 0.16, 0.09, '#1c1a20', 0.15)
    spot(0, -0.26, 0.2, '#1c1a20', 0.24)
  }
  if (far) return
  // Bottle tops are its wheels.
  b.kind = KIND.rubber
  for (const x of [-w / 2 + 0.8, 0, w / 2 - 0.8])
    for (const s of [-1, 1])
      b.tube(
        '#2a2a30',
        x,
        0.18,
        s * (l / 2 - 0.05),
        0.2,
        x,
        0.18,
        s * (l / 2 + 0.14),
        0.2,
        16,
      )
}

/** Walls that slide. Their siren turns from the first warning to the stop. */
function sliders(site: Site, phone: boolean): Mover[] {
  const { space, def } = site
  return space.sliders.map((i) => {
    const blk = def.blocks[i]
    return mover(
      phone,
      Math.hypot(blk.hx, blk.hz) + 1,
      (far) => {
        const root = joint(null, 0, 0, 0, (b) => moving(b, blk, far))
        const top = joint(root, 0, blk.y1, 0, (b) => {
          b.kind = KIND.rubber
          lathe(
            b,
            '#2a2a30',
            0,
            0,
            0,
            [
              [0.52, 0],
              [0.5, 0.16],
              [0, 0.16],
            ],
            18,
          )
        })
        const dome: P2[] = [
          [0.4, 0.14],
          [0.4, 0.42],
          [0.33, 0.66],
          [0.18, 0.8],
          [0, 0.84],
        ]
        const off = joint(top, 0, 0, 0, (b) => {
          b.kind = KIND.gloss
          lathe(b, '#7c1a14', 0, 0, 0, dome, 18)
        })
        off.name = 'off'
        const on = joint(top, 0, 0, 0, (b) => {
          b.kind = KIND.plain
          b.glow = 1
          lathe(
            b,
            (_, side) => (side % 9 < 4 ? '#ffd9a0' : '#ff3524'),
            0,
            0,
            0,
            dome,
            18,
          )
        })
        on.name = 'on'
        return root
      },
      (o, { battle, t }) => {
        const now = space.blocks[i]
        const warn = warned(battle.clock, battle.slide)
        const goes = battle.slide >= 0
        const shiver = Math.max(warn, goes ? 0.5 : 0)
        o.position.set(
          now.x,
          Math.abs(Math.sin(t * 23 + i)) * 0.09 * shiver,
          now.z,
        )
        o.rotation.set(
          0,
          -now.yaw + Math.sin(t * 31 + i * 2) * 0.014 * shiver,
          0,
        )
        const alarm = warn > 0 || goes
        Object.assign(alarmOf(site), { warn, goes })
        const flash = alarm && Math.sin(t * 17) > -0.35
        part(o, 'on').visible = flash
        part(o, 'off').visible = !flash
        part(o, 'on').rotation.y = t * 9
      },
    )
  })
}

/** The face of a cat is on every door that is made for one. */
function door(b: Bag, w: number, h: number, far: boolean) {
  const [x, y] = [w - 0.14, h - 0.12]
  b.kind = KIND.cardboard
  const c = '#e2bd86'
  card(b, c, upright(-x / 2, -h + 0.08, 0.06), rect(x, y), {
    thick: 0.12,
    ribs: 'v',
  })
  if (far) return
  for (const { s, turn } of FACES) {
    const f = upright(0, -h * 0.52, s * 0.075, turn)
    b.kind = KIND.plain
    const put = (line: P2[], tone: string) =>
      card(b, tone, f, line, { thick: 0.02, folded: true })
    put(ring(0, 0, 0.72, 0.6, 28), '#4a3424')
    for (const k of [-1, 1]) {
      put(
        [
          [k * 0.68, 0.24],
          [k * 0.62, 0.92],
          [k * 0.2, 0.55],
        ],
        '#4a3424',
      )
      put(ring(k * 0.28, 0.1, 0.16, 0.18, 18), '#ffd23a')
      put(ring(k * 0.28, 0.1, 0.045, 0.15, 12), '#14100c')
      for (const q of [-1, 0, 1])
        put(
          [
            [k * 0.3, -0.2 + q * 0.08],
            [k * 1.15, -0.2 + q * 0.2],
            [k * 1.15, -0.17 + q * 0.2],
            [k * 0.3, -0.16 + q * 0.08],
          ],
          '#fff6e4',
        )
    }
    put(ring(0, -0.24, 0.27, 0.2, 18), '#fff6e4')
    put(
      [
        [-0.09, -0.12],
        [0.09, -0.12],
        [0, -0.24],
      ],
      '#e88a90',
    )
    tape(
      b,
      [-x / 2 + 0.1, -0.16, s * 0.07],
      [x / 2 - 0.1, -0.16, s * 0.07],
      [0, 0, s],
      0.34,
      '#8b9098',
      3,
    )
  }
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
      ...sliders(site, phone),
      ...doors(site, phone),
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
