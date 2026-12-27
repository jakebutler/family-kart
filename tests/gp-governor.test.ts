import { describe, expect, it, vi } from 'vitest'
import {
  beatOf,
  Governor,
  ladderOf,
  Ledger,
  sharpest,
  type Rung,
} from '../packages/view/gp/governor'
import { Pace } from '../packages/view/gp/pace'

const TV = ladderOf(false)
const names = (g: Governor) => `${g.rung.tier} ${g.rung.scale}/${g.rung.trim}`

type Machine = {
  /** Milliseconds of graphics work on the first rung. */
  gpu: number
  /** Milliseconds of script in every frame, whatever is drawn. */
  cpu?: number
  /** Milliseconds between refreshes. */
  screen?: number
  /** Does the browser say when the graphics chip is still at work? */
  tells?: boolean
}

/** Races for some seconds and notes each change of rung with its time. */
function race(g: Governor, m: Machine, seconds: number) {
  const { cpu = 3, screen = 1000 / 60, tells = true } = m
  const log: [at: number, rung: string][] = []
  let t = 0
  let i = 0
  while (t < seconds * 1000) {
    // Work differs a little from place to place on the course.
    const sway = 1 + 0.06 * Math.sin(t / 2300) + 0.02 * Math.sin(i++ * 1.7)
    const gpu = m.gpu * (0.08 + 0.92 * g.rung.cost) * sway
    const beats = Math.max(1, Math.ceil(Math.max(gpu, cpu) / screen - 1e-9))
    const ms = beats * screen
    t += ms
    if (g.frame(ms, tells && gpu > screen)) log.push([t / 1000, names(g)])
  }
  return log
}

describe('the frame rate governor', () => {
  it('leaves a fast machine alone', () => {
    const g = new Governor(TV)
    expect(race(g, { gpu: 9 }, 600)).toEqual([])
    expect(g.level).toBe(0)
  })

  it('finds a smooth picture within seconds', () => {
    for (const gpu of [18, 22, 28, 38]) {
      const g = new Governor(TV)
      const log = race(g, { gpu }, 11)
      expect(log.length, `${gpu} ms`).toBeGreaterThan(0)
      expect(log.at(-1)![0], `${gpu} ms`).toBeLessThan(8)
      const cost = gpu * 1.08 * (0.08 + 0.92 * g.rung.cost)
      expect(cost, `${gpu} ms`).toBeLessThan(1000 / 60)
    }
  })

  it('tries the resolution first, then the finish, then the tier', () => {
    const seen = TV.map((r) => [r.tier, r.trim, r.scale] as const)
    expect(seen.slice(0, 4).every(([t, k]) => t === 'high' && !k)).toBe(true)
    const tiers = seen.map((r) => r[0])
    expect(tiers.lastIndexOf('high')).toBeLessThan(tiers.indexOf('medium'))
    for (let i = 1; i < TV.length; i++)
      expect(TV[i].cost).toBeLessThan(TV[i - 1].cost)
  })

  it('never flip-flops on a machine that is at the edge', () => {
    // The first rung is just too much and the second is fine.
    const g = new Governor(TV)
    const log = race(g, { gpu: 17.5 }, 900)
    const downs = log.filter((_, i) => i % 2 === 0)
    expect(log[0][1]).toBe('high 0.86/0')
    // Fewer and fewer tries at the better picture in a quarter of an hour.
    expect(downs.length).toBeLessThanOrEqual(5)
    const gaps = downs.slice(1).map((d, i) => d[0] - downs[i][0])
    for (let i = 1; i < gaps.length; i++)
      expect(gaps[i]).toBeGreaterThan(gaps[i - 1] * 1.5)
  })

  it('climbs back, slowly, when a burden is gone', () => {
    const g = new Governor(TV)
    race(g, { gpu: 40 }, 12)
    expect(g.level).toBeGreaterThan(1)
    const log = race(g, { gpu: 8 }, 200)
    expect(g.level).toBe(0)
    for (let i = 1; i < log.length; i++)
      expect(log[i][0] - log[i - 1][0]).toBeGreaterThan(8)
  })

  it('ignores hitches, pauses, loading and hidden tabs', () => {
    const g = new Governor(TV)
    let moved = false
    for (let i = 0; i < 20_000; i++) {
      let ms = 1000 / 60
      if (i % 97 === 0) ms = 90
      if (i % 98 === 0) ms = 140
      if (i % 1500 === 0) ms = 4000
      if (i % 1501 === 0) ms = 251
      moved ||= g.frame(ms, i % 97 === 0)
    }
    expect(moved).toBe(false)
    expect(g.level).toBe(0)
  })

  it('does not blame the picture for a screen of 30 or 50 Hz', () => {
    for (const hz of [30, 50]) {
      const screen = 1000 / hz
      const g = new Governor(TV)
      g.listen(Array.from({ length: 40 }, (_, i) => screen + (i % 3) - 1))
      expect(race(g, { gpu: 9, screen }, 300), `${hz} Hz`).toEqual([])
    }
    // Not even if nobody told it: it looks, and gives the picture back.
    const g = new Governor(TV)
    race(g, { gpu: 9, screen: 1000 / 30 }, 60)
    expect(g.level).toBe(0)
    expect(race(g, { gpu: 9, screen: 1000 / 30 }, 300)).toEqual([])
  })

  it('gives the picture back when the script is what takes long', () => {
    const g = new Governor(TV)
    race(g, { gpu: 9, cpu: 24 }, 20)
    expect(g.level).toBe(0)
    expect(race(g, { gpu: 9, cpu: 24 }, 300)).toEqual([])
    // Later the script is quick again, and then 30 a second is late once more.
    race(g, { gpu: 9 }, 10)
    race(g, { gpu: 25 }, 6)
    expect(g.level).toBeGreaterThan(0)
  })

  it('is content with 60 on a faster screen', () => {
    const g = new Governor(TV)
    g.listen(Array(40).fill(1000 / 120))
    expect(race(g, { gpu: 14, screen: 1000 / 120 }, 300)).toEqual([])
  })

  it('changes the tier between races only', () => {
    const g = new Governor(TV)
    race(g, { gpu: 110 }, 60)
    expect(g.rung.tier).toBe('high')
    expect(g.settle()).toBe(true)
    expect(g.rung.tier).toBe('low')
    expect(race(g, { gpu: 110 }, 60).every(([, r]) => r[0] === 'l')).toBe(true)
    // It gets another chance, a long while later.
    expect(g.settle()).toBe(false)
    race(g, { gpu: 9 }, 200)
    expect(g.rung.tier).toBe('low')
    expect(g.settle()).toBe(true)
    expect(g.rung.tier).toBe('high')
  })

  it('forgets a wish for a lighter tier once the race is smooth', () => {
    const g = new Governor(TV)
    race(g, { gpu: 110 }, 20)
    race(g, { gpu: 8 }, 120)
    expect(g.settle()).toBe(false)
    expect(g.rung.tier).toBe('high')
  })

  it('keeps to a tier that was asked for', () => {
    for (const tier of ['high', 'medium', 'low'] as const) {
      const ladder = ladderOf(false, tier)
      expect(ladder.every((r) => r.tier === tier)).toBe(true)
      const g = new Governor(ladder)
      race(g, { gpu: 400 }, 60)
      g.settle()
      expect(g.rung).toBe(ladder.at(-1))
    }
    expect(ladderOf(true, 'high').every((r) => r.tier === 'low')).toBe(true)
  })

  it('never gives up the film on a quick chip', () => {
    const chip = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified)'
    const ladder = ladderOf(false, null, chip)
    const g = new Governor(ladder)
    race(g, { gpu: 400 }, 60)
    g.settle()
    g.guess(1500)
    expect(g.rung.tier).not.toBe('low')
    // What it says about a phone changes nothing.
    expect(ladderOf(true, null, 'Apple GPU')[0].tier).toBe('low')
  })

  it('starts well from one measured frame', () => {
    const at = (ms: number) => {
      const g = new Governor(TV)
      g.guess(ms)
      return names(g)
    }
    expect(at(7)).toBe('high 1/0')
    expect(at(14)).toBe('high 0.86/0')
    expect(at(20)).toBe('high 0.74/0')
    // A busy moment while loading must not cost the whole race its looks.
    expect(at(70)).toBe('high 0.5/2')
    expect(at(1500)).toBe('low 0.6/0')
  })
})

describe('the idle beat', () => {
  it('begins split screen lighter, because each view has its own shapes', () => {
    const quick = ladderOf(false, null, 'Apple M1')
    const at = (ms: number, split: boolean) => {
      const g = new Governor(quick)
      g.guess(ms, split)
      return g.rung
    }
    expect(at(31, false).tier).toBe('high')
    expect(at(31, true).tier).toBe('medium')
    // What is quick enough keeps the best shapes.
    expect(at(21, true).tier).toBe('high')
    expect(at(8, true).scale).toBe(1)
  })
  it('chooses for one view alone, after four were timed', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    for (const [built, ms] of [
      ['high', 31],
      ['medium', 14],
    ] as const) {
      const pace = new Pace(false)
      expect(pace.first('Apple M1')).toBe('high')
      const frame = { w: 1920, h: 1080, ratio: 1, racing: false, built }
      pace.plan({ ...frame, panes: 4, idle: false })
      pace.measured(ms)
      expect(pace.rung.tier).toBe('medium')
      pace.plan({ ...frame, panes: 1, built: 'medium', idle: true })
      expect(pace.rung.tier).toBe('high')
      pace.stop()
    }
    vi.unstubAllGlobals()
  })
  it('reads the screen, whatever else happens', () => {
    expect(beatOf([])).toBeCloseTo(16.67, 1)
    expect(beatOf(Array(30).fill(8.33))).toBeCloseTo(16.67, 1)
    expect(beatOf([...Array(20).fill(33.4), 700, 16, 900])).toBeCloseTo(33.4, 1)
    // A few long ones while the page is busy do not make a slow screen.
    expect(beatOf([...Array(14).fill(60), ...Array(10).fill(16.7)])).toBe(16.7)
  })
})

describe('the size of the picture', () => {
  const pixels = (w: number, h: number, ratio: number, panes: number) =>
    w * h * sharpest(w, h, ratio, panes) ** 2

  it('is as sharp as the screen, up to a limit', () => {
    // A plain monitor gets each of its pixels.
    expect(sharpest(1920, 1080, 1, 4)).toBe(1)
    // A Retina screen gets more than one for each CSS pixel.
    expect(sharpest(1728, 1117, 2, 1)).toBeGreaterThan(1.3)
    for (const [w, h, ratio] of [
      [3840, 2160, 1],
      [1920, 1080, 2],
      [3008, 1692, 2],
    ])
      for (const panes of [1, 2, 3, 4]) {
        const n = pixels(w, h, ratio, panes)
        expect(n).toBeLessThan(panes > 2 ? 3.01e6 : 3.71e6)
        expect(n).toBeGreaterThan(2e6)
      }
  })
})

describe('the ledger', () => {
  function shelf() {
    const map = new Map<string, string>()
    return {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
    }
  }
  const memo = (ladder: readonly Rung[], r: string) => ({
    level: ladder.findIndex((x) => x.tier === r),
    wait: 48_000,
  })

  it('remembers each number of panes', () => {
    const store = shelf()
    const a = new Ledger(store)
    a.write(TV, 4, 3, { level: 2, wait: 48_000 })
    a.write(TV, 1, 3.7, { level: 0, wait: 12_000 })
    const b = new Ledger(store)
    expect(b.read(TV, 4, 3)).toEqual({ level: 2, wait: 48_000 })
    expect(b.read(TV, 1, 3.7)?.level).toBe(0)
    expect(b.read(TV, 2, 3.7)).toBeNull()
    // Another screen, or a tier that was asked for, is another matter.
    expect(b.read(TV, 4, 1.4)).toBeNull()
    expect(b.read(ladderOf(false, 'high'), 4, 3)).toBeNull()
  })

  it('gives the best tier another chance the next day', () => {
    let hour = 100
    const l = new Ledger(shelf(), () => hour * 3_600_000)
    l.write(TV, 4, 3, memo(TV, 'low'))
    hour += 2
    expect(l.read(TV, 4, 3)).not.toBeNull()
    hour += 12
    expect(l.read(TV, 4, 3)).toBeNull()
    // Finer steps are kept for as long as they work.
    l.write(TV, 4, 3, { level: 1, wait: 12_000 })
    hour += 1000
    expect(l.read(TV, 4, 3)?.level).toBe(1)
  })

  it('survives a store that is broken, full or forbidden', () => {
    const none = new Ledger(null)
    none.write(TV, 4, 3, { level: 2, wait: 1 })
    expect(none.read(TV, 4, 3)).toBeNull()
    for (const junk of ['{', 'null', '7', '{"4,high,8":{"level":99}}']) {
      const l = new Ledger({
        getItem: () => junk,
        setItem: () => {
          throw Error('full')
        },
      })
      expect(l.read(TV, 4, 3)).toBeNull()
      l.write(TV, 4, 3, { level: 2, wait: 1 })
    }
  })
})
