// Shared, DOM-free route compiler. Local coordinates use metres, +X east and
// +Z south. The authoring centre is deliberately absent from a race export.
import { z } from 'zod'

export const LANDMARKS = ['house', 'park', 'school', 'tree', 'sign'] as const
export const HAZARDS = [
  'puddle',
  'sand',
  'sprinkler',
  'traffic',
  'ball',
  'barrier',
] as const
export const RACE_KEY = 'family-kart:route:v1'
export const PROJECT_KEY = 'family-kart:studio:v1'
const EARTH = 6378137
const DEG = Math.PI / 180
const MAX = 6000
const WIDTH = 10
const MAX_VERTICES = 500
const n = z.number().finite().min(-20_000).max(20_000)
const text = z
  .string()
  .trim()
  .min(1)
  .max(48)
  .refine((s) => !/[<>\u0000-\u001f]/.test(s), 'Use a plain text name.')
const point = z.object({ x: n, z: n })
const lm = point.extend({ name: text, kind: z.enum(LANDMARKS) })
const hazard = point.extend({ name: text, kind: z.enum(HAZARDS) })
const centre = z.object({
  lat: z.number().min(-84).max(84),
  lon: z.number().min(-180).max(180),
})
const offset = z.number().min(-3.25).max(3.25)
const station = z.number().min(0).max(MAX)
const projectSchema = z.object({
  version: z.literal(1),
  format: z.literal('family-kart-project'),
  name: text,
  center: centre,
  vertices: z.array(point).max(MAX_VERTICES),
  smooth: z.number().min(0).max(1),
  landmarks: z.array(lm).max(100),
  hazards: z.array(hazard).max(50),
})
const raceSchema = z.object({
  version: z.literal(1),
  name: text,
  width: z.literal(WIDTH),
  length: station.min(80),
  gates: z.array(station).length(3),
  path: z
    .array(point.extend({ s: station }))
    .min(16)
    .max(4000),
  landmarks: z.array(lm.extend({ s: station })).max(100),
  hazards: z
    .array(z.object({ name: text, kind: z.enum(HAZARDS), s: station, offset }))
    .max(50),
})
export type Point = z.infer<typeof point>
export type Location = z.infer<typeof centre>
export type Project = z.infer<typeof projectSchema>
export type RaceRoute = z.infer<typeof raceSchema>
type Sample = RaceRoute['path'][number]
export function parseProject(raw: unknown): Project {
  const obj = projectSchema.safeParse(raw)
  if (!obj.success)
    throw Error(
      'Invalid project. Check its name, coordinates, vertex count and marker types.',
    )
  return obj.data
}
export function emptyProject(): Project {
  return {
    version: 1,
    format: 'family-kart-project',
    name: 'New circuit',
    center: { lat: 37.7749, lon: -122.4194 },
    vertices: [],
    smooth: 0.7,
    landmarks: [],
    hazards: [],
  }
}
export function sampleProject(): Project {
  return {
    ...emptyProject(),
    name: 'Summit Circuit',
    vertices: [
      { x: -33, z: -48 },
      { x: 12, z: -77 },
      { x: 66, z: -71 },
      { x: 122, z: -19 },
      { x: 114, z: 34 },
      { x: 54, z: 65 },
      { x: 7, z: 36 },
      { x: -40, z: 43 },
      { x: -84, z: 68 },
      { x: -128, z: 47 },
      { x: -132, z: -6 },
      { x: -87, z: -44 },
    ],
    landmarks: [
      { kind: 'house', name: 'The lodge', x: -66, z: -19 },
      { kind: 'park', name: 'Pine park', x: 74, z: 2 },
      { kind: 'tree', name: 'Lone fir', x: 8, z: 76 },
    ],
    hazards: [
      { kind: 'puddle', name: 'Meltwater', x: 122, z: -5 },
      { kind: 'sand', name: 'Snow drift', x: -72, z: 60 },
    ],
  }
}
export function toMetres(center: Location, point: Location): Point {
  return {
    x: (point.lon - center.lon) * DEG * EARTH * Math.cos(center.lat * DEG),
    z: (center.lat - point.lat) * DEG * EARTH,
  }
}
export function toLocation(center: Location, p: Point): Location {
  return {
    lon: center.lon + p.x / DEG / EARTH / Math.cos(center.lat * DEG),
    lat: center.lat - p.z / DEG / EARTH,
  }
}
export function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.z - a.z)
}
export function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
}
function projection(a: Point, b: Point, p: Point) {
  const x = b.x - a.x,
    z = b.z - a.z
  return Math.min(
    1,
    Math.max(0, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)),
  )
}
export function nearest(path: Sample[], p: Point) {
  let best = Infinity,
    s = 0,
    offset = 0,
    segment = 0
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      t = projection(a, b, p)
    const d = distance(p, lerp(a, b, t))
    if (d >= best) continue
    best = d
    s = a.s + (b.s - a.s) * t
    segment = j - 1
    offset =
      ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) /
      (distance(a, b) || 1)
  }
  return { s, offset, distance: best, segment }
}
export function at(path: Sample[], s: number, offset = 0) {
  let lo = 0,
    hi = path.length - 1
  while (hi - lo > 1) {
    const i = (lo + hi) >> 1
    if (path[i].s <= s) lo = i
    else hi = i
  }
  const a = path[lo],
    b = path[hi],
    len = distance(a, b) || 1
  const p = lerp(a, b, Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))))
  const dx = (b.x - a.x) / len,
    dz = (b.z - a.z) / len
  return { x: p.x - dz * offset, z: p.z + dx * offset, dx, dz }
}
function orient(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
}
function crosses(a: Point, b: Point, c: Point, d: Point) {
  return (
    orient(a, b, c) * orient(a, b, d) < 0 &&
    orient(c, d, a) * orient(c, d, b) < 0
  )
}
function checkRoad(path: Sample[], length: number) {
  const first = path[0],
    last = path.at(-1)!
  if (
    first.s !== 0 ||
    first.x !== 0 ||
    first.z !== 0 ||
    last.x !== 0 ||
    last.z !== 0 ||
    last.s !== length
  )
    throw Error('Start and finish must share the same point.')
  const bins = new Map<number, number[]>()
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i],
      b = path[i + 1],
      prev = path[i === 0 ? path.length - 2 : i - 1]
    const step = distance(a, b)
    if (
      step < 0.1 ||
      step > 4 ||
      b.s <= a.s ||
      Math.abs(b.s - a.s - step) > 0.01
    )
      throw Error('Invalid sample spacing or progress. Rebuild the route.')
    const angle = Math.atan2(
      Math.abs(orient(prev, a, b)),
      (a.x - prev.x) * (b.x - a.x) + (a.z - prev.z) * (b.z - a.z),
    )
    const turnRadius = (distance(prev, a) + step) / (2 * angle)
    if (turnRadius < 6.1)
      throw Error(
        'Tight turn near ' +
          Math.round(a.s) +
          ' m. Move the pins farther apart or increase smoothing.',
      )
    // Centreline segments are ≤4 m, so adjacent cells cover all potential
    // overlaps. Ignore local neighbours by arc length, including the seam.
    const gx = Math.floor(a.x / 16),
      gz = Math.floor(a.z / 16)
    for (let x = gx - 1; x <= gx + 1; x++)
      for (let z = gz - 1; z <= gz + 1; z++) {
        const prevIds = bins.get(x * 10000 + z)
        if (!prevIds) continue
        for (const j of prevIds) {
          const c = path[j],
            d = path[j + 1],
            delta = a.s - c.s
          if (
            i !== j + 1 &&
            !(i === path.length - 2 && j === 0) &&
            crosses(a, b, c, d)
          )
            throw Error(
              'Road crossing near ' +
                Math.round(a.s) +
                ' m. Separate the two sections.',
            )
          if (
            Math.min(delta, length - delta) > 17 &&
            distance(a, c) < WIDTH + 0.25
          )
            throw Error(
              'Roads overlap near ' +
                Math.round(a.s) +
                ' m. Leave room for both lanes.',
            )
        }
      }
    const key = gx * 10000 + gz
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key)!.push(i)
  }
}
function checkRoute(route: RaceRoute) {
  const { path, length } = route
  checkRoad(path, length)
  if (route.gates.some((s, i) => Math.abs(s - (length * (i + 1)) / 4) > 0.02))
    throw Error('Gate distances do not match this circuit.')
  for (const h of route.hazards) {
    const dist = Math.min(h.s, length - h.s)
    if (dist < 12)
      throw Error('Move ' + h.name + ' at least 12 m away from the start line.')
  }
  for (const l of route.landmarks) {
    const near = nearest(path, l)
    if (near.distance < 8)
      throw Error(
        'Move ' + l.name + ' away from the road. Leave 8 m from its center.',
      )
    if (
      l.s > length ||
      (Math.abs(l.s - near.s) > 0.1 && Math.abs(l.s - near.s) < length - 0.1)
    )
      throw Error('Landmark progress does not match this circuit.')
  }
}
export function parseRaceRoute(raw: unknown): RaceRoute {
  const parsed = raceSchema.safeParse(raw)
  if (!parsed.success)
    throw Error('Invalid race file. Use the race export from Track Studio.')
  checkRoute(parsed.data)
  return parsed.data
}
function unit(a: Point, b: Point) {
  const d = distance(a, b) || 1
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }
}
// Periodic chord-weighted cubic segments through the pins, resampled by
// distance. The first pin remains exactly on the start line.
function sample(vertices: Point[], smooth: number) {
  const count = vertices.length
  if (count < 3) throw Error('Place at least three pins to preview a loop.')
  const v = (i: number) => vertices[(i + count) % count]
  const tangents: Point[] = []
  let total = 0
  for (let i = 0; i < count; i++) {
    const prev = v(i - 1),
      p = v(i),
      next = v(i + 1)
    const len = distance(p, next)
    if (len < 1) throw Error('Move adjacent pins at least 1 m apart.')
    total += len
    const a = unit(prev, p),
      b = unit(p, next)
    if (a.x * b.x + a.z * b.z < -0.93)
      throw Error('Pin ' + (i + 1) + ' doubles back. Widen the turn.')
    const amount = 0.36 + smooth * 0.74
    tangents.push({
      x: ((a.x + b.x) * amount) / 2,
      z: ((a.z + b.z) * amount) / 2,
    })
  }
  if (total > MAX) throw Error('Keep the loop under 6 km.')
  const path: Sample[] = [{ ...v(0), s: 0 }]
  let s = 0
  for (let i = 0; i < count; i++) {
    const a = v(i),
      b = v(i + 1),
      u = tangents[i],
      w = tangents[(i + 1) % count]
    const len = distance(a, b),
      n = Math.max(4, Math.ceil(len / 0.6))
    for (let step = 1; step <= n; step++) {
      const t = step / n,
        f = 1 - t
      const p = lerp(a, b, t * t * (3 - 2 * t))
      p.x += t * f * len * (f * u.x - t * w.x)
      p.z += t * f * len * (f * u.z - t * w.z)
      if (step === n) {
        p.x = b.x
        p.z = b.z
      }
      s += distance(p, path.at(-1)!)
      path.push({ ...p, s })
    }
  }
  if (s < 80 || s > MAX) throw Error('Choose a circuit between 80 m and 6 km.')
  const n = Math.ceil(s / 2)
  const out: Sample[] = []
  let arc = 0
  for (let i = 0; i <= n; i++) {
    const p = i === n ? v(0) : at(path, (s * i) / n)
    if (i) arc += distance(out[i - 1], p)
    out.push({ x: p.x, z: p.z, s: arc })
  }
  return out
}
export function buildRoute(p: Project): {
  route: RaceRoute | null
  issue: string
} {
  let route: RaceRoute | null = null
  try {
    const draft = parseProject(p),
      base = draft.vertices[0]
    const local = (pt: Point) => ({ x: pt.x - base.x, z: pt.z - base.z })
    const path = sample(draft.vertices.map(local), draft.smooth),
      length = path.at(-1)!.s
    route = {
      version: 1,
      name: draft.name,
      width: WIDTH,
      length,
      path,
      gates: [length / 4, length / 2, (3 * length) / 4],
      landmarks: draft.landmarks.map((m) => ({
        ...local(m),
        s: nearest(path, local(m)).s,
        name: m.name,
        kind: m.kind,
      })),
      hazards: draft.hazards.map((h) => {
        const { s, offset } = nearest(path, local(h))
        return {
          s,
          offset: Math.max(-3.25, Math.min(3.25, offset)),
          name: h.name,
          kind: h.kind,
        }
      }),
    }
    parseRaceRoute(route)
    return { route, issue: '' }
  } catch (error) {
    return {
      route,
      issue:
        error instanceof Error ? error.message : 'Check the circuit geometry.',
    }
  }
}
export function compileProject(p: Project): RaceRoute {
  const { route, issue } = buildRoute(p)
  if (!route || issue) throw Error(issue)
  return route
}

// Accept one WGS84 closed line. Ignore metadata, especially private source
// properties. Open lines require a deliberate edit in their source.
export function importLine(raw: unknown): Project {
  const item = z.object({ type: z.string() }).safeParse(raw)
  if (!item.success)
    throw Error('Choose a saved project or a closed GeoJSON LineString.')
  let input = raw
  if (item.data.type === 'FeatureCollection') {
    const c = z
      .object({ features: z.array(z.unknown()).length(1) })
      .safeParse(raw)
    if (!c.success) throw Error('Choose one GeoJSON route at a time.')
    input = c.data.features[0]
  }
  const feature = z
    .object({ type: z.literal('Feature'), geometry: z.unknown() })
    .safeParse(input)
  if (feature.success) input = feature.data.geometry
  const result = z
    .object({
      type: z.literal('LineString'),
      coordinates: z
        .array(z.array(z.number().finite()).min(2))
        .min(4)
        .max(10000),
    })
    .safeParse(input)
  if (!result.success)
    throw Error(
      'Expected one closed GeoJSON LineString in longitude, latitude order.',
    )
  const list = result.data.coordinates.map(([lon, lat]) => {
    const parsed = centre.safeParse({ lat, lon })
    if (!parsed.success)
      throw Error('Coordinate outside the supported map area.')
    return parsed.data
  })
  const center = list[0]
  const v = list.map((pt) => toMetres(center, pt))
  if (distance(v[0], v.at(-1)!) > 1)
    throw Error(
      'This line is open. Confirm the return path before importing a loop.',
    )
  if (v.some((p) => distance(p, v[0]) > MAX))
    throw Error('This route extends beyond the 6 km editor limit.')
  // Remove very short survey segments. Keep author-edited project pins intact.
  const vertices = [v[0]]
  for (const p of v.slice(1, -1))
    if (distance(p, vertices.at(-1)!) > 5) vertices.push(p)
  if (distance(vertices.at(-1)!, vertices[0]) < 5) vertices.pop()
  if (vertices.length > MAX_VERTICES)
    throw Error('Simplify the source to 500 or fewer vertices.')
  if (vertices.length < 3)
    throw Error('This route needs three distinct points at least 5 m apart.')
  return parseProject({
    ...emptyProject(),
    name: 'Imported circuit',
    center,
    vertices,
    smooth: 1,
  })
}

// The portable file carries a small edit mesh relative to the flag. Gameplay
// clients use parseRaceRoute, whose allowlist strips the mesh before transport.
// Rebuilding from these pins preserves edits without shipping a map location.
const mesh = z.object({
  pins: z.array(point).min(3).max(MAX_VERTICES),
  spawns: z.array(point).max(50),
  smooth: z.number().min(0).max(1),
})
export function exportRace(p: Project) {
  const route = compileProject(p)
  const start = p.vertices[0]
  const local = (m: Point) => ({ x: m.x - start.x, z: m.z - start.z })
  return {
    ...route,
    editor: mesh.parse({
      pins: p.vertices.map(local),
      spawns: p.hazards.map(local),
      smooth: p.smooth,
    }),
  }
}
export function editRace(raw: unknown): Project {
  const route = parseRaceRoute(raw)
  const parsed = z.object({ editor: mesh }).safeParse(raw)
  if (!parsed.success)
    throw Error(
      'This race has no editable pins. Open the original private project.',
    )
  const { pins, spawns, smooth } = parsed.data.editor
  if (
    spawns.length !== route.hazards.length ||
    pins[0].x !== 0 ||
    pins[0].z !== 0
  )
    throw Error('This race has invalid editing data.')
  const project = parseProject({
    ...emptyProject(),
    name: route.name,
    vertices: pins,
    smooth,
    landmarks: route.landmarks,
    hazards: route.hazards.map(({ name, kind }, i) => ({
      ...spawns[i],
      name,
      kind,
    })),
  })
  // Tolerate sub-millimetre differences between JavaScript engines.
  const rebuilt = compileProject(project)
  const inconsistent =
    rebuilt.path.length !== route.path.length ||
    rebuilt.path.some(
      (a, i) =>
        distance(a, route.path[i]) > 0.001 ||
        Math.abs(a.s - route.path[i].s) > 0.001,
    ) ||
    rebuilt.hazards.some(
      ({ s, offset }, i) =>
        Math.abs(s - route.hazards[i].s) > 0.001 ||
        Math.abs(offset - route.hazards[i].offset) > 0.001,
    )
  if (inconsistent)
    throw Error(
      'The road and edit pins differ. Re-export this race from its project.',
    )
  return project
}
