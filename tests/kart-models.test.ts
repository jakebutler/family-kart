import { beforeAll, describe, expect, it, vi } from 'vitest'
import { lookOf } from '../packages/contracts/crew'
import { drivers } from '../packages/contracts/drivers'
import type { GpQuality } from '../packages/view/gp/quality'

/** Enough of a canvas for the soft shadow under a kart. */
const pen = new Proxy(
  {},
  {
    get: (_, key) =>
      String(key).endsWith('Gradient')
        ? () => ({ addColorStop() {} })
        : () => {},
    set: () => true,
  },
)

describe('the karts of a Grand Prix', () => {
  let build: typeof import('../packages/view/gp/karts').buildGpKart
  beforeAll(async () => {
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => pen }),
    })
    build = (await import('../packages/view/gp/karts')).buildGpKart
  })

  const looks = drivers.flatMap((d, i) => d.outfits.map((_, o) => lookOf(i, o)))

  /** Triangles drawn on the road: the glider and the eagle are put away. */
  const driven = (look: number, quality: GpQuality, holiday = true) => {
    const { rig, kart, glider, prop, eagle } = build(look, quality, holiday)
    glider.visible = prop.visible = eagle.visible = false
    kart.animate(1, 15, 0, false)
    rig.pose()
    return rig.meshes.map((m) => m.geometry.drawRange.count / 3)
  }

  it('draws the driver before the lens finely, and the rest for less', () => {
    for (let who = 0; who < drivers.length; who++) {
      const [own, near, middle, far] = driven(lookOf(who, 0), 'high')
      expect(own).toBeLessThan(130_000)
      expect(own).toBeGreaterThan(40_000)
      expect(near).toBeLessThan(72_000)
      expect(middle).toBeLessThan(30_000)
      expect(far).toBeLessThan(4600)
    }
  }, 60_000)

  it('keeps every outfit light enough for a phone', () => {
    for (const look of looks) {
      const [near, far] = driven(look, 'low')
      expect(near).toBeLessThan(9000)
      expect(far).toBeLessThan(4600)
    }
  }, 60_000)
})
