import * as T from 'three'
import { type ArenaDef, standing } from '../../battle'
import { carry } from '../../battle/drive'
import { sight, type Space } from '../../battle/space'
import type { GpKart } from '../../gp/types'
import type { Race } from '../../sim'

/** Where one of the others is, as the pane of a driver shows it. */
export type Spot = {
  seat: number
  /** Seen, behind something in the picture, or not in the picture at all. */
  how: 'seen' | 'hidden' | 'out'
  /**
   * The middle of the kart with its balloons, in parts of the pane from its
   * upper left corner. Without meaning if it is out of the picture.
   */
  x: number
  y: number
  /** Half its height, in parts of the height of the pane. */
  r: number
  /** Which way to turn to face them: radians, above 0 is to the right. */
  turn: number
  /** Metres to drive. */
  far: number
  /** They are in another room, and this is the door that leads there. */
  door: boolean
}

/** What the marks on the pane of one driver need to know. */
export type Spots = {
  /** Whom this driver aims at, or -1, and is there something to throw? */
  aim: number
  locked: boolean
  item: string
  others: Spot[]
}

/** The middle of a kart with its balloons is this high, and half of it is. */
const MIDDLE = 1.45
const HALF = 1.75
/** A part of the pane at each side that does not count as in the picture. */
const EDGE = 0.035

const at = new T.Vector3()
const eye = new T.Vector3()
const ahead = new T.Vector3()
const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0 }

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Does a line go through a door of this room, from its front to its back? */
function passes(
  def: ArenaDef,
  i: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
) {
  const p = def.portals[i]
  const [nx, nz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
  const da = (ax - p.x) * nx + (az - p.z) * nz
  const db = (bx - p.x) * nx + (bz - p.z) * nz
  if (da <= 0 || db >= 0) return 0
  const u = da / (da - db)
  const across =
    (ax + (bx - ax) * u - p.x) * -nz + (az + (bz - az) * u - p.z) * nx
  const up = ay + (by - ay) * u - p.y
  return Math.abs(across) < p.w / 2 && up < p.h ? u : 0
}

/** The door that is the shortest way to somebody in another room, or -1. */
export function doorTo(
  def: ArenaDef,
  room: number,
  x: number,
  z: number,
  home: number,
  tx: number,
  tz: number,
) {
  let best = -1
  let least = Infinity
  def.portals.forEach((p, i) => {
    const q = def.portals[p.to]
    if (p.room !== room || q.room !== home) return
    const far = Math.hypot(p.x - x, p.z - z) + Math.hypot(tx - q.x, tz - q.z)
    if (far >= least) return
    least = far
    best = i
  })
  return { i: best, far: least }
}

/**
 * Where the others are for the driver of `k`. The lens has to stand in the room
 * of that kart, as if there were no portals.
 */
export function spotsOf(
  space: Space,
  race: Race,
  k: GpKart,
  cam: T.PerspectiveCamera,
): Spots {
  const { def } = space
  const st = race.battle!
  const own = st.drivers[k.seat]
  const { room } = own
  const spots: Spots = {
    aim: own.aim,
    locked: own.locked,
    item: k.item ?? '',
    others: [],
  }
  eye.setFromMatrixPosition(cam.matrixWorld)
  cam.getWorldDirection(ahead)
  const look = Math.atan2(ahead.x, -ahead.z)
  const tall = 2 * Math.tan(T.MathUtils.degToRad(cam.fov / 2))

  /** Puts a place on the pane. */
  const place = (s: Spot, x: number, y: number, z: number) => {
    at.set(x, y, z).applyMatrix4(cam.matrixWorldInverse)
    const deep = -at.z
    const front = deep > 0.5
    s.r = HALF / Math.max(1, deep) / tall
    if (front) {
      at.applyMatrix4(cam.projectionMatrix)
      s.x = 0.5 + at.x / 2
      s.y = 0.5 - at.y / 2
    }
    s.turn = wrap(Math.atan2(x - k.x, -(z - k.z)) - look)
    // Seen from behind the kart, what is beside it lies elsewhere.
    if (front) s.turn = Math.abs(s.turn) * (s.x < 0.5 ? -1 : 1)
    return front && s.x > EDGE && s.x < 1 - EDGE && s.y > -0.3 && s.y < 1.02
  }
  const open = (x: number, y: number, z: number, part = 1) =>
    [0.9, 2.6].some(
      (up) =>
        sight(
          space,
          room,
          eye.x,
          eye.y,
          eye.z,
          eye.x + (x - eye.x) * part,
          eye.y + (y + up - eye.y) * part,
          eye.z + (z - eye.z) * part,
          0,
          true,
        ) > 0.98,
    )

  for (const o of race.gp!.karts) {
    if (o === k || !standing(race, o.seat)) continue
    const home = st.drivers[o.seat].room
    const s: Spot = {
      seat: o.seat,
      how: 'out',
      x: 0.5,
      y: 0.5,
      r: 0,
      turn: 0,
      far: Math.hypot(o.x - k.x, o.z - k.z),
      door: false,
    }
    spots.others.push(s)
    const mine = own.aim === o.seat
    if (home === room && place(s, o.x, o.y + MIDDLE, o.z)) {
      s.how = mine || open(o.x, o.y, o.z) ? 'seen' : 'hidden'
      if (s.how === 'seen') continue
    }
    // Perhaps one of the doors shows them.
    let shown = false
    for (let i = 0; i < def.portals.length && !shown; i++) {
      const p = def.portals[i]
      const q = def.portals[p.to]
      if (p.room !== room || q.room !== home) continue
      Object.assign(body, { x: o.x, y: o.y, z: o.z })
      carry(q, p, body)
      const { x, y, z } = body
      const u = passes(def, i, eye.x, eye.y, eye.z, x, y + 1, z)
      if (!u || !open(x, y, z, u)) continue
      const t = { ...s }
      if (!place(t, x, y + MIDDLE, z)) continue
      t.how = 'seen'
      t.far = Math.hypot(x - k.x, z - k.z)
      Object.assign(s, t)
      shown = true
    }
    if (shown || home === room) continue
    const { i, far } = doorTo(def, room, k.x, k.z, home, o.x, o.z)
    const p = def.portals[i]
    if (!p) {
      spots.others.pop()
      continue
    }
    s.door = true
    s.far = far
    // Side by side, if several of them are behind the same door.
    const side = ((o.seat - 1.5) * Math.min(1.5, p.w / 5)) as number
    if (
      place(
        s,
        p.x + Math.cos(p.yaw) * side,
        p.y + p.h * 0.5,
        p.z + Math.sin(p.yaw) * side,
      )
    )
      s.how = 'hidden'
  }
  return spots
}
