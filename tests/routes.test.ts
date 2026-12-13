import { describe, expect, it } from 'vitest'
import {
  at,
  buildRoute,
  compileProject,
  distance,
  emptyProject,
  editRace,
  exportRace,
  importLine,
  nearest,
  parseProject,
  parseRaceRoute,
  sampleProject,
  toLocation,
  toMetres,
  type Point,
} from '../packages/routes'
function circuit(...vertices: [number, number][]) {
  return {
    ...emptyProject(),
    smooth: 1,
    vertices: vertices.map(([x, z]) => ({ x, z })),
  }
}
describe('Track Studio authoring and export', () => {
  it('keeps private geography in a project, discards metadata on export and closes the circuit at its local origin', () => {
    const p = sampleProject()
    const project = parseProject({ ...p, privateNotes: 'secret' })
    const raw = compileProject(project)
    expect(project).toEqual(p)
    expect(
      parseRaceRoute({ ...raw, center: p.center, privateNotes: 'secret' }),
    ).toEqual(raw)
    expect(raw.path[0]).toEqual({ x: 0, z: 0, s: 0 })
    expect(raw.path.at(-1)).toEqual({ x: 0, z: 0, s: raw.length })
    const serialized = JSON.stringify(raw)
    for (const key of [
      'center',
      'lat',
      'lon',
      'vertices',
      'privateNotes',
      'smooth',
      String(p.center.lat),
      String(p.center.lon),
    ])
      expect(serialized).not.toContain(key)
    const moved = structuredClone(project)
    moved.center = { lat: -14, lon: 53 }
    for (const list of [moved.vertices, moved.hazards, moved.landmarks])
      for (const point of list) {
        point.x += 200
        point.z -= 300
      }
    expect(compileProject(moved)).toEqual(raw)
  })
  it('round-trips portable edits without disclosing map position or sending authoring data to players', () => {
    const p = sampleProject()
    p.center = { lat: 63.78231, lon: 7.9958 }
    p.vertices[1].x += 0.123
    p.hazards[0].x += 0.87
    const file = JSON.parse(JSON.stringify(exportRace(p)))
    expect(file.editor.pins[0]).toEqual({ x: 0, z: 0 })
    expect(JSON.stringify(file)).not.toContain('63.78231')
    const loaded = editRace(file)
    expect(loaded.center).not.toEqual(p.center)
    expect(compileProject(loaded)).toEqual(parseRaceRoute(file))
    expect(parseRaceRoute(file)).not.toHaveProperty('editor')
    file.editor.pins[1].x += 0.5
    expect(() => editRace(file)).toThrow()
  })
  it('reproduces equal intervals along the route and places gates in traversal order', () => {
    const raw = compileProject(sampleProject())
    expect(raw.gates).toEqual([
      raw.length * 0.25,
      raw.length * 0.5,
      raw.length * 0.75,
    ])
    for (let i = 1; i < raw.path.length; i++) {
      const p = raw.path[i],
        prev = raw.path[i - 1]
      expect(distance(p, prev)).toBeCloseTo(p.s - prev.s, 8)
      expect(distance(p, prev)).toBeCloseTo(2, 1)
    }
    expect(raw.length).toBeGreaterThan(600)
    expect(compileProject(sampleProject())).toEqual(raw)
  })
  it('reverses the lap while preserving the flag, scenery and physical side of each hazard', () => {
    const p = sampleProject(),
      a = compileProject(p)
    p.vertices = [p.vertices[0], ...p.vertices.slice(1).reverse()]
    const b = compileProject(p)
    expect(a.length).toBeCloseTo(b.length, 6)
    expect(a.path[0]).toEqual(b.path[0])
    a.hazards.forEach(({ s, offset }, i) => {
      expect(b.hazards[i].s).toBeCloseTo(a.length - s, 5)
      expect(b.hazards[i].offset).toBeCloseTo(-offset, 5)
    })
  })
  it('projects clicks at positive offsets to the driver’s right', () => {
    const line = [
      { s: 0, x: 0, z: 0 },
      { s: 50, x: 50, z: 0 },
      { s: 150, x: 50, z: 100 },
    ]
    const p = at(line, 20, 2),
      q = at(line, 75, 2)
    expect(p).toMatchObject({ x: 20, z: 2 })
    expect(q).toMatchObject({ x: 48, z: 25 })
    expect(nearest(line, p)).toMatchObject({ s: 20, offset: 2 })
    expect(nearest(line, q)).toMatchObject({ s: 75, offset: 2 })
  })
  it('rejects unsafe projects before race handoff while leaving the editable draft intact', () => {
    const p = sampleProject()
    expect(() => parseProject({ ...p, name: '<script>' })).toThrow()
    expect(() => parseProject({ ...p, center: { lat: 89, lon: 24 } })).toThrow()
    expect(() =>
      parseProject({ ...p, vertices: Array(501).fill({ x: 1, z: 2 }) }),
    ).toThrow()
    expect(buildRoute(emptyProject())).toMatchObject({
      route: null,
      issue: expect.stringMatching(/three pins/),
    })
    p.landmarks[0] = { ...p.landmarks[0], ...p.vertices[0] }
    expect(buildRoute(p).issue).toMatch(/away from the road/)
    expect(() => compileProject(p)).toThrow(/away from the road/)
    p.landmarks = []
    p.hazards[0] = { ...p.hazards[0], ...p.vertices[0] }
    expect(() => compileProject(p)).toThrow(/start line/)
  })
  it('rejects overlaps, hairpins, duplicated vertices and overlong roads', () => {
    expect(() =>
      compileProject(circuit([0, 0], [300, 300], [0, 300], [300, 0])),
    ).toThrow(/overlap|crossing/)
    expect(() =>
      compileProject(circuit([0, 0], [120, 0], [0, 5], [0, 200])),
    ).toThrow(/doubles back/)
    expect(() =>
      compileProject(circuit([0, 0], [100, 0], [100, 0], [0, 100])),
    ).toThrow(/adjacent pins/)
    expect(() =>
      compileProject(circuit([0, 0], [2000, 0], [2000, 2000], [0, 2000])),
    ).toThrow(/6 km/)
    expect(() =>
      compileProject(circuit([0, 0], [22, 0], [22, 22], [0, 22])),
    ).toThrow(/Tight turn/)
  })
  it('rechecks imported races even if their field types are correct', () => {
    const raw = compileProject(sampleProject())
    function tamper(change: (r: typeof raw) => void) {
      const r = structuredClone(raw)
      change(r)
      expect(() => parseRaceRoute(r)).toThrow()
    }
    tamper((r) => (r.path[10].s += 1))
    tamper((r) => (r.path[0].z = 1))
    tamper((r) => (r.path.at(-1)!.s -= 2))
    tamper((r) => r.gates.reverse())
    tamper((r) => (r.hazards[0].s = 1))
    tamper((r) => (r.hazards[0].offset = 6))
    tamper((r) => (r.landmarks[0].s += 10))
    tamper((r) => (r.landmarks[0].s = r.length + 20))
    tamper((r) => (r.name = ' '))
  })
})
describe('Geographic imports', () => {
  it('round trips local metres with east and south axes', () => {
    const center = { lat: 40, lon: 50 },
      p = { x: 344, z: -109 }
    const next = toLocation(center, p)
    expect(next.lat).toBeGreaterThan(center.lat)
    expect(next.lon).toBeGreaterThan(center.lon)
    expect(distance(p, toMetres(center, next))).toBeLessThan(0.000001)
  })
  it('accepts one closed LineString at a time, strips metadata and removes tiny survey steps', () => {
    const center = { lat: 24, lon: 32 }
    const coords = (p: Point) => {
      const loc = toLocation(center, p)
      return [loc.lon, loc.lat]
    }
    const geometry = {
      type: 'LineString',
      coordinates: circuit(
        [0, 0],
        [2, 0],
        [160, 0],
        [160, 160],
        [0, 160],
        [0, 0],
      ).vertices.map(coords),
    }
    const feature = {
      type: 'Feature',
      geometry,
      properties: { name: 'secret' },
    }
    const p = importLine({ type: 'FeatureCollection', features: [feature] })
    expect(p.vertices).toHaveLength(4)
    expect(p.center).toEqual(center)
    expect(compileProject(p).name).toBe('Imported circuit')
    expect(JSON.stringify(p)).not.toContain('secret')
    expect(() =>
      importLine({ type: 'FeatureCollection', features: [feature, feature] }),
    ).toThrow(/one GeoJSON/)
    geometry.coordinates.pop()
    expect(() => importLine(geometry)).toThrow(/line is open/)
  })
})
