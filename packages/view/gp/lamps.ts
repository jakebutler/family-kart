import * as T from 'three'
import { lit, look } from './light'
import { ink } from './mesh'
import { rush, type Steps } from './steps'

type Lamp = {
  x: number
  y: number
  z: number
  r: number
  g: number
  b: number
  radius: number
}

/**
 * Lamps that light the course at night. They are painted once into a map seen
 * from above, so a thousand cost no more than one. `SkyMix.night` turns them up.
 */
export class Lamps {
  readonly list: Lamp[] = []

  /**
   * `radius` is how far the light reaches along the ground, in metres. It
   * reaches as far up and down, but no less than 6 m. `power` 1 is a street
   * lamp; 2 or 3 is a floodlight.
   */
  add(
    x: number,
    y: number,
    z: number,
    color: string | T.Color,
    radius: number,
    power = 1,
  ) {
    const c = ink(color)
    this.list.push({
      x,
      y,
      z,
      r: c.r * power,
      g: c.g * power,
      b: c.b * power,
      radius,
    })
  }

  /** Paints the map and hands it to every shader. */
  build() {
    rush(this.paint())
  }

  *paint(size = look.fine ? 1024 : 512): Steps<void> {
    look.lamps = this.list.length > 0
    if (!look.lamps) return
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const l of this.list) {
      x0 = Math.min(x0, l.x - l.radius)
      z0 = Math.min(z0, l.z - l.radius)
      x1 = Math.max(x1, l.x + l.radius)
      z1 = Math.max(z1, l.z + l.radius)
    }
    // A dark rim keeps the edge from smearing outward.
    const span = Math.max(x1 - x0, z1 - z0, 1) * (1 + 6 / size)
    x0 = (x0 + x1 - span) / 2
    z0 = (z0 + z1 - span) / 2
    const hue = new Float32Array(size * size * 4)
    const aim = new Float32Array(size * size * 4)
    const step = span / size
    for (const [i, l] of this.list.entries()) {
      if (i % 40 === 39) yield 'lamps'
      const reach = Math.max(6, l.radius)
      const ix = (l.x - x0) / step
      const iz = (l.z - z0) / step
      const n = l.radius / step
      const most = Math.max(l.r, l.g, l.b)
      for (
        let j = Math.max(0, Math.floor(iz - n));
        j <= Math.min(size - 1, iz + n);
        j++
      )
        for (
          let i = Math.max(0, Math.floor(ix - n));
          i <= Math.min(size - 1, ix + n);
          i++
        ) {
          const dx = l.x - (x0 + (i + 0.5) * step)
          const dz = l.z - (z0 + (j + 0.5) * step)
          const d = Math.hypot(dx, dz) / l.radius
          if (d >= 1) continue
          const w = (1 - d * d) ** 2 / (1 + 4 * d * d)
          const at = (j * size + i) * 4
          hue[at] += l.r * w
          hue[at + 1] += l.g * w
          hue[at + 2] += l.b * w
          const k = most * w
          aim[at] += dx * k
          aim[at + 1] += dz * k
          aim[at + 2] += l.y * k
          aim[at + 3] += reach * k
          hue[at + 3] += k
        }
    }
    const half = (a: Float32Array) => {
      const out = new Uint16Array(a.length)
      for (let i = 0; i < a.length; i++)
        if (a[i]) out[i] = T.DataUtils.toHalfFloat(a[i])
      const t = new T.DataTexture(
        out,
        size,
        size,
        T.RGBAFormat,
        T.HalfFloatType,
      )
      t.magFilter = t.minFilter = T.LinearFilter
      t.needsUpdate = true
      return t
    }
    for (let i = 0; i < hue.length; i += 4) {
      const k = hue[i + 3]
      if (k) for (let c = 0; c < 4; c++) aim[i + c] /= k
    }
    yield 'lamps'
    lit.uLampHue.value = half(hue)
    yield 'lamps'
    lit.uLampAim.value = half(aim)
    lit.uLampBox.value.set(x0, z0, 1 / span, 1 / span)
  }

  dispose() {
    lit.uLampHue.value?.dispose()
    lit.uLampAim.value?.dispose()
    lit.uLampHue.value = lit.uLampAim.value = null
    look.lamps = false
  }
}
