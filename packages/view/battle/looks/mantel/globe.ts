import type { Portal, Room } from '../../../../battle'
import { type Bag, hash, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import {
  as,
  ball,
  bauble,
  blend,
  bow,
  garland,
  GOLD,
  jit,
  lathe,
  lit,
  mix,
  pipe,
  ring,
  skin,
  smooth,
  sprig,
  tone,
  type V3,
} from './kit'
import { spotFor } from './rim'
import { BASE } from './shelf'
import { close, coarse, instead, twice } from './stuff'

const PI = Math.PI

/** What each globe stands on, and the colours that belong to it. */
export type Stand = {
  name: string
  wood: string
  dark: string
  band: string
  bead: string
  /** Two colours of the lights in its town, and the tint of its glass. */
  light: string
  accent: string
  glass: string
}
export const STANDS: Record<string, Stand> = {
  snoqualmie: {
    name: 'SNOQUALMIE',
    wood: '#7a4627',
    dark: '#4a2715',
    band: '#2a6fb0',
    bead: '#dcebff',
    light: '#ffd27a',
    accent: '#8fd4ff',
    glass: '#a9d8ff',
  },
  lindsay: {
    name: 'LINDSAY',
    wood: '#b9793a',
    dark: '#7d4a1f',
    band: '#e07a1c',
    bead: '#ffe39a',
    light: '#ffc65c',
    accent: '#ff9a3c',
    glass: '#ffdca8',
  },
  longbeach: {
    name: 'LONG BEACH',
    wood: '#2aa3a8',
    dark: '#157178',
    band: '#fff4e2',
    bead: '#ff8fb8',
    light: '#ff9ad0',
    accent: '#5fe6e0',
    glass: '#b8f2ee',
  },
  sanfrancisco: {
    name: 'SAN FRANCISCO',
    wood: '#a3242b',
    dark: '#6b1219',
    band: '#2b1a3c',
    bead: '#e2a93c',
    light: '#ff7a4a',
    accent: '#b48cff',
    glass: '#d9c6ff',
  },
}
/** Two towns share a globe: the bearing of the middle of each one's half. */
export const WAY: Record<string, number> = {
  snoqualmie: -PI / 2,
  lindsay: PI / 2,
  longbeach: 0,
  sanfrancisco: PI,
}
export const townsOf = (room: Room) =>
  Object.keys(STANDS).filter((k) => room.id.includes(k))
/** The globe with this town in it, or -1. */
export const homeOf = (site: Site, town: string) =>
  site.def.rooms.findIndex((r) => r.id.includes(town))
/** Metres that a place lies on this town's side of its globe. */
export const sideOf = (room: Room, town: string, x: number, z: number) =>
  (x - room.x) * Math.sin(WAY[town]) - (z - room.z) * Math.cos(WAY[town])
export const standOf = (room: Room) => STANDS[townsOf(room)[0]]
/** `n` places along the rim of a town, as far apart as they get. */
export const along = (site: Site, i: number, town: string, n: number) =>
  Array.from({ length: n }, (_, k) =>
    spotFor(site, i, WAY[town] + ((k + 0.5) / n - 0.5) * PI, 1.4),
  )

/** What the globe stands on: wood from a lathe, enamel, gold. */
function drawTurned(b: Bag, far: boolean, room: Room) {
  const o = standOf(room)
  /** The enamel changes its colour where one town meets the other. */
  const towns = townsOf(room)
  const by = (u: number) => {
    const a = -u * PI * 2
    const [x, z] = [room.x + Math.cos(a), room.z + Math.sin(a)]
    return STANDS[towns.find((t) => sideOf(room, t, x, z) > 0) ?? towns[0]]
  }
  const r = room.r
  b.place(room.x, room.y, room.z)
  b.away = 9
  const n = far ? 40 : b.fine ? 112 : 56
  const turned = (
    line: readonly (readonly [number, number])[],
    hue: string | ((u: number, v: number) => string),
    wave?: (a: number, v: number) => number,
  ) =>
    as(b, KIND.gloss, () =>
      skin(
        b,
        n,
        (line.length - 1) * (far ? 1 : b.fine ? 3 : 2),
        (u, v) => {
          const f = Math.min(line.length - 1.001, v * (line.length - 1))
          const k = Math.floor(f)
          const [p, q] = [line[k], line[k + 1]]
          const s = far ? f - k : smooth(0, 1, f - k)
          const d = r + mix(p[0], q[0], f - k) + (wave?.(u * PI * 2, v) ?? 0)
          const a = -u * PI * 2
          return [Math.cos(a) * d, mix(p[1], q[1], s), Math.sin(a) * d]
        },
        hue,
      ),
    )
  // Foot, waist with carved leaves, enamel band, and the collar.
  turned(
    [
      [7.4, -BASE],
      [7.7, 1 - BASE],
      [6.8, 2 - BASE],
    ],
    o.dark,
  )
  turned(
    [
      [6.8, 2 - BASE],
      [5.2, 3.6 - BASE],
      [4.2, 6 - BASE],
      [4.4, 7 - BASE],
    ],
    (u, v) =>
      blend(
        o.dark,
        o.wood,
        0.35 + 0.65 * Math.abs(Math.sin(u * PI * 28)) * (0.5 + 0.5 * v),
      ),
    far
      ? undefined
      : (a, v) => 0.62 * Math.abs(Math.sin(a * 14)) * Math.sin(v * PI),
  )
  turned(
    [
      [4.7, 7.4 - BASE],
      [4.9, 8 - BASE],
      [4.9, 10 - BASE],
      [4.7, 10.6 - BASE],
    ],
    (u, v) => {
      // Stars, painted by somebody with a steady hand.
      const p = ((u * 28) % 1) - 0.5
      const q = v - 0.5
      const { bead, band } = by(u)
      if (Math.abs(p) + Math.abs(q) * 1.3 < 0.26) return bead
      return Math.abs(q) > 0.42 ? GOLD : band
    },
  )
  as(b, KIND.gloss, () => {
    const round = far ? 40 : b.fine ? 96 : 56
    ring(b, GOLD, 0, 7.2 - BASE, 0, r + 4.8, 0.42, false, round)
    ring(b, GOLD, 0, 10.9 - BASE, 0, r + 4.8, 0.42, false, round)
    ring(b, GOLD, 0, -0.35, 0, r + 1.35, 0.42, false, round)
    ring(b, '#f4d184', 0, -1.35, 0, r + 1.9, 0.26, false, round)
  })
  turned(
    [
      [4.8, 10.9 - BASE],
      [4.6, 11.7 - BASE],
      [2.6, 12.1 - BASE],
      [1.6, -0.5],
      [1.2, 0.1],
      [0.4, 0.1],
    ],
    o.wood,
  )
  if (!far)
    as(b, KIND.gloss, () => {
      const beads = Math.round((r + 5) * 2.4)
      for (let k = 0; k < beads; k++) {
        const a = (k / beads) * PI * 2
        const d = r + 3.4
        ball(b, GOLD, Math.sin(a) * d, -0.95, Math.cos(a) * d, 0.46, 0.4, 7, 5)
      }
    })
  // Brass plates, one to each side of the shelf.
  for (const { turn } of plates(room)) {
    b.place(room.x, room.y, room.z, turn)
    const z = r + 5.4
    const bend = (x: number) => z - (x * x) / (2 * z)
    as(b, KIND.gloss, () => {
      skin(
        b,
        far ? 6 : 24,
        2,
        (u, v) => {
          const x = (u - 0.5) * 24
          return [x, 6.6 - BASE + v * 4.6, bend(x) + 0.42]
        },
        (u) => (Math.abs(u - 0.5) > 0.485 ? '#a8781f' : '#e9b84e'),
      )
      for (const e of [-1, 1])
        for (const h of [0.6, 4])
          ball(
            b,
            '#8a5f1a',
            e * 11.2,
            6.6 - BASE + h,
            bend(11.2) + 0.5,
            0.36,
            0.36,
            8,
            5,
          )
    })
  }
}

/** On either side of the shelf a plate for each town, nearer to its half. */
const plates = (room: Room) =>
  [0, PI].flatMap((side) =>
    townsOf(room)
      .map((town) => ({ town, x: Math.sin(WAY[town] + side) }))
      .sort((p, q) => p.x - q.x)
      .map(({ town }, k) => ({ town, turn: side + (k ? -0.36 : 0.36) })),
  )

/** The turned and carved foot of a globe, from the shelf up to the collar. */
export function drawStand(site: Site, i: number) {
  const room = site.def.rooms[i]
  const r = room.r
  site.both(i, (b, far) => {
    twice(b, far, () => drawTurned(b, far, room))
    b.away = 0
  })
  for (const { town, turn } of plates(room))
    for (let k = 0; k < 5; k++) {
      // In five pieces, so that the letters follow the bend.
      const a = Math.asin(((k - 2) * 4.2) / (r + 5.4)) - turn
      const d = r + 6.08
      const o = STANDS[town]
      site.signs.picture(
        `plate-${o.name}`,
        1,
        (ctx, w, h) => {
          ctx.fillStyle = '#e9b84e'
          ctx.fillRect(0, 0, w, h)
          const font = (n: number) =>
            `700 ${n}px Georgia, "Times New Roman", serif`
          ctx.font = font(72)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          const wide = ctx.measureText(o.name).width
          if (wide > w - 40) ctx.font = font((72 * (w - 40)) / wide)
          ctx.fillStyle = '#fff0bc'
          ctx.fillText(o.name, w / 2, h / 2 + 3)
          ctx.fillStyle = '#5a3208'
          ctx.fillText(o.name, w / 2, h / 2)
        },
        room.x + Math.sin(a) * d,
        room.y - BASE + 8.9,
        room.z + Math.cos(a) * d,
        -a,
        4.25,
        3.7,
        { part: [k / 5, (k + 1) / 5] },
      )
    }
}

/** Snow that lies against the glass, all the way round but for the portals. */
export function drawBank(site: Site, i: number, hue = '#f2f6ff') {
  const room = site.def.rooms[i]
  const doors = site.def.portals.filter((p) => p.room === i)
  const ground = (x: number, z: number) => {
    let open = 1
    for (const p of doors) {
      const d = Math.hypot(room.x + x * room.r - p.x, room.z + z * room.r - p.z)
      open = Math.min(open, smooth(p.w * 0.5, p.w * 0.5 + 2, d))
    }
    return open
  }
  site.both(i, (b, far) => {
    b.place(room.x, room.y, room.z)
    as(b, KIND.snow, () =>
      skin(
        b,
        far ? 60 : 220,
        far ? 3 : 7,
        (u, v) => {
          const [s, c] = [Math.sin(u * PI * 2), Math.cos(u * PI * 2)]
          const open = ground(s, c)
          const puff =
            0.25 +
            1.15 * noise2(s * 9 + i * 7, c * 9) ** 1.4 +
            0.3 * noise2(s * 31, c * 31)
          const h = 0.12 + open * puff
          const d = room.r - 0.95 * (0.4 + 0.6 * open) + v * (0.95 + 0.5 * open)
          return [s * d, h * smooth(-0.1, 1, v) - 0.05, c * d]
        },
        hue,
      ),
    )
  })
}

/** Metres from the ground to the middle of the board over a door. */
const boardAt = (p: Portal) => p.h + 1.92

/** A wreath to drive through: every pair of portals has a colour of its own. */
export function drawWreath(b: Bag, far: boolean, p: Portal, i: number) {
  b.place(p.x, p.y, p.z, p.yaw)
  const r = p.w / 2 + 0.34
  const spring = p.h - p.w / 2
  /** How much larger it is than one that a single kart fits through. */
  const k0 = p.w / 5.6
  // Up the left side, over the top and down on the right.
  const at = (u: number, out: number, z = 0): V3 => {
    const arc = PI * r
    const all = spring * 2 + arc
    const s = u * all
    if (s < spring) return [-r - out, s, z]
    if (s > spring + arc) return [r + out, all - s, z]
    const a = PI - (s - spring) / r
    return [Math.cos(a) * (r + out), spring + Math.sin(a) * (r + out), z]
  }
  const line = (out: number, z: number, n: number) =>
    Array.from({ length: n + 1 }, (_, k) => at(k / n, out, z))
  const n = far ? 20 : 60
  const pale = blend(p.color, '#ffffff', 0.35)
  // A thick tube of light at the inner edge, between two of gold.
  as(b, KIND.gloss, () => {
    lit(b, 0.85, () => pipe(b, p.color, line(-0.1, 0, n), 0.24, far ? 5 : 12))
    lit(b, 1, () => pipe(b, pale, line(-0.1, -0.2, n), 0.085, 5))
    pipe(b, GOLD, line(0.2, 0.24, n), 0.1, far ? 4 : 7)
    pipe(b, GOLD, line(0.2, -0.24, n), 0.1, far ? 4 : 7)
  })
  const ivy = (n: number, step: number, berries: boolean) =>
    garland(b, line(0.66, 0, n), 0.86, i * 17, { berries, step })
  if (far) ivy(18, 0.95, false)
  else {
    close(b, () => coarse(b, 0.45, () => ivy(40, 0.42, true)))
    instead(b, () => ivy(18, 0.84, false))
  }
  const { fine } = b
  b.fine = fine * 0.6
  const bulbs = far ? 17 : 37
  for (let k = 0; k < bulbs; k++) {
    const [x, y] = at((k + 0.5) / bulbs, 0.66 + 0.24 * Math.sin(k * 2.4))
    b.phase = hash(k + i * 7)
    lit(b, 1, () => {
      for (const s of far ? [0] : [-1, 1])
        ball(b, k % 2 ? p.color : pale, x, y, s * 0.6, 0.17, 0.21, 7, 5)
    })
    b.phase = 0
  }
  close(b, () => {
    const many = 22
    for (let k = 0; k < many; k++) {
      const [x, y] = at((k + 0.5) / many, 0.72)
      const s = k % 2 ? 1 : -1
      if (k % 4 === 3)
        as(b, KIND.gloss, () => {
          for (let q = 0; q < 5; q++)
            sprig(
              b,
              q % 2 ? '#8a5a34' : '#6b4226',
              x,
              y,
              s * 0.66,
              jit(q + k),
              0.5,
              s,
              0.42,
              q + k,
              4,
              0.3,
            )
        })
      else
        bauble(
          b,
          k % 3 ? tone(p.color, -0.12) : '#e9b84e',
          x,
          y,
          s * 0.68,
          0.27,
        )
    }
    // Snow on its shoulders.
    as(b, KIND.snow, () =>
      skin(
        b,
        36,
        5,
        (u, v) => {
          const a = PI * (0.84 - 0.68 * u)
          const e = Math.sin(u * PI) ** 0.5
          const d = r + 0.86 + Math.sin(PI * v) * 0.46 * e
          return [
            Math.cos(a) * d,
            spring + Math.sin(a) * d,
            Math.cos(PI * v) * 0.62 * e,
          ]
        },
        '#f4f8ff',
      ),
    )
  })
  b.fine = fine
  // The board that says where it leads, on its crown, and a star over it.
  const y = boardAt(p)
  as(b, KIND.gloss, () => {
    b.bevel = far ? undefined : 0.08
    b.box(tone(p.color, -0.35), 0, y, 0, BOARD.w + 0.5, BOARD.h + 0.4, 0.3)
    b.bevel = undefined
    for (const s of [-1, 1]) {
      b.box(GOLD, 0, y + s * (BOARD.h / 2 + 0.16), 0, BOARD.w + 0.62, 0.12, 0.4)
      b.tube(
        GOLD,
        s * BOARD.w * 0.36,
        y,
        0,
        0.11,
        s * BOARD.w * 0.36,
        y - 1.7,
        0,
        0.11,
        8,
      )
    }
  })
  if (!far)
    as(b, KIND.snow, () =>
      skin(
        b,
        24,
        4,
        (u, v) => {
          const e = Math.sin(u * PI) ** 0.35
          return [
            (u - 0.5) * (BOARD.w + 0.5),
            y + BOARD.h / 2 + 0.2 + Math.sin(PI * v) * 0.24 * e,
            Math.cos(PI * v) * 0.24,
          ]
        },
        '#f4f8ff',
      ),
    )
  const top = y + BOARD.h / 2 + 1.05
  lit(b, 1, () => {
    for (let q = 0; q < 5; q++) {
      const a = (q / 5) * PI * 2 + PI / 2
      b.tube(
        '#ffe08a',
        0,
        top,
        0,
        0.24,
        Math.cos(a) * 0.95,
        top + Math.sin(a) * 0.95,
        0,
        0.02,
        far ? 4 : 6,
      )
    }
  })
  for (const s of far ? [1] : [-1, 1]) {
    b.place(p.x, p.y, p.z, s > 0 ? p.yaw : p.yaw + PI)
    // Bows on its shoulders.
    for (const e of [-1, 1])
      bow(
        b,
        tone(p.color, -0.18),
        e * Math.cos(0.74) * (r + 0.8),
        spring + Math.sin(0.74) * (r + 0.8),
        0.66,
        0.62 * k0,
      )
    // Porcelain pots at its feet.
    for (const e of [-1, 1]) {
      const x = e * (r + 0.66)
      as(b, KIND.gloss, () => {
        lathe(
          b,
          '#fbf6ea',
          x,
          -0.1,
          0,
          [
            [0.5, 0],
            [0.7, 0.72],
            [0.76, 0.9],
            [0.62, 0.96],
          ],
          far ? 8 : 22,
        )
        ring(b, tone(p.color, -0.1), x, 0.46, 0, 0.67, 0.08, false, 22)
        ring(b, GOLD, x, 0.76, 0, 0.75, 0.05, false, 22)
      })
    }
  }
}

const BOARD = { w: 7.4, h: 1.5 }
const SAYS: Record<string, string> = {
  snoqualmie: 'SNOQUALMIE',
  lindsay: 'LINDSAY',
  longbeach: 'LONG BEACH',
  sanfrancisco: 'SAN FRANCISCO',
}
/** The town that a door opens on, or that it is a short cut within a globe. */
export function drawBoards(site: Site) {
  const { portals, rooms } = site.def
  for (const p of portals) {
    const q = portals[p.to]
    const room = rooms[q.room]
    const ahead = townsOf(room).sort(
      (s, t) => sideOf(room, t, q.x, q.z) - sideOf(room, s, q.x, q.z),
    )
    const text = p.room === q.room ? 'SHORT CUT' : SAYS[ahead[0]]
    const [x, z] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
    site.signs.add(
      text,
      { back: tone(p.color, -0.3), edge: '#ffe9a8', ink: '#ffffff', lit: true },
      p.x + x * 0.19,
      p.y + boardAt(p),
      p.z + z * 0.19,
      p.yaw + PI,
      BOARD.w,
      BOARD.h,
      false,
    )
  }
}
