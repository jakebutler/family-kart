import type * as T from 'three'
import type { Take } from './flyover'
import type { Keys } from '../../gp/courses/kit'
import type { GpDebris, GpMag, GpRail } from '../../gp/rides/types'
import type {
  GpBlock,
  GpCrate,
  GpDeck,
  GpGoal,
  GpGoalState,
  GpHazardPose,
  GpKart,
  GpLoose,
  GpSample,
  GpTrack,
} from '../../gp/types'
import type { CableLook } from './cables'
import type { Cast } from './cast'
import type { Decals } from './decals'
import type { Land } from './land'
import type { MagLook } from './mag'
import type { Bag } from './mesh'
import type { Particles } from './particles'
import type { GpCaps } from './quality'
import type { Room } from './tiles'
import type { Shells } from './shells'
import type { Trails } from './trails'
import type { LapSky, Place } from './sky'
import type { Stage } from './stage'
import type { Steps } from './steps'
import type { Sheet } from './water'

/** How a stretch of road is painted. */
export type Look = {
  /** Surface texture: one of KIND. */
  kind: number
  /** Colour of one road cell. `u` runs from -1 at the left to 1. */
  paint: (p: GpSample, u: number, lane: number) => string
  /** The strip at the road's edge, or null for none. */
  kerb: (p: GpSample, side: number) => string | null
  /** The dashed line in the middle, or null for none. */
  line: string | null
  shoulder: (p: GpSample, side: number) => string
  /** Texture of the shoulder. Leaves, unless the road is wood or under water. */
  shoulderKind?: number
  /** Light of its own, 0 to 1. About 0.15 for floors that no daylight meets. */
  glow?: number
  /** Tyre marks, ruts and dirt, 0 to 1. 0 for a road of water, light or ice. */
  worn?: number
  /** All its colours run into each other, as in water. */
  flow?: boolean
}

/** One step of the ground beside the road, from its edge outward. */
export type Rung = [out: number, y: number, color: string, kind: number]

export type Beam = { y0: number; y1: number; thick: number; color: string }
/** A fence, wall or barrier. Each piece runs for four metres. */
export type Rail = {
  kind?: number
  /**
   * How it is built where one can see it from close by. Unset, its beams are
   * planks if they are of wood, and bars with rounded edges if not.
   */
  style?:
    | 'jersey'
    | 'board'
    | 'arrows'
    | 'guard'
    | 'pipes'
    | 'picket'
    | 'planks'
    | 'hedge'
  /** A second colour, for arrows. */
  trim?: string
  beams: Beam[]
  /** The same from afar: one or two beams. */
  far: Beam[]
  post?: {
    color: string
    wide: number
    high: number
    /** Height of its middle. */
    y: number
    /** Metres outside the beams. */
    out?: number
  }
}

/** Road that crosses over lower ground, or runs on an upper floor. */
export type Span = {
  s0: number
  s1: number
  /** The verges stop and start here, if not at the ends. */
  v0?: number
  v1?: number
  /** Timber bents, a plain slab, or nothing: the theme draws its own. */
  body: 'timber' | 'slab' | 'none'
  /** Colours of a slab, and how deep it is. */
  slab?: { side: string; under: string; deep: number; kind?: number }
  /**
   * The ground takes no notice of this road. Needed where it passes over
   * another stretch, climbs a spiral, or runs through a building.
   */
  aloft?: boolean
  /** No road here at all: karts fly across, or fall. */
  open?: boolean
}

export type Clearing = { s: number; lat: number; r: number }

export type Tones = {
  /** Lawns and verges. */
  grass: readonly string[]
  /** Rougher ground: beside rock, and outside the loop. */
  woods: readonly string[]
  rock: readonly string[]
  /** Tall walls, and walls under water. */
  cliff: readonly string[]
}

/** What each frame brings to things that move. */
export type Frame = {
  tick: number
  /** Seconds. */
  t: number
  dt: number
  lap: number
  /** Are hazards switched on? */
  on: boolean
  /**
   * How freshly somebody ran into a hazard, by its number: 1 at that moment,
   * then down to 0 in a third of a second. For lamps and springs.
   */
  struck?(id: number): number
  /**
   * Seconds since somebody last got on a ride, by its place in the course's
   * list. For a batter who swings, or a packer. Infinity if nobody did.
   */
  boarded?(ride: number): number
  /** Goals for loose balls: where each keeper stands and whether he dives. */
  goals?: readonly GpGoalState[]
  /** Seconds since the last goal in this net, by its number. */
  scored?(goal: number): number
  /** Goals of each seat so far, for a scoreboard. */
  tally?: readonly number[]
}

/** Drawn with a bag, or modelled in clay like the drivers, without joints. */
export type ToyShape = Bag | T.Object3D | undefined
/**
 * Shapes of things that karts push, smash or shoot at, in place of plain ones.
 * A bag with nothing in it leaves the thing to the theme's own cast.
 */
export type ToyShapes = {
  /** Stands on y = 0, 2 `r` wide and `tall` high. */
  crate?(c: GpCrate): ToyShape
  /** Radius 1 round the origin. It rolls. */
  ball?(b: GpLoose): ToyShape
  /** Open towards +z, which is where balls come from. The road is at y = 0. */
  goal?(g: GpGoal): ToyShape
  /** Stands on y = 0 and looks towards +z. */
  keeper?(g: GpGoal): ToyShape
  /** In the way of a flight: `r` metres round the origin. It tumbles. */
  debris?(d: GpDebris): ToyShape
}

export type FxKit = {
  track: GpTrack
  caps: GpCaps
  motes: Particles
  decals: Decals
  shells: Shells
  /** Rubber, ruts, foam and ribbons of light that something draws behind it. */
  trails: Trails
  /** Makes the air shimmer in a ball round this place for one frame. */
  heat(x: number, y: number, z: number, size: number, power: number): void
  /**
   * A light that lasts one frame: call it every frame for a fire. The four
   * brightest near the karts count. `power` 1 is a big fire.
   */
  flare(
    x: number,
    y: number,
    z: number,
    color: string,
    reach: number,
    power: number,
  ): void
  /** True `rate` times a second, on average. */
  chance(rate: number, dt: number): boolean
}

export type ThemeFx = {
  /** Return true when it has drawn this hazard. */
  hazard?(p: GpHazardPose, f: Frame): boolean
  ambient?(karts: readonly GpKart[], f: Frame): void
}

/**
 * Draws a part of the course. Work that takes long is best given as a list, or
 * as a generator that yields a name after each section: phones are answered and
 * buttons react in between.
 */
export type Act =
  ((stage: Stage) => void | Generator<string, void>) | readonly Act[]

/** Everything that makes one course look like a place. */
export type Theme = {
  key: string
  land: {
    /**
     * Height of the ground just outside the road, by station, where it leaves
     * road level. Before the first and after the last key it follows the road.
     */
    left: Keys
    right: Keys
    /** Height far from the road. `out` is metres outside the loop. */
    hills?(x: number, z: number, out: number): number
    /**
     * Ground that somebody levelled, for a square or a street: its height and
     * how much of it counts there, 0 to 1.
     */
    level?(x: number, z: number): [y: number, share: number] | undefined
  }
  tones: Tones
  look(track: GpTrack): (p: GpSample) => Look
  /**
   * The ground beside the road. Return null for none, or undefined for the
   * usual grass, bank or rock face. `foot` is the height of the road's edge.
   */
  verge?(
    p: GpSample,
    side: number,
    foot: number,
    land: Land,
  ): Rung[] | null | undefined
  /** What stops karts at the edge. `bend`: this is the outside of a corner. */
  rail(p: GpSample, side: number, n: number, bend: boolean): Rail | null
  spans?: readonly Span[]
  /**
   * The best stretches for the look round before a race. Without them it picks
   * some by itself: see `flyover.ts`.
   */
  reel?: readonly Take[]
  /** A tunnel in which karts and drivers are seen through, by station. */
  xray?: readonly [s0: number, s1: number]
  /**
   * Stretches from which only some of the scenery can be seen. The rest is not
   * drawn from there: neither near nor far shapes, nor whatever is stamped.
   */
  rooms?: readonly Room[]
  /**
   * How a loop, corkscrew, pipe or ring is painted: see `mag.ts`. Return true
   * when the theme has drawn it all by itself, or undefined for the usual one.
   */
  mag?(ride: GpMag, stage: Stage): MagLook | true | undefined
  /** The same for cables to grind along: see `cables.ts`. */
  cables?(ride: GpRail, stage: Stage): CableLook | true | undefined
  /**
   * Colours and texture of open ground, if not grass and rock. With `s` it is
   * drawn with that station's scenery, not with that of the road next to it.
   * `tone` gives each corner a colour of its own, for edges that run softly.
   */
  ground?(
    x: number,
    z: number,
    near: {
      /** Metres to the road. */
      d: number
      s: number
      y: number
      steep: boolean
      inside: boolean
      /** Different for every triangle, for picking a colour. */
      seed: number
    },
  ):
    | {
        color: string
        kind: number
        s?: number
        tone?: (x: number, z: number) => T.Color
      }
    | undefined
  /** Ground that trees keep away from. */
  clearings: readonly Clearing[]
  /** Planks of a raised lane. */
  deck?(d: GpDeck):
    | {
        tones: readonly string[]
        edge: string
        kind?: number
        /** No posts below it. */
        bare?: boolean
        /** False: the theme draws a railing of its own. */
        rail?: false
      }
    | undefined
  /** Draws a solid island. Return false for the usual boulder. */
  block?(stage: Stage, b: GpBlock): boolean
  /** Trees and plants. Comes before buildings, so that shadows fall right. */
  plant: Act
  /** Buildings, signs, crowds and jokes. */
  build: Act
  /**
   * Christmas decorations, in a mesh of their own: strings of lights, wreaths,
   * a tree. Only drawn when the holiday switch is on.
   */
  festive?: Act
  /** The parts of hazards that stand still: rails, vents, posts. */
  fixtures?: Act
  /**
   * Everything that moves: hazards, animals, traffic. Best as a generator that
   * yields a name after each model, so that phones are answered meanwhile.
   */
  cast(stage: Stage, phone: boolean): Cast | Steps<Cast>
  water?: {
    /** Metres of water past the road's edge. 1.6 if not given. */
    wide?(s: number, side: number): number
    /** Foam on the surface, 0 to 1. `edge` is metres from the left bank. */
    foam?(s: number, edge: number): number
    /** Open sea: no weir where it starts and no foam along its sides. */
    calm?: boolean
    /** Drawn before the surface: what shows through it. */
    behind?(sheet: Sheet, stage: Stage): void
    /** Drawn after the surface. */
    front?(sheet: Sheet, stage: Stage): void
    /** What the water itself looks like, shallow and deep. */
    shoal?: string
    basin?: string
    /**
     * Where something falls into flat water, 8 places at most: it boils white
     * for `r` metres, and rings run out from there. `power` is 0 to 1.
     */
    churn?(stage: Stage): { x: number; z: number; r: number; power: number }[]
    /** Colour and reach of the view under water. */
    fog?: { color: string; near: number; far: number }
  }
  sky: {
    /** One for each of the three laps. Weather blends between them. */
    laps: readonly LapSky[]
    /**
     * GLSL that paints the far horizon over `col`. It may use `d` (direction),
     * `az` (0..1 round the compass, 0.5 is north), `peak(az, n, seed)` and the
     * uniforms uZenith, uHorizon, uFog, uSun, uCloud, uDir, uTime, uNight.
     * `uPlace` is the share of a place that is `apart`, and `uEye` the lens.
     */
    horizon: string
    /** Stretches with air of their own: halls, tunnels, a bank of fog. */
    places?: readonly Place[]
  }
  toys?: ToyShapes
  /** Particles and glows of the course's own hazards. */
  fx?(kit: FxKit): ThemeFx
}
