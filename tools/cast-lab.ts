// Runs in a browser page: draws drivers in their karts, one picture at a time.
// tools/cast-shoot.mjs tells it which, and puts the pictures on sheets.
import * as T from 'three'
import { buildOf } from '../packages/contracts/crew'
import { KART_SCALE } from '../packages/gp/stats'
import { withDetail } from '../packages/view/geometry'
import { buildGpKart } from '../packages/view/gp/karts'
import { buildKart, type Mood } from '../packages/view/kart'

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
  sky: [1.6, 2.6, 8, 1.8, 36],
}
/** What a driver is doing: speed, turn, boost and mood. */
const ACTS: Record<string, [number, number, boolean, Mood]> = {
  idle: [0, 0, false, {}],
  drive: [15, 0, false, {}],
  left: [15, -0.5, false, {}],
  right: [15, 0.5, false, {}],
  joy: [6, 0, false, { joy: 1 }],
  woe: [2, 0, false, { woe: 1 }],
  boost: [22, 0, true, {}],
  back: [18, 0, false, { look: 1.9 }],
  aside: [18, 0, false, { look: -1.4 }],
  fly: [18, 0, false, { air: 1 }],
}

type Kart = ReturnType<typeof buildGpKart>
const karts = new Map<string, Kart>()
/** Add 1000 to a look for its holiday trimmings. */
function load(look: number, phone: boolean) {
  const key = look + (phone ? 'p' : '')
  let k = karts.get(key)
  if (!k) {
    k = buildGpKart(look % 1000, phone, look >= 1000)
    k.rig.addTo(scene)
    karts.set(key, k)
  }
  return k
}

Object.assign(window, {
  castLab: {
    shoot(
      look: number,
      view: string,
      act: string,
      level: number,
      w: number,
      h: number,
      at = 100,
    ) {
      const k = load(look, false)
      for (const other of karts.values()) other.rig.show(-1)
      const [speed, turn, boost, mood] = ACTS[act]
      k.kart.animate(at, speed, turn, boost, mood)
      k.kart.animate(at + 6, speed, turn * 0.7, boost, mood)
      k.glider.visible = act === 'fly'
      k.rig.pose()
      k.rig.show(level)
      const [x, y, z, look0, fov] = VIEWS[view]
      cam.position.set(x, y, z)
      cam.lookAt(0, look0, 0)
      cam.fov = fov
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      renderer.render(scene, cam)
      return canvas.toDataURL('image/png')
    },
    /** Triangles and joints of each model, as a race draws them. */
    counts(look: number) {
      const k = load(look, false)
      k.kart.animate(0, 12, 0, false)
      k.glider.visible = false
      k.rig.pose()
      return {
        tris: k.rig.meshes.map((m) => m.geometry.drawRange.count / 3),
        all: k.rig.meshes.map((m) => m.geometry.index!.count / 3),
        joints: k.rig.meshes[0].skeleton.bones.length,
        scale: KART_SCALE[buildOf(look % 1000)],
      }
    },
    /** Triangles of each joint of the full model, to see where they go. */
    joints(look: number, level: 0 | 1 | 2) {
      const out: [string, number][] = []
      withDetail(level, () =>
        buildKart(look % 1000, true, look >= 1000),
      ).kart.traverse((o) => {
        if (!(o instanceof T.Mesh) || !o.geometry.index) return
        const path: string[] = []
        for (let p = o.parent; p; p = p.parent)
          path.unshift(String(p.parent?.children.indexOf(p) ?? ''))
        out.push([path.join('.'), o.geometry.index.count / 3])
      })
      return out
    },
  },
})
