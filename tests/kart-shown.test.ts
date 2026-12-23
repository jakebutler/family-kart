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
  const size = (look: number, holiday: boolean) => {
    const { rig } = build(look, false, holiday)
    return {
      trimmed: rig.trimmed,
      triangles: rig.meshes.map((m) => m.geometry.index!.count / 3),
    }
  }

  // If one of these fails after a change of shape, run:
  // node tools/gp-sight.mjs karts
  it('leaves out what cannot be seen, in every outfit', () => {
    const stale = looks.filter((look) => !size(look, false).trimmed)
    expect(stale).toEqual([])
  })
  it('does the same at Christmas', () => {
    const stale = looks.filter((look) => !size(look, true).trimmed)
    expect(stale).toEqual([])
  })
  it('keeps every kart light enough for four panes', () => {
    for (const look of looks) {
      const [near, middle, far] = size(look, true).triangles
      expect(near).toBeLessThan(11900)
      expect(middle).toBeLessThan(6500)
      expect(far).toBeLessThan(2400)
    }
  })
})
