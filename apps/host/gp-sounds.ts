import type { GpEvent, GpEventKind, GpKart } from '../../packages/gp/types'
import type { Race } from '../../packages/sim'
import { scale } from './sound/craft'
import type { Cue, SoundName } from './sound/play'

// Which sound belongs to what happens in a Grand Prix. One table for events, one
// for the things on the course. Nobody else needs to know about sounds.

/** An event as the engine sends it. */
export type Happening = {
  kind: GpEventKind
  seat: number
  a: number
  b: number
}
type Spot = { x: number; z: number }
type Hit = readonly [name: SoundName, cue?: Cue]
/** What a sound may want to know about the kart. */
export type Scene = {
  kart?: GpKart
  /** What the kart rode on a moment ago. */
  rode?: string
  /** Seconds that the kart was in the air until now. */
  aloft: number
  /** Which model a hazard of the course has. */
  look: (id: number) => string
  ride: (i: number) => Ride | undefined
  /** Which model a crate has. */
  crate: (i: number) => string
  /** Where a projectile is. */
  shot: (id: number) => Spot | undefined
  /** Where the cat sleeps, and where her paw comes out. */
  cat?: Spot
  hole: (i: number) => Spot | undefined
  /** The middle of a room of an arena. */
  room: (i: number) => Spot | undefined
}
type Ride = {
  kind: string
  look?: string
  pace?: string | number
  style?: string
  fly?: number
  debris?: readonly { look: string }[]
}
type Rule = SoundName | ((e: Happening, s: Scene) => Hit | Hit[] | undefined)

/** Items in the order of GP_ITEMS. Some have an event of their own. */
const FIRE: (SoundName | undefined)[] = [
  'throw',
  'launch',
  'boostBig',
  'shield',
  // The horn, the jay, the star and the salmon have events of their own.
  undefined,
  undefined,
  undefined,
  undefined,
  'launch',
]
/** From metres a second into a share of the hardest knock. */
const hard = (speed: number, most: number) =>
  Math.min(1, 0.25 + (0.75 * Math.abs(speed)) / most)

/** Names of the kinds of rides, in the order of RIDE_KINDS. */
const RIDES = ['mag', 'rail', 'gravity', 'trough', 'ball', 'cannon']

export const gpSounds: Partial<Record<GpEventKind, Rule>> = {
  hop: (e, s) =>
    e.a > 6 && s.rode === 'rail'
      ? ['vault', { strength: hard(e.a, 12) }]
      : e.a > 8
        ? ['boing', { strength: hard(e.a, 14) }]
        : e.a === 4
          ? ['railHop']
          : ['hop'],
  // On a bumpy road the wheels leave the ground all the time: no matter.
  land: (_, s) =>
    s.aloft < 0.13
      ? undefined
      : s.aloft > 0.75
        ? ['landBig', { strength: Math.min(1, 0.4 + s.aloft * 0.3) }]
        : ['land', { strength: Math.min(1, s.aloft * 1.3) }],
  trick: 'trick',
  trickLand: 'trickLand',
  pad: 'pad',
  slipCharge: 'slipCharge',
  slipFire: 'slipFire',
  rocket: (e) => (e.a >= 3 ? ['boostBig'] : ['boost']),
  burnout: 'burnout',
  wall: (e) => ['wall', { strength: hard(e.a, 16) }],
  scrape: (e) => ['scrape', { strength: hard(e.a, 5) }],
  // Two karts, or a kart and something soft on the course.
  bump: (e, s) =>
    e.a === e.seat ? thing(s.look(e.b), 0.7) : ['bump', { strength: 0.75 }],
  // Each coin in hand makes the next one ring a step higher.
  coin: (e) => ['coin', { pitch: scale(Math.max(0, e.a - 1) % 10) }],
  box: 'box',
  rouletteStop: 'rouletteStop',
  itemFire: (e) => {
    const name = FIRE[e.a]
    return name && [name]
  },
  explode: (e, s) => ['explode', { at: s.shot(e.a), strength: 0.85 }],
  horn: 'horn',
  starOn: 'star',
  starOff: 'starOff',
  jay: 'jay',
  struck: 'struck',
  spin: (e) => ['spin', { strength: hard(e.a, 60) }],
  squash: 'squash',
  pop: 'shieldPop',
  cloakOn: 'cloakOn',
  cloakOff: 'cloakOff',
  snatch: (e, s) => [['snatch'], ...(e.b ? [cry(s.look(e.b))].flat() : [])],
  fall: 'fall',
  rescue: (e) => ['rescue', { seat: e.seat, delay: 0.5 }],
  wrongWay: 'wrongWay',
  lap: 'lap',
  // Everybody hears this one, whoever crossed the line.
  finalLap: () => ['finalLap', { seat: undefined, strength: 1 }],
  finish: 'finish',
  waterIn: (e) => ['splashIn', { strength: hard(e.a, 14) }],
  waterOut: (e) => ['splashOut', { strength: hard(e.a, 14) }],
  breach: 'breach',
  leap: 'leap',
  current: 'current',
  glideOn: 'glideOpen',
  glideOff: 'glideClose',
  // One after the other, higher and higher.
  ring: (e) => ['ring', { pitch: scale(Math.min(8, Math.max(0, e.a - 1))) }],
  corner: 'corner',
  wide: 'slide',
  stunt: 'stunt',
  bark: 'bark',
  stomp: 'thud',
  crash: (e, s) => (e.b < 0 ? ['railHop'] : thing(s.look(e.b), hard(e.a, 1))),

  // The six ways to drive.
  enter: (e, s) => {
    const kind = RIDES[e.a]
    const look = s.ride(e.b)?.look ?? ''
    // A leap onto cables: the clank comes at the end of it.
    if (kind === 'rail') return s.ride(e.b)?.fly ? ['vault'] : ['railOn']
    if (kind === 'ball') return ['packer', { strength: 1 }]
    // The countdown to a launch begins before: see drive.ts.
    if (kind === 'gravity' || kind === 'cannon') return
    if (/loop|corkscrew/.test(look))
      return [['rideIn'], ['screams', { delay: 0.35, strength: 0.8 }]]
    return ['rideIn']
  },
  // Something that hangs in the way of a flight. Below nought is a near miss.
  debris: (e, s) => {
    if (e.b < 0) return ['stunt', { strength: 0.7 }]
    const look = s.ride(e.a)?.debris?.[e.b]?.look ?? 'can'
    return thing(look, 0.9)
  },
  exit: (e) => {
    const kind = RIDES[e.a]
    if (kind === 'cannon') return ['boom', { strength: 0.8 }]
    if (kind === 'gravity' || kind === 'ball') return
    return ['rideOut']
  },
  // Above 30 it is the end of a leap onto the cables.
  clank: (e) =>
    e.a > 30
      ? [
          ['railOn', { strength: 1 }],
          ['sparks', { delay: 0.04, strength: hard(e.a - 20, 24) }],
        ]
      : ['railOn', { strength: hard(e.a, 30) }],
  swap: (e) => ['railHop', { pan: Math.sign(e.a) * 0.5 }],
  bounce: (e) =>
    e.b === 3
      ? [
          ['ballBump', { strength: hard(e.a, 18) }],
          ['thud', { strength: 0.5 }],
        ]
      : ['ballBump', { strength: hard(e.a, 18) }],
  squeeze: 'juicer',
  smash: (e, s) => {
    const strength = hard(e.a, 24)
    const look = s.crate(e.b)
    if (/door|paper/.test(look)) return ['paper', { strength }]
    if (/target/.test(look))
      return [
        ['bumper', { strength }],
        ['crate', { strength: strength * 0.6 }],
      ]
    return ['crate', { strength }]
  },
  launch: (e, s) => {
    const { pace, look = '' } = s.ride(e.b) ?? {}
    // Down through the air in a ball of fire: that is heard all the way.
    if (pace === 'fall') return ['boom', { strength: 0.6 }]
    if (pace === 'rocket')
      return [
        ['rocket', { strength: 1 }],
        ['screams', { delay: 0.5, strength: 0.5 }],
      ]
    if (/bat|homer|home/.test(look))
      return [
        ['batCrack', { strength: 1 }],
        ['cheer', { seat: undefined, delay: 0.3, strength: 0.8 }],
      ]
    return ['cannon']
  },
  float: 'float',
  flipper: (e) => ['flipper', { strength: hard(e.a, 24) }],
  bumper: (e) => [
    ['bumper', { strength: hard(e.a, 16) }],
    ['bells', { delay: 0.12, strength: 0.4 }],
  ],
  kick: (e) => ['kick', { strength: hard(e.a, 20) }],
  thud: (e) => ['ballBounce', { strength: hard(e.a, 18), seat: undefined }],
  save: () => [
    ['save', { seat: undefined }],
    ['ooh', { seat: undefined, delay: 0.12 }],
  ],
  goal: (e) => [
    ['net', { seat: e.seat }],
    ['refWhistle', { seat: undefined, delay: 0.1, strength: 0.6 }],
    ['goal', { seat: undefined, delay: 0.18, strength: 1 }],
  ],
  post: (e) => [
    ['goalPost', { strength: hard(e.a, 18) }],
    ['ooh', { seat: undefined, delay: 0.15, strength: 0.7 }],
  ],
  shrink: 'shrink',
  grow: 'grow',

  // Balloon battles.
  balloon: (e) => [
    ['balloon', { strength: 1 }],
    // Whoever did it hears that it worked.
    ...(e.a >= 0 && e.a !== e.seat
      ? ([['bells', { seat: e.a, delay: 0.08, strength: 0.4 }]] as Hit[])
      : []),
  ],
  out: () => [
    ['lastBalloon', { strength: 1 }],
    ['knockedOut', { delay: 0.3 }],
    ['aww', { seat: undefined, delay: 0.35, strength: 0.6 }],
    // It is gone in a puff: see `GONE` in the view.
    ['snatch', { seat: undefined, delay: 1.3, strength: 0.8, pitch: -3 }],
  ],
  // Somebody in the sights: two friendly notes, up, for this driver alone.
  lock: () => [
    ['ring', { strength: 0.5 }],
    ['ring', { strength: 0.6, delay: 0.09, pitch: 5 }],
  ],
  steal: 'snatch',
  revenge: () => ['bells', { strength: 0.8, delay: 0.12 }],
  lastOne: () => ['lastBalloon', { strength: 0.6 }],
  prank: () => ['snatch', { strength: 0.5 }],
  phew: () => ['bells', { strength: 0.4 }],
  spare: (e) =>
    e.a === 0
      ? ['bells', { seat: undefined, strength: 1 }]
      : e.a === 1
        ? [
            ['snatch', { strength: 1 }],
            ['bells', { seat: undefined, delay: 0.1, strength: 0.6 }],
          ]
        : undefined,
  portal: 'portal',
  flap: 'catFlap',
  slide: (e) =>
    e.a === 1
      ? undefined
      : ['cardboard', { seat: undefined, strength: e.a ? 1 : 0.5 }],
  paw: (e, s) => {
    const at = s.hole(e.b)
    if (e.a === 0) return ['mrrp', { seat: undefined, at, strength: 0.8 }]
    if (e.a === 1) return ['swat', { seat: undefined, at, strength: 1 }]
    return [
      ['pawStep', { strength: 1 }],
      ['meow', { delay: 0.25, strength: 0.6 }],
    ]
  },
  jojo: (e, s) =>
    e.a === 0
      ? ['mrrp', { seat: undefined, at: s.cat, strength: 0.5, pitch: -4 }]
      : e.a === 1
        ? ['mrrp', { seat: undefined, strength: 0.7 }]
        : [['yowl', { seat: undefined, strength: 1 }]],
  shake: (e, s) =>
    e.a === 0
      ? ['shake', { seat: undefined, at: s.room(e.b), strength: 1 }]
      : e.a === 1
        ? undefined
        : ['landBig', { seat: undefined, at: s.room(e.b), strength: 0.7 }],
  sudden: () => [
    ['finalLap', { seat: undefined, strength: 1 }],
    ['gong', { seat: undefined, delay: 0.5, strength: 0.7 }],
  ],
  // Faster and higher for as long as somebody stays outside.
  dread: (e) => {
    const late = Math.min(3, Math.max(0, e.a))
    const pitch = 3 * late
    const hits: Hit[] = [
      ['lastBalloon', { strength: 0.35 + 0.2 * late, pitch }],
    ]
    if (late > 0)
      hits.push(['lastBalloon', { delay: 0.45, strength: 0.4, pitch }])
    return hits
  },
  dark: (e, s) =>
    e.a === 0
      ? ['gong', { seat: undefined, strength: 0.5 }]
      : ['cloakOn', { seat: undefined, at: s.room(e.b), strength: 0.8 }],
  ricochet: (e, s) => [
    'ballBounce',
    { seat: undefined, at: s.shot(e.a), strength: 0.7 },
  ],
  spring: (e) =>
    e.a < 0
      ? [
          ['boing', { strength: 1, pitch: -5 }],
          ['mrrp', { delay: 0.1 }],
        ]
      : ['boing', { strength: 1 }],
}

/** Events that need no sound, or have one that goes on (see drive.ts). */
export const silent: ReadonlySet<string> = new Set([
  'roulette',
  'weather',
  'clear',
])

/** What a thing on the course answers when somebody runs into it. */
const answers: [look: RegExp, name: SoundName][] = [
  [/jojo|catpaw|^paw$/, 'swat'],
  [/orange|ornament|olive|pumpkin|mochi|daruma|loose|baby|tower/, 'ballBump'],
  [/sushi|naruto|fruit|snail|ladybird/, 'ballBump'],
  [/^ball|ball$|soccer|popfly|bowling/, 'kick'],
  [/^bat$/, 'batCrack'],
  [/keeper|paw|pillow|cushion|sofa|bed|duffel/, 'save'],
  [/bumper|pinball|disc|cleaner|blob/, 'bumper'],
  [/flipper/, 'flipper'],
  [/sling|awning|canvas|tyre|spider|windup|tubeman|flamingo/, 'boing'],
  [/hoop|post|aerial|lamp/, 'goalPost'],
  [/cow/, 'moo'],
  [/dog|otto/, 'bark'],
  [/duck/, 'quack'],
  [/frog|tongue/, 'frog'],
  [/gull|pelican|pigeon|jay/, 'gull'],
  [/spray|sprinkler|geyser|koi|carp|jelly|whale|seal/, 'splashSmall'],
  [/octopus|dolphin|surfer|droplet|hose|painter|lilypad/, 'splashSmall'],
  [/stamp/, 'stamp'],
  [/taiko|mikoshi/, 'drum'],
  [/fuse/, 'firework'],
  [/robot/, 'radioBeep'],
  [/bonfire|blast/, 'burnout'],
  [/sumo|meteor/, 'landBig'],
  [/crate|box|locker|suitcase|trunk|hay|bin|can|cone|garbage/, 'crate'],
  [/train|trolley|cablecar|truck|tractor|plane|lowrider|loader/, 'wall'],
  [/forklift|tug|belt|module|panel|car|bus/, 'wall'],
]
/** What a thing says besides, when it is alive. */
const cries: [look: RegExp, name: SoundName][] = [
  [/bird$|gull|pelican/, 'gull'],
  [/jay/, 'jay'],
  [/jojo|catpaw/, 'meow'],
  [/dog|otto/, 'bark'],
  [/dragon(?!fly)/, 'roar'],
  [/astronaut|lost/, 'radioBeep'],
  [/mascot|skater|surfer|band/, 'laugh'],
  [/^train$/, 'toot'],
  [/ghost/, 'boo'],
]
function thing(look: string, strength: number): Hit {
  return [answers.find(([re]) => re.test(look))?.[1] ?? 'thud', { strength }]
}
function cry(look: string): Hit[] {
  const name = cries.find(([re]) => re.test(look))?.[1]
  return name ? [[name, { delay: 0.1, strength: 0.6 }]] : []
}

/** What a hazard sounds like when it comes to life near somebody. */
export const starts: [look: RegExp, name: SoundName][] = [
  [/^train$/, 'trainHorn'],
  [/cable ?car/, 'cableBell'],
  [/truck|lowrider|hopper|tractor|^car$|^bus$/, 'honk'],
  [/coaster/, 'screams'],
  [/ghost/, 'boo'],
  [/plane|jet|heavy/, 'jetPass'],
  [/sneeze/, 'sneeze'],
  [/astronaut|lost/, 'radioBeep'],
  [/taiko|mikoshi/, 'drum'],
  [/catpaw/, 'mrrp'],
  [/fuse/, 'firework'],
  [/stamp/, 'stamp'],
  [/gull|pelican|pigeon/, 'gull'],
  [/dragon(?!fly)|lion/, 'roar'],
  [/cow/, 'moo'],
  [/duck/, 'quack'],
  [/frog|tongue/, 'frog'],
  [/dog|otto/, 'bark'],
  [/orange|loose|pumpkin|bowling|daruma|ornament|tire/, 'thud'],
  [/baseball|popfly/, 'pitcher'],
  [/koi|carp|seal|whale|dolphin/, 'koi'],
  [/spray|steam|geyser/, 'steam'],
  [/fan$|gust|tubeman/, 'gust'],
  [/keeper/, 'ooh'],
  [/elk/, 'elk'],
  [/eagle|roadrunner/, 'eagle'],
  [/jojo/, 'meow'],
]
/** These are heard when they warn, before they come. */
export const early = /sneeze|^train$|heavy|geyser|gust/
export const startOf = (look: string, course = '') =>
  // What blows on the bridge is a foghorn.
  course === 'francisco' && look === 'gust'
    ? 'shipHorn'
    : starts.find(([re]) => re.test(look))?.[1]

/** What hums, snores or tramps for as long as somebody is near. */
const hums: [look: RegExp, name: SoundName, every?: number][] = [
  [/snore/, 'snore'],
  [/coaster/, 'coaster'],
  [/mower/, 'saw'],
  [/sprinkler|hose/, 'sprinkler'],
  [/ants/, 'antStep', 0.36],
]
export const humOf = (look: string) =>
  hums.find(([re]) => re.test(look))?.slice(1) as
    [name: SoundName, every?: number] | undefined
/** Everything that can be heard of one thing on a course. */
export const voicesOf = (look: string, course: string): SoundName[] =>
  [
    startOf(look, course),
    humOf(look)?.[0],
    thing(look, 1)[0],
    ...cry(look).map(([name]) => name),
  ].filter((n) => n !== undefined)

/** What to play for one event. */
export function soundOf(e: Happening, s: Scene): Hit[] {
  const rule = gpSounds[e.kind]
  if (!rule) return []
  if (typeof rule === 'string') return [[rule, { seat: e.seat }]]
  const hits = rule(e, s)
  if (!hits) return []
  const list = (typeof hits[0] === 'string' ? [hits] : hits) as Hit[]
  return list.map(([name, cue]) => [name, { seat: e.seat, ...cue }])
}

/** How long each kart has been off the ground, in steps. */
const air = [0, 0, 0, 0]
const rides: (string | undefined)[] = []
type Player = (name: SoundName, cue?: Cue) => void
type Course = {
  hazards: { id: number; kind: string; look?: string }[]
  rides?: readonly Ride[]
  crates?: readonly { look?: string }[]
}
/** What there is in an arena to hear. */
export type Ground = {
  rooms: Spot[]
  cat?: Spot
  swats: { holeX: number; holeZ: number }[]
}

/** Plays everything that happened in this step of the race. */
export function gpNoise(
  race: Race,
  course: Course | null,
  play: Player,
  ground?: Ground | null,
) {
  const { gp } = race
  if (!gp) return
  const scene: Scene = {
    aloft: 0,
    look: (id) => {
      const h = course?.hazards.find((h) => h.id === id)
      return h ? (h.look ?? h.kind) : ''
    },
    ride: (i) => course?.rides?.[i],
    crate: (i) => course?.crates?.[i]?.look ?? '',
    shot: (id) => gp.projectiles.find((p) => p.id === id),
    cat: ground?.cat,
    hole: (i) => {
      const swat = ground?.swats[i]
      return swat && { x: swat.holeX, z: swat.holeZ }
    },
    room: (i) => ground?.rooms[i],
  }
  for (const e of gp.events) {
    scene.kart = gp.karts.find((k) => k.seat === e.seat)
    scene.aloft = (air[e.seat] ?? 0) / 60
    scene.rode = rides[e.seat]
    for (const [name, cue] of soundOf(e, scene)) play(name, cue)
  }
  for (const k of gp.karts) {
    if (k.mode === 'air' || k.mode === 'glide') air[k.seat]++
    else air[k.seat] = 0
    rides[k.seat] = course?.rides?.[(k as { ride?: number }).ride ?? -1]?.kind
  }
}
