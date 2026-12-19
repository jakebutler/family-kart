import { describe, expect, it } from 'vitest'
import { classScale, STAT_BARS, statsFor } from '../packages/gp/stats'

function map135(stat: number, a: number, b: number, c: number) {
  if (stat <= 3) return a + ((b - a) * (stat - 1)) / 2
  return b + ((c - b) * (stat - 3)) / 2
}

describe('GP stats', () => {
  it('maps each seat bar table to 150cc SI units', () => {
    expect(STAT_BARS).toHaveLength(4)
    for (const bars of STAT_BARS) {
      const s = statsFor(bars.seat)
      expect(s.speed).toBeCloseTo(map135(bars.speed, 21.2, 23.4, 25.2), 10)
      expect(s.accel).toBeCloseTo(map135(bars.accel, 3.4, 2.6, 2.1), 10)
      expect(s.mass).toBeCloseTo(map135(bars.weight, 0.78, 1, 1.28), 10)
      expect(s.turnRate).toBeCloseTo(
        map135(bars.handling, 1.55, 2.05, 2.15),
        10,
      )
      expect(s.grip).toBeCloseTo(map135(bars.grip, 8, 11, 14), 10)
      expect(s.mt).toBeCloseTo(1.12 - 0.06 * bars.mt, 10)
      expect(s.offroad).toBeCloseTo(map135(bars.offroad, 0.4, 0.52, 0.64), 10)
      expect(s.glide).toBeCloseTo(map135(bars.glide, 0.88, 1, 1.12), 10)
      expect(s.driftType).toBe(bars.driftType)
    }
    expect(statsFor(0).speed).toBeCloseTo(24.3, 10)
    expect(statsFor(0).accel).toBe(2.6)
    expect(statsFor(0).mass).toBe(1)
    expect(statsFor(0).driftType).toBe('out')
    expect(statsFor(1).speed).toBe(25.2)
    expect(statsFor(1).mass).toBeCloseTo(0.89, 10)
    expect(statsFor(1).turnRate).toBe(2.15)
    expect(statsFor(1).glide).toBeCloseTo(1.12, 10)
    expect(statsFor(2).mass).toBe(1.28)
    expect(statsFor(2).accel).toBe(3)
    expect(statsFor(3).accel).toBe(2.1)
    expect(statsFor(3).mt).toBeCloseTo(0.82, 10)
  })

  it('gives Skye inside drift and the others outside', () => {
    expect(statsFor(1).driftType).toBe('in')
    expect(statsFor(0).driftType).toBe('out')
    expect(statsFor(2).driftType).toBe('out')
    expect(statsFor(3).driftType).toBe('out')
    expect(STAT_BARS[1].driver).toBe('Skye')
    expect(STAT_BARS[1].driftType).toBe('in')
  })

  it('scales vmax, grip and accel time by class', () => {
    const gp = statsFor(0, 'gp')
    for (const klass of ['picnic', 'rally', 'gp', 'dash'] as const) {
      const scale = classScale(klass)
      const s = statsFor(0, klass)
      expect(s.speed).toBeCloseTo(gp.speed * scale.vmax, 10)
      expect(s.grip).toBeCloseTo(gp.grip * scale.grip, 10)
      expect(s.accel).toBeCloseTo(gp.accel / scale.accel, 10)
      expect(s.mass).toBe(gp.mass)
      expect(s.turnRate).toBe(gp.turnRate)
      expect(s.mt).toBe(gp.mt)
      expect(s.driftType).toBe(gp.driftType)
    }
    expect(classScale('picnic')).toEqual({
      vmax: 0.82,
      grip: 1.12,
      accel: 1.08,
    })
    expect(classScale('rally')).toEqual({ vmax: 0.92, grip: 1.05, accel: 1 })
    expect(classScale('gp')).toEqual({ vmax: 1, grip: 1, accel: 1 })
    expect(classScale('dash')).toEqual({ vmax: 1.18, grip: 0.84, accel: 1.12 })
  })
})
