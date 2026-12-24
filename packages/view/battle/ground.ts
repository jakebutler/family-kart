import type { ArenaDef, Room } from '../../battle'
import { groundAt, rimGap } from '../../battle/space'
import type { GpSample, GpTrack } from '../../gp/types'

/** Samples in a stretch of 40 m, which the scenery keeps together. */
const EACH = 20

/** Twenty places spread over a room, and how far apart they are. */
function spread(room: Room): { at: [x: number, z: number][]; gap: number } {
  if (room.r) {
    const at: [number, number][] = [[0, 0]]
    for (const [n, r] of [
      [7, 0.42],
      [12, 0.8],
    ])
      for (let i = 0; i < n; i++) {
        const a = ((i + r) / n) * Math.PI * 2
        at.push([Math.cos(a) * room.r * r, Math.sin(a) * room.r * r])
      }
    return { at, gap: room.r * 0.34 }
  }
  const at: [number, number][] = []
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5; i++)
      at.push([((i - 2) / 2.5) * room.hx, ((j - 1.5) / 2) * room.hz])
  return { at, gap: Math.max(room.hx / 5, room.hz / 4) * 1.2 }
}

/**
 * An arena told as if it were a race course, for the parts of the picture that
 * ask where the road is: every room is a stretch of 40 m, and its samples lie
 * all over its floor. There is nothing else on it.
 */
export function groundOf(def: ArenaDef): GpTrack {
  const samples: GpSample[] = []
  def.rooms.forEach((room, r) => {
    const { at, gap } = spread(room)
    for (let i = 0; i < EACH; i++) {
      const x = room.x + at[i][0]
      const z = room.z + at[i][1]
      samples.push({
        i: samples.length,
        s: samples.length * 2,
        x,
        y: groundAt(room, x, z),
        z,
        tx: 0,
        ty: 0,
        tz: -1,
        nx: 1,
        ny: 0,
        nz: 0,
        yaw: 0,
        pitch: 0,
        bank: 0,
        leftW: gap,
        rightW: gap,
        leftShoulder: 0,
        rightShoulder: 0,
        surface: room.surface,
        wallL: 'wall',
        wallR: 'wall',
        zones: 0,
        level: r,
        line: 0,
      } as unknown as GpSample)
    }
  })
  return {
    key: def.key,
    name: def.name,
    lapLength: def.rooms.length * EACH * 2,
    laps: 1,
    samples,
    ramps: [],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [],
    water: [],
    falls: [],
    boxes: [],
    coins: [],
    checkpoints: [],
    respawns: [],
    hazards: [],
    decks: [],
    blocks: [],
    currents: [],
    air: [],
    sections: [],
    introShots: [],
    hash: def.key,
  }
}

/** Is this spot on the floor, `by` metres from the rim at the least? */
export const inRoom = (room: Room, x: number, z: number, by = 0) =>
  rimGap(room, x, z) >= by
