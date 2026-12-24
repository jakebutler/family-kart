// Runs in a browser page: draws drivers in their karts, one picture at a time.
// tools/cast-shoot.mjs tells it which, and puts the pictures on sheets.
import * as T from 'three'
import { buildOf } from '../packages/contracts/crew'
import { KART_SCALE } from '../packages/gp/stats'
import { type PartDetail, withDetail } from '../packages/view/geometry'
import { Doll } from '../packages/view/gp/doll'
import { CUES } from '../packages/view/cast/cues'
import { GP_ITEMS } from '../packages/gp/types'
import { coatMaterial, coatUniforms, scans } from '../packages/view/gp/coat'
import { Flock } from '../packages/view/gp/flock'
import * as items from '../packages/view/gp/items'
import * as giants from '../packages/view/gp/jojo'
import { SHOTS } from '../packages/view/show/shots'
import * as prize from '../packages/view/show/prize'
import { type buildGpKart, gpKartSteps } from '../packages/view/gp/karts'
import { rush } from '../packages/view/gp/steps'
import { lit, look as looks } from '../packages/view/gp/light'
import { noise2 } from '../packages/view/gp/mesh'
import { clock } from '../packages/view/gp/world'
import { buildKart, modelKart, type Mood } from '../packages/view/kart'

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
const hemi = new T.HemisphereLight('#e4f4ff', '#8fa86a', 1.75)
const sun = new T.DirectionalLight('#fff0cc', 2.5)
sun.position.set(-0.62, 0.62, 0.48).multiplyScalar(100)
scene.add(hemi, sun)
const ground = new T.Mesh(
  new T.PlaneGeometry(60, 60),
  new T.MeshLambertMaterial({ color: '#6d747c' }),
)
ground.rotation.x = -Math.PI / 2
scene.add(ground)
const cam = new T.PerspectiveCamera(40, 1, 0.1, 100)

// A sun without shadows, and some clouds to mirror.
looks.fine = true
lit.uSunDir.value.copy(sun.position).normalize()
lit.uSunHue.value.set('#fff0cc').multiplyScalar(2.5 / Math.PI)
lit.uZenith.value.set('#3f86d8')
lit.uEarth.value.set('#6f7a4c')
lit.uCloud.value.set('#ffffff')
clock.uSky.value.set('#cfe4f2')
const n = 64
const px = new Uint8Array(n * n * 4)
for (let i = 0; i < n * n; i++)
  px.fill(255 * noise2((i % n) / 7, Math.floor(i / n) / 7), i * 4, i * 4 + 4)
const cloud = new T.DataTexture(px, n, n)
cloud.wrapS = cloud.wrapT = T.RepeatWrapping
cloud.magFilter = cloud.minFilter = T.LinearFilter
cloud.needsUpdate = true
clock.uNoise.value = cloud
lit.uCast.value = 0

const VIEWS: Record<string, [number, number, number, number, number]> = {
  // x, y, z of the lens, the height it looks at, and its angle.
  race: [0, 2.45, 5.6, 1.15, 26],
  far: [0.8, 2.45, 11, 1, 26],
  front: [-2.6, 1.9, -5, 1.05, 30],
  face: [-0.9, 1.75, -3.6, 1.45, 24],
  close: [-0.7, 1.65, -2.6, 1.5, 24],
  side: [-6, 1.6, 0.2, 1.05, 27],
  back: [2.4, 2.2, 4.6, 1.05, 30],
  nape: [0.9, 2.1, 3.2, 1.35, 26],
  wheel: [-2.6, 0.9, 2.2, 0.5, 22],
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
  ...Object.fromEntries(
    CUES.map((c): [string, [number, number, boolean, Mood]] => [
      c,
      [12, 0, false, { cue: { [c]: 1 }, look: c === 'fist' ? 1.2 : 0 }],
    ]),
  ),
}

/** Draws the scene. Coats keep a note in alpha that is no part of a picture. */
function snap() {
  renderer.render(scene, cam)
  const gl = renderer.getContext()
  gl.colorMask(false, false, false, true)
  gl.clearColor(0, 0, 0, 1)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.colorMask(true, true, true, true)
  renderer.resetState()
  return canvas.toDataURL('image/png')
}

type Kart = ReturnType<typeof buildGpKart>
const karts = new Map<number, Kart>()
const stands = new Map<number, ReturnType<typeof buildKart>>()
/** Add 1000 to a look for its holiday trimmings. */
function load(look: number) {
  let k = karts.get(look)
  if (!k) {
    const xray = look >= 2000
    const holiday = !xray && look >= 1000
    k = rush(gpKartSteps(look % 1000, 'high', holiday, false, xray))
    if (xray) {
      // Half way through the rays, or in the middle of them.
      scans.uScanIn.value.set(0.5, 0, 0.87, look < 3000 ? 0.1 : -9)
      scans.uScanOut.value.set(0, 0, 1, 9)
      k.rig.scan(true)
    }
    k.rig.addTo(scene)
    karts.set(look, k)
  }
  return k
}

const shelf: { f: Flock; size: number; tris: number[] }[] = []
const props = new Map<string, Doll>()
type Make = (far: boolean) => T.Group

/** Everything that can be asked for by name. */
const MODELS = {
  ...giants,
  trophy: prize.trophy,
  step1: prize.prizeStep(0),
  step2: prize.prizeStep(1),
  step3: prize.prizeStep(2),
}

Object.assign(window, {
  castLab: {
    /** One of the models of `gp/jojo.ts`, seen from `turn` degrees. */
    prop(
      name: string,
      turn: number,
      lift: number,
      level: number,
      w: number,
      h: number,
      at: number,
      mood: Record<string, number>,
    ) {
      for (const other of karts.values()) other.rig.show(-1)
      for (const other of props.values()) other.show(-1)
      const make = (MODELS as unknown as Record<string, Make>)[name]
      let d = props.get(name)
      if (!d) {
        const near = make(false)
        d = new Doll(near, [near, make(true)])
        d.addTo(scene)
        props.set(name, d)
      }
      for (let i = 0; i <= 20; i++)
        if (name in giants) giants.stir(d.root, at / 60 - (20 - i) / 60, mood)
      if (mood.swat !== undefined) giants.swat(d.root, mood.swat)
      if (mood.grab !== undefined)
        giants.grab(d.root, mood.grab, at / 60, mood.warn)
      if (mood.nap !== undefined)
        for (let i = 0; i < 90; i++)
          giants.nap(d.root, {
            mood: (['sleep', 'stir', 'awake'] as const)[mood.nap],
            t: at / 60 + i / 60,
            dt: 1 / 60,
            look: { x: 3, y: 1.5, z: -4 },
            squash: mood.squash,
          })
      const box = new T.Box3().setFromBufferAttribute(
        d.meshes[0].geometry.getAttribute('position') as T.BufferAttribute,
      )
      d.root.position.y = -box.min.y
      d.pose()
      d.show(level, true, 14)
      const size = box.getSize(new T.Vector3())
      const mid = box.getCenter(new T.Vector3())
      const reach = Math.max(size.y * 0.56, Math.hypot(size.x, size.z) * 0.42)
      cam.fov = 26
      const far = (reach / Math.tan((13 * Math.PI) / 180)) * (mood.zoom ?? 1)
      const [a, e] = [(turn * Math.PI) / 180, (lift * Math.PI) / 180]
      const y = mid.y - box.min.y + (mood.up ?? 0)
      cam.position.set(
        mid.x + Math.sin(a) * Math.cos(e) * far,
        y + Math.sin(e) * far,
        mid.z - Math.cos(a) * Math.cos(e) * far,
      )
      cam.lookAt(mid.x, y, mid.z)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      return snap()
    },
    /** Everything that karts pick up and throw, side by side. */
    items(level: 0 | 1, turn: number, w: number, h: number) {
      for (const other of karts.values()) other.rig.show(-1)
      for (const other of props.values()) other.show(-1)
      if (!shelf.length) {
        const coat = coatMaterial(coatUniforms())
        const glass = coatMaterial(coatUniforms(), { crystal: true })
        const soap = coatMaterial(coatUniforms(), { soap: true })
        const all: [items.Pair, number, T.Material?][] = [
          [items.boxShape(true), 1, glass],
          ...items.parcelShapes(true).map((p): [items.Pair, number] => [p, 1]),
          [items.coinShape(true), 1.5],
          [items.baubleShape(true), 1.5],
          [items.hoopShape(true), 0.75],
          [items.hoopShape(true, true), 0.75],
          [items.crateShape(true, 1, 1.7), 0.65],
          ...GP_ITEMS.map((id): [items.Pair, number, T.Material?] => [
            items.itemShape(id, true),
            1.25,
            id === 'bubble' ? soap : coat,
          ]),
        ]
        for (const [pair, size, mat = coat] of all) {
          const f = new Flock(pair, 1, 2, mat)
          scene.add(...f.meshes)
          shelf.push({ f, size, tris: pair.map((g) => g.index!.count / 3) })
        }
        console.log(shelf.map((s) => s.tris.join('/')).join('  '))
      }
      const cols = 6
      const rows = Math.ceil(shelf.length / cols)
      cam.fov = 20
      cam.position.set(0, 2.1 * rows * 0.5 + 2.2, 24)
      cam.lookAt(0, (rows - 1) * 1.05 - 0.1, 0)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      renderer.setSize(w, h, false)
      shelf.forEach(({ f, size }, i) => {
        f.begin()
        f.swap = level ? 0 : 99
        const x = ((i % cols) - (cols - 1) / 2) * 1.95
        const y = (rows - 1 - Math.floor(i / cols)) * 2.1
        f.add(x, y, 0, turn, i ? 0 : 0.42, i ? 0 : 0.42, size)
        f.view(cam, 99, 0)
      })
      const out = snap()
      for (const { f } of shelf) for (const m of f.meshes) m.visible = false
      return out
    },
    tris(name: string) {
      const d = props.get(name)!
      return [
        ...d.meshes.map((m) => m.geometry.drawRange.count / 3),
        ...d.fur.map((m) => (m ? m.geometry.index!.count / 3 : 0)),
        d.meshes[0].skeleton.bones.length,
      ]
    },
    shoot(
      look: number,
      view: string,
      act: string,
      level: number,
      w: number,
      h: number,
      at = 100,
      studio = false,
    ) {
      for (const other of karts.values()) other.rig.show(-1)
      for (const other of stands.values()) other.kart.visible = false
      const [speed, turn, boost, mood] = ACTS[act]
      let wide = 1
      if (studio) {
        let k = stands.get(look)
        if (!k) {
          k = withDetail(level as PartDetail, () =>
            buildKart(look % 1000, look >= 1000, 0),
          )
          scene.add(k.kart)
          stands.set(look, k)
        }
        k.kart.visible = true
        k.animate(at, speed, turn, boost, mood)
        k.animate(at + 6, speed, turn * 0.7, boost, mood)
      } else {
        const k = load(look)
        k.kart.animate(at, speed, turn, boost, mood)
        k.kart.animate(at + 6, speed, turn * 0.7, boost, mood)
        k.glider.visible = act === 'fly'
        k.rig.pose()
        k.rig.show(level, true, level ? 7 : 14)
        wide = KART_SCALE[buildOf(look % 1000)]
      }
      const [x, y, z, look0, fov] = VIEWS[view]
      cam.position.set(x, y, z)
      cam.lookAt(0, look0 * wide, 0)
      cam.fov = fov
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      return snap()
    },
    /** The end of a cup, `t` seconds after it began, without its room. */
    gala(
      looks: number[],
      t: number,
      shot: keyof typeof SHOTS,
      w: number,
      h: number,
    ) {
      for (const other of karts.values()) other.rig.show(-1)
      for (const other of props.values()) other.show(-1)
      const p = new prize.Prize(
        looks.map((_, seat) => ({ seat, place: seat + 1 })),
        true,
      )
      const doll = (name: string) => {
        let d = props.get(name)
        if (!d) {
          const near = (MODELS as unknown as Record<string, Make>)[name](false)
          props.set(name, (d = new Doll(near, [near]).addTo(scene)))
        }
        return d
      }
      for (let i = 0; i <= t * 30; i++) {
        p.t = i / 30
        looks.forEach((look, spot) => {
          const mood = p.mood(spot, look)
          load(look).kart.animate(i * 2, 0, 0, false, mood)
        })
      }
      looks.forEach((look, spot) => {
        const k = load(look)
        const at = p.kart(spot)
        const { x, z } = prize.PLACES[spot]
        k.root.position.set(x, at.y, z)
        k.root.rotation.y = -(Math.PI - x * 0.05 + at.yaw)
        k.glider.visible = false
        k.rig.pose()
        k.rig.show(at.there ? 0 : -1, true, 13)
        if (spot === 3) return
        const { root } = doll(`step${spot + 1}`)
        const { wide, tall } = p.step(spot)
        root.position.set(x, 0, z)
        root.scale.set(wide, tall, wide)
      })
      const cup = p.cup()
      const { root } = doll('trophy')
      if (cup) root.position.set(cup.x, cup.y, cup.z)
      root.rotation.y = cup?.yaw ?? 0
      root.scale.setScalar(cup?.size ?? 0.001)
      for (const name of ['step1', 'step2', 'step3', 'trophy']) {
        doll(name).pose()
        doll(name).show(0, true, 0)
      }
      const { from, to, fov } = SHOTS[shot]
      cam.position.set(...from)
      cam.lookAt(...to)
      cam.fov = fov
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      return snap()
    },
    /** Triangles and joints of each model, as a race draws them. */
    counts(look: number) {
      const t0 = performance.now()
      const k = load(look)
      const ms = performance.now() - t0
      k.kart.animate(0, 12, 0, false)
      k.glider.visible = false
      k.rig.pose()
      return {
        tris: k.rig.meshes.map((m) => m.geometry.drawRange.count / 3),
        all: k.rig.meshes.map((m) => m.geometry.index!.count / 3),
        fur: k.rig.fur.map((m) => (m ? m.geometry.index!.count / 3 : 0)),
        joints: k.rig.meshes[0].skeleton.bones.length,
        ms: Math.round(ms),
      }
    },
    /** Triangles of each joint of the full model, to see where they go. */
    joints(look: number, level: PartDetail) {
      const out: [string, number][] = []
      withDetail(level, () =>
        modelKart(look % 1000, look >= 1000),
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
