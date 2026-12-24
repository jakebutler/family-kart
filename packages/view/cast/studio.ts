import * as T from 'three'
import { hangPhoto, hasPhoto } from '../../contracts/faces'
import { season } from '../../contracts/holiday'
import type { PartDetail } from '../geometry'
import { boxOf } from '../gp/doll'
import { buildKart, dropKart, type Mood } from '../kart'
import { vain } from './selves'

type Model = ReturnType<typeof buildKart>

/** The size of a photo in pixels. */
const PHOTO = 224
/** A phone or a tablet: it shows a simpler model. */
const handset = () => matchMedia('(pointer: coarse)').matches
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * One small 3D stage for pictures of the drivers. It takes a photo of each
 * once, and turns the chosen kart on a stand. Browsers allow only a few 3D
 * contexts, so everything shares this one and is copied to flat canvases.
 */
class Studio {
  private gl: T.WebGLRenderer
  private scene = new T.Scene()
  private cam = new T.PerspectiveCamera(22, 1, 0.1, 40)
  private models = new Map<number, Model>()

  constructor() {
    this.gl = new T.WebGLRenderer({ alpha: true, antialias: true })
    const key = new T.DirectionalLight('#fff1d8', 2.5)
    key.position.set(-5, 8, -7)
    const rim = new T.DirectionalLight('#9fd0ff', 1.3)
    rim.position.set(6, 5, 7)
    this.scene.add(new T.HemisphereLight('#f4f8ff', '#a9a4c4', 1.9), key, rim)
  }

  get lost() {
    return this.gl.getContext().isContextLost()
  }

  private model(look: number, level: PartDetail) {
    const id = look + (season.on ? 1000 : 0) + level * 10_000
    let m = this.models.get(id)
    if (!m) {
      m = buildKart(look, season.on, level)
      this.models.set(id, m)
      this.scene.add(m.kart)
      // A phone need not hold every outfit that somebody has looked at.
      for (const old of this.models.keys()) {
        if (this.models.size <= 3) break
        if (old !== id) this.forget(old)
      }
    }
    for (const [key, other] of this.models) other.kart.visible = key === id
    return m
  }

  private forget(id: number) {
    dropKart(this.models.get(id)!.kart)
    this.models.delete(id)
  }

  private render(w: number, h: number) {
    this.gl.setSize(w, h, false)
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
    this.gl.render(this.scene, this.cam)
  }

  /** Head and shoulders, seen from the front. */
  photo(look: number, level: PartDetail = 2, quality = 0.85) {
    const m = this.model(look, level)
    m.kart.rotation.y = 0
    m.kart.position.y = 0
    // Idle drivers look about. By now they look at the camera.
    m.animate(140, 0, 0, false)
    m.animate(146, 0, 0, false)
    m.kart.updateMatrixWorld(true)
    const box = boxOf(m.figure.head)
    const size = box.getSize(new T.Vector3())
    const mid = box.getCenter(new T.Vector3())
    const tall = Math.min(1.75, Math.max(1.15, size.y * 1.04, size.x * 0.98))
    const y = Math.max(mid.y, box.max.y - tall * 0.5)
    this.cam.fov = 16
    const far = tall / 2 / Math.tan((8 * Math.PI) / 180)
    this.cam.position.set(-0.27 * far, y + 0.1 * far, mid.z - 0.95 * far)
    this.cam.lookAt(mid.x, y - 0.02, mid.z)
    this.render(PHOTO, PHOTO)
    // A phone may take the 3D away at any time. That would be an empty photo.
    if (this.lost) throw new Error('No 3D')
    return this.gl.domElement.toDataURL('image/webp', quality)
  }

  /** The whole kart, turned by `yaw`. Draws into a flat canvas. */
  stand(
    out: HTMLCanvasElement,
    look: number,
    yaw: number,
    tick: number,
    mood: Mood,
    pace: number,
  ) {
    const ratio = Math.min(devicePixelRatio, 2)
    const w = Math.round(out.clientWidth * ratio)
    const h = Math.round(out.clientHeight * ratio)
    if (!w || !h) return
    if (out.width !== w) out.width = w
    if (out.height !== h) out.height = h
    const m = this.model(look, handset() ? 2 : 0)
    m.animate(tick, pace, 0, false, mood)
    m.kart.rotation.y = yaw
    m.kart.position.y = (mood.joy ?? 0) * Math.abs(Math.sin(tick * 0.16)) * 0.16
    // Wide enough for the kart at any angle, tall enough for the longest ears.
    const need = Math.max(3.05, 3.5 / (w / h))
    this.cam.fov = 20
    const far = need / 2 / Math.tan((10 * Math.PI) / 180)
    this.cam.position.set(0, 1.25 + far * 0.2, -far)
    this.cam.lookAt(0, 1.2, 0)
    this.render(w, h)
    const ctx = out.getContext('2d')!
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(this.gl.domElement, 0, 0)
  }

  dispose() {
    for (const id of [...this.models.keys()]) this.forget(id)
    this.gl.dispose()
    this.gl.forceContextLoss()
  }
}

let studio: Studio | null | undefined
let rest = 0
/** The stage, or null where there is no 3D. It closes when nobody needs it. */
function open() {
  if (studio?.lost) studio = null
  if (studio === undefined || (studio === null && !rest)) {
    try {
      studio = new Studio()
    } catch {
      studio = null
    }
  }
  clearTimeout(rest)
  rest = window.setTimeout(() => {
    studio?.dispose()
    studio = undefined
    rest = 0
  }, 8000)
  return studio
}

const queue: number[] = []
let busy = false
function next() {
  const look = queue.shift()
  busy = look !== undefined
  if (look === undefined) return
  const stage = open()
  if (!stage) {
    queue.length = 0
    busy = false
    return
  }
  const from = performance.now()
  try {
    if (!hasPhoto(look)) hangPhoto(look, stage.photo(look))
  } catch {}
  // One at a time, so that thumbs and races never wait for a photo.
  const cost = performance.now() - from
  const pause = cost > 200 ? Math.min(5000, cost * 3) : 30
  setTimeout(() => requestAnimationFrame(next), pause)
}

/** Takes the photos that are still missing, most wanted first. */
export function takePhotos(looks: readonly number[]) {
  for (const look of [...looks].reverse()) {
    if (hasPhoto(look)) continue
    const at = queue.indexOf(look)
    if (at >= 0) queue.splice(at, 1)
    queue.unshift(look)
  }
  if (!busy && queue.length) next()
}

/** Nobody looks at the others any more. Only these are still wanted. */
export function onlyPhotos(looks: readonly number[]) {
  queue.length = 0
  takePhotos(looks)
}

/** A photo with every detail, for tools/cards.mjs. */
export function portraitOf(look: number) {
  const stage = open()
  if (!stage) throw new Error('No 3D')
  return stage.photo(look, 0, 0.7)
}

/**
 * Turns a kart on a stand until `stop` is called. `live` hears whether there
 * is a kart to see: not before the first picture, and never without 3D.
 */
export function turntable(
  canvas: HTMLCanvasElement,
  first: number,
  live: (on: boolean) => void,
) {
  let look = first
  let yaw = 0.55
  let frame = 0
  let last = performance.now()
  let glad = last + 900
  /** When this look came on the stand. */
  let since = last
  // Pictures a second: plenty, and kinder to a phone.
  const beat = handset() ? 30 : 12
  let drag: { id: number; x: number } | undefined
  let hold = 0
  let seen = -1
  let free = 0
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw)
    const calm = still()
    if (now - last < beat || (calm && !drag && seen === look)) return
    // Where drawing takes long, buttons must answer all the same.
    if (now < free) return
    if (!drag && now > hold && !calm) yaw += (now - last) * 0.0007
    last = now
    seen = look
    const stage = open()
    if (!stage) {
      cancelAnimationFrame(frame)
      live(false)
      return
    }
    const mood = calm
      ? {}
      : now < glad
        ? { joy: 1 }
        : vain(look, (now - since) / 1000)
    const from = performance.now()
    stage.stand(canvas, look, yaw, calm ? 0 : now * 0.06, mood, 5)
    const cost = performance.now() - from
    free = cost > 40 ? performance.now() + cost * 4 : 0
    live(!stage.lost)
  }
  // A phone held upright shows the page turned on its side.
  const along = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    const turned = Math.abs(box.width - canvas.clientHeight) < 2
    return turned ? e.clientY : e.clientX
  }
  canvas.onpointerdown = (e) => {
    drag = { id: e.pointerId, x: along(e) }
    canvas.setPointerCapture(e.pointerId)
    // A tap makes them cheer.
    glad = performance.now() + 1100
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    yaw += ((along(e) - drag.x) * 5) / Math.max(200, canvas.clientWidth)
    drag.x = along(e)
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
    hold = performance.now() + 1500
  }
  frame = requestAnimationFrame(draw)
  return {
    show(next: number) {
      if (next === look) return
      look = next
      yaw = 0.55
      hold = performance.now() + 900
      since = performance.now()
      glad = since + 1100
    },
    stop() {
      cancelAnimationFrame(frame)
    },
  }
}
