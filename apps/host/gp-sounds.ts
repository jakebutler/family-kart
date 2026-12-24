import type { GpEvent, GpEventKind, GpKart } from '../../packages/gp/types'
import type { Race } from '../../packages/sim'
import { scale } from './sound/craft'
import type { Cue, SoundName } from './sound/play'

// Which sound belongs to what happens in a Grand Prix. One table for events, one
// for the things on the course. Nobody else needs to know about sounds.

/** Events of the rides and arenas, some of which may not exist yet. */
type Upcoming =
  | 'enter'
  | 'exit'
  | 'clank'
  | 'swap'
  | 'bounce'
  | 'squeeze'
  | 'smash'
  | 'launch'
  | 'float'
  | 'flipper'
  | 'bumper'
  | 'kick'
  | 'thud'
  | 'save'
  | 'goal'
  | 'post'
  | 'shrink'
  | 'grow'
/** An event as the engine sends it. */
export type Happening = {
  kind: GpEventKind | Upcoming
  seat: number
  a: number
  b: number
}
type Hit = readonly [name: SoundName, cue?: Cue]
/** What a sound may want to know about the kart. */
export type Scene = {
  kart?: GpKart
  /** Seconds that the kart was in the air until now. */
  aloft: number
  /** Which model a hazard of the course has. */
  look: (id: number) => string
  /** `kind` and `look` of a ride. */
  ride: (i: number) =>
    | {
        kind: string
        look?: string
        debris?: readonly { look: string }[]
      }
    | undefined
  /** Where a projectile is. */
  shot: (id: number) => { x: number; z: number } | undefined
}
type Rule = SoundName | ((e: Happening, s: Scene) => Hit | Hit[] | undefined)

/** Items in the order of GP_ITEMS. Some have an event of their own. */
const FIRE: (SoundName | undefined)[] = [
  'throw',
  'launch',
  'boostBig',
  'shield',
  undefined,
  undefined,
  undefined,
  undefined,
]
/** From metres a second into a share of the hardest knock. */
const hard = (speed: number, most: number) =>
  Math.min(1, 0.25 + (0.75 * Math.abs(speed)) / most)

/** Names of the kinds of rides, in the order of RIDE_KINDS. */
const RIDES = ['mag', 'rail', 'gravity', 'trough', 'ball', 'cannon']

export const gpSounds: Partial<Record<GpEvent['kind'] | Upcoming, Rule>> = {
  hop: (e) => (e.a === 4 ? ['railHop'] : ['hop']),
  land: (_, s) =>
    s.aloft > 0.75
      ? ['landBig', { strength: Math.min(1, 0.4 + s.aloft * 0.3) }]
      : ['land', { strength: Math.min(1, 0.3 + s.aloft) }],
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
  ring: 'ring',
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
    if (kind === 'rail') return ['railOn']
    if (kind === 'ball') return ['packer', { strength: 1 }]
    if (kind === 'cannon' || kind === 'gravity') return
    if (/loop|corkscrew/.test(look))
      return [['rideIn'], ['screams', { delay: 0.35, strength: 0.8 }]]
    return ['rideIn']
  },
  exit: (e) => {
    const kind = RIDES[e.a]
    if (kind === 'cannon') return ['boom', { strength: 0.8 }]
    if (kind === 'gravity' || kind === 'ball') return
    return ['rideOut']
  },
  clank: (e) => ['railOn', { strength: hard(e.a, 30) }],
  swap: (e) => ['railHop', { pan: e.a * 0.5 }],
  bounce: (e) =>
    e.b === 3
      ? [
          ['ballBump', { strength: hard(e.a, 18) }],
          ['thud', { strength: 0.5 }],
        ]
      : ['ballBump', { strength: hard(e.a, 18) }],
  squeeze: 'juicer',
  smash: (e) => ['crate', { strength: hard(e.a, 24) }],
  launch: (e, s) =>
    /rocket|space|orbit/.test(s.ride(e.b)?.look ?? '')
      ? [
          ['rocket', { strength: 1 }],
          ['screams', { delay: 0.5, strength: 0.5 }],
        ]
      : ['cannon'],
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
  debris: (e, s) => {
    const look = s.ride(e.a)?.debris?.[e.b]?.look
    return e.b < 0 ? ['stunt'] : thing(look ?? 'can', 0.9)
  },
  shrink: 'shrink',
  grow: 'grow',
}

/** Events that need no sound, or have one that goes on (see drive.ts). */
export const silent: ReadonlySet<string> = new Set([
  'roulette',
  'weather',
  'clear',
])

/** What a thing on the course answers when somebody runs into it. */
const answers: [look: RegExp, name: SoundName][] = [
  [/orange|ornament|olive|pumpkin|mochi|daruma/, 'ballBump'],
  [/^ball|ball$|soccer|popfly|bowling/, 'kick'],
  [/^bat$/, 'batCrack'],
  [/keeper|paw|pillow|sofa|bed/, 'save'],
  [/bumper|pinball|disc/, 'bumper'],
  [/flipper/, 'flipper'],
  [/cow/, 'moo'],
  [/dog|otto/, 'bark'],
  [/duck/, 'quack'],
  [/frog/, 'frog'],
  [/gull|pelican|pigeon|jay/, 'gull'],
  [/spray|sprinkler|geyser|koi|carp|jelly|whale|seal|octopus/, 'splashSmall'],
  [/stamp/, 'stamp'],
  [/taiko/, 'drum'],
  [/bonfire|blast/, 'burnout'],
  [/crate|box|locker|suitcase|hay|bin|can|cone/, 'crate'],
  [/train|trolley|cablecar|truck|tractor|plane|lowrider|loader/, 'wall'],
]
/** What a thing says besides, when it is alive. */
const cries: [look: RegExp, name: SoundName][] = [
  [/bird|gull|pelican/, 'gull'],
  [/jay/, 'jay'],
  [/dog|otto/, 'bark'],
  [/dragon/, 'roar'],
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
  [/cablecar|trolley/, 'cableBell'],
  [/truck|lowrider|tractor/, 'honk'],
  [/plane|jet/, 'jetPass'],
  [/taiko/, 'drum'],
  [/stamp/, 'stamp'],
  [/gull|pelican|pigeon/, 'gull'],
  [/dragon|lion/, 'roar'],
  [/cow/, 'moo'],
  [/duck/, 'quack'],
  [/frog/, 'frog'],
  [/dog|otto/, 'bark'],
  [/orange|pumpkin|bowling|ornament|tire/, 'thud'],
  [/baseball|popfly/, 'pitcher'],
  [/koi|carp|seal|whale/, 'koi'],
  [/spray|steam|geyser/, 'steam'],
  [/fan|gust/, 'gust'],
  [/keeper/, 'ooh'],
  [/elk/, 'elk'],
  [/eagle|roadrunner/, 'eagle'],
  [/jojo/, 'meow'],
]
export const startOf = (look: string) =>
  starts.find(([re]) => re.test(look))?.[1]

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
type Player = (name: SoundName, cue?: Cue) => void
type Course = {
  hazards: { id: number; kind: string; look?: string }[]
  rides?: { kind: string; look?: string }[]
}

/** Plays everything that happened in this step of the race. */
export function gpNoise(race: Race, course: Course | null, play: Player) {
  const { gp } = race
  if (!gp) return
  const scene: Scene = {
    aloft: 0,
    look: (id) => {
      const h = course?.hazards.find((h) => h.id === id)
      return h ? (h.look ?? h.kind) : ''
    },
    ride: (i) => course?.rides?.[i],
    shot: (id) => gp.projectiles.find((p) => p.id === id),
  }
  for (const e of gp.events) {
    scene.kart = gp.karts.find((k) => k.seat === e.seat)
    scene.aloft = (air[e.seat] ?? 0) / 60
    for (const [name, cue] of soundOf(e, scene)) play(name, cue)
  }
  for (const k of gp.karts) {
    if (k.mode === 'air' || k.mode === 'glide') air[k.seat]++
    else air[k.seat] = 0
  }
}
