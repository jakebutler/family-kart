// The prize-giving at the end of a cup: three steps, a trophy and fireworks.
import * as T from 'three'
import { crew, pilot } from '../contracts/crew'
import { season } from '../contracts/holiday'
import { honored } from './cast/selves'
import { buildKart } from './kart'

type Winner = { seat: number; place: number }

const STEPS = [
  { x: 0, high: 2.1, wide: 4.5, color: '#ffc928' },
  { x: 4.9, high: 1.35, wide: 4.5, color: '#d4deee' },
  { x: -4.9, high: 0.8, wide: 4.5, color: '#e59a5c' },
  { x: -9.6, high: 0, wide: 0, color: '#4c69ac' },
]
/** When each spot of the stage is filled, last place first. */
const ARRIVE = [2.5, 1.5, 0.7, 0.1]

const ease = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
/** Falls from 1 to 0 and bounces twice. */
function drop(u: number) {
  if (u <= 0) return 1
  if (u >= 1) return 0
  if (u < 0.5) return 1 - 4 * u * u
  if (u < 0.8) return 0.16 * (1 - ((u - 0.65) / 0.15) ** 2)
  return 0.035 * (1 - ((u - 0.9) / 0.1) ** 2)
}

function numeral(text: string, color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.font = '400 118px "Racing Sans One", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#0b1c40'
  c.fillText(text, 67, 74)
  c.fillStyle = color
  c.fillText(text, 62, 68)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true })
}

function trophy() {
  const gold = new T.MeshStandardMaterial({
    color: '#ffc21f',
    metalness: 0.55,
    roughness: 0.24,
    emissive: '#7a4300',
    emissiveIntensity: 0.5,
  })
  const points = [
    [0, 0],
    [0.5, 0],
    [0.5, 0.1],
    [0.2, 0.2],
    [0.13, 0.44],
    [0.2, 0.56],
    [0.5, 0.78],
    [0.66, 1.12],
    [0.7, 1.5],
    [0.62, 1.5],
    [0.56, 1.14],
    [0, 0.76],
  ].map(([x, y]) => new T.Vector2(x, y))
  const cup = new T.Group()
  cup.add(new T.Mesh(new T.LatheGeometry(points, 32), gold))
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(new T.TorusGeometry(0.3, 0.065, 10, 24, 4), gold)
    ear.position.set(side * 0.72, 1.16, 0)
    ear.rotation.z = side > 0 ? -2 : -2 + Math.PI
    if (side < 0) ear.rotation.y = Math.PI * 0
    cup.add(ear)
  }
  const foot = new T.Mesh(
    new T.CylinderGeometry(0.56, 0.64, 0.24, 32),
    new T.MeshStandardMaterial({ color: '#1c2c58', roughness: 0.5 }),
  )
  foot.position.y = -0.12
  cup.add(foot)
  return cup
}

/** A cone of light that fades towards the floor. */
function beam(color: string) {
  const geo = new T.CylinderGeometry(0.25, 3.1, 17, 28, 1, true)
  geo.translate(0, -8.5, 0)
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color(color) } },
      vertexShader:
        'varying float d;varying float e;void main(){d=-position.y/17.;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform vec3 tint;varying float d;varying float e;void main(){float a=pow(1.-d,1.3)*smoothstep(0.,.9,e)*.32;gl_FragColor=vec4(tint,a);}',
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
}

const SPARKS = 90
const BURSTS = 5

export class Podium {
  private scene = new T.Scene()
  private camera = new T.PerspectiveCamera(30, 1, 0.1, 120)
  private renderer: T.WebGLRenderer
  private actors: {
    spot: number
    look: number
    kart: T.Group
    animate: ReturnType<typeof buildKart>['animate']
  }[] = []
  private cup = trophy()
  private beams: T.Mesh[] = []
  private sparks: T.Points
  private seeds: { way: T.Vector3; burst: number }[] = []
  private frame = 0
  private start = -1

  constructor(
    private canvas: HTMLCanvasElement,
    table: readonly Winner[],
    private still = false,
  ) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    const { scene } = this
    scene.background = new T.Color('#0d1d47')
    scene.fog = new T.Fog('#0d1d47', 26, 60)
    const key = new T.DirectionalLight('#fff1d6', 2.4)
    key.position.set(-6, 14, -14)
    const rim = new T.DirectionalLight('#6db4ff', 1.6)
    rim.position.set(8, 8, 14)
    scene.add(new T.HemisphereLight('#e7f1ff', '#4a62b0', 1.9), key, rim)
    this.floor()

    const fine = matchMedia('(pointer: coarse)').matches ? 2 : 1
    // Shared places leave a step empty, so go down the table in order.
    table.slice(0, 4).forEach((row, spot) => {
      const look = crew[row.seat]
      const { kart, animate } = buildKart(look, season.on, fine)
      const step = STEPS[spot]
      kart.position.set(step.x, step.high, 0)
      kart.rotation.y = -step.x * 0.035
      kart.scale.setScalar(spot === 3 ? 0.92 : 1)
      scene.add(kart)
      this.actors.push({ spot, look, kart, animate })
      if (step.high) this.step(spot, row.place)
    })
    this.cup.visible = false
    this.cup.scale.setScalar(0.9)
    scene.add(this.cup)
    const champion = pilot(table[0].seat).color
    for (const [i, color] of ['#ffffff', champion, champion].entries()) {
      const b = beam(color)
      b.position.set([0, 9, -9][i], 15.5, 4)
      this.beams.push(b)
      scene.add(b)
    }
    this.sparks = this.fireworks()
    scene.add(this.sparks)
    this.draw = this.draw.bind(this)
    this.frame = requestAnimationFrame(this.draw)
  }

  private step(spot: number, place: number) {
    const { x, high, wide, color } = STEPS[spot]
    const side = new T.MeshStandardMaterial({
      color: '#1f3c86',
      roughness: 0.6,
    })
    const box = new T.Mesh(new T.BoxGeometry(wide, high, 5.2), side)
    box.position.set(x, high / 2, 0)
    const top = new T.Mesh(
      new T.BoxGeometry(wide + 0.16, 0.16, 5.36),
      new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 }),
    )
    top.position.set(x, high - 0.06, 0)
    const size = Math.min(1.5, high * 0.86)
    const n = new T.Mesh(
      new T.PlaneGeometry(size, size),
      numeral(String(place), color),
    )
    n.position.set(x, high / 2 - 0.07, -2.62)
    n.rotation.y = Math.PI
    this.scene.add(box, top, n)
  }

  private floor() {
    const dark = new T.MeshStandardMaterial({
      color: '#16306e',
      roughness: 0.4,
    })
    const disc = new T.Mesh(new T.CylinderGeometry(15, 15.6, 0.5, 72), dark)
    disc.position.y = -0.25
    this.scene.add(disc)
    for (const [r, color] of [
      [14.6, '#ffdc35'],
      [12.2, '#2c5fc4'],
      [9.6, '#2c5fc4'],
    ] as const) {
      const ring = new T.Mesh(
        new T.RingGeometry(r - 0.13, r, 96),
        new T.MeshBasicMaterial({ color }),
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.012
      this.scene.add(ring)
    }
    // A chequered carpet leads up to the winner.
    const tiles = new T.InstancedMesh(
      new T.PlaneGeometry(0.72, 0.72),
      new T.MeshBasicMaterial(),
      6 * 14,
    )
    const m = new T.Matrix4().makeRotationX(-Math.PI / 2)
    for (let i = 0; i < 84; i++) {
      const col = i % 6
      const row = Math.floor(i / 6)
      m.setPosition((col - 2.5) * 0.72, 0.02, -3.1 - row * 0.72)
      tiles.setMatrixAt(i, m)
      tiles.setColorAt(i, new T.Color((col + row) % 2 ? '#0f2353' : '#f4f8ff'))
    }
    this.scene.add(tiles)
    // Lamps around the edge, and a far crowd of lights.
    const lamps = new T.InstancedMesh(
      new T.SphereGeometry(0.16, 10, 8),
      new T.MeshBasicMaterial(),
      48,
    )
    const p = new T.Matrix4()
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      p.setPosition(Math.cos(a) * 14.95, 0.12, Math.sin(a) * 14.95)
      lamps.setMatrixAt(i, p)
      lamps.setColorAt(i, new T.Color(i % 2 ? '#fff1b0' : '#7fd4ff'))
    }
    this.scene.add(lamps)
    const stars = new Float32Array(300 * 3)
    for (let i = 0; i < 300; i++) {
      const a = ((i * 137.5) / 180) * Math.PI
      stars[i * 3] = Math.cos(a) * 34
      stars[i * 3 + 1] = 1 + ((i * 53) % 210) / 10
      stars[i * 3 + 2] = Math.sin(a) * 34
    }
    const sky = new T.BufferGeometry()
    sky.setAttribute('position', new T.BufferAttribute(stars, 3))
    this.scene.add(
      new T.Points(
        sky,
        new T.PointsMaterial({
          color: '#a8c8ff',
          size: 0.17,
          fog: false,
          transparent: true,
          opacity: 0.8,
        }),
      ),
    )
  }

  private fireworks() {
    const n = SPARKS * BURSTS
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(n * 3).fill(-99), 3),
    )
    const colors = new Float32Array(n * 3)
    const tint = new T.Color()
    for (let i = 0; i < n; i++) {
      const burst = Math.floor(i / SPARKS)
      const y = 1 - (2 * ((i % SPARKS) + 0.5)) / SPARKS
      const a = i * 2.39996
      const r = Math.sqrt(1 - y * y)
      this.seeds.push({
        way: new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(
          3.4 + ((i * 7) % 10) / 9,
        ),
        burst,
      })
      tint.set(
        ['#ffdc35', '#ff6a5c', '#69b8ff', '#5df0bc', '#ff9de0'][burst % 5],
      )
      tint.toArray(colors, i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
    return new T.Points(
      geo,
      new T.PointsMaterial({
        size: 0.24,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: T.AdditiveBlending,
      }),
    )
  }

  private burst(t: number) {
    const pos = this.sparks.geometry.getAttribute('position')
    const span = 2.6
    for (let i = 0; i < this.seeds.length; i++) {
      const { way, burst } = this.seeds[i]
      const at = t - 3.4 - burst * 0.52
      if (at < 0) continue
      const round = Math.floor(at / span)
      const u = (at % span) / 1.7
      if (u > 1) {
        pos.setXYZ(i, 0, -99, 0)
        continue
      }
      const cx = (((burst * 7 + round * 5) % 11) - 5) * 2.5
      const cy = 9 + ((burst * 3 + round * 2) % 5) * 0.9
      const grow = 1 - (1 - u) ** 3
      pos.setXYZ(
        i,
        cx + way.x * grow,
        cy + way.y * grow - u * u * 2.4,
        12 + way.z * grow,
      )
    }
    pos.needsUpdate = true
    ;(this.sparks.material as T.PointsMaterial).opacity = 0.95
  }

  private draw(now: number) {
    this.frame = requestAnimationFrame(this.draw)
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    if (this.start < 0) this.start = now
    const t = this.still ? 6 : (now - this.start) / 1000
    const ratio = this.renderer.getPixelRatio()
    if (
      this.canvas.width !== Math.floor(w * ratio) ||
      this.canvas.height !== Math.floor(h * ratio)
    ) {
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    }
    for (const { spot, look, kart, animate } of this.actors) {
      const { high } = STEPS[spot]
      const since = t - ARRIVE[spot]
      kart.visible = since > 0
      const cheer = Math.max(0, Math.sin(t * 5.2 + spot * 1.7))
      // Winners hop on their springs for as long as anyone looks.
      const hop =
        since > 1.2 && !this.still ? cheer * cheer * (0.3 - spot * 0.07) : 0
      kart.position.y = high + drop(since / 0.95) * 9 + Math.max(0, hop)
      animate(t * 60, 0, Math.sin(t * 2.2 + spot) * 0.7, false, {
        ...(since > 1.2 ? honored(look, spot, t) : {}),
        air: Math.min(1, hop * 4),
      })
    }
    const shine = t - 3.3
    this.cup.visible = shine > 0
    this.cup.position.set(
      0,
      STEPS[0].high +
        2.95 +
        (1 - ease(shine / 0.8)) * 7 +
        Math.sin(t * 1.7) * 0.1,
      0.2,
    )
    this.cup.rotation.y = t * 1.5
    this.beams.forEach((b, i) => {
      b.rotation.z = i ? Math.sin(t * 0.8 + i * 2.4) * 0.42 : 0
      b.rotation.x = 0.16
      b.visible = i === 0 ? t > 2.2 : t > 0.3
    })
    this.burst(t)
    // Look along the steps first, then stand back for everyone.
    const pull = ease((t - 0.4) / 3.4)
    const sway = this.still ? 0 : Math.sin(t * 0.32) * 1.5
    const wide = Math.max(1, 1.62 / this.camera.aspect)
    this.camera.position.set(
      -9 + 9 * pull + sway * pull,
      2.4 + 2.9 * pull,
      (-12.5 - 18 * pull) * wide,
    )
    this.camera.lookAt(-5 * (1 - pull) - 0.9 * pull, 1.5 + 1.15 * pull, 0)
    // The prizes hang over the lower half, so everybody moves up a little.
    this.camera.setViewOffset(w, h, 0, h * 0.08 * pull, w, h)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh || o instanceof T.Points)) return
      o.geometry.dispose()
      for (const m of [o.material].flat() as T.Material[]) {
        ;(m as T.MeshBasicMaterial).map?.dispose()
        m.dispose()
      }
    })
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
