// A turntable for models made with a Bag, lit as on the course. See
// tools/gp-props.mjs.
import * as T from 'three'
import { Daylight } from '../packages/view/gp/daylight'
import { Doll } from '../packages/view/gp/doll'
import { Lamps } from '../packages/view/gp/lamps'
import { lit, look } from '../packages/view/gp/light'
import { Bag, geometryOf, KIND, pen } from '../packages/view/gp/mesh'
import { blankFinishing, Finish } from '../packages/view/gp/post'
import { Rig } from '../packages/view/gp/rig'
import { SunShadow } from '../packages/view/gp/shadow'
import { rush } from '../packages/view/gp/steps'
import { buildSky, SkyMix } from '../packages/view/gp/sky'
import { skinsOf } from '../packages/view/gp/skins'
import { SKIES } from '../packages/view/gp/skies'
import { calmed, clock, sceneryMaterial } from '../packages/view/gp/world'

/** Draws into the bag, or returns a jointed model such as a hazard's. */
export type Props = Record<string, (b: Bag, far: boolean) => void | Rig | Doll>

declare const window: Window & { gpProps: unknown }

/** The room that a posed model takes up. */
function boxOf(actor: Rig | Doll) {
  const box = new T.Box3()
  const v = new T.Vector3()
  const mesh = actor.meshes[0]
  const n = mesh.geometry.getAttribute('position').count
  for (let i = 0; i < n; i += 7) box.expandByPoint(mesh.getVertexPosition(i, v))
  return box
}

export function show(props: Props) {
  const params = new URLSearchParams(location.search)
  const weather = SKIES[(params.get('sky') || 'noon') as keyof typeof SKIES]
  const canvas = document.querySelector('canvas')!
  const gl = new T.WebGLRenderer({ canvas, antialias: false })
  gl.setSize(innerWidth, innerHeight, false)
  gl.toneMapping = T.ACESFilmicToneMapping
  look.fine = true
  const skins = skinsOf(gl, 512)
  rush(skins.paint(gl))
  lit.uSkin.value = skins.skin.texture
  lit.uTone.value = skins.tone.texture
  // One lamp behind the camera's right shoulder, for night.
  const lamps = new Lamps()
  if (weather.night) lamps.add(7, 7, 9, '#ffc27a', 26, 1.2)
  lamps.build()
  const scene = new T.Scene()
  const mix = new SkyMix([{ ...weather, at: [143, weather.at[1]] }])
  mix.step(1, 1, true)
  const day = new Daylight(mix, true)
  day.refresh()
  day.power(false)
  const fog = new T.Fog(mix.fog, 500, 900)
  scene.background = mix.fog
  scene.fog = fog
  const sky = buildSky(mix, '')
  sky.refresh()
  scene.add(day.hemi, day.sun, sky.mesh)
  const film = blankFinishing()
  day.grade(film, false)
  film.vignette = 0
  const finish = new Finish(4, 4)
  const camera = new T.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 900)
  const material = sceneryMaterial()
  let mesh: T.Mesh | null = null
  let shadows: SunShadow | null = null
  let actor: Rig | Doll | null = null
  const view = (
    name: string,
    turn: number,
    /** 0 is the finest, 3 what a phone draws. */
    level: number,
    ground: boolean,
  ) => {
    const far = level > 2
    if (mesh) scene.remove(mesh)
    mesh?.geometry.dispose()
    shadows?.dispose()
    actor?.show(-1)
    actor = null
    const b = new Bag()
    b.fine = [1, 0.6, 0.3, 0][level]
    pen.fine = b.fine
    actor = props[name](b, far) ?? null
    const box = new T.Box3()
    if (b.pos.length) box.setFromArray(b.pos.all)
    if (actor) {
      actor.addTo(scene)
      actor.pose()
      actor.show(0)
      box.union(boxOf(actor))
    }
    const size = box.getSize(new T.Vector3())
    const mid = box.getCenter(new T.Vector3())
    const reach = Math.max(
      size.y * 0.62,
      Math.hypot(size.x, size.z) * 0.46,
      0.4,
    )
    const lawn = new Bag()
    lawn.kind = KIND.leaf
    lawn.box('#6fae4c', 0, -0.52, 0, 400, 1, 400)
    const geo = geometryOf(ground ? [lawn, b] : [b])
    rush(calmed(geo))
    geo.setDrawRange(0, geo.index!.count)
    mesh = new T.Mesh(geo, material)
    mesh.frustumCulled = false
    scene.add(mesh)
    const wide = Math.max(reach * 4, 12)
    const floor = new T.Box2(
      new T.Vector2(mid.x - wide, mid.z - wide),
      new T.Vector2(mid.x + wide, mid.z + wide),
    )
    shadows = new SunShadow(geo, floor, 2048, 512)
    const away = (reach / Math.tan((34 * Math.PI) / 360)) * 1.12
    const a = (turn * Math.PI) / 180
    const up = 0.24
    camera.position.set(
      mid.x + Math.sin(a) * away * Math.cos(up),
      Math.max(0.4, mid.y + Math.sin(up) * away),
      mid.z + Math.cos(a) * away * Math.cos(up),
    )
    camera.lookAt(mid)
    camera.updateMatrixWorld()
    clock.uTime.value = 1
    shadows.refresh(gl, mix.dir)
    shadows.follow(gl, scene, mix.dir, mid)
    finish.begin(gl, innerWidth, innerHeight)
    gl.render(scene, camera)
    finish.end(gl, camera, 0, 0, innerWidth, innerHeight, film, {
      bloom: 4,
      shade: true,
      air: false,
      mirror: true,
    })
    return {
      tris:
        b.idx.length / 3 +
        (actor ? actor.meshes[0].geometry.index!.count / 3 : 0),
      size: size.toArray().map((v) => +v.toFixed(1)),
    }
  }
  window.gpProps = { names: Object.keys(props), view }
}
