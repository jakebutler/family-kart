import { OTTO } from './animals'
import { mix, rise } from './clay'
import {
  bandana,
  basket,
  blossom,
  braces,
  campaign,
  captain,
  collar,
  flyer,
  hachimaki,
  happi,
  helmet,
  leaf,
  lei,
  lifePack,
  numeral,
  onBack,
  scarf,
  shades,
  snorkel,
  space,
  straw,
  sweatband,
  vest,
  type Wear,
  woolly,
} from './wear'

/** A racing suit with a belt, a yoke and a stripe down the middle. */
const suit =
  (c: string, yoke: string, belt = '#1c2140'): Wear['shirt'] =>
  (u, x) =>
    u < 0.18 ? belt : u > 0.72 ? yoke : Math.abs(x) < 0.16 ? yoke : c

/** A shirt over trousers. */
const shirt =
  (top: string, trousers: string, belt = '#4b2f1c'): Wear['shirt'] =>
  (u) =>
    u < 0.16 ? trousers : u < 0.26 ? belt : top

const plaid =
  (a: string, b: string): Wear['shirt'] =>
  (u, x, z) => {
    if (u < 0.2) return '#3d4d78'
    const row = Math.sin(u * 24) > 0.3
    const line = Math.sin(Math.atan2(x, z) * 6) > 0.3
    return row && line ? b : row || line ? mix(a, b, 0.5) : a
  }

const aloha =
  (base: string, bloom: string, trousers: string): Wear['shirt'] =>
  (u, x, z) => {
    if (u < 0.2) return trousers
    const v = Math.sin(u * 21 + 1) * Math.sin(Math.atan2(x, z) * 4 + u * 9)
    return v > 0.35 ? bloom : v < -0.55 ? '#fff6dc' : base
  }

const DENIM = '#3f6fb5'

/** Each driver's outfits, in the order of `drivers[].outfits`. */
export const WARDROBE: Wear[][] = [
  // Blaze
  [
    {
      arms: { sleeve: '#ff4a36', cuff: '#fff5e6', hand: '#fff5e6' },
      shirt: suit('#ff4a36', '#ff4a36'),
      dress(f) {
        helmet(f, '#ff4a36', '#fff5e6', '#ffd34d')
        collar(f, '#ffb01e', 0.05)
      },
    },
    {
      arms: { sleeve: '#ffffff', cuff: '#f0913a' },
      shirt: (u, x, z) =>
        u < 0.5 || (Math.abs(x) < 0.55 && z < 0 && u < 0.82)
          ? '#4f8a3f'
          : '#fff4dc',
      dress(f) {
        straw(f, '#4f8a3f', (c) => {
          c.ball('#ff9526', 0.33, 0.13, -0.24, 0.09)
          leaf(c, 0.36, 0.2, -0.2, 0.8, 0.12)
        })
        braces(f, '#3c6e30', '#ffcf4a')
        basket(f)
      },
    },
    {
      arms: { sleeve: '#80502f', cuff: '#f3dfb8', hand: '#4b2f1c' },
      shirt: shirt('#80502f', '#c9b083'),
      dress(f) {
        flyer(f)
        collar(f, '#f3dfb8', 0.09, 1.08, 0.04)
        scarf(f, '#ffffff', '#ff4a36')
      },
    },
  ],
  // Skye
  [
    {
      arms: { sleeve: '#2f86ff', cuff: '#ffffff', hand: '#ffffff' },
      shirt: suit('#2f86ff', '#ffffff'),
      dress(f) {
        helmet(f, '#2f86ff', '#ffffff', '#ff8fc0')
        scarf(f, '#3ee6ff', '#ffffff')
      },
    },
    {
      arms: { sleeve: '#ff7a59' },
      shirt: aloha('#ff7a59', '#ffd23c', '#2a9fb8'),
      dress(f) {
        snorkel(f, '#13b9c9')
        lei(f, ['#ff5fa2', '#ffffff', '#ffb52e'])
      },
    },
    {
      arms: { sleeve: '#ffd21f', cuff: '#1b9a59' },
      shirt: (u, x) =>
        u < 0.2 ? '#2456c8' : Math.abs(x) > 0.86 ? '#1b9a59' : '#ffd21f',
      dress(f) {
        sweatband(f, '#ffffff', '#1b9a59')
        collar(f, '#1b9a59', 0.045)
        onBack(f, (c) => numeral(c, '#1b9a59', '3', 0.3), 0.18)
      },
    },
  ],
  // Bruno
  [
    {
      arms: { sleeve: '#ffb91c', cuff: '#e2601c', hand: '#e2601c' },
      shirt: suit('#ffb91c', '#e2601c'),
      dress(f) {
        helmet(f, '#ffb91c', '#e2601c', '#8fe3ff')
        collar(f, '#e2601c', 0.06)
      },
    },
    {
      arms: { sleeve: '#c8b88c', cuff: '#c8b88c' },
      shirt: shirt('#c8b88c', '#3c5a35'),
      dress(f) {
        campaign(f)
        vest(f, '#3f7040', '#2c5230', 0.36)
        onBack(f, (c) => {
          // A bedroll for the trail.
          c.at(0, 0.02, 0.12, { z: Math.PI / 2 }).lathe(
            ['#e2601c', '#e2601c', '#fff0cf', '#e2601c'],
            0,
            -0.4,
            0,
            [
              [0, 0],
              [0.13, 0],
              [0.13, 0.1],
              [0.13, 0.7],
              [0.13, 0.8],
              [0, 0.8],
            ],
            undefined,
            12,
          )
          c.both((p) =>
            p.hoop('#4b2f1c', 0.2, 0.02, 0.12, 0.135, 0.02, { z: Math.PI / 2 }),
          )
        })
      },
    },
    {
      arms: { sleeve: '#d8402f', cuff: '#ffffff' },
      shirt: plaid('#d8402f', '#5c1b1b'),
      dress(f) {
        woolly(f, '#2f9d6a', '#ffffff', '#ffffff')
        scarf(f, '#2f9d6a', '#ffffff')
      },
    },
  ],
  // Moss
  [
    {
      arms: { sleeve: '#7a3fd0', cuff: '#c8f542', hand: undefined },
      shirt: suit('#7a3fd0', '#c8f542', '#2a1c4c'),
      dress(f) {
        helmet(f, '#7a3fd0', '#c8f542')
      },
    },
    {
      arms: { sleeve: '#2e59c9', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c', '#e23b3b'),
      dress(f) {
        hachimaki(f)
        happi(f, '#2e59c9', '#ffffff', '#e23b3b')
      },
    },
    {
      arms: { sleeve: '#eef2f7', cuff: '#ff5a3c', hand: '#ff5a3c' },
      shirt: (u, x) =>
        u < 0.2
          ? '#b9c5d6'
          : Math.abs(x) > 0.72 && u < 0.7
            ? '#ff5a3c'
            : '#eef2f7',
      dress(f) {
        space(f)
        collar(f, '#b9c5d6', 0.06, 1.2)
        lifePack(f)
      },
    },
  ],
  // Otto
  [
    {
      arms: { sleeve: '#d9964e' },
      shirt: (u, x, z) =>
        mix(
          '#dd9c54',
          '#33262a',
          rise(-0.25, 0.15, z + 0.1) * rise(0.98, 0.6, Math.abs(x)),
        ),
      dress(f) {
        bandana(f, OTTO.bandana, '#ffffff')
      },
    },
    {
      arms: { sleeve: '#c8b88c', cuff: '#c8b88c' },
      shirt: shirt('#c8b88c', '#3c5a35'),
      dress(f) {
        campaign(f)
        vest(f, '#3f7040', '#2c5230', 0.36)
        scarf(f, '#e8323a', '#ffffff')
      },
    },
  ],
  // Clementine
  [
    {
      arms: { sleeve: '#fffaf0', cuff: '#ff9f43' },
      shirt: (u, x) => {
        const bib = Math.abs(x) < 0.62 && u < 0.76
        return u < 0.5 || bib ? DENIM : '#fffaf0'
      },
      dress(f) {
        braces(f, '#345f9f', '#ffcf4a')
        // A pocket with a seam on the back.
        onBack(
          f,
          (c) => {
            c.soft('#345f9f', 0, -0.1, 0, 0.3, 0.2, 0.03, 0.02)
            c.soft('#ffcf4a', 0, -0.03, 0.012, 0.28, 0.014, 0.02, 0.004)
          },
          0.12,
        )
        straw(f, '#ff9526', (c) => {
          for (const a of [0.5, 2.1, 3.6, 5.2]) {
            blossom(c, Math.sin(a) * 0.47, 0.12, Math.cos(a) * 0.47, 0.12)
            leaf(
              c,
              Math.sin(a + 0.32) * 0.42,
              0.09,
              Math.cos(a + 0.32) * 0.42,
              a + 0.5,
              0.13,
            )
          }
          for (const a of [1.3, 2.85, 4.4])
            c.ball(
              '#ff9526',
              Math.sin(a) * 0.46,
              0.12,
              Math.cos(a) * 0.46,
              0.085,
            )
        })
      },
    },
    {
      arms: { sleeve: '#80502f', cuff: '#f3dfb8' },
      shirt: shirt('#80502f', '#c9b083'),
      dress(f) {
        flyer(f)
        scarf(f, '#ff9526', '#ffffff')
      },
    },
  ],
  // Mochi
  [
    {
      arms: { sleeve: '#e23b63', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c', '#20243c'),
      dress(f) {
        happi(f, '#e23b63', '#ffffff', '#e23b63')
        collar(f, '#c81f36', 0.05, 1.02)
        const [y, z] = f.chest.neck
        onBack(f, (c) => {
          const bell = c.at(
            0,
            y - 0.24,
            z - f.chest.collar - f.chest.d * 0.98 - 0.09,
            { x: 0.14 },
          )
          bell.ball('#ffcb2f', 0, 0, 0, 0.105, 0.105, 0.105)
          bell.hoop('#e0a312', 0, -0.01, 0, 0.105, 0.016)
          bell.ball('#4b2f1c', 0, -0.06, -0.075, 0.026)
        })
      },
    },
    {
      arms: { sleeve: '#13b9c9' },
      shirt: aloha('#13b9c9', '#ff7ab0', '#fff6dc'),
      dress(f) {
        snorkel(f, '#ff7a59')
        lei(f, ['#ff5fa2', '#ffffff', '#ffb52e'])
      },
    },
  ],
  // Jojo
  [
    {
      arms: { sleeve: '#d8a067' },
      shirt: () => '#d8a067',
      dress(f) {
        shades(f, 0.215, 0.05, -0.44, '#ff4f8b', '#5b2140', 0.165)
      },
    },
    {
      arms: { sleeve: '#d8a067' },
      shirt: () => '#d8a067',
      dress(f) {
        straw(f, '#35c9c4', (c) => blossom(c, 0.3, 0.13, -0.3, 0.13))
        shades(f, 0.215, 0.05, -0.44, '#35c9c4', '#1d3f55', 0.165)
        lei(f, ['#ff5fa2', '#ffffff', '#ffb52e'], 1.05)
      },
    },
  ],
  // Gil
  [
    {
      arms: { sleeve: '#1d2b57', cuff: '#ffcc45' },
      shirt: (u) => (u > 0.36 ? '#fdfdfb' : '#1d2b57'),
      dress(f) {
        captain(f)
        scarf(f, '#ff5a3c', '#fff3dc')
      },
    },
    {
      arms: { sleeve: '#eef2f7', cuff: '#3fa9ff', hand: '#3fa9ff' },
      shirt: (u) => (u < 0.2 ? '#b9c5d6' : '#eef2f7'),
      dress(f) {
        space(f)
        collar(f, '#b9c5d6', 0.06, 1.1)
        lifePack(f)
      },
    },
  ],
  // Sage
  [
    {
      arms: { sleeve: '#8b4dff', cuff: '#ffffff' },
      shirt: (u, x) =>
        u < 0.2 ? '#ffffff' : Math.abs(x) > 0.84 ? '#ffffff' : '#8b4dff',
      dress(f) {
        sweatband(f, '#ffffff', '#8b4dff', 0.2)
        collar(f, '#ffffff', 0.04, 1.02)
        onBack(f, (c) => numeral(c, '#ffffff', '7', 0.32), 0.3)
      },
    },
    {
      arms: { sleeve: '#1f9d8b', cuff: '#ffffff' },
      shirt: shirt('#ffffff', '#20243c', '#ff8a1e'),
      dress(f) {
        hachimaki(f, '#ffffff', '#ff8a1e')
        happi(f, '#1f9d8b', '#ffffff', '#ff8a1e')
      },
    },
  ],
]
