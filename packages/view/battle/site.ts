import type * as T from 'three'
import type { ArenaDef, BattleState, Block, Room } from '../../battle'
import { groundAt, type Space } from '../../battle/space'
import type { Race } from '../../sim'
import type { Actor } from '../gp/cast'
import { type Bag, ink } from '../gp/mesh'
import type { GpCaps } from '../gp/quality'
import type { Signs } from '../gp/signs'
import type { LapSky } from '../gp/sky'
import type { FxKit, ThemeFx } from '../gp/theme'
import type { Plot } from '../gp/scenery'
import type { Reach } from '../gp/tiles'
import { inRoom } from './ground'

/** What each frame brings to the things that move in an arena. */
export type ArenaFrame = {
  race: Race
  battle: BattleState
  space: Space
  /** Seconds. */
  t: number
  dt: number
}

export type ArenaCast = {
  actors: Actor[]
  /** Sets `live` and poses everything. The rigs are posed afterwards. */
  play(f: ArenaFrame): void
}

/** Meshes with shaders of their own: glass, flakes, the glow of a fire. */
export type ArenaExtras = {
  root: T.Object3D
  /** Once a frame. */
  update(f: ArenaFrame): void
  /** Before each lens draws. `room` is where it stands, or -1 for outside. */
  view?(cam: T.PerspectiveCamera, room: number): void
  dispose(): void
}

export type ArenaFx = Omit<FxKit, 'track'> & { site: Site }

/** Everything that makes one arena look like a place. */
export type ArenaLook = {
  /** The sky of the battle, and the one of its last part. */
  sky: [LapSky, LapSky]
  /** GLSL for the far horizon, as in a race course's theme. */
  horizon?: string
  /**
   * Floors, walls and everything else that stands still, room by room. Draw
   * each block where the data says that it is: karts bump into the data.
   */
  build(site: Site): void | Generator<string, void>
  /** The world outside. It casts no shadows into the rooms. */
  around?(site: Site, plot: Plot): void | Generator<string, void>
  /** Sliding walls, doors, animals: everything that moves by itself. */
  cast(site: Site, phone: boolean): ArenaCast
  /** Whatever the scenery cannot be: see `ArenaExtras`. */
  extras?(site: Site): ArenaExtras
  /** Particles and glows of its own. */
  fx?(kit: ArenaFx): ThemeFx
  /** Where shiny things in this room get what they mirror. Else its middle. */
  mirror?(room: Room): T.Vector3 | undefined
  /**
   * Metres from a lens at which shapes grow plainer here, if that is sooner
   * than elsewhere. `less` is for a small pane or a view through a portal, and
   * `around` says from where on the world outside is drawn in simple shapes.
   */
  reach?(less: boolean): Reach & { around: number }
  /** This look draws its boost pads itself. */
  pads?: true
  /** Grass on ground of kind `leaf`, 0 for none. */
  grass?: number
  /** Share of the light of pops and hits, for places that are white already. */
  glare?: number
}

/** What an arena's look draws with. */
export class Site {
  constructor(
    readonly def: ArenaDef,
    readonly space: Space,
    readonly plot: Plot,
    readonly signs: Signs,
    readonly caps: GpCaps,
  ) {}

  get lamps() {
    return this.plot.lamps
  }

  /** The bags of a room: near, then far. Phones draw the far one only. */
  bags(room: number): [Bag, Bag] {
    return [this.plot.near[room], this.plot.far[room]]
  }

  /** Draws the same into both. */
  both(room: number, draw: (b: Bag, far: boolean) => void) {
    this.bags(room).forEach((b, i) => {
      draw(b, i === 1)
      b.home()
    })
  }

  /** Blocks that stand still, with their index, by room. */
  *still(): Generator<[block: Block, index: number, room: number]> {
    const { def, space } = this
    for (let r = 0; r < def.rooms.length; r++)
      for (const i of space.inRoom[r]) {
        const b = def.blocks[i]
        if (!b.slide && !b.spin && !b.bumper) yield [b, i, r]
      }
  }

  /** The ground of a room as a sheet of cells, coloured one by one. */
  floor(
    room: number,
    cell: number,
    paint: (x: number, z: number, gap: number) => string,
    kind: number | ((x: number, z: number) => number),
    /** Metres that it runs on past the rim. */
    past = 0.6,
  ) {
    const r = this.def.rooms[room]
    this.both(room, (b, far) =>
      sheet(b, r, far ? cell * 2 : cell, paint, kind, past),
    )
  }
}

function sheet(
  b: Bag,
  r: Room,
  cell: number,
  paint: (x: number, z: number, gap: number) => string,
  kind: number | ((x: number, z: number) => number),
  past: number,
) {
  const kindAt = typeof kind === 'number' ? () => kind : kind
  const put = (p: [number, number][], color: string, k: number) => {
    b.kind = k
    const c = ink(color)
    const v = p.map(([x, z]) => b.vert(x, groundAt(r, x, z), z, c))
    b.quad(v[0], v[1], v[3], v[2])
  }
  if (r.r) {
    // Rings, so that the rim is round.
    const rings = Math.ceil(r.r / cell)
    const n = 6 * Math.max(4, Math.round((Math.PI * r.r) / cell / 3))
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < n; i++) {
        const r0 = (j / rings) * r.r
        const r1 = ((j + 1) / rings) * r.r + (j === rings - 1 ? past : 0)
        const a0 = (i / n) * Math.PI * 2
        const a1 = ((i + 1) / n) * Math.PI * 2
        const at = (d: number, a: number): [number, number] => [
          r.x + Math.sin(a) * d,
          r.z - Math.cos(a) * d,
        ]
        const [mx, mz] = at((r0 + r1) / 2, (a0 + a1) / 2)
        put(
          [at(r0, a0), at(r0, a1), at(r1, a1), at(r1, a0)],
          paint(mx, mz, r.r - (r0 + r1) / 2),
          kindAt(mx, mz),
        )
      }
    return
  }
  const nx = Math.ceil((r.hx + past) / cell)
  const nz = Math.ceil((r.hz + past) / cell)
  for (let j = -nz; j < nz; j++)
    for (let i = -nx; i < nx; i++) {
      const x = r.x + (i + 0.5) * cell
      const z = r.z + (j + 0.5) * cell
      if (!inRoom(r, x, z, -past - cell)) continue
      const h = cell / 2
      put(
        [
          [x - h, z + h],
          [x + h, z + h],
          [x + h, z - h],
          [x - h, z - h],
        ],
        paint(
          x,
          z,
          Math.min(r.hx - Math.abs(x - r.x), r.hz - Math.abs(z - r.z)),
        ),
        kindAt(x, z),
      )
    }
}
