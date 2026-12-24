import * as T from 'three'
import type { Block } from '../../../battle'
import { part } from '../../gp/cast'
import { JOJO_ROPES, jojoBalloon } from '../../gp/jojo'
import { type Bag, hash, KIND } from '../../gp/mesh'
import { MOTE } from '../../gp/particles'
import { joint } from '../../gp/rig'
import type { Plot } from '../../gp/scenery'
import { ball, lathe, pipe } from '../../gp/shapes'
import { SKIES } from '../../gp/skies'
import type { ArenaLook, Site } from '../site'
import {
  castOf,
  drums,
  groundAt,
  type Mover,
  mover,
  spinners,
  whole,
} from '../stock'
import { standOf } from './fort/boxes'
import type { P2, V3 } from './fort/card'
import {
  airship,
  cabin,
  CABINS,
  fair,
  families,
  flags,
  kite,
  land,
  legs,
  sideX,
  sideZ,
  terrace,
  terraces,
  wall,
  WHEEL,
  wheel,
  woods,
} from './park/beyond'
import { mown, path, plaza, round } from './park/ground'
import {
  bandfloor,
  bandroof,
  bed,
  bench,
  bridge,
  CREAM,
  fountain,
  GOLD,
  hedge,
  picnic,
  pillar,
  PINK,
  ramp,
  RED,
  SKY,
  stall,
  TEAL,
  tree,
} from './park/pieces'

/** The path all round: metres from the wall to its middle, and its width. */
const LOOP = 3.3
const WIDE = 4.7
const PAVING = '#d6b487'
const VIOLET = '#8a55d0'

/** The block in the middle, round which everything is laid out. */
const heart = ({ def }: Site) =>
  def.blocks.find((b) => ['bandstand', 'carousel'].includes(b.look)) ?? {
    r: 6,
    x: 0,
    z: 0,
  }

function* build(site: Site): Generator<string, void> {
  const { def } = site
  const [room] = def.rooms
  site.floor(0, 1.5, mown, KIND.lawn, 1.2)
  yield 'lawn'
  const { r, x, z } = heart(site)
  const wells = wellsOf(site)
  site.both(0, (b, far) => {
    b.home()
    path(b, far, room, round(room, LOOP), WIDE, PAVING)
    // Ways from the square to all four sides, or to what stands in between.
    const reach = LOOP + WIDE / 2 + 0.1
    const [ex, ez] = [room.hx - reach, room.hz - reach]
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (wells.some((w) => w.x * dx + w.z * dz > r)) continue
      const from: P2 = [x + dx * (r + 5.1), z + dz * (r + 5.1)]
      path(b, far, room, [from, [dx * ex, dz * ez]], 5, PAVING)
    }
    plaza(b, far, room, x, z, Math.max(0, r - 0.4), r + 5.2)
    for (const w of wells)
      plaza(b, far, room, w.x, w.z, w.r - 0.3, w.r + 2.1, 0.08)
  })
  yield 'paths'
  let n = 0
  for (const [blk, i, where] of [...site.still()]) {
    const y = blk.y0 > 0 ? 0 : groundAt(room, blk.x, blk.z)
    site.both(where, (b, far) => {
      standOf(b, blk)(0, 0, 0, blk.y2 === undefined ? y : 0)
      draw(b, far, blk, (blk.style ?? i) + 1)
      b.kind = KIND.plain
    })
    if (++n % 2 === 0) yield 'piece ' + n
  }
  site.both(0, (b, far) => wall(b, far, room))
  yield 'wall'
  for (const turn of [0, 1, 2]) {
    site.both(0, (b, far) => flags(b, far, room, turn))
    yield 'flags'
  }
}

function draw(b: Bag, far: boolean, blk: Block, seed: number) {
  const { hx, hz, y1 } = blk
  switch (blk.look) {
    case 'bandstand':
      return bandfloor(b, far, blk)
    case 'pillar':
      return pillar(b, far, blk)
    case 'bandroof':
      return bandroof(b, far, blk)
    case 'fountain':
      return fountain(b, far, blk)
    case 'bed':
      return bed(b, far, blk, seed)
    case 'tree':
      return tree(b, blk, seed)
    case 'picnic':
      return picnic(b, far, blk)
    case 'stall':
      return stall(b, far, blk, seed)
    case 'hedge':
      return hedge(b, far, blk, seed)
    case 'bench':
      return bench(b, far, 2 * hx, 2 * hz, y1)
    case 'bridge':
      if (blk.y2 === undefined) return bridge(b, far, blk)
      return ramp(b, far, blk, seed)
    case 'pole':
      return pole(b, blk)
  }
  if (blk.y2 !== undefined) return ramp(b, far, blk, seed)
  b.kind = KIND.wood
  b.box('#b5793f', 0, y1 / 2, 0, 2 * hx, y1, 2 * hz)
}

/** The middle of a carousel, as long as there is one. */
function pole(b: Bag, { r }: Block) {
  b.kind = KIND.gloss
  const line: P2[] = [
    [r, 0],
    [r, 1.2],
    [r * 0.86, 1.4],
    [r * 0.86, 4.6],
    [r, 4.8],
    [r, 6],
    [0, 6.2],
  ]
  lathe(b, (i) => (i % 2 ? CREAM : RED), 0, 0, 0, line, 16)
}

function* around(site: Site, plot: Plot): Generator<string, void> {
  const [room] = site.def.rooms
  const both = (draw: (b: Bag, far: boolean) => void) =>
    [plot.near[0], plot.far[0]].forEach((b, i) => {
      draw(b, i === 1)
      b.home()
    })
  both((b, far) => land(b, far, room))
  yield 'land'
  for (const [i, s] of terraces(room).entries()) {
    both((b, far) => terrace(b, far, s, i + 1))
    yield 'terrace'
  }
  both((b, far) => fair(b, far, room))
  yield 'fair'
  both((b, far) => far || families(b, room))
  yield 'families'
  both((b) => woods(b, room))
  yield 'woods'
  both((b) => {
    const [x, z] = [sideX(WHEEL.x, room), sideZ(WHEEL.z, room)]
    b.place(x, 0.4, z, Math.atan2(x, -z))
    legs(b, WHEEL.y, WHEEL.r)
  })
}

/** The big wheel, with cabins that stay upright. */
function bigWheel(site: Site, phone: boolean): Mover {
  const [room] = site.def.rooms
  const { y, r } = WHEEL
  const [x, z] = [sideX(WHEEL.x, room), sideZ(WHEEL.z, room)]
  return mover(
    phone,
    r + 4,
    (far) => {
      const root = new T.Group()
      const spin = joint(root, 0, y, 0, (b) => wheel(b, far, r))
      spin.name = 'spin'
      for (let i = 0; i < CABINS; i++) {
        const a = (i / CABINS) * Math.PI * 2
        const c = [RED, GOLD, SKY, PINK, TEAL][i % 5]
        joint(spin, Math.cos(a) * r, Math.sin(a) * r, 0, (b) =>
          cabin(b, c),
        ).name = 'cabin'
      }
      return root
    },
    (o, { t }) => {
      o.position.set(x, 0.4, z)
      o.rotation.y = -Math.atan2(x, -z)
      const a = t * 0.09
      for (const spin of o.children) {
        if (spin.name !== 'spin') continue
        spin.rotation.z = a
        for (const c of spin.children)
          if (c.name === 'cabin')
            c.rotation.z = -a + 0.05 * Math.sin(t * 1.1 + c.position.x)
      }
    },
  )
}

type Ship = [x: number, y: number, z: number, size: number, tones: string[]]
const SHIPS: Ship[] = [
  [-0.75, 26, -62, 1.25, [RED, CREAM, GOLD, CREAM]],
  [0.1, 44, -96, 1.5, [SKY, CREAM, TEAL, CREAM]],
  [74, 34, 0.3, 1.4, [GOLD, '#ff8a2a', RED, PINK]],
  [-84, 40, -0.5, 1.5, [VIOLET, PINK, CREAM, GOLD]],
  [-0.4, 32, 78, 1.3, [TEAL, GOLD, CREAM, RED]],
  [0.8, 48, 92, 1.5, [PINK, CREAM, SKY, CREAM]],
]

/** Balloons that drift over the trees. */
function ships(site: Site, phone: boolean): Mover[] {
  const [room] = site.def.rooms
  return SHIPS.map(([x, y, z, size, tones], i) =>
    mover(
      phone,
      16 * size,
      whole((b, far) => airship(b, far, tones, i)),
      (o, { t }) => {
        o.position.set(
          sideX(x, room) + 5 * Math.sin(t * 0.05 + i),
          y + 1.6 * Math.sin(t * 0.21 + i * 2),
          sideZ(z, room) + 4 * Math.cos(t * 0.04 + i),
        )
        o.rotation.set(
          0.02 * Math.sin(t * 0.4 + i),
          t * 0.03 + i,
          0.02 * Math.cos(t * 0.33 + i),
        )
        o.scale.setScalar(size)
      },
    ),
  )
}

type Kite = [x: number, y: number, z: number, tones: string[]]
const KITES: Kite[] = [
  [-18, 17, -0.6, [RED, GOLD, GOLD, RED]],
  [16, 20, -0.7, [SKY, CREAM, CREAM, SKY]],
  [0.5, 19, 20, [PINK, VIOLET, VIOLET, PINK]],
  [-0.5, 23, -22, [TEAL, GOLD, GOLD, TEAL]],
  [-20, 21, 0.7, [GOLD, RED, SKY, TEAL]],
]

/** Kites, each with a tail of bows. */
function kites(site: Site, phone: boolean): Mover[] {
  const [room] = site.def.rooms
  return KITES.map(([x, y, z, tones], i) =>
    mover(
      phone,
      7,
      () => {
        const root = joint(null, 0, 0, 0, (b) => kite(b, tones))
        let at: T.Object3D = root
        for (let k = 0; k < 9; k++) {
          at = joint(at, 0, k ? -0.62 : -1.35, 0, (b) => {
            b.kind = KIND.fabric
            b.tube('#fbf3e0', 0, 0, 0, 0.016, 0, -0.62, 0, 0.016, 4)
            for (const s of [-1, 1])
              b.tube(tones[k % 4], 0, -0.3, 0, 0.03, s * 0.28, -0.3, 0, 0.14, 7)
          })
          at.name = 'tail'
        }
        return root
      },
      (o, { t }) => {
        const p = i * 1.7
        o.position.set(
          sideX(x, room) + 2.4 * Math.sin(t * 0.5 + p),
          y + 1.5 * Math.sin(t * 0.83 + p),
          sideZ(z, room) + 1.4 * Math.cos(t * 0.6 + p),
        )
        o.rotation.set(-0.45, 0.7 + p, 0.3 * Math.sin(t * 1.1 + p))
        o.scale.setScalar(1.7)
        let k = 0
        o.traverse((c) => {
          if (c.name !== 'tail') return
          k++
          c.rotation.z = 0.22 * Math.sin(t * 3.4 - k * 0.7 + p)
          c.rotation.x = 0.1 + 0.1 * Math.sin(t * 2.3 - k * 0.6)
        })
      },
    ),
  )
}

const PUFF = 3.6
/** A parade balloon of a cat that everybody knows, tied to the bandstand. */
function parade(site: Site, phone: boolean): Mover {
  const { blocks } = site.def
  const mid = heart(site)
  const roof = blocks.find((b) => b.look === 'bandroof')
  const top = roof ? roof.y0 + 3.8 : 6.5
  const up = 2.2
  return mover(
    phone,
    9,
    (far) => {
      const root = new T.Group()
      root.add(jojoBalloon(far))
      joint(root, 0, 0, 0, (b) => {
        b.kind = KIND.fabric
        for (const p of JOJO_ROPES)
          pipe(b, '#fff3dc', [p, [0, -up / PUFF, 0]], 0.016, 5)
      })
      return root
    },
    (o, { t }) => {
      o.position.set(mid.x, top + up + 0.16 * Math.sin(t * 0.7), mid.z)
      o.rotation.set(
        0.05 * Math.sin(t * 0.6),
        t * 0.12,
        0.04 * Math.sin(t * 0.9),
      )
      o.scale.setScalar(PUFF)
    },
  )
}

/** Thin jets from the rim of the fountain, and a mound of foam that boils. */
function jets(site: Site, phone: boolean): Mover[] {
  return wellsOf(site).flatMap((blk) => {
    const { r, y1 } = blk
    return mover(
      phone,
      r + 3,
      (far) => {
        const root = new T.Group()
        const n = far ? 8 : 20
        joint(root, 0, y1 - 0.12, 0, (b) => {
          b.kind = KIND.foam
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2
            const tall = i % 2 ? 1.5 : 2.1
            const arc = Array.from({ length: far ? 6 : 13 }, (_, k): V3 => {
              const u = k / (far ? 5 : 12)
              const d = r * (0.84 - (i % 2 ? 0.44 : 0.56) * u)
              return [Math.cos(a) * d, tall * 4 * u * (1 - u), Math.sin(a) * d]
            })
            // Water in a thread, which breaks up into drops on its way down.
            const whole = far ? 6 : 9
            pipe(
              b,
              '#dff5fb',
              arc.slice(0, whole),
              (u) => 0.016 + 0.018 * u,
              far ? 4 : 6,
            )
            if (far) continue
            for (let k = 8.3; k < 12; k += 0.42) {
              const j = Math.min(11, Math.floor(k))
              const [p, q] = [arc[j], arc[j + 1]]
              const at = p.map((v, m) => v + (q[m] - v) * (k - j))
              const wide = 0.026 + 0.022 * hash(k * 7 + i)
              ball(b, '#eefaff', at[0], at[1], at[2], wide, wide * 1.7)
            }
            const [x, , z] = arc[12]
            for (let k = 0; k < 5; k++) {
              const t = k * 1.3 + i
              const wide = 0.05 + 0.05 * hash(k + i * 5)
              ball(
                b,
                '#f6fdff',
                x + Math.cos(t) * 0.1,
                0.02,
                z + Math.sin(t) * 0.1,
                wide,
                wide * 0.7,
              )
            }
          }
        })
        joint(root, 0, y1 - 0.1, 0, (b) => {
          b.kind = KIND.foam
          // Water that wells up, falls over on all sides and froths.
          const line: P2[] = [
            [1.35, -0.06],
            [1.12, 0.05],
            [0.8, 0.12],
            [0.48, 0.3],
            [0.3, 0.62],
            [0.17, 0.78],
            [0, 0.82],
          ]
          const tint = ['#8fd3e2', '#b5e4ee', '#d3f1f7', '#e6f8fc']
          lathe(b, (i) => tint[Math.min(3, i)], 0, 0, 0, line, far ? 10 : 28)
          for (let i = 0; i < (far ? 0 : 74); i++) {
            const a = i * 2.39996
            const d = 0.16 + 1.12 * Math.sqrt((i + 0.5) / 74)
            const wide = 0.05 + 0.1 * hash(i * 3) * (0.5 + 0.5 * d)
            const y = d > 0.8 ? 0.04 : d > 0.45 ? 0.16 : 0.34 + 0.3 * hash(i)
            ball(b, '#f6fdff', Math.cos(a) * d, y, Math.sin(a) * d, wide)
          }
        }).name = 'boil'
        return root
      },
      (o, { t }) => {
        o.position.set(blk.x, 0, blk.z)
        const k = 0.09 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 13)
        for (const c of o.children) c.scale.set(1, 0.92 + k, 1)
        const boil = part(o, 'boil')
        const swell = 1 + 0.12 * Math.sin(t * 5.3) + 0.07 * Math.sin(t * 9.1)
        boil.scale.set(2 - swell, swell, 2 - swell)
        boil.rotation.y = t * 0.9
      },
    )
  })
}
const wellsOf = ({ def }: Site) =>
  def.blocks.filter((b) => b.look === 'fountain')

/** A round floor that turns, for a layout with a carousel. */
const carousel = (blk: Block) => (far: boolean) =>
  joint(null, 0, 0, 0, (b) => bandfloor(b, far, blk))

/** A drum with a skin that everything bounces off. */
function drum(b: Bag, blk: Block, far: boolean) {
  const { r, y1 } = blk
  b.kind = KIND.gloss
  const line: P2[] = [
    [r * 0.98, 0],
    [r, 0.1],
    [r, 0.34],
    [r * 0.95, 0.4],
    [r * 0.95, y1 - 0.42],
    [r, y1 - 0.36],
    [r, y1 - 0.1],
    [r * 0.93, y1],
    [0, y1 + 0.05],
  ]
  const tones = [GOLD, GOLD, GOLD, RED, GOLD, GOLD, GOLD, CREAM]
  lathe(b, (i) => tones[i] ?? CREAM, 0, 0, 0, line, far ? 14 : 36)
  if (far) return
  // Ropes from hoop to hoop.
  const rope = Array.from({ length: 29 }, (_, i): V3 => {
    const a = (i / 28) * Math.PI * 2
    const q = r * 0.99
    return [Math.cos(a) * q, i % 2 ? y1 - 0.4 : 0.4, Math.sin(a) * q]
  })
  b.kind = KIND.fabric
  pipe(b, CREAM, rope, 0.06, 6)
  b.kind = KIND.gloss
  ball(b, RED, 0, y1 + 0.04, 0, 0.5, 0.1)
}

const DROP = {
  kind: MOTE.drop,
  color: '#dff4fb',
  size: 0.13,
  life: 1.25,
  fall: 11,
  alpha: 0.9,
}
const SPRAY = {
  kind: MOTE.puff,
  color: '#eefbff',
  size: 0.4,
  life: 0.7,
  grow: 1.2,
  fall: 1.5,
  drag: 1,
  alpha: 0.35,
}

export const PARK_LOOK: ArenaLook = {
  sky: [
    {
      ...SKIES.noon,
      at: [214, 44],
      near: 120,
      far: 430,
      cover: 0.36,
      fog: '#c4e2ea',
    },
    { ...SKIES.sunset, near: 90, far: 400 },
  ],
  grass: 0.5,
  build,
  around,
  cast(site, phone) {
    return castOf([
      ...spinners(site, phone, carousel),
      ...jets(site, phone),
      ...drums(site, phone, drum),
      bigWheel(site, phone),
      ...ships(site, phone),
      ...kites(site, phone),
      parade(site, phone),
    ])
  },
  fx: ({ site, motes, chance }) => {
    const any = (w: number) => (Math.random() - 0.5) * w
    return {
      ambient(_, { dt }) {
        // The middle throws up water, and with it everybody who drives in.
        for (const { x, z, y1 } of wellsOf(site)) {
          for (let i = 0; i < 4; i++)
            if (chance(34, dt)) {
              const up = 5 + 3.4 * Math.random()
              const [px, pz] = [x + any(0.8), z + any(0.8)]
              motes.add(DROP, px, y1 + 0.7, pz, any(2.6), up, any(2.6))
            }
          if (chance(9, dt))
            motes.add(
              SPRAY,
              x + any(2),
              y1 + 0.5,
              z + any(2),
              any(1),
              2,
              any(1),
            )
        }
      },
    }
  },
}
