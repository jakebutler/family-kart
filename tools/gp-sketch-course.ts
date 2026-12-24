import * as T from 'three'
import { COURSES } from '../packages/gp/courses'
import { compileTrack, frameOf, type GpFrame } from '../packages/gp/track'
import '../packages/view/gp/all'
import { Clones, DETAIL } from '../packages/view/gp/clones'
import { plotSteps } from '../packages/view/gp/plot'
import { capsOf } from '../packages/view/gp/quality'
import { reachOf, Scenery } from '../packages/view/gp/scenery'
import { Signs } from '../packages/view/gp/signs'
import type { Model, Spot } from '../packages/view/gp/stamps'
import { rush } from '../packages/view/gp/steps'
import { actor, stageCast } from '../packages/view/gp/cast'
import type { Frame } from '../packages/view/gp/theme'
import { H, jobs, Paper, posed, quality, W } from './gp-sketch'

const FOG = 330

/** What the scenery and the clones keep to themselves. */
type Inside = {
  all: T.BufferGeometry
  kinds: { model: Model; shapes: { start: number; count: number }[] }[]
}

export function sketchCourse() {
  const id = process.argv[6]
  const track = compileTrack(COURSES[id])
  const caps = capsOf(quality === 'low', quality as 'high')
  const plan = rush(plotSteps(track, caps, new Signs()))
  plan.plot.rooms = plan.theme.rooms ?? []
  const scenery = new Scenery(plan.plot, quality === 'low')
  const paint = () => new T.MeshBasicMaterial()
  const clones = new Clones(scenery.stamps, caps, paint) as unknown as Inside
  const shapes = new Map(clones.kinds.map((k) => [k.model, k.shapes]))
  const { first, alone } = DETAIL[caps.quality]
  const count = track.samples.length

  const alive = living(plan)

  const place = (s: number, lat: number, up: number) => {
    const p = track.samples[((Math.round(s / 2) % count) + count) % count]
    if (p.mag) {
      // On the ceiling, up is down.
      const f = frameOf(p, lat, up, {} as GpFrame)
      return new T.Vector3(f.x, f.y, f.z)
    }
    return new T.Vector3(
      p.x - p.nx * lat,
      p.y - p.ny * lat + up,
      p.z - p.nz * lat,
    )
  }

  jobs.forEach((job, n) => {
    const [s, back = 5.5, side = 0, up = 2.7, ahead = 12, lat = 0, look = 1] =
      job.split(',').map(Number)
    const cam = new T.PerspectiveCamera(64, W / H, 0.1, 1000)
    cam.position.copy(place(s - back, side, up))
    const foot = place(s, 0, 0)
    if (track.samples[Math.round(s / 2) % count].mag)
      cam.up.subVectors(place(s, 0, 1), foot).normalize()
    cam.lookAt(place(s + ahead, lat, look))
    const paper = new Paper(cam, 260)
    const room = scenery.roomAt(s - back)
    const ground = drawScenery(paper, scenery, cam, reachOf(caps, false), room)
    for (const shape of alive) drawShape(paper, shape)
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        cam.projectionMatrix,
        cam.matrixWorldInverse,
      ),
    )
    let stamped = 0
    const zone = new T.Sphere()
    for (const spot of scenery.stamps) {
      const { model, size, at, rooms = 0 } = spot
      if (room && !(rooms & room)) continue
      const big = Math.max(size.x, size.y, size.z)
      zone.set(at, model.size * big)
      const away = at.distanceTo(cam.position)
      if (away > FOG || !frustum.intersectsSphere(zone)) continue
      let level = Math.min(first, model.reach.length - 1)
      while (
        level < model.reach.length &&
        away > model.reach[level] * alone * big
      )
        level++
      const shape = shapes.get(model)?.[level]
      if (shape) stamped += drawStamp(paper, clones.all, shape, spot)
    }
    paper.save(n)
    console.log(`${id} ${s}: ${ground} triangles, ${stamped} in stamps`)
    if (paper.hit) console.log('  picked', paper.hit)
  })
}

type Plan =
  ReturnType<typeof plotSteps> extends Generator<unknown, infer P, unknown>
    ? P
    : never
type Shape = NonNullable<ReturnType<typeof posed>>

/** Hazards, those who stand by them, and loose balls, as they are just then. */
function living({ stage, theme }: Plan): Shape[] {
  const lap = Number(process.env.SKETCH_LAP)
  if (!lap || !theme.cast) return []
  const { track } = stage
  const seconds = Number(process.env.SKETCH_T)
  const made = theme.cast(stage, false)
  const cast = 'next' in made ? rush(made) : made
  const f = {
    dt: 1 / 60,
    lap,
    on: true,
    struck: () => 0,
    boarded: () => Infinity,
    scored: () => Infinity,
  }
  const { update } = stageCast(track, cast)
  for (let k = 40; k >= 0; k--) {
    const t = seconds - k / 60
    update({ ...f, t, tick: Math.round(t * 60) } as Frame, 'normal' as never)
  }
  const out = cast.actors.filter((a) => a.live).map((a) => posed(a.rig, 0))
  for (const d of track.balls ?? []) {
    const shape = theme.toys?.ball?.(d)
    if (!(shape instanceof T.Object3D) || (d.lap0 ?? 1) > lap) continue
    const { rig } = actor(() => shape as T.Group, true, 1)
    const p = track.samples[Math.round(d.s / 2)]
    rig.root.scale.setScalar(d.r ?? 1)
    rig.root.position.set(
      p.x - p.nx * d.lateral,
      p.y + (d.r ?? 1),
      p.z - p.nz * d.lateral,
    )
    out.push(posed(rig, 0))
  }
  return out.filter((v) => v !== null)
}

function drawShape(paper: Paper, { pos, nor, col, idx }: Shape) {
  paper.tag = 'something alive'
  for (let i = 0; i < idx.length; i++) {
    const v = idx[i]
    paper.put(
      i % 3,
      pos[v * 3],
      pos[v * 3 + 1],
      pos[v * 3 + 2],
      nor[v * 4],
      nor[v * 4 + 1],
      nor[v * 4 + 2],
      col[v * 3],
      col[v * 3 + 1],
      col[v * 3 + 2],
    )
    if (i % 3 === 2) paper.fill(false)
  }
}

function drawScenery(
  paper: Paper,
  scenery: Scenery,
  cam: T.PerspectiveCamera,
  reach: ReturnType<typeof reachOf>,
  room: number,
) {
  scenery.view(cam, FOG, reach, room)
  const mesh = scenery.mesh as T.Mesh & {
    _multiDrawCount: number
    _multiDrawStarts: Int32Array
    _multiDrawCounts: Int32Array
  }
  const of = (name: string) => mesh.geometry.getAttribute(name).array
  const [pos, col, nor, fx] = ['position', 'color', 'normal', 'fx'].map(of)
  const idx = mesh.geometry.index!.array
  let many = 0
  for (let n = 0; n < mesh._multiDrawCount; n++) {
    const from = mesh._multiDrawStarts[n] / idx.BYTES_PER_ELEMENT
    for (let i = from; i < from + mesh._multiDrawCounts[n]; i++) {
      const v = idx[i]
      paper.put(
        (i - from) % 3,
        pos[v * 3],
        pos[v * 3 + 1],
        pos[v * 3 + 2],
        nor[v * 4],
        nor[v * 4 + 1],
        nor[v * 4 + 2],
        col[v * 3],
        col[v * 3 + 1],
        col[v * 3 + 2],
        Math.max(0, (fx[v * 4 + 3] / 255 - 0.5) * 2),
      )
      if ((i - from) % 3 < 2) continue
      many++
      paper.tag = [i - 2, i - 1, i].map((k) =>
        [0, 1, 2].map((c) => +pos[idx[k] * 3 + c].toFixed(2)),
      )
      paper.fill(false)
    }
  }
  return many
}

const at = new T.Vector3()
const out = new T.Vector3()
const tone = new T.Color()

function drawStamp(
  paper: Paper,
  all: T.BufferGeometry,
  shape: { start: number; count: number },
  spot: Spot,
) {
  const of = (name: string) => all.getAttribute(name).array
  const [pos, col, nor, lane] = ['position', 'color', 'normal', 'lane'].map(of)
  const idx = all.index!.array
  const hues = spot.hues.map((h) => new T.Color(h))
  const place = spot.at.toArray().map((v) => +v.toFixed(1))
  paper.tag = `${spot.model.key} at ${place}`
  for (let i = 0; i < shape.count; i++) {
    const v = idx[shape.start + i]
    at.fromArray(pos, v * 3)
      .multiply(spot.size)
      .applyQuaternion(spot.turn)
      .add(spot.at)
    out
      .fromArray(nor, v * 4)
      .divide(spot.size)
      .applyQuaternion(spot.turn)
    // Which of the stamp's own colours it wears, or between which two.
    const raw = lane[v * 2] / 256
    const slot = Math.floor(raw + 1e-4)
    tone.set(1, 1, 1)
    if (slot > 0 && hues[slot - 1]) {
      tone.copy(hues[slot - 1])
      if (hues[slot]) tone.lerp(hues[slot], raw - slot)
    }
    const c = v * 3
    paper.put(
      i % 3,
      at.x,
      at.y,
      at.z,
      out.x,
      out.y,
      out.z,
      col[c] * tone.r,
      col[c + 1] * tone.g,
      col[c + 2] * tone.b,
    )
    if (i % 3 === 2) paper.fill(true)
  }
  return shape.count / 3
}
