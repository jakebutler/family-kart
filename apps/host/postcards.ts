// Small, local illustrations for the track picker. Each silhouette lives on the
// left side of its landscape so the real racing line stays visible on the right.
export const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
export const group = (x: number, y: number, scale: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`
export const path = (color: string, d: string) =>
  `<path fill="${color}" d="${d}"/>`
export const disk = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`

function sky(a: string, b: string, x = 102, y = 34) {
  return (
    `<rect width="280" height="112" fill="${a}"/>` +
    path(b, 'M0 36L280 12V112H0Z') +
    disk(x, y, 33, '#fff3c533') +
    disk(x, y, 20, '#fff8c7') +
    path(
      '#ffffffac',
      'M0 32L16 30Q33 9 49 24Q54 21 60 28L88 31Z M126 17L144 14Q151 4 165 11L182 9L187 13L223 15Z',
    )
  )
}
const peaks = (c: string, snow: string) =>
  path(
    c,
    'M0 41L24 29L48 44L64 34L75 42L99 21L106 24L111 21L151 51L198 23L278 44V112H0Z',
  ) +
  path(
    snow,
    'M7 39L24 29L48 44L27 36L30 41L20 35ZM61 55L99 21L106 24L111 21L141 44L116 33L120 39L103 30L106 41L98 34L78 48L80 42Z',
  )
export function pine(
  x: number,
  y: number,
  s: number,
  near: boolean,
  snow = false,
) {
  return group(
    x,
    y,
    s,
    path('#37234a', 'M-3 0L0 -48L3 0Z') +
      path(
        near ? '#073d48' : '#337781',
        'M0 -80L-11 -55L-6 -57L-17 -35L-11 -37L-22 -11L-14 -14L-24 -4L0 -9L24 -4L16 -12L22 -11L10 -38L18 -34L7 -57L11 -55Z',
      ) +
      path(
        near ? '#148576' : '#54aa9e',
        'M0 -80L-11 -55L-6 -57L-17 -35L-11 -37L-22 -11L-14 -14L-24 -4L-5 -11L-1 -28L3 -23L0 -44L6 -39Z',
      ) +
      path(
        snow ? '#ebffff' : '#b8df8f',
        'M0 -81L-13 -55L-6 -57L-19 -34L-11 -38L-23 -12L-11 -19L-5 -19L-9 -22L-3 -31L3 -26L-2 -37L2 -53L7 -48Z',
      ),
  )
}
export function palm(x: number, y: number, s: number) {
  return group(
    x,
    y,
    s,
    path('#34194c', 'M-6 0Q9 -33 -1 -62L3 -62Q13 -23 6 0Z') +
      path('#884577', 'M-6 0Q9 -33 -1 -62L2 -62Q11 -28 -2 0Z') +
      path(
        '#113159',
        'M2 -60Q-14 -73 -31 -52L-21 -56L-22 -53L-9 -58Q-18 -54 -14 -34L-11 -45L-10 -39L-5 -52L-4 -49L1 -57L13 -34Q19 -44 9 -56L21 -52L19 -56L32 -52Q21 -72 6 -62Q8 -72 25 -78Q9 -81 0 -67Q-10 -84 -22 -77Z',
      ) +
      path(
        '#26b69f',
        'M-31 -52Q-17 -71 2 -60L-15 -61ZM-22 -77L0 -67Q-7 -83 -22 -77M6 -62Q20 -72 32 -52L19 -60Z',
      ),
  )
}
const tarmac =
  path('#fffdea', 'M0 112L73 72H102L171 112Z') +
  path('#495686', 'M5 112L75 72H101L164 112Z') +
  path('#fff5ad', 'M70 112L81 95H85L79 112ZM84 89L86 82H89L87 89Z')
const snow =
  sky('#2586f7', '#91ddff', 65, 27) +
  peaks('#418ddb', '#fcfeff') +
  path('#c2e2ff', 'M0 55L90 68L280 39V112H0Z') +
  path('#fff', 'M0 77L117 67L280 50V112H0Z') +
  repeat(7, (i) => pine(12 + i * 28, 70, (i % 3) * 0.12 + 0.3, false, true)) +
  path('#e94749', 'M8 112Q130 80 84 68Q148 75 122 112Z') +
  path('#415790', 'M19 112Q131 80 84 68Q140 75 112 112Z') +
  path('#fff', 'M56 112L82 97H87L70 112ZM95 90L104 81H108L102 90Z') +
  pine(3, 108, 1.25, true, true) +
  pine(135, 79, 0.83, true, true) +
  `<g transform="translate(39 30) rotate(8)">
 <path d="M0 0V60" stroke="#15274b" stroke-width="4"/>
 ${disk(0, -1, 4, '#ffb617')}
 ${repeat(24, (i) => `<rect x="${(i % 6) * 7}" y="${Math.floor(i / 6) * 7 - Math.round(Math.sin(i % 6) * 2)}" width="7.25" height="7.25" fill="${(i + Math.floor(i / 6)) % 2 ? '#121c45' : '#fff'}"/>`)}
 </g>`
const rosemary =
  sky('#00b1f5', '#75e0ff', 132, 35) +
  peaks('#75b8b4', '#afdebe') +
  path('#8acb5f', 'M0 56L143 49L280 67V112H0Z') +
  path('#39b280', 'M0 72L280 64V112H0Z') +
  path('#fff', 'M0 84L169 75L174 76L0 88ZM0 104L113 80H120L0 110Z') +
  palm(20, 85, 1.03) +
  palm(47, 76, 0.7) +
  palm(145, 70, 0.6) +
  `<g transform="translate(57 45)"><path fill="#fff" stroke="#d8e7f8" stroke-width="2" d="M0 38V4H64V36H61V7H3V38Z"/><path fill="none" stroke="#def4ff" stroke-width="1" d="${repeat(8, (i) => 'M' + (i * 7 + 5) + ' 6v27')}${repeat(4, (i) => 'M3 ' + (10 + i * 7) + 'h59')}"/></g>
 <ellipse fill="#0f5f68" opacity=".6" cx="86" cy="102" rx="22" ry="4"/>
 <g transform="translate(82 78) rotate(-15)">
 ${disk(0, 0, 23, '#c6e4ff')}${disk(-3, -4, 19, '#fff')}
 ${path('#1b2750', 'M-11 -4L-2 -11L7 -4L4 6L-7 6ZM-20 -11L-13 -18L-12 -11L-19 -6ZM-22 6L-16 4L-12 13L-15 16ZM0 21L-6 18L0 13L10 15L9 20ZM16 -6L22 -2L19 10L14 3ZM-3 -22L7 -21L12 -16L0 -17Z')}
 </g>`
export function orangeTree(x: number, y: number, s: number) {
  return group(
    x,
    y,
    s,
    path('#733855', 'M-4 0L-2 -30H4L6 0Z') +
      path(
        '#2f6850',
        'M-25 -27L-20 -47L-4 -55L14 -53L24 -37L20 -16L4 -12L-16 -15Z',
      ) +
      path(
        '#64ae38',
        'M-25 -27L-20 -47L-4 -55L14 -53L17 -38L2 -31L-4 -21L-20 -20Z',
      ) +
      path('#b7dd49', 'M-23 -37L-20 -47L-4 -55L14 -53L6 -45L-11 -42Z') +
      [
        [-12, -28],
        [-5, -45],
        [12, -36],
        [3, -23],
        [-16, -39],
      ]
        .map(
          ([x, y]) =>
            disk(x, y, 5, '#ee620d') +
            disk(x - 1, y - 1, 4, '#ffad0d') +
            disk(x - 2, y - 3, 1.4, '#fff77e'),
        )
        .join(''),
  )
}
const lindsay =
  sky('#ff9e56', '#ffdb80', 79, 39) +
  peaks('#cb7665', '#eea368') +
  path('#b6d740', 'M0 60L280 50V112H0Z') +
  path('#ad573b', 'M0 86L280 60V79L0 109Z') +
  path('#ffe8b5', 'M0 87L280 61V63L0 90ZM0 102L280 70V72L0 106Z') +
  repeat(6, (i) => orangeTree(11 + i * 30, 65, 0.58)) +
  orangeTree(52, 77, 0.86) +
  orangeTree(10, 94, 1.36) +
  orangeTree(151, 79, 0.95) +
  `<g transform="translate(94 28)">
 ${path('#633452', 'M-4 0H4V65H-4Z')}
 <path stroke="#fff8dd" stroke-width="8" d="M-20 0L20 21M20 0L-20 21"/>
 <rect fill="#493053" x="-16" y="23" width="32" height="16" rx="7"/>
 ${disk(-8, 31, 6, '#fe4145')}${disk(8, 31, 6, '#a31d3d')}
 </g>`
export function blossom(x: number, y: number, s: number) {
  return group(
    x,
    y,
    s,
    path(
      '#622754',
      'M-5 0L-4 -12L-16 -28L-3 -21L2 -41L5 -26L16 -34L5 -17L6 0Z',
    ) +
      disk(-15, -37, 17, '#ff91b8') +
      disk(12, -37, 19, '#ef5998') +
      disk(1, -50, 21, '#ffc9d8') +
      disk(-12, -53, 9, '#fff4ee') +
      disk(12, -41, 11, '#ff99bb'),
  )
}
const francisco =
  sky('#9a7cf8', '#ffb1ca', 56, 35) +
  repeat(
    18,
    (i) =>
      `<rect x="${i * 14}" y="${39 + ((i * 23) % 27)}" width="13" height="68" fill="#a6699c"/>`,
  ) +
  path('#794ba2', 'M0 73H280V112H0Z') +
  path('#ffefc9', 'M0 95L280 82V112H0Z') +
  `<g transform="translate(78 6)">
 ${path('#60406e', 'M-2 0H2L5 100H-5Z')}
 ${repeat(5, (i) =>
   group(
     0,
     20 + i * 13,
     0.66 + 0.1 * i,
     path('#faffff', 'M-32 -5L0 -10L32 -5L20 0L3 4L0 16L-5 4L-22 0Z') +
       path('#493365', 'M-32 -5L0 -3L32 -5L22 1L4 4L2 10L-4 3L-24 1Z'),
   ),
 )}
 ${path('#fff', 'M-23 85H23V90H-23ZM-30 92H30V97H-30Z')}</g>` +
  blossom(129, 84, 0.81) +
  blossom(23, 100, 1.26) +
  repeat(13, (i) => disk(i * 11, 14 + ((i * 47) % 97), 1.9, '#fff9f0'))
const segundo =
  sky('#1270dd', '#65d4ff', 152, 29) +
  path('#456698', 'M0 70L280 60V112H0Z') +
  path('#ffecb0', 'M0 93L280 71L280 73L0 97ZM0 111L280 83V85L21 112H0Z') +
  repeat(6, (i) =>
    group(
      10 + 30 * i,
      79 - i,
      1,
      path('#223c76', 'M0 5V-8H2V5Z') + disk(1, -8, 3, '#ff931e'),
    ),
  ) +
  `<g transform="translate(27 18)">
 ${path('#edf7ff', 'M-5 18H5L8 62H-8Z')}
 ${path('#7f99cd', 'M0 18H5L8 62H1Z')}
 ${path('#243258', 'M-1 0H1V11H-1ZM-15 10H15L10 25H-10Z')}
 ${path('#00c8ec', 'M-12 12H12L10 18H-10Z')}
 ${disk(0, 0, 2, '#ff574c')}</g>
 <g transform="translate(37 49) rotate(-13)">
 ${path('#16559d', 'M37 3L14 -27H26L66 1Z')}
 ${path('#f95649', 'M5 4L-1 -20L8 -20L28 3Z')}
 ${path('#ffe155', 'M2 -11L0 -17L10 -17L15 -11Z')}
 ${path('#cde7f6', 'M0 0H90Q103 0 109 9Q108 16 86 16H30Q8 12 0 0Z')}
 ${path('#fff', 'M0 0H90Q103 0 109 9L96 11L13 9Z')}
 ${repeat(9, (i) => disk(27 + i * 6, 5, 1.7, '#19365c'))}
 ${path('#224875', 'M88 2H99L104 6H91Z')}
 ${path('#0d85cb', 'M36 13L9 36H28L73 13Z')}
 ${path('#fff', 'M36 11L9 34H25L69 11Z')}
 <rect x="48" y="18" width="16" height="8" rx="3" fill="#ff5540"/>
 ${disk(62, 22, 3, '#212850')}</g>`
const snoqualmie =
  sky('#195f85', '#73cbb3', 104, 30) +
  peaks('#376679', '#c3f8dd') +
  path('#9fd667', 'M0 70L280 41V112H0Z') +
  repeat(18, (i) => pine(13 * i, 69, 0.25 + ((i * 13) % 39) / 68, false)) +
  path('#5cb451', 'M0 69Q99 79 183 60L280 82V112H0Z') +
  path(
    '#ee9c52',
    'M0 112Q-7 90 74 82Q136 74 68 65Q153 71 110 84Q64 96 139 112Z',
  ) +
  path(
    '#ba5539',
    'M27 112Q20 94 76 88Q140 73 71 66Q137 70 99 85Q27 97 43 112ZM80 112Q56 99 109 83Q70 97 96 112Z',
  ) +
  pine(33, 79, 0.88, true) +
  pine(135, 82, 1.12, true) +
  pine(8, 107, 1.34, true) +
  path('#3d3f45', 'M55 71H58V90H55Z') +
  `<rect x="45" y="52" width="23" height="23" rx="2" fill="#ffdc34" stroke="#194151" stroke-width="2"/>
 ${path('#19374b', 'M52 55H58L65 63L58 72H52L59 63Z')}`
const longbeach =
  sky('#c464e1', '#fa938d', 117, 42) +
  path('#261b62', 'M0 53H280V112H0Z') +
  path('#453983', 'M0 112L101 75L280 67V112Z') +
  path('#ffcf78', 'M74 112L143 80L149 80L93 112Z') +
  path('#231658', 'M0 42L76 29L112 63V77L0 105Z') +
  path('#056c9a', 'M0 59L74 44V78L0 96Z') +
  repeat(5, (i) =>
    group(i * 14, 83 - i * 3, 1, path('#ffcd79', 'M0 -14L10 -16V0L0 3Z')),
  ) +
  path('#ff4090', 'M0 45L81 31V51L0 70Z') +
  path('#ffd987', 'M0 47L78 33V47L0 64Z') +
  path('#ff179e', 'M0 53L78 38V43L0 59Z') +
  `<g transform="translate(62 11)">
 <rect y="0" width="26" height="67" rx="12" fill="#1b1f65" stroke="#60fffd" stroke-width="2"/>
 <path fill="none" stroke="#ff5da8" stroke-width="4" d="M16 52V13L4 36H23M6 60H22"/>
 ${disk(13, 60, 2, '#ffdf42')}</g>` +
  palm(122, 78, 0.7) +
  palm(29, 103, 1.08)
const studio = `<rect width="280" height="112" fill="#144286"/>
 <g stroke="#2960ab" stroke-width="1">${repeat(14, (i) => `<path d="M${i * 21} 0v112M0 ${i * 21}h280"/>`)}</g>
 <path fill="none" stroke="#4cb4ff" stroke-width="7" stroke-dasharray="13 5" d="M-9 93C16 56 29 95 72 41S141 113 175 72"/>
 ${disk(74, 41, 21, '#fedb36')}
 ${path('#fedb36', 'M56 52L74 83L92 52Z')}
 ${disk(74, 41, 11, '#122d58')}
 ${disk(74, 41, 5, '#fff')}`
export function balloon(x: number, y: number, s: number, c: string) {
  return group(
    x,
    y,
    s,
    `<path stroke="#fff" stroke-width="1" fill="none" d="M0 29Q-9 39 0 49Q10 57 1 67"/>
 <ellipse rx="22" ry="28" fill="${c}"/>` +
      path(c, 'M0 24L-5 33H5Z') +
      path('#fff8', 'M-19 -1Q-16 -23 0 -21Q-11 -16 -19 -1Z') +
      path('#330e541f', 'M20 -8Q24 24 0 28Q-12 24 -15 16Q10 28 20 -8Z') +
      disk(-11, -11, 4, 'white'),
  )
}
const battle =
  sky('#2cb7ff', '#78deff', 200, 36) +
  path('#2166a8', 'M0 60L280 49V112H0Z') +
  repeat(
    28,
    (i) =>
      `<rect x="${i * 10}" y="${57 - i / 3}" width="9" height="6" fill="${['#ffda42', '#ff8fa5', '#73ffff'][i % 3]}"/>`,
  ) +
  path('#1cc58a', 'M0 81L280 67V112H0Z') +
  palm(13, 82, 0.82) +
  palm(203, 71, 0.67) +
  balloon(47, 54, 0.82, '#1880ff') +
  balloon(117, 49, 0.91, '#ffca19') +
  balloon(80, 36, 1.23, '#ff3455')
export const postcards: Record<string, string> = {
  snow,
  rosemary,
  lindsay,
  francisco,
  segundo,
  snoqualmie,
  falls: snoqualmie,
  longbeach,
  studio,
  battle,
}
export function postcard(id: string) {
  return `<svg class="postcard" viewBox="0 0 280 112" preserveAspectRatio="none" aria-hidden="true">${postcards[id]}</svg>`
}
