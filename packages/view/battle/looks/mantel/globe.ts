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
import { BASE } from './shelf'
import { close, coarse, instead } from './stuff'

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
const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
/** Which town this is, by the room's id or name. */
export function townOf(room: Room, i: number) {
  const keys = Object.keys(STANDS)
  const said = letters(room.id + room.name + room.look)
  return keys.find((k) => said.includes(k)) ?? keys[i % keys.length]
}
export const standOf = (room: Room, i: number) => STANDS[townOf(room, i)]

/** The turned and carved foot of a globe, from the shelf up to the collar. */
export function drawStand(site: Site, i: number) {
  const room = site.def.rooms[i]
  const o = standOf(room, i)
  const r = room.r
  site.both(i, (b, far) => {
    b.place(room.x, room.y, room.z)
    b.away = 9
    const n = far ? 40 : 112
    const turned = (
      line: readonly (readonly [number, number])[],
      hue: string | ((u: number, v: number) => string),
      wave?: (a: number, v: number) => number,
    ) =>
      as(b, KIND.gloss, () =>
        skin(
          b,
          n,
          far ? line.length - 1 : (line.length - 1) * 3,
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
          0.35 + 0.65 * Math.abs(Math.sin(u * PI * 64)) * (0.5 + 0.5 * v),
        ),
      far
        ? undefined
        : (a, v) => 0.34 * Math.abs(Math.sin(a * 32)) * Math.sin(v * PI),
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
        const p = ((u * 48) % 1) - 0.5
        const q = v - 0.5
        if (Math.abs(p) + Math.abs(q) * 1.3 < 0.26) return o.bead
        return Math.abs(q) > 0.42 ? GOLD : o.band
      },
    )
    as(b, KIND.gloss, () => {
      const round = far ? 40 : 96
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
          ball(
            b,
            GOLD,
            Math.sin(a) * d,
            -0.95,
            Math.cos(a) * d,
            0.46,
            0.4,
            7,
            5,
          )
        }
      })
    // Brass plates, one to each side of the shelf.
    for (const side of [0, PI]) {
      b.place(room.x, room.y, room.z, side)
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
  })
  for (const side of [0, PI])
    for (let k = 0; k < 5; k++) {
      // In five pieces, so that the letters follow the bend.
      const a = Math.asin(((k - 2) * 4.2) / (r + 5.4))
      const d = r + 5.75
      const s = side ? -1 : 1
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
        room.x + Math.sin(a) * d * s,
        room.y - BASE + 8.9,
        room.z + Math.cos(a) * d * s,
        side - a,
        4.25,
        3.7,
        { lit: true, part: [k / 5, (k + 1) / 5] },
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

/** A wreath to drive through: every pair of portals has a colour of its own. */
export function drawWreath(b: Bag, far: boolean, p: Portal, i: number) {
  b.place(p.x, p.y, p.z, p.yaw)
  const r = p.w / 2 + 0.3
  const spring = p.h - p.w / 2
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
  const n = far ? 16 : 44
  // A tube of light at the inner edge, between two of gold.
  as(b, KIND.gloss, () => {
    lit(b, 0.62, () => pipe(b, p.color, line(-0.12, 0, n), 0.17, far ? 5 : 10))
    pipe(b, GOLD, line(0.1, 0.2, n), 0.07, 5)
    pipe(b, GOLD, line(0.1, -0.2, n), 0.07, 5)
  })
  const ivy = (n: number, step: number, berries: boolean) =>
    garland(b, line(0.42, 0, n), 0.62, i * 17, { berries, step })
  if (far) ivy(14, 0.7, false)
  else {
    close(b, () => coarse(b, 0.55, () => ivy(30, 0.27, true)))
    instead(b, () => ivy(14, 0.6, false))
  }
  const pale = blend(p.color, '#ffffff', 0.35)
  const { fine } = b
  b.fine = fine * 0.6
  const bulbs = far ? 13 : 27
  for (let k = 0; k < bulbs; k++) {
    const [x, y] = at((k + 0.5) / bulbs, 0.42 + 0.16 * Math.sin(k * 2.4))
    b.phase = hash(k + i * 7)
    lit(b, 1, () => {
      for (const s of far ? [0] : [-1, 1])
        ball(b, k % 2 ? p.color : pale, x, y, s * 0.46, 0.115, 0.15, 7, 5)
    })
    b.phase = 0
  }
  close(b, () => {
    for (let k = 0; k < 16; k++) {
      const [x, y] = at((k + 0.5) / 16, 0.5)
      const s = k % 2 ? 1 : -1
      if (k % 4 === 3)
        as(b, KIND.gloss, () => {
          for (let q = 0; q < 5; q++)
            sprig(
              b,
              q % 2 ? '#8a5a34' : '#6b4226',
              x,
              y,
              s * 0.5,
              jit(q + k),
              0.5,
              s,
              0.3,
              q + k,
              4,
              0.3,
            )
        })
      else
        bauble(b, k % 3 ? tone(p.color, -0.12) : '#e9b84e', x, y, s * 0.5, 0.17)
    }
    // Snow on the crown.
    as(b, KIND.snow, () =>
      skin(
        b,
        24,
        5,
        (u, v) => {
          const a = PI * (0.82 - 0.64 * u)
          const e = Math.sin(u * PI) ** 0.5
          const d = r + 0.86 + Math.sin(PI * v) * 0.22 * e
          return [
            Math.cos(a) * d,
            spring + Math.sin(a) * d,
            Math.cos(PI * v) * 0.34 * e,
          ]
        },
        '#f4f8ff',
      ),
    )
  })
  b.fine = fine
  for (const s of far ? [1] : [-1, 1]) {
    b.place(p.x, p.y, p.z, s > 0 ? p.yaw : p.yaw + PI)
    bow(b, tone(p.color, -0.18), 0, spring + r + 0.5, 0.5, 0.75)
    const y = spring + r + 1.42
    lit(b, 0.9, () => {
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * PI * 2 + PI / 2
        const [x, up] = [Math.cos(a) * 0.52, y + Math.sin(a) * 0.52]
        b.tube('#ffe08a', 0, y, 0.1, 0.13, x, up, 0.1, 0.015, 5)
      }
    })
    // Porcelain pots at its feet.
    for (const e of [-1, 1]) {
      const x = e * (r + 0.42)
      as(b, KIND.gloss, () => {
        lathe(
          b,
          '#fbf6ea',
          x,
          -0.1,
          0,
          [
            [0.36, 0],
            [0.5, 0.5],
            [0.54, 0.62],
            [0.44, 0.66],
          ],
          far ? 8 : 18,
        )
        ring(b, tone(p.color, -0.1), x, 0.32, 0, 0.485, 0.05, false, 18)
        ring(b, GOLD, x, 0.52, 0, 0.53, 0.035, false, 18)
      })
    }
  }
}
