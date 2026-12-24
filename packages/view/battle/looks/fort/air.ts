import { MOTE } from '../../../gp/particles'
import type { ThemeFx } from '../../../gp/theme'
import type { ArenaFx, Site } from '../../site'
import { FIRE, roomOf, WINDOW } from './beyond'

/** What floats, falls and flickers in the room and round the fort. */

/** The walls that slide tell here how loud their sirens are, 0 to 1. */
const ALARMS = new WeakMap<Site, { warn: number; goes: boolean }>()
export function alarmOf(site: Site) {
  let a = ALARMS.get(site)
  if (!a) ALARMS.set(site, (a = { warn: 0, goes: false }))
  return a
}

const FLAKE = {
  kind: MOTE.flake,
  color: '#f4f8ff',
  size: 0.5,
  life: 9,
  fall: 0.02,
  alpha: 0.9,
}
const EMBER = {
  kind: MOTE.ember,
  color: '#ff9a3c',
  size: 0.3,
  life: 3.2,
  fall: -0.5,
}
const SPECK = {
  kind: MOTE.ember,
  color: '#b8ccff',
  size: 0.07,
  life: 7,
  fall: 0.01,
  alpha: 0.5,
}
const DUST = {
  kind: MOTE.puff,
  color: '#d9b98c',
  size: 0.5,
  life: 1.1,
  grow: 1.4,
  fall: -0.2,
  drag: 1.5,
  alpha: 0.4,
}

export function air({ site, motes, chance, flare }: ArenaFx): ThemeFx {
  const { def, space } = site
  const [room] = def.rooms
  const r = roomOf(room.hx, room.hz)
  const any = (w: number) => (Math.random() - 0.5) * w
  return {
    ambient(karts, { t, dt }) {
      // Snow falls past the window, behind the glass.
      for (let i = 0; i < 2; i++)
        if (chance(16, dt))
          motes.add(
            FLAKE,
            -r.X - 3 - Math.random() * 14,
            WINDOW.y + WINDOW.h + 6,
            any(WINDOW.w + 16),
            0.4,
            -4.6 - Math.random() * 2,
            0.8 + any(1),
          )
      const z = -r.Z + 4.5
      if (chance(7, dt))
        motes.add(EMBER, FIRE.along + any(9), 5, z, any(1.6), 5, any(1))
      const lick = 0.75 + 0.14 * Math.sin(t * 9) + 0.11 * Math.sin(t * 14.3 + 1)
      flare(FIRE.along, 9, z + 6, '#ff7a2c', 58, 1.1 * lick)
      // Dust that hangs in the light, wherever somebody can see it.
      for (const k of karts)
        if (chance(5, dt))
          motes.add(
            SPECK,
            k.x + any(26),
            0.6 + Math.random() * 4,
            k.z + any(26),
          )
      const { warn, goes } = alarmOf(site)
      if (!warn && !goes) return
      for (const i of space.sliders) {
        const b = space.blocks[i]
        const flash = 0.5 + 0.5 * Math.sin(t * 17)
        flare(b.x, b.y1 + 0.8, b.z, '#ff3a22', 13, 0.35 + 1.1 * flash)
        if (!goes || !chance(26, dt)) continue
        const u = any(2) * b.hx
        const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]
        motes.add(DUST, b.x + c * u, 0.15, b.z + s * u, any(2), 0.8, any(2))
      }
    },
  }
}
