// One picture for each Grand Prix course, drawn for a 16:9 frame. Cards crop
// the top and the bottom, so the story sits in the middle band. To use a
// screenshot instead, return an <img class="scene"> from its function.
import { drivers } from '../../packages/contracts/drivers'
import type { GpKey } from './gp-courses'
import {
  blossom,
  disk,
  group,
  orangeTree,
  palm,
  path,
  pine,
  repeat,
} from './postcards'

let made = 0
/** A blend that no other picture on the page shares its name with. */
function blend(...stops: string[]) {
  const id = 'gpa' + made++
  return {
    url: `url(#${id})`,
    def: (x2 = 0, y2 = 1) =>
      `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
        .map((s, i) => {
          const [color, at] = s.split(' ')
          return `<stop offset="${at ?? i / (stops.length - 1)}" stop-color="${color}"/>`
        })
        .join('')}</linearGradient>`,
  }
}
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
const line = (d: string, color: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  c: string,
  more = '',
) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`
const cloud = (
  x: number,
  y: number,
  s: number,
  c = '#fff',
  under = '#d5e9ff',
) =>
  group(
    x,
    y,
    s,
    path(
      under,
      'M-92 10Q-96 -16 -64 -18Q-56 -48 -22 -44Q0 -74 36 -52Q66 -62 74 -28Q104 -28 100 10Z',
    ) +
      path(
        c,
        'M-92 4Q-92 -20 -64 -20Q-56 -50 -22 -46Q0 -76 36 -54Q66 -62 72 -32Q50 -36 40 -18Q14 -34 -4 -10Q-34 -22 -46 -2Q-72 -12 -92 4Z',
      ),
  )

/** A driver seen from behind. `lean` tips the kart, `wing` opens the glider. */
function racer(
  x: number,
  y: number,
  s: number,
  seat: number,
  lean = 0,
  wing = false,
) {
  const { color } = drivers[seat]
  const dark = ['#a5182c', '#1449a8', '#b06b00', '#067a5c'][seat]
  const ears = [
    'M-19 -58L-22 -84L-5 -70ZM19 -58L22 -84L5 -70Z',
    'M-15 -64Q-25 -104 -12 -104Q-2 -100 -4 -68ZM15 -64Q25 -104 12 -104Q2 -100 4 -68Z',
    'M-22 -66a9 9 0 1 1 14 -9ZM22 -66a9 9 0 1 0 -14 -9Z',
    'M-18 -62L-28 -84L-6 -71ZM18 -62L28 -84L6 -71ZM-5 -72L0 -90L5 -72Z',
  ][seat]
  const glider = wing
    ? line('M-20 -36L-52 -112M20 -36L52 -112', '#22305c', 3) +
      path(
        dark,
        'M0 -152Q-86 -156 -138 -96Q-92 -118 -62 -104Q-30 -124 0 -112Q30 -124 62 -104Q92 -118 138 -96Q86 -156 0 -152Z',
      ) +
      path(
        color,
        'M0 -156Q-86 -160 -138 -100Q-92 -128 -62 -116Q-30 -134 0 -124Q30 -134 62 -116Q92 -128 138 -100Q86 -160 0 -156Z',
      ) +
      path(
        '#fff',
        'M-24 -155Q-34 -140 -32 -128L-8 -124Q-10 -142 -6 -156ZM24 -155Q34 -140 32 -128L8 -124Q10 -142 6 -156Z',
      )
    : ''
  return `<g transform="translate(${x} ${y}) rotate(${lean}) scale(${s})">
 ${wing ? '' : oval(0, 4, 56, 8, '#0a163566')}
 ${glider}
 ${path(ears.length ? dark : dark, ears)}
 ${box(-46, -30, 20, 34, '#141d3b', 7)}${box(26, -30, 20, 34, '#141d3b', 7)}
 ${box(-43, -27, 5, 28, '#3c4a78', 2)}${box(29, -27, 5, 28, '#3c4a78', 2)}
 ${path(dark, 'M-30 -4L-34 -30Q-30 -42 -14 -42H14Q30 -42 34 -30L30 -4Q0 6 -30 -4Z')}
 ${path(color, 'M-31 -16L-32 -30Q-28 -42 -14 -42H14Q28 -42 32 -30L31 -16Q0 -8 -31 -16Z')}
 ${path('#fff', 'M-6 -42H6L8 -13Q0 -11 -8 -13Z')}
 ${box(-22, -8, 11, 8, '#22305c', 3)}${box(11, -8, 11, 8, '#22305c', 3)}
 ${disk(-16.5, -4, 3, '#ffd34a')}${disk(16.5, -4, 3, '#ffd34a')}
 ${disk(0, -56, 22, dark)}${disk(-1, -58, 21, color)}
 ${path('#fff', 'M-6 -79Q0 -81 6 -79L7 -37Q0 -35 -7 -37Z')}
 ${path('#ffffff66', 'M-17 -66Q-14 -76 -8 -77L-9 -62Q-13 -60 -17 -66Z')}
 </g>`
}

const frame = (defs: string, body: string) =>
  `<svg class="scene" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`

function falls() {
  const sky = blend('#1673c4', '#5cc4ee .6', '#d6f7ff')
  const water = blend('#ffffff', '#9be8f5 .35', '#46bfe0 .8', '#e9fdff')
  const river = blend('#38c6da', '#0a7fa8')
  const cliff = blend('#5d6a68', '#2c3f4b')
  const near = blend('#1d6f63', '#0b3f4a')
  return frame(
    sky.def() + water.def() + river.def() + cliff.def() + near.def(),
    box(0, 0, 960, 540, sky.url) +
      disk(96, 128, 130, '#fff6c81f') +
      disk(96, 128, 74, '#fff3b04f') +
      disk(96, 128, 46, '#fffbe2') +
      cloud(214, 82, 0.6) +
      cloud(452, 92, 0.7) +
      cloud(860, 92, 0.95) +
      path(
        '#7fb6d9',
        'M0 230L90 150L150 190L250 108L330 180L400 150L520 220L700 120L790 186L880 140L960 200V400H0Z',
      ) +
      path(
        '#f4fdff',
        'M214 138L250 108L296 150L272 146L262 160L246 140L232 154ZM664 142L700 120L742 152L716 148L702 160L690 146ZM66 170L90 150L118 170L96 172Z',
      ) +
      path('#3f8f8c', 'M0 262Q160 200 320 244T640 220T960 236V420H0Z') +
      repeat(26, (i) =>
        pine(
          i * 38 - 8,
          272 + ((i * 29) % 18),
          0.46 + ((i * 13) % 5) / 26,
          false,
        ),
      ) +
      // The cliff, the lodge on top of it, and the falls.
      path(
        cliff.url,
        'M420 540V262L470 244L520 250L560 232H742L790 246L842 238L900 262L960 252V540Z',
      ) +
      path(
        '#7d8b86',
        'M420 262L470 244L520 250L560 232L548 300L520 280L500 340L470 290L446 330ZM742 232L790 246L842 238L900 262L880 320L852 276L826 350L796 288L770 330Z',
      ) +
      path(
        '#4fae57',
        'M412 266Q470 236 528 248L560 230L548 244L520 260L470 256Z',
      ) +
      path(
        '#4fae57',
        'M742 230L800 242L850 234L960 250V266L896 270L842 250L790 258L748 246Z',
      ) +
      group(
        846,
        236,
        1,
        box(-52, -40, 104, 42, '#8d5a3a', 3) +
          repeat(6, (i) => box(-46 + i * 17, -30, 9, 14, '#ffe58a', 1)) +
          path('#5a3a33', 'M-64 -38L-34 -68H34L64 -38Z') +
          path('#7c5142', 'M-34 -68H34L46 -54H-46Z') +
          path('#c99b63', 'M-12 2V-46L0 -58L12 -46V2Z') +
          box(-6, -18, 12, 20, '#4a2c2d', 1),
      ) +
      pine(772, 250, 0.78, true) +
      pine(930, 262, 0.95, true) +
      pine(448, 262, 0.8, true) +
      pine(494, 256, 0.62, true) +
      path(
        water.url,
        'M566 230Q650 218 738 230Q744 300 752 470H548Q560 320 566 230Z',
      ) +
      repeat(9, (i) =>
        line(
          `M${580 + i * 18} ${234 - (i % 3)}Q${576 + i * 19} ${330 + (i % 2) * 20} ${566 + i * 21} ${450 - (i % 4) * 14}`,
          i % 2 ? '#ffffffcc' : '#59c5e0aa',
          i % 3 ? 4 : 7,
        ),
      ) +
      // Rainbow in the spray.
      ['#ff6b7f', '#ffc94d', '#8be86a', '#58c8ff']
        .map((c, i) =>
          line(
            `M452 470A${188 - i * 9} ${188 - i * 9} 0 0 1 ${828 - i * 18} 470`,
            c,
            9,
            `opacity=".42" transform="translate(${i * 9} 0)"`,
          ),
        )
        .join('') +
      path(river.url, 'M0 420Q240 392 460 424T960 408V540H0Z') +
      path(
        '#bdeef8',
        'M456 486Q446 452 486 450Q492 414 534 424Q552 388 594 408Q622 380 656 404Q694 376 722 408Q764 392 778 430Q822 424 826 456Q866 458 852 490Q660 512 456 486Z',
      ) +
      path(
        '#fff',
        'M476 474Q474 456 500 456Q510 426 542 436Q560 402 598 420Q626 394 656 416Q692 390 718 420Q756 406 768 440Q806 436 812 462Q838 466 832 478Q770 462 726 470Q690 446 650 464Q600 450 566 468Q520 460 476 474Z',
      ) +
      repeat(9, (i) =>
        line(
          `M${(i * 131) % 900} ${470 + ((i * 37) % 60)}q28 -12 56 0t56 0`,
          '#d9fbffb0',
          5,
        ),
      ) +
      // A salmon on its way up.
      `<g transform="translate(404 366) rotate(-34)">
 ${path('#d8463f', 'M-62 0Q-20 -30 36 -14Q58 -6 64 2Q52 14 30 16Q-22 24 -62 0Z')}
 ${path('#ff9a78', 'M-46 4Q-10 24 34 14Q52 12 62 3Q30 2 -46 4Z')}
 ${path('#a82f35', 'M-56 0L-92 -24L-82 2L-90 26ZM-10 -20L10 -36L18 -17Z')}
 ${disk(46, -3, 5, '#fff')}${disk(47, -3, 2.6, '#1b2344')}
 ${line('M30 -10Q24 2 30 12', '#a82f35', 3)}</g>` +
      repeat(8, (i) =>
        disk(
          352 + ((i * 41) % 90),
          398 + ((i * 23) % 40),
          4 + (i % 3) * 2,
          '#eefdff',
        ),
      ) +
      racer(300, 300, 0.94, 0, -9, true) +
      path(
        near.url,
        'M0 540V452Q70 430 150 470T320 540ZM960 540V440Q880 446 830 492T700 540Z',
      ) +
      pine(44, 512, 2.7, true) +
      pine(132, 536, 1.9, true) +
      pine(904, 530, 2.5, true) +
      pine(820, 548, 1.5, true),
  )
}

/** An orange as big as a house. */
const orange = (x: number, y: number, r: number, turn = 0, frost = false) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${r / 60})">
 ${disk(0, 0, 60, '#d9530a')}${disk(-4, -5, 54, '#ff8a12')}
 ${path('#ffb02e', 'M-48 -8Q-44 -48 -4 -52Q20 -50 34 -34Q-8 -40 -26 -12Q-40 8 -40 18Q-50 8 -48 -8Z')}
 ${oval(-26, -30, 11, 7, '#ffe6a3', 'transform="rotate(-38 -26 -30)"')}
 ${repeat(11, (i) => disk(-8 + ((i * 37) % 52), -20 + ((i * 29) % 58), 2, '#d9530a88'))}
 ${path('#3d7d34', 'M-4 -56Q-2 -70 6 -76L12 -72Q6 -66 6 -56Z')}
 ${path('#6cc04a', 'M8 -66Q30 -92 56 -80Q42 -56 8 -66Z')}
 ${line('M14 -68Q30 -76 46 -78', '#3d7d34', 2.5)}
 ${frost ? path('#eefaff', 'M-34 -46Q0 -70 34 -48Q30 -36 20 -42Q14 -28 4 -40Q-6 -26 -14 -40Q-24 -30 -34 -46Z') : ''}</g>`

function lindsay() {
  const sky = blend('#ff8f45', '#ffc46b .45', '#a9dcf4 .85', '#e8f7ff')
  const field = blend('#b8cf49', '#6f9d3b')
  const road = blend('#7a6a78', '#4a4664')
  const snow = blend('#f6fcff', '#bfe0f3')
  return frame(
    sky.def(1, 0) + field.def() + road.def() + snow.def(),
    box(0, 0, 960, 540, sky.url) +
      disk(210, 170, 140, '#fff0ae33') +
      disk(210, 170, 88, '#fff3b966') +
      disk(210, 170, 56, '#fffbdc') +
      cloud(420, 82, 0.86, '#fff3da', '#ffd49a') +
      cloud(60, 90, 0.6, '#fff0cf', '#ffc985') +
      cloud(720, 78, 1.05, '#fff', '#c3def0') +
      cloud(900, 108, 0.9, '#fff', '#c3def0') +
      path('#c9795e', 'M0 262L120 196L210 236L330 178L440 240L560 192V360H0Z') +
      path('#8fb4d6', 'M520 230L620 178L710 226L820 164L960 236V360H470Z') +
      path(
        '#fff',
        'M584 198L620 178L656 200L634 200L622 212L608 198ZM776 190L820 164L866 192L840 190L822 206L804 190Z',
      ) +
      path(field.url, 'M0 292Q300 250 600 282L560 540H0Z') +
      path(snow.url, 'M560 280Q780 250 960 286V540H500Z') +
      // Rows of trees, green on one side and white with frost on the other.
      repeat(3, (row) =>
        repeat(7, (i) => {
          const s = 0.62 + row * 0.42
          const x = 26 + i * (62 + row * 12) - row * 22
          const y = 306 + row * 42
          return x < 400 - row * 40 ? orangeTree(x, y, s) : ''
        }),
      ) +
      repeat(3, (row) =>
        repeat(5, (i) => {
          const s = 0.62 + row * 0.42
          const x = 640 + i * (68 + row * 14) + row * 30
          const y = 306 + row * 42
          return (
            orangeTree(x, y, s) +
            group(
              x,
              y,
              s,
              path(
                '#f3fbff',
                'M-26 -30L-20 -48L-4 -57L15 -55L25 -36L16 -41L8 -30L0 -42L-8 -31L-16 -39Z',
              ),
            )
          )
        }),
      ) +
      path(road.url, 'M150 540Q360 420 452 300L520 300Q640 420 900 540Z') +
      path('#ffeec4', 'M150 540Q360 420 452 300H458Q376 420 186 540Z') +
      path('#f1fbff', 'M900 540Q640 420 520 300H514Q624 420 862 540Z') +
      path(
        '#ffe27a',
        'M486 312H490L494 344H484ZM483 362H497L502 402H480ZM478 424H505L513 482H470ZM466 508H518L526 540H458Z',
      ) +
      // The railway crossing.
      group(
        774,
        372,
        1.3,
        box(-6, -100, 12, 104, '#564464', 2) +
          `<g stroke="#fffaf0" stroke-width="17" stroke-linecap="square"><path d="M-46 -132L46 -92M46 -132L-46 -92"/></g>` +
          box(-40, -70, 80, 30, '#37294f', 14) +
          disk(-20, -55, 11, '#ff4a48') +
          disk(20, -55, 11, '#8d2038') +
          disk(-23, -58, 4, '#ffd1c8') +
          path(
            '#f3fbff',
            'M-52 -142L-38 -146L-28 -136L-40 -136ZM40 -146L54 -140L46 -132L34 -136ZM-40 -70Q0 -82 40 -70L36 -64L28 -56L22 -66L10 -62L2 -66L-10 -60L-18 -66L-30 -60Z',
          ),
      ) +
      racer(420, 470, 1.02, 2, -6) +
      line('M330 300Q392 214 446 260', '#fff8', 7, 'stroke-dasharray="2 18"') +
      oval(566, 402, 62, 12, '#1f1c4a55') +
      orange(566, 338, 66, 18) +
      orange(322, 236, 44, -24) +
      orange(676, 214, 38, 30, true) +
      repeat(34, (i) =>
        disk(
          560 + ((i * 97) % 400),
          60 + ((i * 61) % 430),
          2.4 + (i % 3) * 1.5,
          '#ffffffe0',
        ),
      ) +
      orangeTree(38, 552, 3.1) +
      group(
        930,
        560,
        3,
        orangeTree(0, 0, 1) +
          path(
            '#f3fbff',
            'M-26 -30L-20 -48L-4 -57L15 -55L25 -36L16 -41L8 -30L0 -42L-8 -31L-16 -39Z',
          ),
      ),
  )
}

const lantern = (x: number, y: number, s: number, c = '#ff4a56') =>
  group(
    x,
    y,
    s,
    disk(0, 0, 30, '#ffd87a22') +
      box(-6, -20, 12, 5, '#3b2346', 1) +
      oval(0, 0, 16, 17, c) +
      oval(0, 0, 8, 17, '#ffd27c66') +
      box(-6, 15, 12, 5, '#3b2346', 1) +
      line('M0 20V30', '#ffce5a', 3),
  )

function francisco() {
  const sky = blend('#4b3bb3', '#b368d8 .4', '#ff9dbb .72', '#ffd9b0')
  const fog = blend('#ffffff', '#ffe3ee')
  const stone = blend('#ffffff', '#cdbce4')
  const bridge = '#e8452f'
  return frame(
    sky.def() + fog.def() + stone.def(1, 0),
    box(0, 0, 960, 540, sky.url) +
      repeat(28, (i) =>
        disk((i * 137) % 960, (i * 53) % 190, 1.4 + (i % 3) * 0.7, '#fffc'),
      ) +
      disk(700, 206, 110, '#fff1c933') +
      disk(700, 206, 62, '#fff4d6') +
      path('#8a5bb8', 'M560 330Q700 236 820 282T960 258V420H500Z') +
      // The Golden Gate, wading through the fog.
      line(
        'M470 306Q560 292 588 118Q704 330 826 118Q856 262 960 284',
        bridge,
        6,
      ) +
      repeat(9, (i) => {
        const x = 606 + i * 25
        const u = (x - 707) / 119
        const y = 224 - (1 - u * u) * 0 - 106 + (1 - u * u) * 106
        return line(`M${x} ${y + 2}V304`, '#ff7b5c', 2)
      }) +
      path('#c4321f', 'M440 300H960V314H440Z') +
      path(bridge, 'M440 300H960V306H440Z') +
      [588, 826]
        .map(
          (x) =>
            box(x - 17, 106, 11, 260, bridge) +
            box(x + 6, 106, 11, 260, '#c4321f') +
            box(x - 20, 104, 40, 9, '#ff6a4b') +
            box(x - 14, 150, 28, 11, bridge) +
            box(x - 14, 200, 28, 11, bridge) +
            box(x - 14, 252, 28, 11, bridge),
        )
        .join('') +
      path(
        fog.url,
        'M400 352Q450 306 520 332Q566 292 636 326Q700 294 764 328Q830 296 890 330Q930 312 960 326V460H400Z',
      ) +
      path('#7a5bb0', 'M400 430Q560 392 760 414T960 404V540H400Z') +
      path('#5d3f96', 'M400 470Q620 428 960 446V540H400Z') +
      repeat(9, (i) =>
        line(
          `M${600 + ((i * 97) % 330)} ${424 + i * 11}h${22 + ((i * 17) % 34)}`,
          '#ffc9de77',
          4,
        ),
      ) +
      // Painted ladies on their hill.
      path('#51307f', 'M0 540V350Q170 310 380 356L520 540Z') +
      ['#ff9fb3', '#8fd6e8', '#ffe08a', '#b9e59a', '#f3b0e6']
        .map((c, i) =>
          group(
            38 + i * 66,
            372 + i * 4,
            1,
            box(-30, -96, 60, 100, c) +
              path('#fff', 'M-34 -94L0 -138L34 -94Z') +
              path(c, 'M-24 -98L0 -128L24 -98Z') +
              disk(0, -108, 6, '#4b2c6b') +
              box(-22, -82, 18, 28, '#fff', 2) +
              box(-19, -79, 12, 22, '#ffe9a3', 1) +
              box(5, -82, 18, 28, '#fff', 2) +
              box(8, -79, 12, 22, '#4b2c6b', 1) +
              box(-34, -48, 68, 6, '#fff') +
              box(-20, -36, 16, 26, '#fff', 2) +
              box(-17, -33, 10, 20, '#ffe9a3', 1) +
              box(8, -36, 16, 40, '#6d3c8f', 2),
          ),
        )
        .join('') +
      path('#6b4694', 'M0 372Q190 360 400 392L560 540H0Z') +
      // The Peace Pagoda, with the road winding up it.
      group(
        452,
        470,
        1.16,
        path('#3b2a68', 'M-110 10H110L92 -10H-92Z') +
          path(stone.url, 'M-96 -8H96L88 -26H-88Z') +
          // Five storeys of red pillars and lamplight under dark roofs.
          repeat(5, (i) => {
            const y = -76 - i * 46
            const w = 92 - i * 11
            const b = w * 0.66
            return (
              box(-b, y, b * 2, 52, '#8e1f35') +
              box(-b, y + 10, b * 2, 26, '#ffcf6b') +
              repeat(7, (n) =>
                box(-b + (n * (b * 2 - 5)) / 6, y, 5, 52, '#e23d36'),
              ) +
              box(-b - 6, y + 34, b * 2 + 12, 6, '#ff6a4b') +
              path(
                '#5a1c46',
                `M${-w} ${y + 4}Q${-w * 0.5} ${y - 6} ${-w * 0.36} ${y - 22}H${w * 0.36}Q${w * 0.5} ${y - 6} ${w} ${y + 4}Z`,
              ) +
              path(
                '#7d2a55',
                `M${w * 0.1} ${y - 22}H${w * 0.36}Q${w * 0.5} ${y - 6} ${w} ${y + 4}H${w * 0.3}Z`,
              ) +
              path(
                '#ffb83e',
                `M${-w - 3} ${y + 1}H${w + 3}L${w - 3} ${y + 8}H${-w + 3}Z`,
              )
            )
          }) +
          path('#ffd45e', 'M-7 -280H7L2 -352H-2Z') +
          repeat(4, (i) => oval(0, -310 - i * 9, 9 - i * 1.6, 2.6, '#ffc02e')) +
          disk(0, -354, 5, '#ffe58d'),
      ) +
      line(
        'M250 520Q360 512 470 486Q612 448 520 420Q400 398 372 372Q362 340 470 340Q560 338 536 306Q500 290 452 282',
        '#2f2358',
        34,
      ) +
      line(
        'M250 520Q360 512 470 486Q612 448 520 420Q400 398 372 372Q362 340 470 340Q560 338 536 306Q500 290 452 282',
        '#ff6d9d',
        27,
      ) +
      line(
        'M250 520Q360 512 470 486Q612 448 520 420Q400 398 372 372Q362 340 470 340Q560 338 536 306Q500 290 452 282',
        '#5a4a92',
        21,
      ) +
      line(
        'M250 520Q360 512 470 486Q612 448 520 420Q400 398 372 372Q362 340 470 340Q560 338 536 306Q500 290 452 282',
        '#fff3c9',
        2.6,
        'stroke-dasharray="12 14"',
      ) +
      racer(404, 516, 0.66, 3, 4) +
      racer(708, 236, 0.86, 1, 9, true) +
      line('M0 110Q200 176 392 96', '#3b2346', 3) +
      [40, 104, 170, 236, 302, 360]
        .map((x, i) =>
          lantern(
            x,
            [140, 160, 170, 166, 148, 126][i],
            0.92,
            i % 2 ? '#ffb23e' : '#ff4a56',
          ),
        )
        .join('') +
      blossom(48, 566, 4) +
      blossom(884, 570, 3.9) +
      repeat(24, (i) =>
        group(
          (i * 173) % 960,
          (i * 89) % 520,
          1,
          `<path transform="rotate(${(i * 47) % 180})" d="M0 -6Q7 0 0 6Q-7 0 0 -6Z" fill="${i % 3 ? '#ffc4d8' : '#fff1f5'}"/>`,
        ),
      ),
  )
}

function longbeach() {
  const sky = blend('#3a1c8c', '#c03fa8 .42', '#ff7d6e .72', '#ffd27a')
  const sun = blend('#fff07a', '#ff8a5c .6', '#ff3f8c')
  const sea = blend('#ff9f8a', '#3a5fc0 .35', '#123a8c')
  const wave = blend('#7ff3ee', '#17b3cf .4', '#0b5fae')
  return frame(
    sky.def() + sun.def() + sea.def() + wave.def(),
    box(0, 0, 960, 540, sky.url) +
      repeat(20, (i) =>
        disk((i * 149) % 960, (i * 47) % 120, 1.2 + (i % 3) * 0.7, '#fffc'),
      ) +
      disk(392, 250, 172, '#ffd27a24') +
      disk(392, 250, 132, sun.url) +
      repeat(5, (i) => box(250, 262 + i * 22, 284, 4 + i * 2.2, '#d04a9a')) +
      box(0, 336, 960, 204, sea.url) +
      repeat(14, (i) =>
        line(
          `M${280 + ((i * 71) % 240)} ${346 + i * 9}h${26 + ((i * 31) % 50)}`,
          '#ffe3a288',
          4,
        ),
      ) +
      // The Queen Mary at her pier.
      group(
        250,
        352,
        1.06,
        path('#12153a', 'M-236 -44L-210 34H214L262 -62L150 -44Z') +
          path('#23285c', 'M-236 -44L150 -44L262 -62L254 -46L150 -30H-230Z') +
          path('#c93345', 'M-215 18H221L214 34H-210Z') +
          path('#fff', 'M-228 -46L-228 -52H150L262 -70V-62L150 -44H-228Z') +
          path(
            '#fdf6ea',
            'M-188 -52V-76H138V-52ZM-160 -76V-98H112V-76ZM-128 -98V-116H80V-98ZM52 -116V-130H88L96 -98H52Z',
          ) +
          path(
            '#dccfe0',
            'M-188 -58H138V-52H-188ZM-160 -82H112V-76H-160ZM-128 -103H80V-98H-128Z',
          ) +
          repeat(21, (i) => box(-180 + i * 15, -70, 8, 8, '#4a3a78', 1)) +
          repeat(17, (i) => box(-152 + i * 15.4, -92, 8, 8, '#ffd985', 1)) +
          repeat(24, (i) => disk(-214 + i * 17, -22, 3.4, '#ffd985')) +
          [-92, -26, 40]
            .map((x) =>
              group(
                x,
                -116,
                1,
                path('#f04e33', 'M-17 0L-9 -72H19L13 0Z') +
                  path('#c2331f', 'M4 0L10 -72H19L13 0Z') +
                  path('#1a1838', 'M-9 -72H19L18 -56H-11Z'),
              ),
            )
            .join('') +
          line('M-170 -96V-176M124 -76V-170', '#3b2a55', 4) +
          line(
            'M-170 -172L-92 -186L40 -186L124 -168L262 -66M-170 -172L-232 -50',
            '#ffe5ad',
            1.6,
          ) +
          repeat(14, (i) =>
            disk(
              -162 + i * 21,
              -174 - Math.sin((i / 13) * 3.1) * 11,
              3,
              '#fff2b5',
            ),
          ),
      ) +
      racer(410, 196, 0.8, 0, 8, true) +
      // A wave to drive through.
      path(
        '#0b4b98',
        'M470 540Q560 500 588 420Q620 210 790 136Q900 96 960 128V540Z',
      ) +
      path(
        wave.url,
        'M520 540Q612 480 628 396Q650 226 796 156Q900 116 960 150V540Z',
      ) +
      path(
        '#0a3f86',
        'M688 470Q646 330 742 254Q822 196 906 262Q956 306 960 380V470Q820 520 688 470Z',
      ) +
      path(
        '#0e6fb5',
        'M712 462Q676 340 758 276Q826 230 896 286Q936 322 938 388Q930 470 712 462Z',
      ) +
      path(
        '#6fe9ec',
        'M742 254Q822 196 906 262Q956 306 960 380V300Q930 214 838 208Q762 212 742 254Z',
      ) +
      repeat(7, (i) =>
        line(
          `M${640 + i * 16} ${440 - i * 6}Q${650 + i * 18} ${286 - i * 8} ${786 + i * 20} ${190 + i * 6}`,
          '#d2fdff66',
          4,
        ),
      ) +
      path(
        '#fff',
        'M772 150Q800 118 846 122Q884 98 926 116L960 112V152Q940 150 930 168Q906 152 890 174Q866 156 846 178Q826 164 806 184Q784 176 762 200Q734 214 716 246Q700 268 690 300Q676 292 684 268Q666 262 682 240Q676 222 704 214Q710 186 740 184Q746 160 772 150Z',
      ) +
      path(
        '#cdf6ff',
        'M716 246Q734 214 762 200Q784 176 806 184Q826 164 846 178Q866 156 890 174Q906 152 930 168L960 160V152Q940 142 926 158Q904 142 886 160Q864 146 844 164Q822 152 802 170Q778 164 756 186Q726 204 716 246Z',
      ) +
      repeat(15, (i) =>
        disk(
          652 + ((i * 53) % 260),
          176 + ((i * 67) % 130),
          3 + (i % 4) * 1.8,
          '#f4ffff',
        ),
      ) +
      racer(806, 448, 1.18, 1, -13) +
      path(
        '#eafcff',
        'M700 470Q760 440 800 456Q850 436 960 462V494Q820 480 700 500Z',
      ) +
      path('#ffd38a', 'M0 540V470Q170 440 330 482T560 540Z') +
      path('#ffeab8', 'M0 482Q170 446 330 486L320 494Q160 462 0 496Z') +
      palm(66, 540, 3.6) +
      palm(178, 552, 2.6) +
      group(
        286,
        452,
        0.86,
        box(-5, 0, 10, 88, '#3a1a5c') +
          box(
            -58,
            -66,
            116,
            74,
            '#22124f',
            16,
            'stroke="#46f5ef" stroke-width="5"',
          ) +
          `<text x="0" y="-36" text-anchor="middle" font-family="Racing Sans One,sans-serif" font-size="27" fill="#ff7fc0">RETRO</text><text x="0" y="-8" text-anchor="middle" font-family="Racing Sans One,sans-serif" font-size="29" fill="#ffe25a">ROW</text>`,
      ),
  )
}

function segundo() {
  const sky = blend('#0b57c4', '#46b2f5 .6', '#d8f3ff')
  const hull = blend('#ffffff', '#dfeefa .55', '#93b3d6')
  const tar = blend('#5c6f94', '#36446a')
  return frame(
    sky.def() + hull.def() + tar.def(),
    box(0, 0, 960, 540, sky.url) +
      line('M0 60Q300 96 620 20', '#ffffff66', 9) +
      line('M0 82Q300 114 640 30', '#ffffff3a', 5) +
      cloud(120, 176, 1.05) +
      cloud(560, 116, 0.75) +
      cloud(884, 186, 1.1) +
      path('#a9c9e6', 'M0 320L60 300H150L220 286H330L420 304H960V360H0Z') +
      repeat(16, (i) =>
        box(22 + i * 21, 268 + ((i * 17) % 30), 15, 60, '#8fb3da', 1),
      ) +
      // The Theme Building and the tower.
      group(
        214,
        352,
        1,
        line('M-140 0Q-80 -128 0 -132Q80 -128 140 0', '#fff', 13) +
          line('M-92 0Q-52 -116 0 -120Q52 -116 92 0', '#d7e6f6', 9) +
          box(-14, -84, 28, 84, '#dce9f6') +
          path('#fff', 'M-74 -80Q0 -104 74 -80L60 -62Q0 -50 -60 -62Z') +
          path('#1c4a86', 'M-66 -76Q0 -92 66 -76L60 -68Q0 -58 -60 -68Z') +
          disk(0, -140, 6, '#ff5847'),
      ) +
      group(
        404,
        346,
        1,
        path('#f2f8ff', 'M-13 0L-8 -132H8L13 0Z') +
          path('#b7cde6', 'M2 0V-132H8L13 0Z') +
          path('#1d3b70', 'M-28 -164H28L20 -132H-20Z') +
          path('#5fe3f5', 'M-24 -158H24L19 -140H-19Z') +
          box(-30, -170, 60, 8, '#fff', 2) +
          line('M0 -170V-196', '#fff', 3) +
          disk(0, -198, 5, '#ff4b4b'),
      ) +
      path('#7fb25a', 'M0 348H960V390H0Z') +
      path(tar.url, 'M0 372H960V540H0Z') +
      path('#fff', 'M0 380H960V384H0Z') +
      path(
        '#ffd84f',
        'M0 540L330 452H354L120 540ZM402 440L470 422H480L424 440Z',
      ) +
      repeat(9, (i) =>
        group(
          30 + i * 112,
          394 + (i % 2) * 2,
          1,
          box(-3, -8, 6, 10, '#253560') +
            disk(0, -10, 6, i % 2 ? '#ffb02e' : '#7fe9ff'),
        ),
      ) +
      // A jumbo with its nose up, swallowing the road.
      path('#243258', 'M470 470Q720 496 960 470V500H500Z') +
      path('#d94236', 'M900 150L960 36V190H900Z') +
      path('#1463b4', 'M556 336Q560 246 660 226H960V420H640Q560 420 556 336Z') +
      path(
        hull.url,
        'M556 330Q562 238 664 218H960V398Q800 418 640 404Q560 398 556 330Z',
      ) +
      path('#d94236', 'M560 306Q568 296 580 292H960V312H558Z') +
      path('#1463b4', 'M556 330Q556 322 558 316H960V324H556Z') +
      path(hull.url, 'M664 218Q700 176 770 172H900L960 196V226H664Z') +
      repeat(9, (i) => box(752 + i * 23, 190, 12, 11, '#28508c', 4)) +
      repeat(16, (i) => box(668 + i * 19, 250, 10, 14, '#28508c', 5)) +
      path(
        '#0d1c40',
        'M556 332Q560 246 632 240Q684 250 690 326Q690 400 628 402Q560 396 556 332Z',
      ) +
      path(
        '#24407c',
        'M572 332Q576 260 630 256Q672 264 676 326Q674 386 628 390Q576 384 572 332Z',
      ) +
      path(
        '#ffe07a',
        'M592 332Q596 280 630 276Q656 284 660 326Q658 372 628 376Q596 372 592 332Z',
      ) +
      repeat(4, (i) => line(`M${600 + i * 14} 290V368`, '#ffb84a', 3)) +
      // The nose tips up on its hinge, below the cockpit.
      path(
        '#0d1c40',
        'M574 268Q590 236 640 226Q690 224 704 246L690 262Q640 236 574 268Z',
      ) +
      path(
        hull.url,
        'M572 266Q506 216 520 158Q538 102 604 100Q672 104 700 168Q714 206 704 244Q640 214 572 266Z',
      ) +
      path(
        '#d94236',
        'M522 150Q532 116 566 104Q618 132 668 212L640 218Q596 156 522 150Z',
      ) +
      path('#1463b4', 'M520 162Q590 168 630 220L618 224Q584 178 519 174Z') +
      path('#ffffff99', 'M604 104Q656 110 684 160L672 164Q646 122 604 104Z') +
      line('M612 262L604 236M676 246L690 222', '#8fa6c8', 6) +
      path('#28508c', 'M716 190L738 178H752L748 200H714Z') +
      path('#8fd8f8', 'M722 190L738 182H744L741 195H720Z') +
      path('#94a6c8', 'M548 398L640 404L596 474L380 494Z') +
      path('#c9d6ea', 'M548 398L640 404L632 410L540 404Z') +
      path(
        '#ffd84f',
        'M552 412L560 413L406 490L392 491ZM620 414L628 415L588 474L574 475Z',
      ) +
      path('#1463b4', 'M730 356L900 372L780 470H690Z') +
      path('#eef6fd', 'M730 350L900 366L780 462H690Z') +
      box(752, 418, 68, 34, '#d94236', 15) +
      disk(756, 435, 16, '#1b2a50') +
      disk(756, 435, 6, '#dfe9f6') +
      racer(478, 484, 0.96, 1, -3) +
      racer(330, 512, 0.98, 2, 4) +
      `<g transform="translate(330 190) rotate(-14)">
 ${path('#0f58a6', 'M40 6L-10 -46H12L84 2Z')}
 ${path('#e8473a', 'M-64 0L-84 -40H-64L-36 -2Z')}
 ${path('#fff', 'M-74 -4H78Q104 -4 114 10Q104 20 76 20H-30Q-62 14 -74 -4Z')}
 ${path('#d94236', 'M-70 2H112L114 9H-62Z')}
 ${repeat(9, (i) => disk(-28 + i * 12, -0.5, 3, '#1d4a86'))}
 ${path('#1d4a86', 'M88 -2Q100 0 106 5H90Z')}
 ${path('#eef6fd', 'M36 14L-14 62H10L78 16Z')}
 ${path('#0f58a6', 'M-14 62H10L16 56H-7Z')}</g>`,
  )
}

const football = (x: number, y: number, r: number, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${r / 60})">
 ${disk(0, 0, 60, '#b9cfe6')}${disk(-5, -6, 54, '#fff')}
 ${path('#1c2850', 'M0 -20L20 -6L12 17H-12L-20 -6Z')}
 ${repeat(5, (i) => `<g transform="rotate(${i * 72})">${path('#1c2850', 'M-13 -46Q0 -62 13 -46L17 -54Q0 -62 -17 -54Z')}${line('M0 -20V-44', '#1c2850', 3.4)}${line('M-13 -46L-30 -37M13 -46L30 -37', '#1c2850', 3.4)}</g>`)}
 ${path('#ffffffaa', 'M-44 -20Q-36 -44 -12 -49Q-30 -36 -36 -14Z')}</g>`

function rosemary() {
  const sky = blend('#1789e6', '#7fd6f8 .7', '#e9fbff')
  const lawn = blend('#7fd457', '#2f9a4b')
  const dirt = blend('#dc9a5c', '#b8713f')
  const home = (x: number, y: number, s: number, wall: string, roof: string) =>
    group(
      x,
      y,
      s,
      box(-58, -56, 116, 58, wall) +
        box(18, -40, 34, 42, '#fff', 2) +
        repeat(3, (i) => line(`M20 ${-30 + i * 11}H50`, '#c9d6e6', 2)) +
        path(roof, 'M-68 -54L-34 -92H40L68 -54Z') +
        path('#0003', 'M-68 -54L-62 -61H62L68 -54Z') +
        box(-42, -42, 24, 20, '#ffeaa0', 2) +
        line('M-30 -42V-22M-42 -32H-18', '#fff', 2.4) +
        box(-10, -34, 16, 36, '#7c4a3c', 2),
    )
  return frame(
    sky.def() + lawn.def() + dirt.def(),
    box(0, 0, 960, 540, sky.url) +
      disk(140, 120, 116, '#fff6c833') +
      disk(140, 120, 58, '#fffbe0') +
      cloud(330, 100, 0.78) +
      cloud(842, 96, 1.02) +
      path('#9cc6a4', 'M0 262Q130 190 270 236T560 204T800 232T960 196V360H0Z') +
      path('#6fae72', 'M0 290Q190 236 380 272T760 258T960 268V360H0Z') +
      [
        [372, 150, 0.95, '#ff5a63'],
        [96, 214, 0.6, '#ffc72e'],
        [566, 86, 0.56, '#a569f0'],
      ]
        .map(([x, y, s, c]) =>
          group(
            x as number,
            y as number,
            s as number,
            line('M-20 34L-9 62M20 34L9 62', '#6a4a3a', 2.4) +
              box(-11, 60, 22, 16, '#a4683c', 3) +
              path(
                c as string,
                'M0 44Q-46 14 -44 -18Q-38 -56 0 -56Q38 -56 44 -18Q46 14 0 44Z',
              ) +
              path(
                '#fff',
                'M0 44Q-16 10 -15 -20Q-12 -56 0 -56Q12 -56 15 -20Q16 10 0 44Z',
              ) +
              path('#0002', 'M0 44Q46 14 44 -18Q38 -56 14 -56Q34 -20 0 44Z'),
          ),
        )
        .join('') +
      home(62, 312, 0.98, '#fff1da', '#d9694a') +
      home(196, 306, 0.9, '#d9eef2', '#5b7fae') +
      home(318, 302, 0.82, '#ffe3c2', '#b2574a') +
      palm(130, 316, 0.98) +
      palm(262, 308, 0.86) +
      path(lawn.url, 'M0 306Q480 282 960 306V540H0Z') +
      repeat(6, (i) =>
        path(
          '#ffffff17',
          `M${i * 180 - 40} 300H${i * 180 + 40}L${i * 220 - 60} 540H${i * 220 - 190}Z`,
        ),
      ) +
      // A goalkeeper as tall as a house.
      group(
        650,
        390,
        1.1,
        `<g stroke="#ffffff70" stroke-width="2">${repeat(17, (i) => `<path d="M${-192 + i * 24} -216V0"/>`)}${repeat(9, (i) => `<path d="M-196 ${-210 + i * 25}H196"/>`)}</g>` +
          line('M-200 6V-222H200V6', '#d2deec', 15) +
          line('M-202 4V-224H196V4', '#fff', 11) +
          oval(0, 6, 110, 14, '#1c5f3c66') +
          path('#1d2b57', 'M-44 -46L-52 0H-14L-4 -40H4L14 0H52L44 -46Z') +
          path('#fff', 'M-56 -8H-12V8H-60ZM12 -8H56L60 8H12Z') +
          path('#ff8a1f', 'M-58 -136Q0 -154 58 -136L50 -42H-50Z') +
          path('#ffb03a', 'M-58 -136Q-30 -146 0 -146V-42H-50Z') +
          `<text x="0" y="-74" text-anchor="middle" font-family="Racing Sans One,sans-serif" font-size="54" fill="#fff">1</text>` +
          line('M-54 -124Q-104 -130 -128 -176', '#ff8a1f', 32) +
          line('M54 -124Q104 -130 128 -176', '#ff8a1f', 32) +
          disk(-134, -188, 27, '#26c6f0') +
          disk(134, -188, 27, '#26c6f0') +
          repeat(4, (i) => line(`M${-152 + i * 11} -200V-222`, '#26c6f0', 11)) +
          repeat(4, (i) => line(`M${118 + i * 11} -200V-222`, '#26c6f0', 11)) +
          disk(0, -176, 38, '#e0a06c') +
          disk(-3, -179, 35, '#f2b985') +
          path(
            '#5a3528',
            'M-38 -180Q-40 -220 0 -220Q40 -220 38 -180Q24 -202 -4 -198Q-28 -198 -38 -180Z',
          ) +
          disk(-13, -178, 5.4, '#1c2446') +
          disk(13, -178, 5.4, '#1c2446') +
          line(
            'M-22 -191Q-15 -196 -8 -192M22 -191Q15 -196 8 -192',
            '#5a3528',
            4,
          ) +
          path('#7c2f35', 'M-15 -166Q0 -144 15 -166Z') +
          path('#fff', 'M-13 -165H13L10 -160H-10Z'),
      ) +
      // The road runs over home plate.
      path(dirt.url, 'M0 540V462Q200 404 470 420T960 452V540Z') +
      path(
        '#fff',
        'M0 470Q200 412 470 428T960 460V466Q730 434 470 434T0 480Z',
      ) +
      path('#fff', 'M596 490L640 474L684 486L672 508L610 510Z') +
      path('#cfe0ee', 'M610 510L672 508L672 514L610 517Z') +
      oval(470, 416, 58, 9, '#17523577') +
      football(470, 356, 62, 16) +
      line('M392 440Q404 396 420 372M372 424Q384 390 398 368', '#ffffffb0', 6) +
      racer(286, 494, 1.12, 0, -7) +
      racer(806, 508, 0.98, 3, 8) +
      `<g transform="translate(150 392)">${disk(0, 0, 25, '#cfdcea')}${disk(-2, -2, 22, '#fff')}${line('M-16 -14Q-4 0 -16 14M16 -16Q4 0 14 14', '#e0393f', 3)}</g>` +
      palm(930, 552, 3.1) +
      palm(26, 560, 2.7),
  )
}

const scenes: Record<GpKey, () => string> = {
  falls,
  lindsay,
  francisco,
  longbeach,
  segundo,
  rosemary,
}

/** The picture of a course. It fills whatever frame it is put in. */
export const scene = (key: GpKey) => scenes[key]()
