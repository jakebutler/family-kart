// Runs in a browser page: draws drivers in their karts, one picture at a time.
// tools/cast-shoot.mjs tells it which, and puts the pictures on sheets.
import * as T from 'three'
import { buildGpKart } from '../packages/view/gp/karts'

const canvas = document.createElement('canvas')
document.body.append(canvas)
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
})
const scene = new T.Scene()
scene.background = new T.Color('#8fa3ad')
// The light of the first lap at Snoqualmie.
scene.add(new T.HemisphereLight('#e4f4ff', '#8fa86a', 1.75))
const sun = new T.DirectionalLight('#fff0cc', 2.5)
sun.position.set(-0.62, 0.62, 0.48).multiplyScalar(100)
scene.add(sun)
const ground = new T.Mesh(
  new T.PlaneGeometry(60, 60),
  new T.MeshLambertMaterial({ color: '#6d747c' }),
)
ground.rotation.x = -Math.PI / 2
scene.add(ground)
const cam = new T.PerspectiveCamera(40, 1, 0.1, 100)

const VIEWS: Record<string, [number, number, number, number, number]> = {
  // x, y, z of the lens, the height it looks at, and its angle.
  race: [0, 2.45, 5.6, 1.15, 26],
  far: [0.8, 2.45, 11, 1, 26],
  front: [-2.6, 1.9, -5, 1.05, 30],
  face: [-0.9, 1.75, -3.6, 1.45, 24],
  side: [-6, 1.6, 0.2, 1.05, 27],
  back: [2.4, 2.2, 4.6, 1.05, 30],
  top: [0.01, 7, 1.5, 0.8, 26],
}
const views = { race: 0 }
void views
const karts = new Map<string, ReturnType<typeof buildGpKart>>()

function load(seat: number) {
  const key = String(seat)
  let k = karts.get(key)
  if (!k) {
    k = buildGpKart(seat, false)
    k.rig.addTo(scene)
    karts.set(key, k)
  }
  return k
}

Object.assign(window, {
  castLab: {
    shoot(seat: number, view: string, level: number, w: number, h: number) {
      const k = load(seat)
      for (const other of karts.values()) other.rig.show(-1)
      k.kart.animate(0, 12, 0, false)
      k.rig.pose()
      k.rig.show(level)
      const [x, y, z, look, fov] = VIEWS[view]
      cam.position.set(x, y, z)
      cam.lookAt(0, look, 0)
      cam.fov = fov
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      renderer.render(scene, cam)
      const tris = k.rig.meshes[level].geometry.drawRange.count / 3
      return { url: canvas.toDataURL('image/png'), tris }
    },
    counts(seat: number) {
      const bare = buildGpKart(seat, false, [])
      const k = load(seat)
      const pick = (r: typeof k) =>
        r.rig.meshes.map((m) => {
          r.kart.animate(0, 12, 0, false)
          r.rig.pose()
          return m.geometry.drawRange.count / 3
        })
      return { bare: pick(bare), shown: pick(k) }
    },
  },
})
