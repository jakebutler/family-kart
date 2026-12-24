import type { ArenaDef, Block, Flap, Pad, Patch, Portal, Room } from '../types'

type Some<T, K extends keyof T> = Partial<T> & Pick<T, K>

export function room(r: Some<Room, 'id' | 'name' | 'look'>): Room {
  return {
    x: 0,
    z: 0,
    y: 0,
    hx: r.r ?? 0,
    hz: r.r ?? 0,
    corner: 0,
    r: 0,
    mounds: [],
    surface: 'road',
    ceil: 12,
    ...r,
  }
}

/** Collects the parts of an arena. */
export class Builder {
  blocks: Block[] = []
  flaps: Flap[] = []
  patches: Patch[] = []
  pads: Pad[] = []
  portals: Portal[] = []

  /** `x, z` is the middle, `w` the width across and `l` the length ahead. */
  box(
    look: string,
    x: number,
    z: number,
    w: number,
    l: number,
    y1: number,
    more: Partial<Block> = {},
  ) {
    const b: Block = {
      id: more.id ?? look + this.blocks.length,
      x,
      z,
      hx: w / 2,
      hz: l / 2,
      yaw: 0,
      r: 0,
      y0: 0,
      y1,
      drive: false,
      look,
      ...more,
    }
    this.blocks.push(b)
    return b
  }

  disc(
    look: string,
    x: number,
    z: number,
    r: number,
    y1: number,
    more: Partial<Block> = {},
  ) {
    return this.box(look, x, z, 2 * r, 2 * r, y1, { r, ...more })
  }

  /** Climbs from `y1` to `y2` for one who drives towards `yaw`. */
  ramp(
    look: string,
    x: number,
    z: number,
    w: number,
    l: number,
    yaw: number,
    y1: number,
    y2: number,
    more: Partial<Block> = {},
  ) {
    return this.box(look, x, z, w, l, y1, { yaw, y2, drive: true, ...more })
  }

  flap(
    x: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    look: Flap['look'] = 'flap',
    y = 0,
  ) {
    const id = look + this.flaps.length
    this.flaps.push({ id, x, z, y, yaw, w, h, look })
  }

  patch(p: Some<Patch, 'x' | 'z' | 'look'>) {
    this.patches.push({ hx: 0, hz: 0, yaw: 0, r: 0, y: 0, ...p })
  }

  pad(x: number, z: number, yaw: number, y = 0) {
    this.pads.push({ x, z, y, yaw, hw: 1.7, hl: 1.7 })
  }
}

type Rest = Omit<ArenaDef, 'blocks' | 'flaps' | 'patches' | 'pads' | 'portals'>

export function finish(b: Builder, rest: Rest): ArenaDef {
  const { blocks, flaps, patches, pads, portals } = b
  return { ...rest, blocks, flaps, patches, pads, portals }
}
