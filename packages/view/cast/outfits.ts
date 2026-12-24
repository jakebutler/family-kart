import { mix, mold, type Paint, type Rib, split } from './clay'
import { OTTO } from './dog'
import type { Figure } from './figure'
import { MAT } from './mats'
import { chrome, steel } from './parts'
import {
  backSticker,
  bandana,
  basket,
  belt,
  blossom,
  braces,
  campaign,
  canvas,
  captain,
  collar,
  cotton,
  denim,
  flyer,
  hachimaki,
  happi,
  helmet,
  leaf,
  leather,
  lei,
  lifePack,
  onBack,
  scarf,
  shades,
  snorkel,
  space,
  stitches,
  straw,
  sweatband,
  vest,
  type Wear,
  woolly,
  zip,
  fleece,
} from './wear'

const wave = Math.sin
const TAU = Math.PI * 2

/** A racing suit with a yoke in front and behind and a stripe at the sides. */
const suit =
  (main: string, yoke: string): Paint =>
  (x, y, z) => {
    const a = Math.abs(x)
    const v = y - 0.8 + 0.34 * a
    // A stripe runs down from under each arm.
    const side = 0.13 - Math.abs(z + 0.12)
    return split(main, yoke, Math.max(v * 7, a > 0.6 ? side * 6 : -1))
  }

/** A shirt over trousers. */
const shirt =
  (top: string, trousers: string): Paint =>
  (_x, y) =>
    split(trousers, top, (y - 0.13) * 22)

const plaid =
  (a: string, b: string, trousers: string): Paint =>
  (x, y, z) => {
    if (y < 0.13) return trousers
    const around = Math.atan2(x, z)
    const row = 0.32 - Math.abs(((((y * 5.2) % 1) + 1) % 1) - 0.5)
    const line = 0.32 - Math.abs((((((around / TAU) * 13) % 1) + 1) % 1) - 0.5)
    // Where two bands cross the cloth is darkest.
    return split(
      mix(a, b, 0.3),
      b,
      Math.min(row, line) * 9 + (row + line > 0.42 ? 0 : -0.4),
    )
  }

/** Big flowers with five petals, printed all over. */
const aloha =
  (base: string, bloom: string, trousers: string): Paint =>
  (x, y, z) => {
    if (y < 0.1) return trousers
    const u = ((Math.atan2(x, z) / TAU) * 7 + 7) % 7
    const v = y * 3.1
    const row = Math.floor(v)
    const p = u + 0.5 * (row & 1)
    const [du, dv] = [p - Math.floor(p) - 0.5, v - row - 0.5]
    const r = Math.hypot(du, dv)
    const a = Math.atan2(du, dv) + row
    const petal = 0.3 + 0.12 * Math.cos(a * 5) - r
    const heart = 0.1 - r
    return split(
      mix(base, '#ffffff', 0.12 * wave(y * 9 + u)),
      heart > -0.03 ? '#fff3b0' : (row + Math.floor(p)) % 2 ? bloom : '#fff6dc',
      petal * 9,
    )
  }

/** Trousers up to a bib, over a shirt. */
const bib =
  (top: string, cloth: string): Paint =>
  (x, y, z) => {
    const a = Math.abs(x)
    const front = z < 0 ? 0.74 - Math.max(0, a - 0.38) * 3 : 0.62 - a * 0.2
    return split(
      top,
      cloth,
      Math.max(0.42 - y, front - y - Math.max(0, a - 0.62) * 4) * 14,
    )
  }

const DENIM = '#3a66a8'

/** Seams of thread at both sides of the back. */
const sewn = (f: Figure, cloth: string, thread: string) => {
  const { w, d } = f.chest
  mold(f.torso, (c) =>
    c.both((p) => {
      stitches(
        p,
        f,
        [
          [w * 0.62, 0.02, d],
          [w * 0.55, 0.2, d],
          [w * 0.62, 0.38, d],
        ],
        cloth,
        thread,
      )
      stitches(
        p,
        f,
        [
          [w * 0.66, 0.02, d],
          [w * 0.59, 0.2, d],
          [w * 0.66, 0.38, d],
        ],
        cloth,
        thread,
      )
    }),
  )
}

const SUN = ['#ff5fa2', '#ffffff', '#ffb52e']

/** The bell of a lucky cat, on her collar. */
function bell(f: Figure) {
  const [y, z] = f.chest.neck
  mold(f.torso, (c) => {
    const p = steel(c, 0.85).at(0, y - 0.1, z - f.chest.collar - 0.07, {
      x: 0.14,
    })
    p.ball('#ffcb2f', 0, 0, 0, 0.088)
    p.hoop('#e0a312', 0, -0.008, 0, 0.088, 0.012)
    c.as(MAT.rubber, 0)
      .at(0, y - 0.16, z - f.chest.collar - 0.13)
      .ball('#2a1a12', 0, 0, 0, 0.02)
    p.hoop('#ffcb2f', 0, 0.095, 0, 0.024, 0.008, { x: Math.PI / 2 })
  })
}

/** A badge: a star with a rim, on the left of the chest. */
function badge(f: Figure) {
  const { w, d } = f.chest
  mold(f.torso, (c) => {
    const p = steel(c, 0.9).at(-w * 0.46, 0.3, -d * 1.12, { x: -0.25, y: 0.42 })
    const xy = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.028 : 0.06
      const a = (i / 10) * TAU + Math.PI / 2
      return [Math.cos(a) * r, Math.sin(a) * r]
    }).flat()
    p.plate('#ffcf4a', 0, 0, 0, xy, 0.022)
    p.ball('#e2a02a', 0, 0, -0.01, 0.022, 0.022, 0.012)
  })
}

/** A bedroll for the trail, buckled on with two straps. */
const bedroll = (f: Figure) =>
  onBack(f, (c) => {
    const roll = canvas(c)
    const n = 40
    // The end of the blanket spirals in.
    roll.at(0, 0.02, 0.13).skin(
      (u) =>
        split(
          '#d9571c',
          '#ffe9c0',
          (0.035 - Math.abs(Math.abs(u - 0.5) - 0.3)) * 40,
        ),
      [-0.42, -0.4, -0.2, 0, 0.2, 0.4, 0.42].map((x, i): Rib => [
        x,
        0,
        0,
        i % 6 ? 0.135 : 0.115,
      ]),
      { steps: 18, across: [0, 0, 1] },
    )
    for (const s of [1, -1])
      canvas(c)
        .at(s * 0.42, 0.02, 0.13)
        .skin(
          '#fff0cf',
          Array.from({ length: n + 1 }, (_, i): Rib => {
            const a = (i / n) * TAU * 2.6
            const r = 0.125 * (1 - i / n) + 0.012
            return [0, Math.cos(a) * r, Math.sin(a) * r, 0.01, 0.008]
          }),
          { steps: 60, sides: 6, across: [1, 0, 0] },
        )
    c.both((p) => {
      leather(p).hoop(
        '#4b2f1c',
        0.2,
        0.02,
        0.13,
        0.142,
        0.012,
        { z: Math.PI / 2 },
        TAU,
        2.2,
      )
      chrome(p).soft('#d9b25a', 0.2, 0.03, 0.283, 0.05, 0.04, 0.014, 0.006)
    })
  })

/** Each driver's outfits, in the order of `drivers[].outfits`. */
export const WARDROBE: Wear[][] = [
  // Blaze
  [
    {
      arms: { sleeve: '#ec3323', cuff: '#ffb01e', glove: '#fff5e6' },
      shirt: suit('#ec3323', '#fff5e6'),
      closed: true,
      dress(f) {
        helmet(f, '#ec3323', '#fff5e6', {
          glass: '#ff9a2e',
          line: '#ffb01e',
          number: 0,
        })
        belt(f, '#20233a')
        zip(f, '#b9241a')
        collar(f, '#ffb01e', 0.045)
        backSticker(f, 'no0', 0.25, 0.3)
      },
    },
    {
      arms: { sleeve: '#fff8ea', cuff: '#f0913a' },
      shirt: bib('#fff4dc', '#4f8a3f'),
      fabric: denim,
      closed: true,
      dress(f) {
        straw(f, '#4f8a3f', (c) => {
          c.as(MAT.skin, 0.45, 0, 1).ball('#ff9526', 0.33, 0.14, -0.24, 0.09)
          leaf(c, 0.36, 0.2, -0.2, 0.8, 0.12)
          leaf(c, 0.28, 0.21, -0.26, 2.6, 0.1)
        })
        braces(f, '#3c6e30', '#ffcf4a')
        basket(f)
      },
    },
    {
      arms: {
        sleeve: '#7a4526',
        cuff: '#f3dfb8',
        glove: '#4b2f1c',
        fabric: leather,
      },
      shirt: shirt('#7a4526', '#c9b083'),
      fabric: leather,
      closed: true,
      dress(f) {
        flyer(f)
        belt(f, '#3a2214')
        zip(f, '#5c3018', '#d9a03c')
        collar(f, '#f3dfb8', 0.085, 1.08, 0.04, fleece)
        scarf(f, '#ffffff', '#ec3323', cotton)
      },
    },
  ],
  // Skye
  [
    {
      arms: { sleeve: '#1f78f2', cuff: '#3ee6ff', glove: '#ffffff' },
      shirt: suit('#1f78f2', '#ffffff'),
      closed: true,
      dress(f) {
        helmet(f, '#1f78f2', '#ffffff', {
          glass: '#ff6fb4',
          line: '#3ee6ff',
          number: 1,
        })
        belt(f, '#1c2140')
        zip(f, '#1a5fc0')
        scarf(f, '#3ee6ff', '#ffffff')
      },
    },
    {
      arms: { sleeve: '#ff7a59', short: true },
      shirt: aloha('#ff7a59', '#ffd23c', '#2a9fb8'),
      dress(f) {
        snorkel(f, '#13b9c9')
        lei(f, SUN)
      },
    },
    {
      arms: { sleeve: '#ffd21f', cuff: '#1b9a59', short: true },
      shirt: (x, y, z) => {
        if (y < 0.12) return '#2456c8'
        return split(
          '#ffd21f',
          '#1b9a59',
          Math.abs(x) > 0.5 ? (0.16 - Math.abs(z + 0.1)) * 9 : -1,
        )
      },
      dress(f) {
        sweatband(f, '#ffffff', '#1b9a59')
        collar(f, '#1b9a59', 0.04)
        backSticker(f, 'shirt3', 0.23, 0.36, '#128046')
      },
    },
  ],
  // Bruno
  [
    {
      arms: { sleeve: '#ffb30f', cuff: '#ffffff', glove: '#d8521a' },
      shirt: suit('#ffb30f', '#d8521a'),
      closed: true,
      dress(f) {
        helmet(f, '#ffb30f', '#d8521a', {
          glass: '#5fd4ff',
          line: '#ffffff',
          number: 2,
        })
        belt(f, '#3a2214', '#dfe5ee')
        zip(f, '#c98a10')
        collar(f, '#d8521a', 0.055)
        backSticker(f, 'no2', 0.24, 0.36)
      },
    },
    {
      arms: { sleeve: '#c8b88c', cuff: '#b5a477' },
      shirt: shirt('#c8b88c', '#3c5a35'),
      fabric: canvas,
      closed: true,
      dress(f) {
        campaign(f)
        vest(f, '#3f7040', '#2c5230', 0.36)
        badge(f)
        bedroll(f)
      },
    },
    {
      arms: { sleeve: '#c9382a', cuff: '#5c1b1b' },
      shirt: plaid('#d8402f', '#5c1b1b', '#33415f'),
      closed: true,
      dress(f) {
        woolly(f, '#2f9d6a', '#ffffff', '#ffffff')
        scarf(f, '#2f9d6a', '#ffffff')
      },
    },
  ],
  // Moss
  [
    {
      arms: { sleeve: '#6d33c4', cuff: '#c8f542' },
      shirt: suit('#6d33c4', '#c8f542'),
      closed: true,
      dress(f) {
        helmet(f, '#6d33c4', '#c8f542', { number: 3 })
        belt(f, '#2a1c4c', '#dfe5ee')
        zip(f, '#51249a')
        collar(f, '#c8f542', 0.04)
      },
    },
    {
      arms: { sleeve: '#2e59c9', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c'),
      dress(f) {
        hachimaki(f)
        belt(f, '#e23b3b')
        happi(f, '#2e59c9', '#ffffff', '#e23b3b')
      },
    },
    {
      arms: {
        sleeve: '#eef2f7',
        cuff: '#ff5a3c',
        glove: '#ff5a3c',
        fabric: canvas,
      },
      shirt: (x, y) =>
        y < 0.12
          ? '#b9c5d6'
          : split(
              '#eef2f7',
              '#ff5a3c',
              Math.min((Math.abs(x) - 0.72) * 9, (0.72 - y) * 14),
            ),
      fabric: canvas,
      closed: true,
      dress(f) {
        space(f)
        belt(f, '#8f9db2', '#ff5a3c')
        collar(f, '#b9c5d6', 0.05, 0.98)
        lifePack(f)
      },
    },
  ],
  // Otto
  [
    {
      arms: {},
      dress(f) {
        bandana(f, OTTO.bandana, '#ffffff')
      },
    },
    {
      arms: { sleeve: '#c8b88c', cuff: '#b5a477' },
      shirt: shirt('#c8b88c', '#3c5a35'),
      fabric: canvas,
      closed: true,
      dress(f) {
        campaign(f)
        vest(f, '#3f7040', '#2c5230', 0.36)
        badge(f)
        scarf(f, '#e8323a', '#ffffff')
      },
    },
  ],
  // Clementine
  [
    {
      arms: { sleeve: '#fffaf0', cuff: '#ff9f43', short: true },
      shirt: bib('#fffaf0', DENIM),
      fabric: denim,
      closed: true,
      dress(f) {
        braces(f, '#2f5690', '#ffcf4a')
        sewn(f, DENIM, '#ffb648')
        // A pocket on the back, with an orange in it.
        onBack(
          f,
          (c) => {
            denim(c).soft('#2f5690', 0, -0.1, 0.004, 0.27, 0.19, 0.035, 0.016)
            for (const y of [-0.03, -0.175])
              c.as(MAT.stitch, 0.2).rod(
                { a: '#2f5690', b: '#ffb648', m: -1 },
                [-0.12, y, 0.024],
                [0.12, y, 0.024],
                0.005,
              )
            for (const s of [1, -1])
              steel(c, 0.8).ball(
                '#d98a3a',
                s * 0.115,
                -0.03,
                0.024,
                0.01,
                0.01,
                0.006,
              )
          },
          0.14,
        )
        straw(f, '#ff9526', (c) => {
          for (const a of [0.5, 2.1, 3.6, 5.2]) {
            blossom(c, wave(a) * 0.45, 0.12, Math.cos(a) * 0.45, 0.085)
            blossom(
              c,
              wave(a + 0.24) * 0.46,
              0.08,
              Math.cos(a + 0.24) * 0.46,
              0.06,
            )
            leaf(
              c,
              wave(a + 0.34) * 0.42,
              0.09,
              Math.cos(a + 0.34) * 0.42,
              a + 0.5,
              0.13,
            )
            leaf(
              c,
              wave(a - 0.2) * 0.42,
              0.08,
              Math.cos(a - 0.2) * 0.42,
              a - 0.7,
              0.1,
            )
          }
          for (const a of [1.3, 2.85, 4.4])
            c.as(MAT.skin, 0.45, 0, 1).ball(
              '#ff9526',
              wave(a) * 0.46,
              0.12,
              Math.cos(a) * 0.46,
              0.08,
            )
        })
      },
    },
    {
      arms: { sleeve: '#7a4526', cuff: '#f3dfb8', fabric: leather },
      shirt: shirt('#7a4526', '#c9b083'),
      fabric: leather,
      closed: true,
      dress(f) {
        flyer(f)
        belt(f, '#3a2214')
        collar(f, '#f3dfb8', 0.085, 1.08, 0.04, fleece)
        scarf(f, '#ff9526', '#ffffff')
      },
    },
  ],
  // Mochi
  [
    {
      arms: { sleeve: '#e23b63', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c'),
      dress(f) {
        belt(f, '#20243c', '#ffcb2f')
        happi(f, '#e23b63', '#ffffff', '#e23b63')
        collar(f, '#c81f36', 0.045, 1.02, 0, leather)
        bell(f)
      },
    },
    {
      arms: { sleeve: '#13b9c9' },
      shirt: aloha('#13b9c9', '#ff7ab0', '#fff6dc'),
      dress(f) {
        snorkel(f, '#ff7a59')
        lei(f, SUN)
      },
    },
  ],
  // Jojo
  [
    {
      arms: {},
      dress(f) {
        shades(f, 0.205, 0.0, -0.475, '#ff4f8b', '#4a1230', 0.165)
      },
    },
    {
      arms: {},
      closed: true,
      dress(f) {
        straw(f, '#35c9c4', (c) => blossom(c, 0.3, 0.13, -0.3, 0.13))
        shades(f, 0.205, 0.0, -0.475, '#35c9c4', '#0f2f45', 0.165)
        lei(f, SUN, 1.05)
      },
    },
  ],
  // Gil
  [
    {
      arms: { sleeve: '#1d2b57', cuff: '#ffcc45' },
      shirt: (x, y, z) =>
        // A dark coat, open over a white shirt.
        split(
          '#1d2b57',
          '#fdfdfb',
          z < 0
            ? Math.min(y - 0.3, 0.1 + (y - 0.3) * 0.42 - Math.abs(x)) * 12
            : -1,
        ),
      closed: true,
      dress(f) {
        captain(f)
        const { d } = f.chest
        mold(f.torso, (c) => {
          for (const y of [0.07, 0.16])
            c.both((p) =>
              steel(p, 0.85).disc(
                '#ffcc45',
                0.1,
                y,
                -d * 1.09,
                0.022,
                0.014,
                'z',
                0.006,
              ),
            )
          // A black tie.
          cotton(c).skin(
            '#1a1f33',
            [
              [0, 0.42, -d * 0.86, 0.022, 0.018],
              [0, 0.39, -d * 0.98, 0.026, 0.016],
              [0, 0.22, -d * 1.09, 0.042, 0.012],
              [0, 0.16, -d * 1.11, 0, 0],
            ],
            { steps: 8 },
          )
        })
        scarf(f, '#ff5a3c', '#fff3dc')
      },
    },
    {
      arms: { sleeve: '#eef2f7', cuff: '#3fa9ff', fabric: canvas },
      shirt: (_x, y) => split('#b9c5d6', '#eef2f7', (y - 0.13) * 20),
      fabric: canvas,
      closed: true,
      dress(f) {
        space(f)
        belt(f, '#8f9db2', '#3fa9ff')
        collar(f, '#b9c5d6', 0.055, 1.1)
        lifePack(f)
      },
    },
  ],
  // Sage
  [
    {
      arms: { sleeve: '#7d3cf0', cuff: '#ffffff', short: true },
      shirt: (x, y, z) => {
        if (y < 0.12) return '#ffffff'
        return split(
          '#7d3cf0',
          '#ffffff',
          Math.abs(x) > 0.5 ? (0.16 - Math.abs(z + 0.1)) * 9 : -1,
        )
      },
      dress(f) {
        sweatband(f, '#ffffff', '#7d3cf0', 0.2)
        collar(f, '#ffffff', 0.036, 1.02)
        backSticker(f, 'shirt7', 0.28, 0.38, '#ffffff')
      },
    },
    {
      arms: { sleeve: '#1f9d8b', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c'),
      dress(f) {
        hachimaki(f, '#ffffff', '#ff8a1e')
        belt(f, '#ff8a1e')
        happi(f, '#1f9d8b', '#ffffff', '#ff8a1e')
      },
    },
  ],
]
