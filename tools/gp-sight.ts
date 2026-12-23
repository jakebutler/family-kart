// Runs in a browser page. Looks around from every place a chase camera can be
// and notes which parts of the scenery reach the screen. Then looks at each
// kart from all sides and notes which of its triangles do.
import * as T from 'three'
import { lookOf } from '../packages/contracts/crew'
import { drivers } from '../packages/contracts/drivers'
import { compileTrack } from '../packages/gp/track'
import { COURSES } from '../packages/gp/courses'
import { HORIZON } from '../packages/view/gp/chase'
import { buildGpKart } from '../packages/view/gp/karts'
import { pointsOf } from '../packages/view/gp/rig'
import { reach } from '../packages/view/gp/land'
import '../packages/view/gp/all'
import { plotCourse } from '../packages/view/gp/plot'
import { capsOf } from '../packages/view/gp/quality'
import {
  type CourseSight,
  nearestSample,
  SIGHT_STEP,
  sightBin,
  sightBins,
  sightSpan,
  writeSight,
} from '../packages/view/gp/sight'
import { markOf, readShown, writeShown } from '../packages/view/gp/shown'
import { Signs } from '../packages/view/gp/signs'
import { buildWater } from '../packages/view/gp/water'
import { Scenery } from '../packages/view/gp/world'

/** The page is told which course to look at before this runs. */
const { gpCourse = 'falls' } = window as { gpCourse?: string }
const track = compileTrack(COURSES[gpCourse])
const caps = capsOf(false, 'high')
const { stage, theme, plot } = plotCourse(track, caps, new Signs())
const scenery = new Scenery(plot, caps.detail, false)
const { parts, source } = scenery
const total = parts[parts.length - 1].end
const triangles = total / 3
const bins = sightBins(track)
const along = bins / 2

/** Writes a number, counted from one, as the colour of a corner. */
function tag(ids: Uint8Array, corner: number, n: number) {
  ids.set([(n + 1) & 255, ((n + 1) >> 8) & 255, (n + 1) >> 16, 255], corner * 4)
}

// Every triangle carries its own number as a colour, and its longest side.
const pos = new Float32Array(total * 3)
const ids = new Uint8Array(total * 4)
const hops = new Float32Array(total)
const sizes = new Float32Array(total)
const from = scenery.mesh.geometry.getAttribute('position')
const moves = scenery.mesh.geometry.getAttribute('fx')
for (let i = 0; i < total; i++) {
  const v = source[i]
  pos[i * 3] = from.getX(v)
  pos[i * 3 + 1] = from.getY(v)
  pos[i * 3 + 2] = from.getZ(v)
  tag(ids, i, Math.floor(i / 3))
  hops[i] = Math.max(0, moves.getX(v) - 0.5) * 0.9
}
for (let i = 0; i < total; i++) {
  const a = i * 3
  const b = (i - (i % 3) + ((i + 1) % 3)) * 3
  const side = Math.hypot(
    pos[a] - pos[b],
    pos[a + 1] - pos[b + 1],
    pos[a + 2] - pos[b + 2],
  )
  const first = i - (i % 3)
  for (let k = 0; k < 3; k++)
    sizes[first + k] = Math.max(sizes[first + k], side)
}
const geo = new T.BufferGeometry()
geo.setAttribute('position', new T.BufferAttribute(pos, 3))
geo.setAttribute('size', new T.BufferAttribute(sizes, 1))
geo.setAttribute('id', new T.BufferAttribute(ids, 4, true))
geo.setAttribute('hop', new T.BufferAttribute(hops, 1))
const index = new T.BufferAttribute(new Uint32Array(total), 1)
geo.setIndex(index)
/** Metres to where the haze is solid, on the clearest lap. */
const HAZE = Math.max(...theme.sky.laps.map((s) => s.far))
/** Fans jump: 1 shows them all at the top of a jump. */
const uHop = { value: 0 }
const paint = new T.ShaderMaterial({
  uniforms: { uHop },
  vertexShader: `attribute vec4 id;
    attribute float hop;
    uniform float uHop;
    flat varying vec4 v;
    void main() {
      v = id;
      vec3 at = position + vec3(0.0, hop * uHop, 0.0);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    }`,
  fragmentShader: 'flat varying vec4 v; void main() { gl_FragColor = v; }',
})
/**
 * Past the haze everything has one colour, so what stands in front there does
 * not matter. The largest triangles win, and trees count only against the sky.
 */
const hazy = new T.ShaderMaterial({
  uniforms: { uHop },
  vertexShader: `attribute vec4 id;
    attribute float hop;
    attribute float size;
    uniform float uHop;
    flat varying vec4 v;
    flat varying float vSize;
    varying float vFar;
    void main() {
      v = id;
      vSize = size;
      vec4 at = viewMatrix * vec4(position + vec3(0.0, hop * uHop, 0.0), 1.0);
      vFar = length(at.xyz);
      gl_Position = projectionMatrix * at;
    }`,
  fragmentShader: `flat varying vec4 v;
    flat varying float vSize;
    varying float vFar;
    void main() {
      gl_FragColor = v;
      // Nothing before the haze is as deep as this.
      gl_FragDepth = vFar < ${HAZE.toFixed(1)} ? gl_FragCoord.z
        : 0.9998 - 0.0001 * min(vSize / 80.0, 1.0);
    }`,
})
const mesh = new T.Mesh(geo, hazy)
mesh.frustumCulled = false
const scene = new T.Scene()
scene.add(mesh)

// Water hides nothing, so it is looked for on its own, behind the scenery.
const { pieces } = buildWater(stage, theme)
const wetPaint = paint.clone()
wetPaint.side = T.DoubleSide
const wetGeo = pieces.mesh.geometry.toNonIndexed()
const wetIds = new Uint8Array(wetGeo.getAttribute('position').count * 4)
pieces.parts.forEach(({ start, end }, n) => {
  for (let i = start; i < end; i++) tag(wetIds, i, n)
})
wetGeo.setAttribute('id', new T.BufferAttribute(wetIds, 4, true))
wetGeo.setAttribute(
  'hop',
  new T.BufferAttribute(new Float32Array(wetIds.length / 4), 1),
)
wetGeo.clearGroups()
const water = new T.Mesh(wetGeo, wetPaint)
water.frustumCulled = false
const river = new T.Scene()
river.add(water)

const FACE = 512
/** Radius in metres of parts that need a more generous look. */
const LONG = 11
const renderer = new T.WebGLRenderer({ antialias: false })
renderer.autoClear = false
const target = new T.WebGLRenderTarget(FACE * 3, FACE * 2)
const pixels = new Uint8Array(FACE * 3 * FACE * 2 * 4)
const words = new Uint32Array(pixels.buffer)
const cam = new T.PerspectiveCamera(90, 1, 0.12, HORIZON)
const frustum = new T.Frustum()
const matrix = new T.Matrix4()
const at = new T.Vector3()
const LOOKS: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
  [0, 1, 0.001],
  [0, -1, 0.001],
]

/** Marks in `seen` every number on the screen. */
function read(seen: Uint8Array) {
  renderer.readRenderTargetPixels(target, 0, 0, FACE * 3, FACE * 2, pixels)
  let last = 0
  for (let i = 0; i < words.length; i++)
    if (words[i] !== last) {
      last = words[i]
      const n = last & 0xffffff
      if (n) seen[n - 1] = 1
    }
}

/** Notes everything visible from this point, whichever way. */
function look(x: number, y: number, z: number, bin: number) {
  const face = (f: number) => {
    const d = LOOKS[f]
    cam.position.set(x, y, z)
    cam.lookAt(at.set(x + d[0], y + d[1], z + d[2]))
    cam.updateMatrixWorld()
    target.viewport.set((f % 3) * FACE, Math.floor(f / 3) * FACE, FACE, FACE)
    renderer.setRenderTarget(target)
  }
  target.scissorTest = false
  target.viewport.set(0, 0, FACE * 3, FACE * 2)
  renderer.setRenderTarget(target)
  renderer.setClearColor(0, 0)
  renderer.clear()
  for (let f = 0; f < 6; f++) {
    face(f)
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    const list = index.array as Uint32Array
    let n = 0
    for (const part of parts)
      if (frustum.intersectsSphere(part.ball))
        for (let i = part.start; i < part.end; i++) list[n++] = i
    index.clearUpdateRanges()
    index.addUpdateRange(0, n)
    index.needsUpdate = true
    geo.setDrawRange(0, n)
    renderer.render(scene, cam)
  }
  read(seen[bin])
  target.viewport.set(0, 0, FACE * 3, FACE * 2)
  renderer.setRenderTarget(target)
  renderer.clear(true, false, false)
  for (let f = 0; f < 6; f++) {
    face(f)
    renderer.render(river, cam)
  }
  read(wet[bin])
}

const ACROSS = [-0.96, -0.5, 0, 0.5, 0.96]

/** What this page has seen so far, from each place in the list. */
const seen = Array.from({ length: bins }, () => new Uint8Array(triangles))
const wet = Array.from(
  { length: bins },
  () => new Uint8Array(pieces.parts.length),
)

/** Looks out from the road between two samples. Returns how often. */
function survey(first: number, last: number) {
  let views = 0
  for (let i = first; i < last; i += 2)
    for (const u of ACROSS) {
      const p = track.samples[i]
      const lateral = u * reach(p, Math.sign(u) || 1)
      const x = p.x - p.nx * lateral
      const z = p.z - p.nz * lateral
      const [low, middle, high] = sightSpan(track, i, lateral)
      for (const [y0, y1, gap] of [
        [low + 0.2, middle - 0.1, 1.6],
        [middle + 0.1, high - 0.1, 4],
      ]) {
        const steps = Math.max(1, Math.ceil((y1 - y0) / gap))
        for (let k = 0; k <= steps; k++) {
          const y = y0 + ((y1 - y0) * k) / steps
          // The sample that the game takes to be nearest.
          const near = nearestSample(track, x, y, z, p.s)
          const upper = y > middle ? along : 0
          const bin = sightBin(track, near, x, y, z)
          uHop.value = views % 2
          look(x, y, z, bin < 0 ? upper + Math.floor(near / SIGHT_STEP) : bin)
          views++
        }
      }
    }
  return views
}

/** Everything this page has seen, packed as text. */
const report = () => ({
  seen: seen.map((row) => writeShown(row, []).bits),
  wet: wet.map((row) => writeShown(row, []).bits),
})

/** Joins what several pages saw. */
function join(pages: string[][], length: number) {
  return Array.from({ length: bins }, (_, b) => {
    const row = new Uint8Array(length)
    for (const page of pages) {
      const flags = readShown({ bits: page[b], mark: markOf([]) }, [], length)!
      for (let i = 0; i < length; i++) if (flags[i]) row[i] = 1
    }
    return row
  })
}

/** For each part, whether it can be seen from each stretch or near it. */
function spread(
  raw: Uint8Array[],
  count: number,
  radius: (part: number) => number,
) {
  return Array.from({ length: count }, (_, i) => {
    // Rails and wires far away are thinner than a pixel here, not on a TV.
    const room = radius(i) > LONG ? 4 : 1
    return raw.map((_, b) => {
      const layer = b < along ? 0 : along
      for (let d = -room; d <= room; d++)
        if (raw[layer + ((b - layer + d + along) % along)][i]) return true
      return false
    })
  })
}

function finish(pages: ReturnType<typeof report>[]): CourseSight {
  const raw = join(
    pages.map((p) => p.seen),
    triangles,
  )
  const ever = new Uint8Array(triangles)
  for (const row of raw)
    for (let i = 0; i < triangles; i++) if (row[i]) ever[i] = 1
  const shown = writeShown(ever, [triangles])
  // Cut the scenery up again without what nobody can see. The first plot is
  // empty by now, as scenery does not keep its shapes twice.
  const again = plotCourse(track, caps, new Signs()).plot
  const kept = new Scenery(again, caps.detail, false, { shown })
  // Each stretch now starts with its visible triangles, in the same order.
  const old: number[] = []
  for (const { near } of kept.chunks) {
    let to = near[0] / 3
    for (let i = near[0] / 3; i < near[1] / 3; i++) if (ever[i]) old[to++] = i
  }
  const land = raw.map((row) =>
    Uint8Array.from(kept.parts, ({ start, end }) => {
      for (let i = start / 3; i < end / 3; i++) if (row[old[i]]) return 1
      return 0
    }),
  )
  return {
    shown,
    land: writeSight(
      spread(land, kept.parts.length, (i) => kept.parts[i].ball.radius),
      kept.parts,
    ),
    water: writeSight(
      spread(
        join(
          pages.map((p) => p.wet),
          pieces.parts.length,
        ),
        pieces.parts.length,
        () => 0,
      ),
      pieces.parts,
    ),
  }
}

/** Directions to look at each joint of a kart from. */
const AROUND = 220
/** Pixels to a metre there. */
const SHARP = 260

/** The triangles of one joint that can be seen from outside it. */
function outside(points: Float32Array) {
  const count = points.length / 9
  const flags = new Uint8Array(count + 1)
  const tags = new Uint8Array(count * 12)
  for (let i = 0; i < count * 3; i++) {
    const n = Math.floor(i / 3) + 1
    tags.set([n & 255, n >> 8, 0, 255], i * 4)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(points, 3))
  shape.setAttribute('id', new T.BufferAttribute(tags, 4, true))
  shape.setAttribute(
    'hop',
    new T.BufferAttribute(new Float32Array(count * 3), 1),
  )
  shape.computeBoundingSphere()
  const { center, radius } = shape.boundingSphere!
  const r = radius * 1.02
  const size = Math.min(640, Math.max(128, Math.ceil(r * 2 * SHARP)))
  const view = new T.WebGLRenderTarget(size, size)
  const words = new Uint32Array(size * size)
  const bytes = new Uint8Array(words.buffer)
  const lens = new T.OrthographicCamera(-r, r, r, -r, 0, r * 4)
  const stage = new T.Scene()
  const thing = new T.Mesh(shape, paint)
  thing.frustumCulled = false
  stage.add(thing)
  renderer.setClearColor(0, 0)
  renderer.setRenderTarget(view)
  for (let d = 0; d < AROUND; d++) {
    const y = 1 - (2 * d + 1) / AROUND
    const flat = Math.sqrt(1 - y * y)
    const turn = d * 2.399963
    lens.position
      .set(flat * Math.cos(turn), y, flat * Math.sin(turn))
      .multiplyScalar(r * 2)
      .add(center)
    lens.lookAt(center)
    renderer.clear()
    renderer.render(stage, lens)
    renderer.readRenderTargetPixels(view, 0, 0, size, size, bytes)
    let last = 0
    for (let i = 0; i < words.length; i++)
      if (words[i] !== last) {
        last = words[i]
        flags[last & 0xffff] = 1
      }
  }
  view.dispose()
  shape.dispose()
  return flags.subarray(1)
}

/** Which triangles of one kart, at one level of detail, can be seen. */
const known = new Map<number, string>()

/** A list for each joint of a kart, by the mark of its shape. */
function kart(look: number, detail: number) {
  uHop.value = 0
  // With its Christmas trimmings, and with nothing left out yet.
  const { geometry } = buildGpKart(look, false, true, {}).rig.meshes[detail]
  const joints = geometry.getAttribute('skinIndex')
  const index = geometry.index!
  const out: Record<string, string> = {}
  // Joints move, so only the joint itself can hide a triangle for good.
  for (let from = 0, to = 0; from < index.count; from = to) {
    const joint = joints.getX(index.getX(from))
    while (to < index.count && joints.getX(index.getX(to)) === joint) to += 3
    const points = pointsOf(geometry, from, to)
    const mark = markOf(points)
    if (!known.has(mark)) known.set(mark, writeShown(outside(points), []).bits)
    out[mark] = known.get(mark)!
  }
  return out
}

Object.assign(window, {
  gpSight: {
    samples: track.samples.length,
    triangles,
    survey,
    report,
    finish,
    /** Every driver in every outfit. */
    looks: drivers.flatMap((d, i) => d.outfits.map((_, o) => lookOf(i, o))),
    kart,
  },
})
