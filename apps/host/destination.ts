// The same landmarks from the picker, carried through into the room while
// people are joining. The kart, upper-left logo and right QR stay in place.
import {
  repeat,
  path,
  disk,
  group,
  palm,
  pine,
  orangeTree,
  blossom,
  balloon,
} from './postcards'

const gradient = (id: string, colors: string[]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const box = (x: number, y: number, w: number, h: number, c: string, r = 0) =>
  `<rect fill="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const cloud = (x: number, y: number, s: number) =>
  group(
    x,
    y,
    s,
    path(
      '#fff9',
      'M-145 4L-78 -5Q-65 -31 -41 -25Q-10 -78 31 -35Q70 -47 77 -13L135 -8L154 0L22 -3Z',
    ) +
      path(
        '#fffd',
        'M-65 -16L-41 -25Q-10 -78 31 -35Q70 -47 77 -13Q53 -40 28 -26Q2 -56 -14 -44L-29 -24Z',
      ),
  )
function sky(colors: string[], sun: number, y: number, terrain: string[]) {
  return (
    `<defs>${gradient('destination-sky', colors)}${gradient('destination-ground', terrain)}</defs>` +
    box(0, 0, 1440, 510, 'url(#destination-sky)') +
    group(
      sun,
      y,
      1,
      '<ellipse rx="327" ry="396" fill="url(#morning)" opacity=".82"/><ellipse rx="62" ry="78" fill="#fff7c9"/>',
    ) +
    path(
      '#fff3',
      'M504 17L693 227L458 38ZM765 228L919 5L990 11ZM747 234L1087 77L1150 91Z',
    ) +
    cloud(25, 141, 1.28) +
    cloud(555, 142, 0.72) +
    cloud(907, 79, 0.91) +
    cloud(1134, 20, 0.94) +
    cloud(1420, 188, 1.48) +
    box(0, 450, 1440, 310, 'url(#destination-ground)') +
    path(
      '#fff4',
      'M0 461L967 453L5 488ZM0 537L777 482L0 567ZM1155 609L1440 518V566ZM1289 760L1134 676L1440 739Z',
    )
  )
}
const hills = (a: string, b: string, c: string) =>
  path(
    a,
    'M0 277L113 200L312 356L456 162L605 273L708 185L756 229L822 195L1001 371L1265 210L1440 262V450H0Z',
  ) +
  path(
    b,
    'M0 320L241 233L355 365L545 249L740 370L991 199L1071 239L1151 191L1417 304L1440 293V453H0Z',
  ) +
  path(
    c,
    'M0 385Q223 352 373 386T648 383Q792 305 921 351T1305 344L1440 316V441L0 475Z',
  )
const suburban = (x: number, y: number, s: number) =>
  group(
    x,
    y,
    s,
    box(-65, -56, 122, 56, '#fdedbc') +
      box(12, -29, 35, 29, '#68b1c8') +
      path('#c77e67', 'M-77 -51L-49 -92L41 -92L70 -51Z') +
      path('#aa5052', 'M-77 -51L-11 -51L-44 -92Z') +
      box(-50, -33, 21, 33, '#4b6095') +
      box(-19, -39, 17, 18, '#66b2cc') +
      path('#eea260', 'M-25 -45L39 -45L56 -40L-25 -41Z'),
  )
function rosemary() {
  return (
    sky(['#026de6', '#58d6ff', '#fffabc'], 740, 151, [
      '#8ed755',
      '#6bd491',
      '#2ca97b',
    ]) +
    hills('#90d3ca', '#68abab', '#acd966') +
    repeat(13, (i) => suburban(114 * i, 424 - (i % 3) * 7, 0.82)) +
    repeat(10, (i) => palm(13 + i * 162, 434, 1.1 + (i % 3) * 0.44)) +
    path('#43b363', 'M0 436L1440 402V481L55 530L0 499Z') +
    path(
      '#fff',
      'M0 448L1067 430V433L0 454ZM144 529L351 456L416 455L197 525Z',
    ) +
    `<g transform="translate(671 356) skewY(-3)">
 <path fill="#367f8699" stroke="#fff" stroke-width="7" d="M0 118V0H180V118Z"/>
 <path fill="none" stroke="#d9ffe0" stroke-width="1.5" d="${repeat(14, (i) => 'M' + 12 * (i + 1) + ' 0v116')}${repeat(9, (i) => 'M0 ' + (12 * i + 10) + 'h180')}"/></g>` +
    palm(16, 502, 2.75) +
    palm(79, 494, 2) +
    palm(847, 442, 3.18) +
    palm(1386, 485, 4.65) +
    group(
      747,
      190,
      2,
      `<g class="match-ball" transform="rotate(18)">
 ${disk(0, 0, 32, '#b3dfff')}${disk(-4, -4, 27, '#fff')}
 ${path('#0f2149', 'M-15 -6L-3 -17L9 -6L5 8L-10 8Z M-27 -17L-16 -26L-16 -16L-27 -9ZM-30 9L-21 4L-16 18L-20 23ZM0 31L-8 26L0 17L14 21L11 28ZM21 -10L31 -4L27 14L19 4ZM-4 -31L10 -29L15 -23L0 -25Z')}
 <path stroke="#3f6294" fill="none" d="M-15 -6L-21 -12M-3 -17V-26M9 -6L21 -5M-10 8L-21 12M5 8V20"/>
 </g>`,
    ) +
    path('#fffc', 'M625 185L673 177L649 191ZM536 193L675 205L638 208Z')
  )
}
function lindsay() {
  return (
    sky(['#e75874', '#ffa351', '#ffec94'], 710, 195, ['#ffe581', '#c88b4e']) +
    hills('#dc6f71', '#b65565', '#954a5a') +
    repeat(16, (i) => orangeTree(i * 99, 400, 2.3 - 0.2 * (i % 3))) +
    box(0, 423, 1440, 16, '#924025') +
    path('#d0b1a2', 'M0 435H1440V453H0Z') +
    repeat(6, (i) =>
      group(
        145 * i,
        420,
        1,
        box(-65, -57, 128, 49, i % 2 ? '#984354' : '#b85a42') +
          box(-62, -51, 122, 28, i % 2 ? '#b95950' : '#cb7037') +
          box(-61, -9, 122, 6, '#27233e') +
          disk(-41, -1, 10, '#302343') +
          disk(43, -1, 10, '#302343'),
      ),
    ) +
    group(
      784,
      411,
      1,
      box(-60, -74, 128, 72, '#ed7125', 5) +
        box(-51, -101, 70, 98, '#cb4853', 4) +
        box(-57, -105, 79, 9, '#563453') +
        box(-43, -93, 22, 26, '#abecff') +
        box(-14, -93, 22, 26, '#abecff') +
        box(51, -69, 39, 54, '#eb6426') +
        box(-53, -42, 135, 11, '#ffed6f') +
        box(-57, -14, 150, 15, '#312845') +
        repeat(
          4,
          (i) =>
            disk(-35 + i * 34, 5, 13, '#3d2735') +
            disk(-35 + i * 34, 5, 7, '#be9150'),
        ),
    ) +
    orangeTree(0, 493, 4.85) +
    orangeTree(191, 493, 2.9) +
    orangeTree(1400, 510, 5.3) +
    group(
      843,
      180,
      1,
      box(-8, 0, 16, 312, '#543654') +
        box(-5, 0, 4, 310, '#bb8394') +
        '<path d="M-57 -28L57 58M57 -28L-57 58" stroke="#97374a" stroke-width="29"/><path d="M-57 -28L57 58M57 -28L-57 58" stroke="#fffceb" stroke-width="23"/>' +
        box(-49, 64, 98, 48, '#3f293d', 22) +
        disk(23, 88, 17, '#93203a') +
        '<g class="crossing-light">' +
        disk(-23, 88, 17, '#ff412e') +
        disk(-26, 83, 7, '#ffde70') +
        '</g>',
    )
  )
}
function city(a: string, b: string) {
  return repeat(37, (i) => {
    const h = 90 + ((i * 93) % 145)
    return group(
      i * 40,
      428,
      1,
      box(0, -h, 40, h, i % 2 ? a : b) +
        box(0, -h, 7, h, '#0002') +
        repeat(4, (j) => box(13, -h + j * 25 + 10, 20, 6, '#fff4')),
    )
  })
}
function francisco() {
  return (
    sky(['#8653d8', '#ffa292', '#ffe29e'], 682, 190, ['#f1bea0', '#fe85a9']) +
    city('#ba69ab', '#a966ae') +
    path('#a04063', 'M0 370L1080 215L1094 221L0 382Z') +
    repeat(13, (i) => box(70 + i * 91, 192, 3, 135, '#bc4874')) +
    '<path d="M0 75Q516 425 861 83Q1144 306 1478 98" fill="none" stroke="#b7466e" stroke-width="9"/>' +
    group(
      859,
      71,
      1,
      box(-34, 0, 19, 240, '#c94357') +
        box(15, 0, 19, 240, '#c94357') +
        repeat(4, (i) => box(-25, 9 + 58 * i, 51, 15, '#ce3956')),
    ) +
    repeat(10, (i) => blossom(i * 163, 457, 2.5 + (i % 2) * 0.45)) +
    group(
      756,
      58,
      1,
      path('#383462', 'M-3 0H3L8 331H-8Z') +
        repeat(5, (i) =>
          group(
            0,
            100 + i * 59,
            0.65 + i * 0.12,
            path(
              '#562f56',
              'M-87 -12L0 -37L87 -12L52 3L9 17L0 75L-10 15L-52 3Z',
            ) +
              path('#ffead0', 'M-93 -22L0 -39L93 -22L87 -9L0 0L-87 -9Z') +
              path('#faf6ff', 'M0 -39L93 -22L87 -9L0 0Z'),
          ),
        ) +
        box(-52, 356, 104, 12, '#fff0d1') +
        box(-65, 368, 130, 18, '#d38498') +
        box(-72, 387, 144, 18, '#fff4ee'),
    ) +
    blossom(19, 500, 3.95) +
    blossom(231, 485, 3.05) +
    blossom(1402, 495, 4.8) +
    repeat(
      72,
      (i) =>
        `<ellipse transform="translate(${(i * 121) % 1428} ${(i * 57) % 490}) rotate(${(i * 21) % 180})" rx="${(i % 4) + 3}" ry="3" fill="#ffe1e9"/>`,
    )
  )
}

function segundo() {
  return (
    sky(['#0643c0', '#30a9ff', '#ffe6af'], 642, 178, ['#6c8eb2', '#375485']) +
    city('#7ab6cb', '#89c7dc') +
    box(0, 367, 1440, 77, '#6288ae') +
    box(0, 364, 1440, 12, '#eee7db') +
    repeat(57, (i) => box(i * 26, 380, 23, 33, '#214581')) +
    path('#fff', 'M0 493L1092 443H1170L0 511ZM992 684L1440 501V531L1058 711Z') +
    repeat(19, (i) =>
      group(
        i * 82 + 14,
        466,
        1,
        box(-4, -24, 8, 24, '#393e68') +
          disk(0, -23, 7, '#ffb326') +
          disk(0, -24, 4, '#fff'),
      ),
    ) +
    group(
      842,
      226,
      1,
      box(-13, 35, 26, 181, '#fff9e7') +
        box(-1, 35, 14, 181, '#9cc5d6') +
        box(-4, -25, 8, 38, '#3c3a6a') +
        disk(0, -26, 5, '#ff5241') +
        path('#284575', 'M-45 4H45L33 60H-33Z') +
        path('#48d1fd', 'M-38 9H38L31 32H-31Z') +
        path('#90ebff', 'M-32 9H-14L-21 32H-31ZM-4 9H11L4 32H-11Z') +
        box(-50, 1, 100, 6, '#f8fafa') +
        box(-37, 60, 74, 9, '#f6f5f1'),
    ) +
    palm(10, 519, 3.2) +
    palm(1380, 519, 4.9) +
    `<g class="home-plane" transform="translate(546 183) scale(3.1 3.4) rotate(-15)">
 ${path('#f9fcff96', 'M-170 4L15 6L23 7L-125 11ZM-47 19L37 10L2 18Z')}
 ${path('#164182', 'M38 3L13 -25H24L66 1Z')}
 ${path('#238be9', 'M41 4L15 -25H24L66 1Z')}
 ${path('#e73039', 'M5 4L-1 -19L8 -19L28 3Z')}
 ${path('#ffe155', 'M2 -11L0 -17L10 -17L15 -11Z')}
 ${path('#a0cfef', 'M0 0H90Q103 0 109 9Q108 16 86 16H30Q8 12 0 0Z')}
 ${path('#fff', 'M0 0H90Q103 0 109 9L96 11L13 9Z')}
 ${path('#095ecf', 'M0 0H21L34 10H13Z M39 10H108L106 12H47Z')}
 ${repeat(10, (i) => disk(29 + i * 5.3, 5, 1.38, '#19365c'))}
 ${path('#224875', 'M88 2H99L104 6H91Z')}
 ${path('#126cb7', 'M36 13L8 36H28L73 13Z')}
 ${path('#fff', 'M36 11L8 34H25L69 11Z')}
 ${path('#fa5355', 'M7 34L10 31L26 30L22 34Z')}
 ${box(47, 17, 17, 10, '#e2383a', 3)}${box(47, 18, 17, 3, '#ff9452', 1)}
 ${disk(63, 22, 4.2, '#c8ebff')}${disk(63, 22, 3, '#242b58')}
 </g>`
  )
}
function snoqualmie() {
  return (
    sky(['#2869ac', '#94ead4', '#fed581'], 735, 175, [
      '#91c847',
      '#4b925a',
      '#183542',
    ]) +
    hills('#568ea3', '#4e8397', '#568869') +
    path(
      '#e6fdff',
      'M331 262L456 162L545 228L485 205L495 224L458 199L438 226L428 208ZM617 257L708 185L756 229L822 195L909 283L831 233L840 258L816 229L745 258L707 218Z',
    ) +
    repeat(37, (i) => pine(i * 41, 399, 0.86 + ((i * 13) % 23) / 16, false)) +
    path('#79b293', 'M0 372L579 381L1450 354V440H0Z') +
    path(
      '#35615d',
      'M0 368L479 356L657 315L817 320L829 369L1011 295L1440 320V463H0Z',
    ) +
    path('#b8fdff', 'M707 319L824 319L848 443H670L712 354Z') +
    path(
      '#e4fff7',
      'M707 319L742 322L740 363L728 341L718 423L682 425ZM766 320L807 319L808 354L817 393L803 373L802 432L787 372L776 381Z',
    ) +
    path('#6ddfda', 'M0 439H1440V479L0 508Z') +
    repeat(10, (i) =>
      disk(678 + i * 20, 446, 20 + ((i * 17) % 19), '#e6fff5ba'),
    ) +
    path('#86c450', 'M0 471L810 481L1193 444L1440 441V502L0 538Z') +
    repeat(7, (i) => pine(i * 103, 462, 2.1 + ((i * 13) % 17) / 12, true)) +
    pine(871, 458, 3.7, true) +
    pine(932, 458, 4.5, true) +
    pine(36, 539, 5.6, true) +
    pine(1391, 612, 7.55, true) +
    group(
      816,
      383,
      0.88,
      box(-8, 0, 16, 90, '#70432e') +
        box(-39, -42, 78, 76, '#113236', 7) +
        box(-33, -36, 66, 64, '#ffd02b', 5) +
        path('#112541', 'M-24 -30H-3L22 -5L-2 23H-24L0 -5Z'),
    ) +
    repeat(28, (i) =>
      disk((i * 53) % 1440, 385 + ((i * 17) % 123), (i % 4) + 2, '#ffff998f'),
    )
  )
}
function longbeach() {
  return (
    sky(['#5520a2', '#f16597', '#feab4c'], 712, 189, [
      '#9841ae',
      '#522579',
      '#2c2958',
    ]) +
    city('#9e3778', '#c74382') +
    path('#44205e', 'M0 145L339 249L970 430L0 580Z') +
    repeat(7, (i) =>
      group(
        i * 136,
        541 - i * 15,
        1 - i * 0.075,
        box(-92, -148, 143, 127, '#2a275a') +
          box(-70, -124, 110, 64, '#ff8b67') +
          box(-65, -123, 62, 59, '#71ced5') +
          box(-85, -155, 152, 15, '#ff3483') +
          box(-83, -160, 150, 7, '#ffdf69'),
      ),
    ) +
    path('#402069', 'M691 321L1440 117V496L691 461Z') +
    path('#ea649d', 'M701 329L1440 130V145L700 334Z') +
    path('#40dff9', 'M691 400L1440 293V302L691 404Z') +
    repeat(4, (i) =>
      group(
        738 + i * 66,
        437,
        1 + i * 0.2,
        box(-28, -44, 56, 51, '#163552') +
          box(-22, -43, 44, 46, '#fec96a') +
          box(-7, -43, 7, 46, '#563572'),
      ),
    ) +
    palm(636, 423, 2.56) +
    palm(683, 438, 1.8) +
    palm(17, 492, 3.5) +
    palm(1401, 580, 5.5) +
    group(
      800,
      59,
      1,
      box(-13, 152, 26, 235, '#511854') +
        box(-59, 0, 118, 262, '#20174f', 49) +
        `<rect x="-51" y="7" width="102" height="248" rx="43" fill="none" stroke="#39faf5" stroke-width="6"/>
 <path fill="none" stroke="#ff3f9a" stroke-width="16" d="M11 181V58L-30 132H32" stroke-linecap="round" stroke-linejoin="round"/>
 <path fill="none" stroke="#ffb9cb" stroke-width="4" d="M11 181V58L-30 132H32"/>
 ${disk(0, 36, 9, '#ffdb42')}${box(-23, 203, 46, 8, '#ff969e', 4)}${box(-17, 216, 34, 6, '#ffdc69', 4)}`,
    ) +
    palm(872, 467, 3.08) +
    path('#ec478c', 'M0 588L551 515L0 599ZM1089 712L1440 551L1440 577Z') +
    repeat(41, (i) =>
      disk((i * 181) % 1440, (i * 47) % 149, (i % 3) + 1, '#fff9'),
    )
  )
}
function battle() {
  return (
    sky(['#0074ff', '#45dff9', '#c8fbff'], 687, 192, [
      '#11aa70',
      '#73d953',
      '#16917a',
    ]) +
    hills('#8bdb9c', '#3bac87', '#72c679') +
    box(0, 365, 1440, 99, '#284589') +
    repeat(48, (i) =>
      box(i * 30, 380, 27, 18, ['#38d8f4', '#ffdf25', '#ff516e'][i % 3]),
    ) +
    box(0, 415, 1440, 23, '#467dda') +
    palm(32, 460, 3.57) +
    palm(848, 455, 2.84) +
    palm(1379, 477, 4.3) +
    '<g class="rising-balloons">' +
    balloon(649, 150, 2.79, '#3193ff') +
    balloon(831, 135, 2.73, '#ffbb12') +
    balloon(736, 193, 3.45, '#ff2f56') +
    '</g>' +
    repeat(92, (i) =>
      group(
        (i * 119) % 1440,
        (i * 73) % 439,
        1,
        `<rect width="8" height="17" transform="rotate(${(i * 53) % 180})" fill="${['#fd7825', '#ffe232', '#0688fe', '#fff', '#eb417e'][i % 5]}"/>`,
      ),
    )
  )
}

export function destination(key: string) {
  switch (key) {
    case 'rosemary':
      return rosemary()
    case 'lindsay':
      return lindsay()
    case 'francisco':
      return francisco()
    case 'segundo':
      return segundo()
    case 'snoqualmie':
      return snoqualmie()
    case 'longbeach':
      return longbeach()
    case 'battle':
      return battle()
    default:
      return ''
  }
}
