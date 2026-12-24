// Runs in a browser page. Looks at each kart from all sides and notes which of
// its triangles reach the screen.
import * as T from 'three'
import { lookOf } from '../packages/contracts/crew'
import { drivers } from '../packages/contracts/drivers'
import { buildGpKart } from '../packages/view/gp/karts'
import { pointsOf } from '../packages/view/gp/rig'
import { markOf, writeShown } from '../packages/view/gp/shown'

const renderer = new T.WebGLRenderer({ antialias: false })
/** Every triangle carries its own number as a colour. */
const paint = new T.ShaderMaterial({
  vertexShader: `attribute vec4 id;
    flat varying vec4 v;
    void main() {
      v = id;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: 'flat varying vec4 v; void main() { gl_FragColor = v; }',
})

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
    /** Every driver in every outfit. */
    looks: drivers.flatMap((d, i) => d.outfits.map((_, o) => lookOf(i, o))),
    kart,
  },
})
