// One picture for each arena of a balloon battle, for the setup screen and the
// room where everyone waits. Cards crop the top and the bottom.
import type { ArenaKey } from '../../packages/battle/types'
import { balloon, group, orangeTree, path, pine, repeat } from './postcards'

const W = 960
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
  more = '',
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: string,
  more = '',
) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`
const line = (d: string, color: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
let made = 0
function blend(...stops: string[]) {
  const id = 'ara' + made++
  return {
    url: `url(#${id})`,
    def: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
      .map(
        (c, i) =>
          `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`,
      )
      .join('')}</linearGradient>`,
  }
}
const picture = (defs: string, body: string) =>
  `<svg class="scene" viewBox="0 0 ${W} 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`

/** A kart from behind, with its balloons on strings. */
function kart(
  x: number,
  y: number,
  s: number,
  paint: string,
  bunch: string[],
  tilt = 0,
) {
  const spots = [
    [-26, -128],
    [25, -138],
    [0, -168],
  ]
  return group(
    x,
    y,
    s,
    `<g transform="rotate(${tilt})">` +
      oval(0, 3, 58, 9, '#0006') +
      bunch
        .map((_, i) =>
          line(
            `M0 -34Q${spots[i][0] / 3} -70 ${spots[i][0]} ${spots[i][1] + 26}`,
            '#fff',
            2,
          ),
        )
        .join('') +
      box(-56, -30, 24, 32, '#20242f', 9) +
      box(32, -30, 24, 32, '#20242f', 9) +
      box(-34, -34, 68, 28, paint, 11) +
      box(-27, -29, 54, 8, '#fff6', 4) +
      box(-40, -46, 80, 9, paint, 5) +
      oval(0, -56, 20, 19, '#ffe2c4') +
      path(paint, 'M-22 -57Q-22 -82 0 -82Q22 -82 22 -57Q0 -66 -22 -57Z') +
      bunch.map((c, i) => balloon(spots[i][0], spots[i][1], 0.92, c)).join('') +
      '</g>',
  )
}

function park() {
  const sky = blend('#189cff', '#8be6ff', '#e5fbff')
  const lawn = blend('#4fd06f', '#1a9a54')
  const flags = ['#ffda42', '#ff5b76', '#53e0ff', '#ff9d3c']
  return picture(
    sky.def + lawn.def,
    box(0, 0, W, 540, sky.url) +
      oval(180, 120, 90, 26, '#fff', 'opacity=".9"') +
      oval(250, 100, 70, 30, '#fff', 'opacity=".9"') +
      oval(790, 84, 100, 24, '#fff', 'opacity=".85"') +
      repeat(15, (i) =>
        oval(i * 70, 262, 62, 44, i % 2 ? '#2f9f5c' : '#3cb468'),
      ) +
      box(0, 262, W, 278, lawn.url) +
      path('#f7dfad', 'M0 540L250 300Q480 262 710 300L960 540Z') +
      path(
        '#ecc98a',
        'M0 540L250 300L264 306L70 540ZM960 540L710 300L696 306L890 540Z',
      ) +
      // the bandstand
      oval(480, 322, 176, 26, '#0003') +
      box(330, 292, 300, 24, '#fff8ea', 10) +
      box(330, 306, 300, 14, '#e0475a', 6) +
      repeat(6, (i) =>
        box(346 + i * 50, 196, 11, 98, i % 5 ? '#fff' : '#f1e6d8', 5),
      ) +
      path('#ff5266', 'M306 204Q480 60 654 204Z') +
      repeat(3, (i) =>
        path(
          '#fff',
          `M${352 + i * 96} ${[204, 204, 204][i]}Q${420 + i * 60} 120 480 108Q${440 + i * 62} 140 ${400 + i * 100} 204Z`,
        ),
      ) +
      oval(480, 106, 12, 14, '#ffd83d') +
      repeat(13, (i) =>
        path(
          flags[i % 4],
          `M${i * 76 + 4} ${214 - Math.sin((i / 12) * Math.PI) * 30}h30l-15 30Z`,
        ),
      ) +
      // little bridge and a ramp
      line('M690 372Q790 296 890 372', '#c8713a', 24) +
      line('M690 362Q790 286 890 362', '#ffd9a0', 6) +
      path('#ffcf3a', 'M64 402L212 360L236 382L84 440Z') +
      path('#e58a1f', 'M84 440L236 382V404L96 460Z') +
      kart(330, 440, 1.25, '#2f7bff', ['#2f8dff', '#2f8dff', '#2f8dff'], -5) +
      kart(620, 480, 1.5, '#ff3a50', ['#ff3f58', '#ff3f58'], 6),
  )
}

/** A wall of cardboard, with tape and a flap or two. */
const carton = (x: number, y: number, w: number, h: number, c = '#d59a5c') =>
  box(x, y, w, h, c, 4) +
  box(x, y, w, 9, '#f0c48b', 4) +
  box(x + w / 2 - 9, y, 18, h, '#f3dcae', 0, 'opacity=".75"') +
  line(`M${x + 6} ${y + h - 14}h${w * 0.25}`, '#8f5a2b', 4)

function fort() {
  const wall = blend('#3c2b52', '#8f5d5a', '#d99a66')
  const lane = blend('#b98150', '#8a5a37')
  const stripe = '#1b1412'
  return picture(
    wall.def + lane.def,
    box(0, 0, W, 540, wall.url) +
      path('#ffe6a844', 'M120 0L420 540H700L300 0Z') +
      // Jojo, asleep in the middle
      oval(486, 250, 210, 104, '#3a2a22') +
      oval(470, 306, 150, 44, '#fff8ef') +
      repeat(6, (i) =>
        line(
          `M${372 + i * 46} ${166 + Math.abs(i - 2.5) * 8}q${-14 + i * 5} 34 ${-6 + i * 2} 64`,
          stripe,
          15,
        ),
      ) +
      oval(322, 236, 82, 70, '#43302a') +
      path('#43302a', 'M256 196L262 120L314 172ZM336 170L384 118L394 196Z') +
      path('#e8a0a0', 'M268 180L271 142L298 170ZM350 168L376 140L382 182Z') +
      line('M306 172v22M324 170v26M342 172v22', stripe, 9) +
      oval(318, 268, 42, 28, '#fff8ef') +
      path('#f28b95', 'M308 254h20l-10 11Z') +
      line('M270 240q14 12 28 0M338 240q14 12 28 0', '#120d0c', 6) +
      line(
        'M250 262l-52-10M250 272l-54 6M386 262l52-10M386 272l54 6',
        '#fff',
        3,
      ) +
      line('M690 250q90 -20 70 -96q-10 -36 -44 -20', '#43302a', 32) +
      line('M745 210l28 6M756 166l26 -8', stripe, 11) +
      `<g font-family="Titan One,Arial,sans-serif" fill="#fff" opacity=".9"><text x="430" y="118" font-size="40">z</text><text x="462" y="84" font-size="54">z</text><text x="506" y="48" font-size="70">Z</text></g>` +
      // the corridors
      carton(0, 236, 250, 160) +
      carton(40, 150, 170, 92, '#c98b4d') +
      carton(720, 224, 240, 176) +
      carton(770, 130, 150, 98, '#c98b4d') +
      carton(300, 316, 150, 92, '#e0a968') +
      carton(556, 316, 150, 92, '#cd9150') +
      path(lane.url, 'M0 396H960V540H0Z') +
      path('#e8b678', 'M330 408H680L860 540H140Z') +
      carton(-30, 372, 190, 190, '#dfa765') +
      carton(806, 372, 200, 190, '#dfa765') +
      // a door for cats, half open
      box(842, 440, 96, 110, '#2a1a16', 40) +
      path('#f6d39b', 'M846 452L900 436V552H846Z') +
      kart(306, 508, 1.3, '#22b66a', ['#2dd47f', '#2dd47f', '#2dd47f'], 8) +
      kart(668, 492, 1.12, '#ff9a1f', ['#ffae2f'], -9) +
      // the paw, from behind the boxes
      line('M560 -20Q566 66 610 116', '#43302a', 84) +
      line('M548 26l56 -16M566 70l58 -24', stripe, 14) +
      oval(624, 140, 52, 46, '#fffaf3') +
      line('M602 172v-16M624 178v-18M646 172v-16', '#d8c6b8', 5),
  )
}

function globe(x: number, r: number, sky: string, town: string) {
  return group(
    x,
    262,
    r / 100,
    `<clipPath id="arc${made}"><circle r="97"/></clipPath>` +
      box(-74, 78, 148, 34, '#5a2c1e', 10) +
      box(-84, 100, 168, 20, '#7b4027', 8) +
      box(-60, 84, 120, 8, '#e9b354', 4) +
      `<circle r="100" fill="${sky}"/><g clip-path="url(#arc${made++})">${town}</g>` +
      `<circle r="100" fill="none" stroke="#dff4ff" stroke-width="5" opacity=".85"/>` +
      line('M-78 -36Q-62 -72 -30 -84', '#fff', 9, 'opacity=".85"') +
      repeat(16, (i) =>
        oval(
          Math.cos(i * 2.4) * (24 + i * 4.4),
          Math.sin(i * 2.4) * (24 + i * 4.4),
          2.6,
          2.6,
          '#fff',
        ),
      ),
  )
}
const door = (x: number, y: number, c: string) =>
  oval(x, y, 15, 23, c) + oval(x, y, 9, 16, '#fff', 'opacity=".75"')

function mantel() {
  const room = blend('#31110f', '#7e2b1c', '#c65a26')
  const shelf = blend('#a9633a', '#5b2c18')
  return picture(
    room.def + shelf.def,
    box(0, 0, W, 540, room.url) +
      repeat(9, (i) =>
        repeat(12, (j) =>
          box(
            j * 86 - (i % 2) * 43,
            i * 44,
            82,
            40,
            (i + j) % 3 ? '#8a3a2766' : '#a14b3166',
            3,
          ),
        ),
      ) +
      repeat(26, (i) =>
        oval(
          i * 38 + 8,
          40 + Math.sin(i * 0.62) * 15,
          7,
          7,
          ['#ffdb4d', '#ff5d5d', '#58d9ff', '#6be675'][i % 4],
        ),
      ) +
      box(0, 372, W, 40, shelf.url) +
      box(0, 366, W, 12, '#d08a54') +
      globe(
        232,
        186,
        '#8fc9ec',
        // Snoqualmie and its falls on the left, an orange as big as a house in
        // Lindsay on the right.
        path('#5f7fb4', 'M-10 20L26 -26L48 4L72 -30L110 14V60H-10Z') +
          path('#e9f4ff', 'M17 -14L26 -26L36 -12ZM62 -16L72 -30L82 -14Z') +
          path('#4d6a72', 'M-110 -30Q-70 -62 -34 -34L-16 40H-110Z') +
          path('#eefaff', 'M-68 -46H-46L-40 40H-74Z') +
          path('#eaf2ff', 'M-110 38Q0 22 110 38V110H-110Z') +
          pine(-84, 44, 0.5, true) +
          pine(-22, 42, 0.56, true) +
          box(26, -6, 30, 44, '#c9713b', 3) +
          box(36, -6, 10, 44, '#fff3dc') +
          oval(41, -28, 27, 25, '#ff8c1e') +
          path('#3f9a4a', 'M41 -52Q56 -66 66 -54Q54 -46 41 -52Z') +
          orangeTree(82, 46, 0.4) +
          door(-8, 58, '#2fd45f') +
          door(66, 60, '#ff3b3b'),
      ) +
      globe(
        728,
        186,
        '#ffc79a',
        // The beach of Long Beach on the left, the Golden Gate on the right.
        path('#8a86b8', 'M20 20V-6H32V-22H42V-2H54V-30H62V4H78V-14H88V20Z') +
          path('#1f9fc6', 'M-110 14H110V50H-110Z') +
          repeat(4, (i) =>
            line(
              `M-66 -18L${-66 + Math.cos((i * Math.PI) / 4) * 34} ${-18 + Math.sin((i * Math.PI) / 4) * 34}M-66 -18L${-66 - Math.cos((i * Math.PI) / 4) * 34} ${-18 - Math.sin((i * Math.PI) / 4) * 34}`,
              '#fff',
              2.5,
            ),
          ) +
          '<circle cx="-66" cy="-18" r="34" fill="none" stroke="#ff5e8b" stroke-width="5"/>' +
          line('M-66 -18L-82 34M-66 -18L-50 34', '#ff5e8b', 4) +
          path('#ffe0a0', 'M-110 36Q-40 24 14 42V110H-110Z') +
          path('#f1edff', 'M110 34Q50 26 -6 44L-20 110H110Z') +
          line('M-34 34H104', '#e2512e', 6) +
          line('M-34 32Q2 -50 4 -50Q35 10 66 -50Q80 0 104 30', '#e2512e', 4) +
          line('M4 -54V44M66 -54V44', '#e2512e', 9) +
          door(-44, 60, '#ff3b3b') +
          door(38, 64, '#2f86ff'),
      ) +
      path(
        '#ff8c1e',
        'M150 540Q190 440 250 474Q270 414 330 462Q360 430 420 540Z',
      ) +
      path('#ffd23d', 'M204 540Q230 480 268 500Q300 456 336 540Z') +
      ['#e23c4d', '#2e9e63', '#e23c4d', '#2e9e63']
        .map(
          (c, i) =>
            path(
              c,
              `M${500 + i * 112} 416h58v70q0 34 -36 34q-34 0 -30 -24q4 -14 8 -20Z`,
            ) + box(494 + i * 112, 406, 70, 22, '#fff', 9),
        )
        .join('') +
      kart(480, 372, 0.92, '#ff3a50', ['#ff3f58', '#ff3f58'], -4),
  )
}

const scenes: Record<ArenaKey, () => string> = { park, fort, mantel }

export const arenaScene = (key: ArenaKey) => scenes[key]()

/** What the setup screen says about each arena. */
export const arenas: Record<
  ArenaKey,
  { name: string; place: string; tease: string; color: string }
> = {
  park: {
    name: 'Balloon Park',
    place: 'Small and wild',
    tease: 'Ramps, a bridge and nowhere to hide',
    color: '#8ff0a4',
  },
  fort: {
    name: 'Jojo’s Box Fort',
    place: 'The maze',
    tease: 'Blind corners, secret doors, and do not wake the cat',
    color: '#ffc685',
  },
  mantel: {
    name: 'The Mantelpiece',
    place: 'Two snow globes',
    tease: 'Leap from town to town through the portals',
    color: '#ffb0a0',
  },
}
