import { describe, expect, it } from 'vitest'
import { coursePackets, courseReceiver } from '../packages/contracts/course'
import {
  at,
  compileProject,
  editRace,
  exportRace,
  nearest,
  parseProject,
  parseRaceRoute,
} from '../packages/routes'
import { rosemaryProject } from '../packages/routes/rosemary'
import { lindsay } from '../packages/routes/lindsay'
import { francisco } from '../packages/routes/francisco'
import { segundo } from '../packages/routes/segundo'
import { snoqualmie } from '../packages/routes/snoqualmie'
import { longbeach } from '../packages/routes/longbeach'

// Race distances are the rounded metre values shown in the course picker.
// Repeated signs represent distinct crossings on the race line.
const circuits = [
  {
    project: rosemaryProject(),
    metres: 1309,
    sights: ['Los Alamos Hills', 'Rail Ranch'],
  },
  {
    project: lindsay,
    metres: 1478,
    sights: [
      'Orange Groves',
      'Rail Crossing',
      'Lindsay City Park',
      'Rail Crossing',
    ],
  },
  {
    project: francisco,
    metres: 2114,
    sights: ['Japantown', 'Buchanan Mall', 'Peace Pagoda', 'Japan Center'],
  },
  {
    project: segundo,
    metres: 1899,
    sights: [
      'Imperial Highway',
      'LAX',
      'Runway 25L',
      'Terminal Loop',
      'Sepulveda Blvd',
    ],
  },
  {
    project: snoqualmie,
    metres: 1948,
    sights: [
      'Trailhead',
      'Snoqualmie Valley Trail',
      'Timber Bridge',
      'Mill Pond Bridge',
    ],
  },
  {
    project: longbeach,
    metres: 1900,
    sights: ['4th Street', 'Retro Row', 'Art Theatre', 'Cherry Ave'],
  },
]
describe.each(circuits)('$project.name', ({ project, metres, sights }) => {
  it('closes smoothly at home and passes the signature sights in order', () => {
    const route = compileProject(project)
    const { path, length } = route
    expect(Math.round(length)).toBe(metres)
    expect(path[0]).toEqual({ x: 0, z: 0, s: 0 })
    expect(path.at(-1)).toEqual({ x: 0, z: 0, s: length })
    const start = at(path, 0),
      finish = at(path, length)
    expect(start.dx * finish.dx + start.dz * finish.dz).toBeGreaterThan(0.999)
    const home = route.landmarks.filter(
      (l) => l.kind === 'house' && l.name === 'Home',
    )
    expect(home).toHaveLength(1)
    expect(Math.min(home[0].s, length - home[0].s)).toBeLessThan(10)
    const ordered = route.landmarks
      .filter((l) => sights.includes(l.name))
      .sort((a, b) => a.s - b.s)
    expect(ordered.map((l) => l.name)).toEqual(sights)
    expect(route.gates).toEqual([length / 4, length / 2, (3 * length) / 4])
  })
  it('leaves a clear grid and enough space to recover between obstacles', () => {
    const { hazards, length, path } = compileProject(project)
    const ordered = hazards.map((h) => h.s).sort((a, b) => a - b)
    expect(ordered[0]).toBeGreaterThan(80)
    expect(length - ordered.at(-1)!).toBeGreaterThan(50)
    for (let i = 1; i < ordered.length; i++)
      expect(ordered[i] - ordered[i - 1]).toBeGreaterThan(35)
    // A marker outside the lane would silently clamp on export.
    for (const h of project.hazards)
      expect(nearest(path, h).distance).toBeLessThan(3.25)
  })
  it('round-trips through editable JSON and phone packets without carrying the map center', () => {
    expect(project.center).toEqual({ lat: 0, lon: 0 })
    expect(parseProject(project)).toEqual(project)
    const route = compileProject(project)
    const reanchored = { ...project, center: { lat: 1, lon: 2 } }
    const file = JSON.parse(JSON.stringify(exportRace(reanchored)))
    expect(file).toEqual(exportRace(project))
    expect(JSON.stringify(file)).not.toMatch(/"(center|lat|lon|address)"\s*:/i)
    expect(compileProject(editRace(file))).toEqual(route)
    const clean = parseRaceRoute(file)
    expect(clean).toEqual(route)
    const receive = courseReceiver()
    const packets = coursePackets(clean)
    for (const packet of packets) {
      const wire = JSON.stringify(packet)
      expect(Buffer.byteLength(wire)).toBeLessThan(8192)
      const received = receive(JSON.parse(wire))
      if (packet.last) expect(received).toEqual(route)
      else expect(received).toBeUndefined()
    }
  })
})
it('gives the airport traffic from both sides and keeps the other circuits clear of shuttles', () => {
  for (const { project } of circuits) {
    const crossings = compileProject(project).hazards.filter(
      (h) => h.kind === 'traffic',
    )
    if (project === segundo) {
      expect(crossings.length).toBeGreaterThanOrEqual(3)
      expect(crossings.some((h) => h.offset < 0)).toBe(true)
      expect(crossings.some((h) => h.offset > 0)).toBe(true)
    } else expect(crossings).toHaveLength(0)
  }
})
