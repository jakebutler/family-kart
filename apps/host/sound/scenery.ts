import type { SoundName } from './recipes'
import type { Place } from './spaces'

/** What a stretch of road sounds like. */
export type Air = {
  /** The echo round a driver. */
  place: Place
  /** What goes on in the background. */
  bed?: SoundName
  /** What the wheels roll on, where the road itself does not say so. */
  floor?: SoundName
}

// Courses change, so stretches are known by words in their names. The first
// line that fits is taken.
const stretches: [course: RegExp, words: RegExp, air: Air][] = [
  [
    /./,
    /pack|factory|juicer/,
    { place: 'hall', bed: 'bedFactory', floor: 'onMetal' },
  ],
  [
    /./,
    /baggage|bags|gate|terminal/,
    { place: 'hall', bed: 'bedAirport', floor: 'onCarpet' },
  ],
  [
    /./,
    /aisle|jumbo|cabin/,
    { place: 'cabin', bed: 'bedCabin', floor: 'onCarpet' },
  ],
  [
    /./,
    /living|(^| )house|santa/,
    { place: 'room', bed: 'bedHome', floor: 'onCarpet' },
  ],
  [/./, /drain|sewer/, { place: 'pipe', bed: 'bedDrain' }],
  [/./, /tunnel/, { place: 'tunnel' }],
  [
    /./,
    /orbit|station|space|dunes|the ring/,
    { place: 'space', bed: 'bedSpace', floor: 'onMetal' },
  ],
  [/./, /blast|launch|re-?entry/, { place: 'open' }],
  [
    /./,
    /match|soccer|diamond|homerun|home run|pitch|stadium/,
    { place: 'stadium', bed: 'bedStadium' },
  ],
  [/./, /creek|rapids|canal/, { place: 'open', bed: 'bedCreek' }],
  [
    /./,
    /bug|garden|lawn|veggie|yard|cannonball/,
    { place: 'open', bed: 'bedGarden' },
  ],
  [/./, /big one|barrel|wave/, { place: 'wave', bed: 'bedSea' }],
  [/./, /queen|ship|deck/, { place: 'open', bed: 'bedSea', floor: 'onWood' }],
  [
    /./,
    /pike|pinball|pier|boardwalk/,
    { place: 'street', bed: 'bedPier', floor: 'onWood' },
  ],
  [
    /longbeach/,
    /lift|drop|jojo|yawn|loop|corkscrew|screw|bowl|hops|cyclone|coaster/,
    { place: 'open', bed: 'bedPier', floor: 'onWood' },
  ],
  [
    /./,
    /golden|bridge|grind|cable|fog/,
    { place: 'valley', bed: 'bedFog', floor: 'onMetal' },
  ],
  [/./, /pagoda|roof/, { place: 'street', bed: 'bedCity', floor: 'onWood' }],
  [/./, /market/, { place: 'street', bed: 'bedMarket' }],
  [/./, /beach|\bsand|dockweiler/, { place: 'open', bed: 'bedSea' }],
  [/./, /runway|flight|approach/, { place: 'open', bed: 'bedAirport' }],
  [
    /./,
    /trestle|timber|mill|log/,
    { place: 'valley', bed: 'bedForest', floor: 'onWood' },
  ],
  [/./, /gorge|leap|switchback|falls/, { place: 'valley', bed: 'bedForest' }],
  [
    /./,
    /orange run|flume|chute/,
    { place: 'open', bed: 'bedGrove', floor: 'onWood' },
  ],
  [/lindsay/, /grove|hill|olive|hay|run/, { place: 'open', bed: 'bedGrove' }],
]
/** The air of a course where no line fits. */
const usual: Record<string, Air> = {
  falls: { place: 'valley', bed: 'bedForest' },
  lindsay: { place: 'street', bed: 'bedTown' },
  francisco: { place: 'street', bed: 'bedCity' },
  longbeach: { place: 'street', bed: 'bedSea' },
  segundo: { place: 'street', bed: 'bedAirport' },
  rosemary: { place: 'street', bed: 'bedPark' },
  // The battles.
  park: { place: 'open', bed: 'bedPark' },
  fort: { place: 'room', bed: 'bedHome', floor: 'onCarpet' },
  mantel: { place: 'globe', bed: 'bedFire' },
}
const plain: Air = { place: 'open', bed: 'bedTown' }

export function airOf(course: string, section?: { key: string; name: string }) {
  const at = section && `${section.key} ${section.name}`.toLowerCase()
  const found =
    at && stretches.find(([c, words]) => c.test(course) && words.test(at))
  return (found && found[2]) || usual[course] || plain
}
/** Every sound that the air of a course can ask for. */
export function airsOf(
  course: string,
  sections: readonly { key: string; name: string }[],
) {
  const list = [airOf(course), ...sections.map((s) => airOf(course, s))]
  return {
    sounds: [
      ...new Set(list.flatMap((a) => [a.bed, a.floor]).filter((n) => n)),
    ] as SoundName[],
    places: [...new Set(list.map((a) => a.place))],
  }
}

/** Now and then somebody or something makes itself heard, far away. */
export const strays: Record<string, readonly SoundName[]> = {
  falls: ['eagle', 'elk', 'trainHorn', 'bark'],
  lindsay: ['moo', 'bark', 'trainHorn', 'moo'],
  francisco: ['cableBell', 'honk', 'gull', 'cableBell', 'shipHorn'],
  longbeach: ['gull', 'shipHorn', 'screams', 'gull'],
  segundo: ['jetPass', 'gull', 'announce', 'jetPass'],
  rosemary: ['bark', 'refWhistle', 'cheer', 'laugh'],
  park: ['laugh', 'bark', 'quack', 'boing', 'laugh'],
  fort: ['bark', 'toot'],
  mantel: ['sleighBells', 'laugh'],
}

/** What greets the first driver who gets somewhere. */
const arrivals: [course: string, words: RegExp, name: SoundName][] = [
  ['falls', /trestle/, 'trainHorn'],
  ['francisco', /pagoda/, 'gong'],
  ['francisco', /leap/, 'drumRoll'],
  ['francisco', /market/, 'drum'],
  ['longbeach', /jojo|yawn/, 'yawn'],
  ['longbeach', /queen|ship/, 'shipHorn'],
  ['longbeach', /pike|pinball/, 'bells'],
  ['segundo', /bags|baggage/, 'announce'],
  ['segundo', /station/, 'radioBeep'],
  ['rosemary', /match|soccer|diamond/, 'cheer'],
  ['rosemary', /chimney/, 'sleighBells'],
  ['rosemary', /creek/, 'quack'],
]
export const greetingOf = (
  course: string,
  { key, name }: { key: string; name: string },
) => {
  const at = `${key} ${name}`.toLowerCase()
  return arrivals.find(([c, words]) => c === course && words.test(at))?.[2]
}
/** Sounds that only one course needs, so that nobody else waits for them. */
export const local: Record<string, readonly SoundName[]> = {
  falls: [
    'geyser',
    'saw',
    'roar',
    'trainPass',
    'bigStep',
    'bigfoot',
    'treeBells',
  ],
  lindsay: [
    'packer',
    'roll',
    'ballBump',
    'crate',
    'juicer',
    'stamp',
    'thud',
    'sprinkler',
    'gust',
    'crossingBell',
    'steam',
  ],
  francisco: [
    'paper',
    'vault',
    'railOn',
    'grind',
    'railHop',
    'sparks',
    'cableHum',
    'drum',
    'gong',
    'koi',
    'roar',
    'firework',
  ],
  longbeach: [
    'chain',
    'coaster',
    'screams',
    'rideIn',
    'rideOut',
    'loopRush',
    'barrel',
    'waveCrash',
    'flipper',
    'bumper',
    'bells',
    'multiball',
    'steam',
    'meow',
  ],
  segundo: [
    'rideIn',
    'rideOut',
    'loopRush',
    'cannon',
    'rocket',
    'launchCount',
    'siren',
    'breath',
    'radioBeep',
    'float',
    'reentry',
    'boom',
    'shutter',
    'gasFlames',
    'cheer',
    'sleigh',
    'juicePop',
  ],
  rosemary: [
    'shrink',
    'grow',
    'kick',
    'ballBounce',
    'refWhistle',
    'net',
    'goalPost',
    'save',
    'goal',
    'ooh',
    'aww',
    'batCrack',
    'cannon',
    'pitcher',
    'cheer',
    'chant',
    'antStep',
    'rideIn',
    'rideOut',
    'loopRush',
    'quack',
    'frog',
    'sprinkler',
    'toot',
  ],
  park: ['quack', 'bark', 'splashIn', 'splashOut'],
  fort: [
    'purr',
    'snore',
    'mrrp',
    'meow',
    'yowl',
    'swat',
    'pawStep',
    'cardboard',
    'wallSlide',
    'catFlap',
  ],
  mantel: ['portal', 'portalHum', 'shake', 'floating', 'sleighBells'],
}
for (const [course, , name] of arrivals)
  local[course] = [...new Set([...local[course], name])]
/** Every battle has balloons. */
const party: readonly SoundName[] = [
  'balloon',
  'lastBalloon',
  'knockedOut',
  'aww',
  'bells',
  'ballBounce',
  'gong',
  'laugh',
]
for (const key of ['park', 'fort', 'mantel'])
  local[key] = [...new Set([...party, ...local[key]])]
/** Sounds of menus and of every race, in the order in which they are needed. */
export const everywhere: readonly SoundName[] = [
  'select',
  'ready',
  'join',
  'choose',
  'move',
  'back',
  'card',
  'wrapOver',
  'wrapTear',
  'unwrap',
  'rewrap',
  'turntable',
  'driver',
  'count',
  'go',
  'boost',
  'pad',
  'box',
  'coin',
  'bump',
  'land',
  'landBig',
  'hop',
  'wall',
  'scrape',
  'onRoad',
  'onDirt',
  'onGrass',
  'wind',
  'burn',
  'skid',
  'slide',
  'corner',
  'stunt',
  'trick',
  'trickLand',
  'boostBig',
  'roulette',
  'rouletteStop',
  'throw',
  'launch',
  'struck',
  'spin',
  'explode',
  'shield',
  'shieldPop',
  'horn',
  'star',
  'shine',
  'starOff',
  'leap',
  'jay',
  'snatch',
  'squash',
  'lap',
  'finalLap',
  'finish',
  'win',
  'bravo',
  'hint',
  'tick',
  'rowSlide',
  'prize',
  'suspense',
  'reveal',
  'applause',
  'confetti',
  'trophy',
  'rewind',
  'shutter',
  'meow',
  'purr',
  'bedFire',
  'cheer',
  'rescue',
  'fall',
  'wrongWay',
  'slipCharge',
  'slipFire',
  'burnout',
  'ring',
  'glideOpen',
  'glideClose',
  'splashIn',
  'splashOut',
  'splashSmall',
  'under',
  'onWater',
  'onIce',
  'current',
  'breach',
  'cloakOn',
  'cloakOff',
  'passBy',
  'boing',
  'sleighBells',
]
