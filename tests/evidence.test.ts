import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Generated fixtures exercise the calculator. Never ship them as evidence.
const script = fileURLToPath(new URL('../tools/evidence.mjs', import.meta.url))
const header =
  'Build,Device,Sample,Capture fps,Contact frame,Visible turn frame,Delay ms (calculated),Notes'
const samples = Array.from({ length: 80 }, (_, i) => {
  const phone = Math.floor(i / 20) + 1,
    sample = (i % 20) + 1
  const delta = sample === 1 ? 32 : sample === 2 ? 18 : phone + 8
  return `0.1.0,iPhone ${phone},${sample},120,10,${10 + delta},"=IF(TRUE,1,"""")","hello,\r\n""test"""`
})
function sheet(rows = samples) {
  return (
    '\uFEFF' +
    [
      header,
      ...rows,
      '',
      ',Device,,,,,19th fastest of 20,Pass <=150 ms',
      ',iPhone 1,,,,,"=IF(COUNT(G2:G21)=20,SMALL(G2:G21,19),""Incomplete"")",',
    ].join('\r\n')
  )
}
function host() {
  return {
    build: '0.1.0',
    started: '2026-12-12T18:00:00.000Z',
    display: [1920, 1080],
    races: 3,
    drops: 0,
    frames: 9000,
    intervals: Array(9000).fill(20),
    maxMs: 20,
    p95ms: 20,
    activeSeconds: 180,
    events: [
      'bound P1',
      'bound P2',
      'bound P3',
      'bound P4',
      'countdown',
      'race',
      'results',
    ].map((event, i) => ({ event, ms: i * 200000 })),
  }
}

function run(log: unknown = host(), csv = sheet(), physical = true) {
  const dir = mkdtempSync(join(tmpdir(), 'kart proof '))
  try {
    const jsonFile = join(dir, 'log.json'),
      csvFile = join(dir, 'test samples.csv')
    writeFileSync(jsonFile, typeof log === 'string' ? log : JSON.stringify(log))
    writeFileSync(csvFile, csv)
    const result = spawnSync(
      process.execPath,
      [script, ...(physical ? ['--physical'] : []), jsonFile, csvFile],
      { encoding: 'utf8' },
    )
    expect(result.stderr).toBe('')
    expect(result.stdout).toContain('Manual only')
    expect(result.stdout).not.toMatch(/\bPASS(?:ED)?\b/i)
    return { output: result.stdout, code: result.status }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe('K05 local evidence calculator', () => {
  it('never certifies equipment or manual tests and defaults to unverified review', () => {
    const r = run(host(), sheet(), false)
    expect(r.code).toBe(1)
    expect(r.output).toContain('Review only')
    expect(r.output).not.toContain('within limits')
  })
  it('blocks a browser automation log even with the physical flag', () => {
    const r = run({ ...host(), automated: true })
    expect(r.code).toBe(1)
    expect(r.output).toContain('F4 AUTOMATED')
    expect(r.output).not.toContain('within limits')
  })
  it('explains each absent input without inventing results', () => {
    const r = spawnSync(process.execPath, [script, '--physical', '-', '-'], {
      encoding: 'utf8',
    })
    expect(r.status).toBe(1)
    expect(r.stdout).toContain('F4 MISSING')
    expect(r.stdout).toContain('F3 MISSING')
    expect(r.stdout).not.toContain('p95')
  })
  it('uses raw frames, independent nearest ranks, inclusively at limits, ignoring CSV formulas', () => {
    const h = host()
    h.intervals = [250, ...Array(449).fill(40), ...Array(8550).fill(33.4)]
    h.p95ms = 33.4
    h.maxMs = 250
    h.activeSeconds = 303.8
    const r = run(h)
    expect(r.output).toContain('p95 33.4 ms')
    expect(r.output.match(/p95 150 ms/g)).toHaveLength(4)
    expect(r.code).toBe(0)
  })
  it('does not pool phones or accept a second slow tap on one phone', () => {
    const rows = [...samples]
    rows[42] = rows[42].replace('120,10,21', '240,10,47')
    const r = run(host(), sheet(rows))
    expect(r.output).toContain('F3 OVER · iPhone 3')
    expect(r.output.match(/F3 OVER/g)).toHaveLength(1)
    expect(r.code).toBe(1)
  })
  it('lists blank, partial and absent samples even if the other devices are complete', () => {
    const rows = [...samples]
    rows[0] = '0.1.0,iPhone 1,1,,,,1,'
    rows[1] = '0.1.0,iPhone 1,2,240,4,,1,'
    rows.splice(2, 1)
    const r = run(host(), sheet(rows))
    expect(r.output).toContain('17/20 · MISSING samples 1, 2, 3')
    expect(r.output.match(/p95 150 ms/g)).toHaveLength(3)
    expect(r.code).toBe(1)
  })
  it('does not round 179.98 seconds up to 180', () => {
    const h = host()
    h.frames--
    h.intervals.pop()
    const r = run(h)
    expect(r.output).toContain('F4 INCOMPLETE')
    expect(r.code).toBe(1)
  })
  it('detects raw stalls and p95 excursions even when rounded summaries hide them', () => {
    const h = host()
    h.intervals.fill(33.401)
    h.intervals[0] = 250.001
    h.activeSeconds = 300.8
    h.p95ms = 33.4
    h.maxMs = 250
    const r = run(h)
    expect(r.output.match(/F4 OVER/g)).toHaveLength(2)
    expect(r.code).toBe(1)
  })
  it('recomputes the frame tail even when the log summary is inconsistent', () => {
    const h = host()
    h.p95ms = 1
    const r = run(h)
    expect(r.output).toContain('p95 20 ms')
    expect(r.output).toContain('Summary differs')
    expect(r.code).toBe(2)
  })
  it.each([
    ['duplicate', samples[0]],
    ['unknown phone', '0.1.0,iPhone 8,20,120,1,5,,'],
    ['reversed', '0.1.0,iPhone 4,20,120,3,1,,'],
    ['slow', '0.1.0,iPhone 4,20,60,0,2,,'],
    ['mixed builds', '0.1.1,iPhone 4,20,120,0,2,,'],
    ['quoted', '"unclosed'],
    ['decimal frame', '0.1.0,iPhone 4,20,120,1.5,3,,'],
  ])('rejects invalid CSV (%s)', (_, last) => {
    const r = run(host(), sheet([...samples.slice(0, -1), last]))
    expect(r.output).toContain('F3 INVALID')
    expect(r.code).toBe(2)
  })
  it.each([
    ['parse', '{'],
    ['summary only', { ...host(), intervals: undefined }],
    [
      'impossible duration',
      { ...host(), events: host().events.map((e) => ({ ...e, ms: 1 })) },
    ],
    ['missing race', { ...host(), events: [{ event: 'demo race', ms: 1 }] }],
    ['non-number', { ...host(), intervals: ['10'], frames: 1 }],
    ['negative', { ...host(), intervals: [-12], frames: 1 }],
    ['count mismatch', { ...host(), frames: 100 }],
  ])(
    'rejects invalid host evidence (%s) while still reporting phone delays',
    (_, data) => {
      const r = run(data)
      expect(r.output).toContain('F4 INVALID')
      expect(r.output).toContain('p95 150 ms')
      expect(r.code).toBe(2)
    },
  )
})
