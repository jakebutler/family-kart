import { destination } from './destination'

export function setLobbyScene(key: string) {
  const layer = document.getElementById('destination')
  const original = document.getElementById('alpine')
  const land = layer?.parentElement
  if (!layer || !land || !original || land.dataset.scene === key) return
  const backdrop = destination(key === 'falls' ? 'snoqualmie' : key)
  layer.innerHTML = backdrop
  original.setAttribute('display', backdrop ? 'none' : 'inline')
  document
    .getElementById('snow-bank')
    ?.setAttribute('display', backdrop ? 'none' : 'inline')
  land.dataset.scene = key
}

// Original alpine lobby illustration. The skyline, pines and curbs share one perspective.
const pine = (x: number, y: number, h: number) =>
  `<use href="#alpine-pine" transform="translate(${x} ${y}) scale(${h / 120})"/>`
const tree = `<g id="alpine-pine">
<path d="M-5 0L-3 -52H4L5 0" fill="#3a5371"/>
<path d="M-4 0L-2 -32H0L0 0" fill="#5788a7"/>
${[
  [-12, 1],
  [-35, 0.8],
  [-56, 0.63],
  [-75, 0.44],
]
  .map(
    ([dy, scale]) => `<g transform="translate(0,${dy}) scale(${scale})">
 <path d="M0 -51L-40 -2L-22 -3L-26 1L-8 -1L0 4L16 1L36 4L31 -4L42 -4Z" fill="#124671"/>
 <path d="M0 -45L-38 -5L-33 -4L-23 -7L-27 -2L-13 -6L-2 -1L2 -16Z" fill="#1d7990"/>
 <path d="M-40 -8L-24 -24L-29 -24L-14 -41L-17 -42L0 -75L14 -48L12 -44L27 -24L22 -24L38 -10L26 -10L29 -7L12 -11L4 -9L-4 -13L-19 -7L-22 -11Z" fill="#c1e9ff"/>
 <path d="M-40 -8L-24 -24L-29 -24L-14 -41L-17 -42L0 -75L0 -50L-3 -38L5 -32L-13 -23L-3 -22L-19 -14L-28 -16Z" fill="#73bdeb"/>
 <path d="M-7 -51L0 -75L15 -48L12 -44L27 -24L22 -24L38 -10L27 -14L11 -22L17 -21L8 -38L10 -35L3 -46L-10 -41Z" fill="#f8ffff"/>
</g>`,
  )
  .join('')}
<path d="M-11 -88L0 -123L13 -91L6 -94L11 -84L0 -87L-9 -82L-5 -91Z" fill="#f9ffff"/>
<path d="M-11 -88L0 -123L-2 -97L3 -93L-9 -82L-5 -91Z" fill="#a2daff"/>
</g>`
const wheel = (
  x: number,
  y: number,
  scale: number,
) => `<g transform="translate(${x} ${y}) scale(${scale})">
<path d="M-29 -42H8Q40 -39 41 -1Q40 44 9 47L-26 45Q-50 40 -51 2Q-51 -36 -29 -42Z" fill="url(#tread)" stroke="#081532" stroke-width="5"/>
<path d="M-10 -39Q-32 -32 -33 -4T-17 43M0 -38Q-21 -32 -22 -4T-6 43" fill="none" stroke="#0a132a" stroke-width="2"/>
<path d="M-32 -35L-26 -34L-12 -37L-18 -32L-36 -29Z M-44 -23L-31 -24L-25 -28L-14 -26L-29 -18L-45 -19ZM-47 -11L-33 -10L-23 -16L-17 -14L-32 -5L-47 -7Z" fill="#50658e"/>
<path d="M-48 -1L-33 3L-16 -5L-16 1L-33 8L-48 2Z M-46 10L-32 15L-16 10L-13 13L-32 18L-45 15Z" fill="#28375a"/>
<ellipse cx="12" cy="2" rx="29" ry="43" fill="#101d38" stroke="#203053" stroke-width="2.5"/>
<path d="M-16 1Q-10 -38 12 -39" fill="none" stroke="#637299" stroke-width="2"/>
<ellipse cx="13" cy="1" rx="23" ry="34" fill="url(#metal)"/>
<ellipse cx="16" cy="1" rx="20" ry="31" fill="#07132c"/>
<g transform="translate(16,1) scale(.65 1)">
 <circle r="29" fill="url(#inner)"/>
 ${Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${60 * i - 10})" d="M-4 -28L1 -29L6 -28L3 -10H-3Z" fill="#7798bb"/>`).join('')}
 <circle r="15.5" fill="#0a1a36" stroke="#233e5c" stroke-width="1"/>
 <circle r="13" fill="#fa8205"/>
 <circle r="11" cx="-1" cy="-1" fill="#ffdc38"/>
 <path d="M-6 -3L0 -7L6 -4L6 3L0 7L-6 4Z" fill="#704037"/>
 <path d="M-4 -11L-9 -8" stroke="#fff" stroke-width="2.5"/>
 <path fill="none" stroke="#fff" stroke-width="1.5" d="M-12 -28Q-28 -21 -30 -4"/>
</g>
</g>`
export function kart(c = '#ff3939', d = '#b01532') {
  return `<g stroke-linejoin="round" stroke-linecap="round">
 <defs id="finishes">
  <linearGradient id="fairing" x1="0" y1="0" x2=".14" y2=".99">
   <stop stop-color="#ff7046"/><stop offset=".45" stop-color="${c}"/><stop offset=".7" stop-color="#fb1a37"/><stop offset="1" stop-color="#a00835"/>
  </linearGradient>
  <linearGradient id="edge-light" x2=".12" y2="1">
   <stop stop-color="#fff"/><stop offset=".4" stop-color="#fffdd4"/><stop offset="1" stop-color="#ffd239"/>
  </linearGradient>
  <linearGradient id="tread" x1="0" y1="0" x2=".15" y2="1">
   <stop stop-color="#41557b"/><stop offset=".4" stop-color="#182951"/><stop offset=".79" stop-color="#0d1934"/><stop offset="1" stop-color="#050c21"/>
  </linearGradient>
  <linearGradient id="inner" x2=".32" y2=".97">
   <stop stop-color="#21345b"/><stop offset=".47" stop-color="#0c1731"/><stop offset="1" stop-color="#536a85"/>
  </linearGradient>
  <linearGradient id="jacket" x2="0" y2="1">
    <stop stop-color="#ff553e"/><stop offset=".7" stop-color="${c}"/><stop offset="1" stop-color="${d}"/>
  </linearGradient>
  <linearGradient id="scarf" x1="0" y1="1" x2="1" y2=".3">
   <stop stop-color="#ff9618"/><stop offset=".44" stop-color="#ffe039"/><stop offset="1" stop-color="#ffc20a"/>
  </linearGradient>
  <radialGradient id="helmet-shell" cx=".33" cy=".23" r=".87">
   <stop stop-color="#ff8743"/><stop offset=".42" stop-color="${c}"/>
   <stop offset=".74" stop-color="#f40032"/><stop offset=".94" stop-color="${d}"/><stop offset="1" stop-color="#720f38"/>
  </radialGradient>
  <linearGradient id="metal" x2=".18" y2="1">
   <stop stop-color="white"/><stop offset=".3" stop-color="#abdeff"/>
   <stop offset=".59" stop-color="#4d76a6"/><stop offset=".66" stop-color="#d9faff"/><stop offset="1" stop-color="#7db0de"/>
  </linearGradient>
  <linearGradient id="visor" x2=".2" y2="1">
   <stop stop-color="#63edff"/><stop offset=".36" stop-color="#09c0ff"/><stop offset=".64" stop-color="#0067c5"/><stop offset="1" stop-color="#06428a"/>
  </linearGradient>
  <linearGradient id="glass-catch" x1="0" y1="0" x2=".3" y2="1">
   <stop stop-color="#fff"/><stop offset="1" stop-color="#b5fbff" stop-opacity=".18"/>
  </linearGradient>
  <clipPath id="glass">
   <path d="M160 22Q205 28 244 19Q257 39 246 54Q231 72 188 69Q151 67 151 41Q151 25 160 22Z"/>
  </clipPath>
 </defs>
 <path fill="#101a37" d="M292 166L330 92L379 94L355 190Z"/>
 <path fill="url(#metal)" d="M325 128L336 101L348 103L339 132Z"/>
 <path fill="url(#fairing)" stroke="#0e2045" stroke-width="7" d="M230 102L242 86L389 78L405 90L395 124L258 133Z"/>
 <path fill="#a50c31" d="M248 115L400 91L389 119L263 130Z"/>
 <path fill="#ff9770" d="M241 91L392 81L398 84L241 106Z"/>
 <path fill="#fff6e9" d="M326 86L343 85L316 126L300 127ZM350 85L357 84L331 125H324Z"/>
 <path fill="url(#fairing)" stroke="#142340" stroke-width="6" d="M372 87L408 76L412 109L368 131Z"/>
 <path fill="#fb782f" d="M375 93L402 82L404 86L377 99Z"/>
 <path fill="#ffe589" d="M397 86L384 100L391 100L380 117L404 97L395 96Z"/>
 <path d="M364 148L393 147L397 162L368 172Z" fill="url(#metal)" stroke="#0e1b41" stroke-width="4"/>
 <ellipse cx="396" cy="154" rx="7" ry="10" fill="#1f2942" stroke="#98c0d1" stroke-width="3"/>
 ${wheel(332, 185, 1.16)}${wheel(55, 177, 0.95)}
 <path fill="#243054" stroke="#0b183b" stroke-width="9" d="M31 166L140 134L319 148L306 213L173 227L30 201Z"/>
 <path fill="url(#fairing)" stroke="#0e1e42" stroke-width="6" d="M186 148L273 130L314 141L316 151L296 210L200 220Z"/>
 <path d="M278 150L310 143L263 191L250 166Z" fill="#ff8648"/>
 <path d="M299 155L313 146L292 201L240 212L270 162Z" fill="#b61039"/>
 <path d="M248 186L272 181L284 163L306 160L297 180L283 180L272 195L250 203Z" fill="#fffcef"/>
 <path d="M271 177L281 164L273 161L262 174Z" fill="#ffb823"/>
 <path d="M265 201L294 193L292 197L263 207Z" fill="#790d32"/>
 <path d="M191 126L137 113L139 140L176 147" fill="url(#jacket)" stroke="#0e2042" stroke-width="6"/>
 <path d="M128 145Q108 138 111 122Q113 106 125 107Q133 99 142 112L147 131Z" fill="#fff" stroke="#132247" stroke-width="6"/>
 <path d="M115 129L136 134L142 122L139 139L127 142Z" fill="#b4cbea"/>
 <path d="M127 122Q112 93 141 100Q171 111 185 151L151 155L135 127Z" fill="none" stroke="#101b3d" stroke-width="13"/>
 <path d="M124 115Q118 98 139 101L156 112" fill="none" stroke="#415277" stroke-width="4"/>
 <path d="M211 83Q244 57 276 109Q286 123 288 151L213 165L181 125Z" fill="url(#jacket)" stroke="#152049" stroke-width="7"/>
 <path d="M223 147L246 116L270 111L260 138L285 135L286 148L217 159Z" fill="${d}"/>
 <path d="M221 87Q283 64 313 34Q358 1 389 3L370 25L406 30Q366 35 326 64L250 111Z" fill="url(#scarf)" stroke="#142147" stroke-width="6"/>
 <path d="M297 53Q363 23 377 11L369 23Q341 28 292 70Z" fill="#fff484"/>
 <path d="M290 71L318 48Q352 27 377 26L394 30Q355 32 320 66L268 97Z" fill="#ff8b23"/>
 <path d="M352 11L340 16L351 41L360 37Z" fill="#fff3ba"/>
 <path d="M263 86Q309 33 337 51L351 69L333 67L334 83Q311 74 283 97Z" fill="#ffa411" stroke="#16214b" stroke-width="4"/>
 <path d="M303 63L334 59L329 67L319 68L331 71L333 78Z" fill="#ffcf30"/>
 <path d="M165 12L149 -52Q148 -64 160 -58L220 -22M243 -17L296 -56Q306 -61 304 -49L296 19Z" fill="#fc572b" stroke="#122047" stroke-width="7" stroke-linejoin="round"/>
 <path d="M175 -3L162 -42L203 -15ZM257 -14L293 -41L286 1Z" fill="#502443"/>
 <path d="M185 101Q159 84 148 48Q145 5 190 -23Q231 -45 269 -23Q310 0 303 49Q299 76 274 91L257 98Z" fill="url(#helmet-shell)" stroke="#101b3d" stroke-width="7"/>
 <path d="M159 9Q180 -29 231 -29Q202 -21 189 12L169 12Z" fill="#ffffff"/>
 <path d="M196 14Q203 -18 237 -29L250 -26Q223 -17 217 12Z" fill="#fff7ed"/>
 <path d="M245 -20Q274 -16 286 4Q273 -6 262 -6L250 -11L244 -8L230 -10Z" fill="#ff9780"/>
 <path d="M209 92Q287 70 300 32Q300 69 271 89L248 98L202 98Z" fill="${d}"/>
 <path d="M167 75Q191 87 220 79Q209 86 186 85L194 92Q181 88 167 75Z" fill="#fffffa"/>
 <path d="M181 89Q209 102 243 94L282 77Q276 84 269 89L249 98L194 100Z" fill="#77153a"/>
 <path d="M241 70L256 62M244 77L260 68" stroke="#5c0c2e" stroke-width="3.6"/>
 <path d="M293 10Q308 51 281 71L291 53Z" fill="#ff6063"/>
 <path d="M242 -4Q256 -4 264 2M267 -4L273 -1" stroke="#fff5dd" stroke-width="3"/>
 <path d="M202 1Q212 -16 231 -23" fill="none" stroke="#fff" stroke-width="2"/>
 <path d="M164 12Q142 9 141 37Q141 69 176 76Q233 85 255 60Q269 39 250 8Q202 20 164 12Z" fill="#112348" stroke="#091939" stroke-width="5"/>
 <g clip-path="url(#glass)">
  <path d="M145 13H268V78H145Z" fill="url(#visor)"/>
  <path d="M145 52L169 42L186 51L198 45L209 48L229 34L252 47V70H145Z" fill="#1673c1"/>
  <path d="M166 43L171 41L183 50L172 46L172 48L167 45L159 47ZM206 50L229 34L243 43L231 39L233 44L225 39L219 46L219 43Z" fill="#94edff"/>
  <path d="M148 50Q184 58 214 48Q228 54 264 41V73H148Z" fill="#123f88"/>
  <path d="M212 49Q171 53 206 58L240 69L184 69Q128 52 212 49Z" fill="#00b9ff"/>
  <path d="M209 49Q173 53 209 57L245 66L242 69Q155 54 209 49Z" fill="#73efff"/>
  <path class="shine" d="M152 54L181 20H207L163 64H145ZM169 69L213 19H220L175 68Z" fill="url(#glass-catch)"/>
  <path d="M154 31Q165 26 191 28Q227 27 249 19L249 13H149Z" fill="#f7feff" opacity=".9"/>
 </g>
 <path d="M159 55Q173 74 216 67" fill="none" stroke="#54e4ff" stroke-width="1.5"/>
 <circle cx="269" cy="40" r="14" fill="url(#metal)" stroke="#101f42" stroke-width="5"/>
 <circle cx="269" cy="40" r="9" fill="#264a7a"/>
 <path d="M265 35L272 34L276 40L272 46L265 45L263 40Z" fill="#b4daff"/>
 <circle cx="269" cy="40" r="3" fill="#235094"/>
 <path d="M272 16L276 8L279 15L287 16L281 22L283 30L276 26L271 27L272 22L267 17Z" fill="#ffec92"/>
 <path d="M182 92Q233 109 274 82Q294 98 283 107Q247 126 193 119L182 113Z" fill="#ffbd1b" stroke="#131c3d" stroke-width="6"/>
 <path d="M186 97Q225 111 272 88L278 93Q243 115 197 109L185 103Z" fill="#fff075"/>
 <path d="M203 115Q253 111 283 98Q282 114 203 115Z" fill="#ff8021"/>
 <path d="M239 128L205 147L174 139" fill="none" stroke="#142043" stroke-width="35"/>
 <path d="M239 128L205 147L174 139" fill="none" stroke="url(#jacket)" stroke-width="24"/>
 <path d="M216 139L234 122L243 121M209 146L207 147" stroke="#ff8670" stroke-width="4"/>
 <path d="M201 135L195 152M207 136L203 154" stroke="#ffe3cd" stroke-width="4"/>
 <path d="M186 149Q158 148 148 135L145 121Q145 110 157 106L171 107L190 124Z" fill="#fff" stroke="#101e3f" stroke-width="6"/>
 <path d="M148 126Q165 134 186 132L183 145Q149 140 148 126Z" fill="#b5d4fc"/>
 <path d="M152 117Q155 112 165 114M155 124L163 124M163 133Q163 119 174 121L180 126" fill="none" stroke="#516f95" stroke-width="2.6"/>
 <path d="M34 172L108 133Q120 126 147 135L202 158L225 196L94 217H19Z" fill="url(#fairing)" stroke="#0d1e42" stroke-width="6"/>
 <path d="M67 165L107 137Q118 130 143 137L183 155L131 146L105 149Z" fill="#ff9570"/>
 <path d="M114 134L134 134L100 181L73 174Z" fill="#fffcf6"/>
 <path d="M81 158L107 137L77 148L36 172Z" fill="#fa2024"/>
 <path d="M144 145L168 153L158 155L135 148ZM130 151L153 158L142 162L119 155Z" fill="#bc1430"/>
 <path d="M7 176L96 166L189 171L187 221L113 235L16 212L-2 199Z" fill="url(#fairing)" stroke="#0e1938" stroke-width="6"/>
 <path d="M4 198L121 209L184 191L185 210L114 230L13 208Z" fill="#ae0f35"/>
 <path d="M4 199L6 180L69 171L68 177L15 183Z M107 168L169 173L138 177L115 176Z" fill="#ff9770"/>
 <path d="M21 185L52 184L63 201L32 198ZM109 193L157 184L151 202L110 205Z" fill="#671734" stroke="#841835" stroke-width="4"/>
 <path d="M22 185L52 184L61 198L28 195ZM109 193L157 184L151 200L110 203Z" fill="url(#edge-light)"/>
 <path d="M29 189L44 189M120 196L142 192" stroke="#fff" stroke-width="4"/>
 <path d="M3 205L110 223L178 209L186 226L112 238L10 220L-3 212Z" fill="#243354" stroke="#0e1a38" stroke-width="6"/>
 <path d="M9 209L110 225L161 216L158 220L110 231L12 214Z" fill="#526d96"/>
 <path d="M43 207L75 210L94 218L42 212Z" fill="#131d40"/>
 <path d="M162 200L152 174Q155 155 179 157L183 161L172 176Z" fill="#0c1c3d"/>
 <g transform="translate(84 181) rotate(10) scale(.96 1)">
  <circle r="25" fill="#fff5e3" stroke="#a80537" stroke-width="3"/>
  <path d="M-22 -5Q-17 -24 0 -23T21 -8Q-4 -13 -22 2Z" fill="#fff"/>
  <path d="M-12 -10L0 -17H11L6 16H-5L-2 -5L-9 -1Z" fill="#122146"/>
 </g>
 ${wheel(220, 206, 1.23)}
 </g>`
}
export function art() {
  return `<svg class="land" viewBox="0 0 1440 760" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 ${tree}
 <linearGradient id="flag-shade" x1="0" y1="0" x2="1" y2=".05"><stop stop-color="#1345ad" stop-opacity=".38"/><stop offset=".34" stop-color="#fff" stop-opacity=".05"/><stop offset=".71" stop-color="#16214b" stop-opacity=".34"/><stop offset="1" stop-color="#a8f1ff" stop-opacity=".14"/></linearGradient>
 <path id="flag-shape" d="M0 0Q31 -21 74 -10T154 -16L142 55Q121 70 63 58T0 74Z"/>
 <linearGradient id="sky" x2=".1" y2=".7">
  <stop stop-color="#1166eb"/><stop offset=".34" stop-color="#2baaf4"/><stop offset=".65" stop-color="#77e6ff"/><stop offset="1" stop-color="#fffbf2"/>
 </linearGradient>
 <radialGradient id="morning"><stop stop-color="#fffff9"/><stop offset=".33" stop-color="#f4fff1" stop-opacity=".6"/><stop offset="1" stop-color="#e7fbf7" stop-opacity="0"/></radialGradient>
 <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".72" stop-color="#b3eeff"/><stop offset="1" stop-color="#a1eaff" stop-opacity=".2"/></linearGradient>
 <linearGradient id="road" x2="0" y2="1"><stop stop-color="#657a9a"/><stop offset="1" stop-color="#303d61"/></linearGradient>
 <pattern id="checker" width="38" height="38" patternUnits="userSpaceOnUse"><path fill="white" d="M0 0H38V38H0Z"/><path d="M0 0H19V19H0ZM19 19H38V38H19Z" fill="#203350"/></pattern>
 </defs>
 <g id="alpine"><path fill="url(#sky)" d="M0 0H1440V760H0Z"/>
 <ellipse cx="772" cy="185" rx="300" ry="375" fill="url(#morning)"/>
 <g fill="white" opacity=".65"><path d="M744 174L999 42L915 101Z M761 190L984 168L962 192Z M736 142L605 0H503Z M707 116L657 -5H714Z" opacity=".16"/></g>
 <g fill="#fff" opacity=".82"><path d="M494 139L666 127L573 144ZM556 118L694 91L638 110Z M786 116L843 97L791 118Z M731 108L704 63L729 97Z"/><path d="M742 109L779 22L754 101Z" opacity=".5"/></g>
 ${[
   [63, 209, 0.7],
   [554, 206, 0.46],
   [883, 116, 0.9],
   [1153, 50, 0.7],
   [32, 55, 0.48],
   [1400, 154, 0.8],
 ]
   .map(
     ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-206 0L-161 -15Q-158 -53 -103 -44Q-85 -80 -53 -70Q1 -146 54 -69Q93 -77 106 -41Q143 -45 164 -14L224 -7L133 6L-94 6Z" fill="url(#mist)" opacity=".83"/>
  <path d="M-144 -31Q-123 -54 -91 -37Q-76 -70 -43 -61Q-2 -148 52 -64Q71 -72 91 -49Q70 -60 44 -53Q31 -87 12 -83Q-12 -77 -9 -62Q-38 -70 -45 -45Q-62 -52 -78 -31L-107 -41Z" fill="#fff" opacity=".62"/>
  <path d="M-116 -7L-31 -13L19 -8L119 -22L97 -13L126 -14L18 -4Z" fill="#fff" opacity=".48"/>
 </g>`,
   )
   .join('')}
 <ellipse cx="747" cy="170" rx="47" ry="60" fill="#fffcec"/>
 <path fill="#8ad0f9" d="M0 250L132 183L231 260L410 248L467 287L533 266L662 339L756 229L804 198L822 213L829 210L941 312L1186 162L1290 261L1440 234V610H0Z"/>
 <path fill="#f4fcff" d="M713 292L805 198L833 220L845 222L917 291L828 245L831 263L809 227L787 251L786 242L736 305Z"/>
 <path fill="#528aca" d="M0 302L158 245L284 372L557 310L680 379L948 213L1268 399L1440 283V550H0Z"/>
 <path fill="#c8ebfe" d="M727 348L948 213L1086 336L958 281L985 326L906 272L891 308L870 291ZM0 324L145 228L275 364L154 289L149 321L99 284Z"/>
 <path fill="#559ee2" d="M223 458L568 257L590 229L625 211L660 178L680 161L695 167L736 217L753 231L977 447Z"/>
 <path fill="#3771bd" d="M680 161L650 275L710 468L1010 470L753 231L736 217L695 167Z"/>
 <path fill="#f7feff" d="M344 399L568 257L590 229L625 211L660 178L680 161L695 167L736 217L753 231L867 334L777 298L808 359L687 241L641 301L620 274L541 342L549 301Z"/>
 <path fill="#bfe7ff" d="M680 161L695 167L736 217L753 231L867 334L745 261L746 272L708 226L691 217L728 274L689 240L671 252L671 226L635 263Z"/>
 <path fill="#cfeafa" d="M640 208L677 165L631 243L609 243L565 288L615 243L620 263L594 262L563 304L550 298L513 340L526 340L475 400L501 345L446 373L531 296L579 270L608 231Z"/>
 <path fill="#3b85c5" d="M665 271L701 299L670 255L712 304L696 292L729 359L683 320L702 367L656 352Z"/>
 <path fill="#69b4e7" d="M750 270L767 307L758 292L782 331L819 354L796 319L833 361L758 341L721 268Z M642 300L612 336L636 318L662 286L642 329L612 375L575 376Z"/>
 <path fill="#6eacdd" d="M0 381Q251 403 442 360L582 379L778 348L878 367L1020 343L1440 326V760H0Z"/>
 <path fill="#8ecbf1" d="M0 403Q245 420 460 391T925 391T1440 340V760H0Z"/>
 <g fill="#5b9ace" opacity=".9">${Array.from({ length: 142 }, (_, i) => `<path d="M${i * 10 - 6} 419 l12 -${16 + ((i * 37) % 40)}L${i * 10 + 21} 420Z"/>`).join('')}</g>
 <g opacity=".68">${Array.from({ length: 44 }, (_, i) => pine(i * 35 - 30, 449 + Math.cos(i * 0.38) * 13, 52 + ((i * 57) % 64))).join('')}</g>
 <path fill="#e8fbff" d="M0 439L500 479L1440 399V760H0Z"/>
 <path fill="#a3d9f5" d="M0 517L711 567L1440 493V760H0Z"/>
 <path fill="#efffff" d="M0 611L750 590L1440 460V760H0Z"/>
 </g><g id="destination"></g><path id="home-road" fill="url(#road)" d="M-150 760Q123 540 681 515Q998 497 771 462Q1241 486 916 543Q577 636 1200 760Z"/>
 <path fill="#f44348" d="M-210 760Q136 528 681 515Q111 589 -48 760Z"/>
 <path fill="#fff" d="M54 623L93 605L167 615L127 635ZM250 563L299 550L364 561L321 573ZM420 533L460 529L506 536L473 541Z"/>
 <path fill="#fff8dc" d="M268 760L410 648L458 651L382 760ZM514 602L571 569L604 569L551 602ZM638 547L714 530L727 531L665 548Z"/>
 <g fill="#1b294e" opacity=".36">
   <path d="M235 680Q389 562 764 530Q990 509 850 472Q1003 506 772 535Q435 565 265 683Z"/>
   <path d="M500 663Q540 584 802 535Q986 500 869 471Q1004 504 807 539Q592 581 541 666Z"/>
 </g>
 <path fill="#b1cfff" opacity=".14" d="M0 735L301 653L0 746ZM0 755L179 706L0 760ZM647 661L878 716L796 707ZM712 660L836 686L811 685Z"/>
 <g id="snow-bank"><path d="M0 532L148 498L99 519L124 516L80 534L214 526L77 556L147 555L0 595Z" fill="#badbf5"/>
 <path d="M0 486Q126 529 219 511L110 536L176 529L28 560L66 546L0 552Z" fill="#a1d2f5"/>
 ${pine(108, 496, 139)}${pine(54, 505, 202)}${pine(-7, 531, 268)}
 ${pine(438, 473, 98)}${pine(701, 464, 99)}${pine(781, 459, 95)}${pine(821, 447, 111)}
 ${pine(1350, 501, 226)}${pine(1432, 494, 314)}
 </g><path d="M89 576L162 554L246 556L183 584Z" fill="#78b6de"/>
 <g transform="translate(167 384) rotate(9)">
 <path d="M0 -8V187" stroke="#102452" stroke-width="12" stroke-linecap="round"/><path d="M-2 -8V187" stroke="#5d7daa" stroke-width="4" stroke-linecap="round"/>
 <circle cy="-10" r="8" fill="#ffbb0a" stroke="#16234c" stroke-width="3"/>
 <path d="M-1 -14L1 -15" stroke="#fffcc1" stroke-width="2.5" stroke-linecap="round"/>
 <use href="#flag-shape" fill="url(#checker)" stroke="#153258" stroke-width="3"/>
 <use href="#flag-shape" fill="url(#flag-shade)"/>
 </g>
 <g class="alpine-flakes"><path d="M79 562Q98 544 127 552Q139 544 151 551L168 559L144 567L124 562Z" fill="#fff"/>
 <path d="M79 562L110 560L128 557L142 561L157 557L168 559L148 575L119 569Z" fill="#c5eaff"/>
 <g fill="#fff" opacity=".78">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 191) % 1440}" cy="${(i * 167) % 333}" r="${(i % 4) + 1}"/>`).join('')}</g>
 </g><g fill="#fff" opacity=".78"><path d="M39 689L327 616L95 688ZM671 580L859 565L690 588ZM634 621L801 622L680 636Z"/></g>
 </svg>
 <svg class="hero" viewBox="-95 -70 650 395" aria-hidden="true">
 <defs>
  <radialGradient id="footprint"><stop stop-color="#061633" stop-opacity=".95"/><stop offset=".75" stop-color="#0b1634" stop-opacity=".8"/><stop offset="1" stop-color="#0b1634" stop-opacity="0"/></radialGradient>
  <linearGradient id="powder" x2=".1" y2="1"><stop stop-color="#fff"/><stop offset=".56" stop-color="#f8feff"/><stop offset="1" stop-color="#9ddfff"/></linearGradient>
 </defs>
 <g transform="translate(47,8)">
 <ellipse cx="198" cy="230" rx="245" ry="48" fill="url(#footprint)" transform="rotate(-4 198 230)"/>
 <path d="M-30 246L170 206L393 200L408 211L231 251Z" fill="#0a1532" opacity=".45"/>
 <ellipse cx="244" cy="253" rx="73" ry="6" fill="#0d1630" opacity=".85"/>
 <ellipse cx="328" cy="218" rx="61" ry="7" fill="#0d1630" opacity=".9"/>
 <g class="wheel-spray"><path d="M253 233Q401 211 479 133L451 176Q488 170 506 159L456 186L496 185Q452 202 420 223L490 227L326 242L283 240Z" fill="url(#powder)"/>
 <path d="M352 221L484 183L448 204L470 210L424 210L465 226L383 220L391 229L313 233Z" fill="#fff"/>
 <path d="M346 212L411 191L379 197L450 158L423 185L452 179Z" fill="#a6e5ff"/>
 <path d="M354 225L402 224L425 228L396 227L414 233L352 236Z" fill="#63bfea"/>
 <g fill="white">${Array.from({ length: 30 }, (_, i) => {
   const x = 363 + ((i * 17) % 132)
   const y = 203 - ((i * 59) % 103) + (488 - x) * 0.44
   const a = ((i * 47) % 29) * -0.75
   return `<ellipse cx="${x}" cy="${y}" rx="${((i * 13) % 7) + 1.5}" ry="${1 + ((i * 17) % 5)}" transform="rotate(${a} ${x} ${y})"/>`
 }).join('')}</g>
 </g><g transform="rotate(-7 190 120)">${kart()}</g>
 <g class="wheel-spray" fill="#efffff">
   <path d="M256 252L307 225L296 238L340 230L322 241L399 242L352 249L437 250L315 256Z"/>
   <path d="M298 251L318 237L312 244L368 243L331 250L385 250Z" fill="#adf4ff"/>
   <path d="M246 260L358 258L328 262ZM321 267L385 260L339 266Z"/>
   <ellipse cx="271" cy="241" rx="4" ry="3"/><circle cx="283" cy="236" r="2.5"/><circle cx="293" cy="224" r="2"/>
 </g>
 </g></svg>`
}
