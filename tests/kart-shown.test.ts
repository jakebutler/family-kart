import { beforeAll, describe, expect, it, vi } from 'vitest'
import { lookOf } from '../packages/contracts/crew'
import { drivers } from '../packages/contracts/drivers'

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
  const trimmed = (look: number, holiday: boolean) =>
    build(look, false, holiday).rig.trimmed

  /** Triangles drawn on the road: the glider and the eagle are put away. */
  const driven = (look: number, holiday: boolean) => {
    const { rig, kart, glider, prop, eagle } = build(look, false, holiday)
    glider.visible = prop.visible = eagle.visible = false
    kart.animate(1, 15, 0, false)
    rig.pose()
    return rig.meshes.map((m) => m.geometry.drawRange.count / 3)
  }

  // If one of these fails after a change of shape, run:
  // node tools/gp-sight.mjs karts
  it('leaves out what cannot be seen, in every outfit', () => {
    const stale = looks.filter((look) => !trimmed(look, false))
    expect(stale).toEqual([])
  })
  it('does the same at Christmas', () => {
    const stale = looks.filter((look) => !trimmed(look, true))
    expect(stale).toEqual([])
  })
  it('keeps every kart light enough for four panes', () => {
    for (const look of looks) {
      const [near, middle, far] = driven(look, true)
      expect(near).toBeLessThan(8300)
      expect(middle).toBeLessThan(5400)
      expect(far).toBeLessThan(2000)
      expect(driven(look, false)[0]).toBeLessThan(7300)
    }
  })
})
