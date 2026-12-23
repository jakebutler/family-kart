// A turntable for models made with a Bag. See tools/gp-props.mjs.
import * as T from 'three'
import { Bag, geometryOf } from '../packages/view/gp/mesh'
import { clock, sceneryMaterial } from '../packages/view/gp/world'

export type Props = Record<string, (b: Bag, far: boolean) => void>

declare const window: Window & { gpProps: unknown }

export function show(props: Props) {
  const canvas = document.querySelector('canvas')!
  const gl = new T.WebGLRenderer({ canvas, antialias: true })
  gl.setSize(innerWidth, innerHeight, false)
  gl.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color('#a9d4e6')
  scene.fog = new T.Fog('#a9d4e6', 500, 900)
  const sun = new T.DirectionalLight('#fff0cc', 2.6)
  scene.add(new T.HemisphereLight('#e4f4ff', '#8fa86a', 1.7), sun)
  const floor = new T.Mesh(
    new T.CircleGeometry(200, 40).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ color: '#7fae5c' }),
  )
  floor.position.y = -0.02
  scene.add(floor)
  const camera = new T.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 900)
  const material = sceneryMaterial()
  let mesh: T.Mesh | null = null
  const view = (name: string, turn: number, far: boolean, ground: boolean) => {
    if (mesh) scene.remove(mesh)
    const b = new Bag()
    props[name](b, far)
    mesh = new T.Mesh(geometryOf([b]), material)
    scene.add(mesh)
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox!
    const size = box.getSize(new T.Vector3())
    const mid = box.getCenter(new T.Vector3())
    const reach = Math.max(
      size.y * 0.62,
      Math.hypot(size.x, size.z) * 0.46,
      0.4,
    )
    const away = (reach / Math.tan((34 * Math.PI) / 360)) * 1.12
    const a = (turn * Math.PI) / 180
    const up = 0.24
    camera.position.set(
      mid.x + Math.sin(a) * away * Math.cos(up),
      Math.max(0.4, mid.y + Math.sin(up) * away),
      mid.z + Math.cos(a) * away * Math.cos(up),
    )
    camera.lookAt(mid)
    sun.position.set(-6, 9, 8)
    floor.visible = ground
    clock.uTime.value = 1
    gl.render(scene, camera)
    return {
      tris: b.idx.length / 3,
      size: size.toArray().map((v) => +v.toFixed(1)),
    }
  }
  window.gpProps = { names: Object.keys(props), view }
}
