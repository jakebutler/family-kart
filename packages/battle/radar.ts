import { arenaOf } from './session'
import { nearestRoom, placeSliders, spaceOf } from './space'
import type { ArenaDef, ArenaKey, Block } from './types'

/** What a radar has to know. Small enough to send to a phone often. */
export type RadarView = {
  arena: ArenaKey
  tick: number
  /** seat, x, z, yaw, balloons, room */
  karts: [number, number, number, number, number, number][]
  /** How far each wall that slides has moved, 0 to 1. */
  slides: Record<number, number>
  /** Metres left around the middle in the last part, or 0. */
  ring: number
  /** Globes that are dark or about to be. */
  dark: number[]
  /** Whom each seat has to pay back, or -1. */
  foes?: number[]
  /** The item box that the spare balloon hangs over. */
  spare?: number
}

/** Metres from the middle of the picture to its rim. */
const REACH = { park: 44, fort: 25, mantel: 31 }
/**
 * In the fort the others only show up now and then, as they were at that
 * moment. Else nobody would ever be surprised round a corner.
 */
const PING = { park: 0, fort: 132, mantel: 0 }
const PX = 6

const floors = new Map<string, HTMLCanvasElement>()

function shape(c: CanvasRenderingContext2D, b: Block) {
  c.save()
  c.translate(b.x, b.z)
  c.beginPath()
  if (b.r) c.arc(0, 0, b.r, 0, 7)
  else {
    c.rotate(b.yaw)
    c.rect(-b.hx, -b.hz, 2 * b.hx, 2 * b.hz)
  }
  c.restore()
}

const FLOOR = '#16306a'
const WALL = '#9db8ee'
const HIGH = '#3f66b8'
const SLOPE = '#5b84d6'

/** Floor, walls and decks of one room, seen from above. */
function floorOf(def: ArenaDef, i: number) {
  const key = def.key + i
  const old = floors.get(key)
  if (old) return old
  const room = def.rooms[i]
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((room.hx * 2 + 2) * PX)
  canvas.height = Math.ceil((room.hz * 2 + 2) * PX)
  const c = canvas.getContext('2d')!
  c.setTransform(
    PX,
    0,
    0,
    PX,
    canvas.width / 2 - room.x * PX,
    canvas.height / 2 - room.z * PX,
  )
  c.beginPath()
  if (room.r) c.arc(room.x, room.z, room.r, 0, 7)
  else
    c.roundRect(
      room.x - room.hx,
      room.z - room.hz,
      room.hx * 2,
      room.hz * 2,
      room.corner,
    )
  c.fillStyle = FLOOR
  c.fill()
  c.lineWidth = 0.9
  c.strokeStyle = WALL
  c.stroke()
  c.clip()
  for (const m of room.mounds) {
    c.beginPath()
    c.ellipse(m.x, m.z, m.rx * 0.7, m.rz * 0.7, m.yaw ?? 0, 0, 7)
    c.fillStyle = m.h > 0 ? '#24488c' : '#0f2350'
    c.fill()
  }
  const inside = spaceOf(def).inRoom[i].map((n) => def.blocks[n])
  const paint = (list: Block[], fill: string) => {
    c.fillStyle = fill
    for (const b of list) {
      shape(c, b)
      c.fill()
    }
  }
  const low = inside.filter((b) => !b.slide && b.y0 < 1.5)
  paint(
    inside.filter((b) => b.drive && b.y2 === undefined && b.y1 > 1),
    HIGH,
  )
  paint(
    low.filter((b) => b.drive && b.y2 !== undefined),
    SLOPE,
  )
  paint(
    low.filter((b) => !b.drive && b.y1 > 0.6),
    WALL,
  )
  floors.set(key, canvas)
  return canvas
}

/** A round picture of what is near, with the way that one drives on top. */
export class Radar {
  private c: CanvasRenderingContext2D
  /** Where everybody was when they last showed up. */
  private seen = new Map<number, { x: number; z: number; room: number }>()
  private pinged = -1

  constructor(readonly canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d')!
  }

  /** `seat` is in the middle. Colours are by seat. */
  draw(v: RadarView, seat: number, colors: readonly string[]) {
    const { c, canvas } = this
    const me = v.karts.find((k) => k[0] === seat)
    if (!me) return
    const def = arenaOf(v.arena)
    const [, x, z, yaw, , at] = me
    const size = canvas.width
    const half = size / 2
    const scale = half / REACH[def.key]
    const room = def.rooms[at]
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, size, size)
    c.save()
    c.beginPath()
    c.arc(half, half, half - 1, 0, 7)
    c.fillStyle = '#071531e6'
    c.fill()
    c.clip()
    c.translate(half, half)
    c.rotate(-yaw)
    c.scale(scale, scale)
    c.translate(-x, -z)
    const floor = floorOf(def, at)
    const [w, h] = [floor.width / PX, floor.height / PX]
    c.drawImage(floor, room.x - w / 2, room.z - h / 2, w, h)
    const space = spaceOf(def)
    if (space.sliders.length) {
      placeSliders(space, v.slides)
      c.fillStyle = '#ffb443'
      for (const i of space.sliders) {
        shape(c, space.blocks[i])
        c.fill()
      }
    }
    if (v.ring > 0 && def.sudden.kind === 'close') {
      c.beginPath()
      c.arc(def.sudden.x, def.sudden.z, v.ring, 0, 7)
      c.lineWidth = 1.1
      c.strokeStyle = '#ff5a4a'
      c.stroke()
    }
    def.portals.forEach((p) => {
      if (p.room !== at) return
      const [cx, cz] = [Math.cos(p.yaw), Math.sin(p.yaw)]
      c.beginPath()
      c.moveTo(p.x - (cx * p.w) / 2, p.z - (cz * p.w) / 2)
      c.lineTo(p.x + (cx * p.w) / 2, p.z + (cz * p.w) / 2)
      c.lineWidth = 2
      c.strokeStyle = v.dark.includes(def.portals[p.to].room)
        ? '#56607a'
        : p.color
      c.stroke()
    })
    const every = PING[def.key]
    const beat = every ? Math.floor(v.tick / every) : v.tick
    if (beat !== this.pinged) {
      this.pinged = beat
      this.seen.clear()
      for (const k of v.karts)
        if (k[4] > 0) this.seen.set(k[0], { x: k[1], z: k[2], room: k[5] })
    }
    const age = every ? (v.tick % every) / every : 0
    // Whoever is to be paid back shows all the time.
    const foe = v.karts.find((k) => k[0] === v.foes?.[seat] && k[4] > 0)
    if (foe) this.seen.set(foe[0], { x: foe[1], z: foe[2], room: foe[5] })
    const dot = (px: number, pz: number, r: number, color: string) => {
      c.beginPath()
      c.arc(px, pz, r / scale, 0, 7)
      c.fillStyle = color
      c.fill()
      c.lineWidth = 1.5 / scale
      c.strokeStyle = '#fff'
      c.stroke()
    }
    const big = size / 22
    for (const [s, k] of this.seen) {
      if (s === seat) continue
      const mark = s === foe?.[0]
      c.globalAlpha = mark ? 1 : 1 - age * 0.72
      if (every && age < 0.35) {
        c.beginPath()
        c.arc(k.x, k.z, ((age / 0.35) * size) / 9 / scale, 0, 7)
        c.lineWidth = 2 / scale
        c.strokeStyle = colors[s]
        c.stroke()
      }
      if (k.room === at) {
        // Whoever is further off shows at the rim.
        const d = Math.hypot(k.x - x, k.z - z)
        const most = REACH[def.key] * 0.93
        const q = d > most ? most / d : 1
        const r = d > most ? big * 0.7 : big
        const [px, pz] = [x + (k.x - x) * q, z + (k.z - z) * q]
        dot(px, pz, r, colors[s])
        if (mark) {
          c.beginPath()
          c.arc(px, pz, (big * 1.75) / scale, 0, 7)
          c.lineWidth = big / 2.6 / scale
          c.strokeStyle = '#ff3b4e'
          c.stroke()
        }
      } else {
        // In another globe: at the door that leads there.
        const i = def.portals.findIndex(
          (p) => p.room === at && def.portals[p.to].room === k.room,
        )
        const p = def.portals[i]
        if (p)
          dot(
            p.x + Math.cos(p.yaw) * (s - 1.5) * 1.6,
            p.z + Math.sin(p.yaw) * (s - 1.5) * 1.6,
            big * 0.7,
            colors[s],
          )
      }
    }
    c.globalAlpha = 1
    // The spare balloon, or the door that leads to it.
    const prize = v.spare === undefined ? undefined : def.boxes[v.spare]
    if (prize) {
      const home = nearestRoom(def, prize.x, prize.z)
      const door = def.portals.find(
        (p) => p.room === at && def.portals[p.to].room === home,
      )
      const to = home === at ? prize : (door ?? prize)
      const d = Math.hypot(to.x - x, to.z - z)
      const most = REACH[def.key] * 0.86
      const q = d > most ? most / d : 1
      const r = (big * (1.15 + 0.25 * Math.sin(v.tick / 6))) / scale
      c.save()
      c.translate(x + (to.x - x) * q, z + (to.z - z) * q)
      c.rotate(yaw)
      c.beginPath()
      c.moveTo(0, r * 1.7)
      c.lineTo(r * 0.5, r * 0.8)
      c.lineTo(-r * 0.5, r * 0.8)
      c.closePath()
      c.ellipse(0, 0, r * 0.88, r, 0, 0, 7)
      c.fillStyle = '#ffd21f'
      c.fill()
      c.lineWidth = 2 / scale
      c.strokeStyle = '#fff'
      c.stroke()
      c.restore()
    }
    c.restore()
    // Oneself, always looking up.
    c.save()
    c.translate(half, half)
    c.beginPath()
    c.moveTo(0, -big * 1.7)
    c.lineTo(big * 1.15, big * 1.2)
    c.lineTo(0, big * 0.6)
    c.lineTo(-big * 1.15, big * 1.2)
    c.closePath()
    c.fillStyle = colors[seat]
    c.fill()
    c.lineWidth = size / 110
    c.strokeStyle = '#fff'
    c.stroke()
    c.restore()
    c.beginPath()
    c.arc(half, half, half - size / 60, 0, 7)
    c.lineWidth = size / 45
    c.strokeStyle = '#ffffffb0'
    c.stroke()
  }
}
