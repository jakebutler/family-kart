import * as T from 'three'
import { crateSpots, CRATE_R } from '../../gp/crates'
import { keeperS, looseR } from '../../gp/loose'
import { debrisAt, type DebrisPose, flightPlace } from '../../gp/rides/cannon'
import { BALL_R, DENT, inBall } from '../../gp/rides/ball'
import { slopeOf } from '../../gp/rides/trough'
import { at, type GpAtPose } from '../../gp/track'
import type { GpGoal, GpKart, GpLoose, GpState, GpTrack } from '../../gp/types'
import { AFAR } from './cast'
import { coatMaterial, coatUniforms } from './coat'
import { type Decals, DECAL } from './decals'
import { solidOf } from './doll'
import { Flock } from './flock'
import { crateShape, hoopShape, type Pair } from './items'
import { look } from './light'
import { Bag, geometryOf, KIND, pen, withFine } from './mesh'
import { flockPaint, litBySun } from './rig'
import { CASTS } from './shadow'
import type { ToyShapes } from './theme'

/**
 * Things that karts push, smash and shoot at, and the see-through ball that
 * they ride in. A theme may bring its own shapes; these are plain ones.
 */

/**
 * A football: twelve black fives and twenty white sixes, with a groove between
 * them. The five or six that the direction from the middle leaves through is
 * the one whose plane it meets first.
 */
const FOOTBALL = `
const float A = 0.5257311, B = 0.8506508, C = 0.5773503, D = 0.3568221, E = 0.9341724;
vec3 d = normalize(vSkin);
float five = 0.0, six = 0.0, last = 0.0;
#define FACE(best, x, y, z) { float v = abs(dot(d, vec3(x, y, z))); last = max(last, min(best, v)); best = max(best, v); }
FACE(five, 0.0, A, B) FACE(five, 0.0, A, -B)
FACE(five, A, B, 0.0) FACE(five, A, -B, 0.0)
FACE(five, B, 0.0, A) FACE(five, B, 0.0, -A)
last = 0.0;
FACE(six, C, C, C) FACE(six, C, C, -C) FACE(six, C, -C, C) FACE(six, C, -C, -C)
FACE(six, 0.0, E, D) FACE(six, 0.0, E, -D)
FACE(six, E, D, 0.0) FACE(six, E, -D, 0.0)
FACE(six, D, 0.0, E) FACE(six, D, 0.0, -E)
// A plane further out is met later.
float gap = five / 2.32744 - six / 2.26728;
float seam = min(abs(gap), (six - last) / 2.26728);
float soft = fwidth(seam) + 0.0006;
float black = smoothstep(-soft, soft, gap);
vec3 skin = mix(vec3(0.94, 0.95, 0.97), vec3(0.025, 0.03, 0.05), black);
skin *= mix(0.42, 1.0, smoothstep(0.0025, 0.0025 + soft * 1.4, seam));
// Trodden grass and a little wear.
float worn = fract(sin(dot(floor(d * 21.0), vec3(12.9, 78.2, 37.7))) * 43758.5);
diffuseColor.rgb *= skin * (0.95 + 0.05 * worn);`

/** A smooth ball with a pattern that is painted by the pixel. */
function footballSkin() {
  const mat = new T.MeshLambertMaterial({ color: '#ffffff' })
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSkin = position;',
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace('#include <color_fragment>', FOOTBALL)
  }
  return litBySun(mat, { value: 0.55 }, 'gp-football')
}

const plainGoal = (g: GpGoal) => {
  const b = new Bag()
  const half = g.wide / 2
  const tall = g.tall ?? 3
  const deep = 2.2
  b.kind = KIND.gloss
  const post = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    r = 0.11,
    c = '#ffffff',
  ) => b.tube(c, x0, y0, z0, r, x1, y1, z1, r, r > 0.05 ? 7 : 3)
  post(-half, 0, 0, -half, tall, 0)
  post(half, 0, 0, half, tall, 0)
  post(-half - 0.11, tall, 0, half + 0.11, tall, 0)
  b.kind = KIND.fabric
  const cord = '#e8eef6'
  const back = -deep
  for (
    let x = -half;
    x <= half + 0.01;
    x += g.wide / Math.round(g.wide / 0.6)
  ) {
    post(x, tall, 0, x, tall * 0.94, back * 0.5, 0.022, cord)
    post(x, tall * 0.94, back * 0.5, x, 0, back, 0.022, cord)
  }
  for (let i = 0; i <= 5; i++) {
    const y = (tall * i) / 5
    const z = y > tall * 0.94 ? 0 : back + (back * -0.5 * y) / (tall * 0.94)
    post(-half, y, z, half, y, z, 0.022, cord)
    for (const x of [-half, half]) post(x, y, 0, x, y, z, 0.022, cord)
  }
  return b
}

const plainRock = (r: number) => {
  const b = new Bag()
  b.kind = KIND.rock
  b.lump('#8d8378', 0, 0, 0, r, r * 0.92, r, 5, 2, '#b3a899')
  return b
}

const plainKeeper = () => {
  const b = new Bag()
  for (const x of [-0.22, 0.22]) {
    b.tube('#ffffff', x, 0, 0, 0.13, x, 0.5, 0, 0.13, 6)
    b.tube('#23408e', x, 0.5, 0, 0.16, x * 0.9, 0.95, 0, 0.2, 6)
  }
  b.tube('#ffb21e', 0, 0.9, 0, 0.34, 0, 1.55, 0, 0.42, 8)
  b.lump('#f0b48c', 0, 1.95, 0, 0.3, 0.33, 0.3, 4, 1, '#5a3a22')
  for (const x of [-1, 1]) {
    b.tube('#ffb21e', x * 0.42, 1.45, 0, 0.14, x * 0.95, 1.6, 0.12, 0.11, 6)
    b.lump('#38c46a', x * 1.08, 1.66, 0.14, 0.2, 0.24, 0.14, 3, 1)
  }
  return b
}

/** Skin of the ball that karts ride in: clear in the middle, juicy at the rim. */
function peel(side: T.Side, color: string) {
  const mat = new T.MeshLambertMaterial({
    color,
    transparent: true,
    depthWrite: false,
    side,
  })
  const inner = side === T.BackSide
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSkin = position;',
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 skin = normalize(vSkin);
        float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        // Ten segments with pale walls between them, and pulp inside them.
        float turn = atan(skin.z, skin.x) * 1.5915494;
        float wide = length(skin.xz);
        float wall = abs(fract(turn) - 0.5) * wide;
        float soft = fwidth(wall) + 0.012;
        float seam = 1.0 - smoothstep(0.022, 0.022 + soft, wall);
        float cap = smoothstep(0.955, 0.965, abs(skin.y));
        vec2 cell = vec2(turn * 5.0, skin.y * 11.0);
        float pulp = fract(sin(dot(floor(cell), vec2(12.9, 78.2))) * 43758.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.86, 0.55), max(seam * 0.85, rim * rim * 0.25));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.48, 0.14), cap * step(0.0, skin.y));
        float body = ${inner ? '0.2' : '0.07'} + pulp * 0.05 + 0.75 * pow(rim, 2.2);
        diffuseColor.a = clamp(max(body, max(seam * ${inner ? '0.7' : '0.5'}, cap * 0.9)), 0.0, 0.93);
        // One that rolls up to the lens must not fill the picture.
        diffuseColor.a *= smoothstep(3.0, 7.5, length(vViewPosition));`,
      )
      .replace(
        '#include <opaque_fragment>',
        `${
          inner
            ? ''
            : `vec3 up = normalize((viewMatrix * vec4(-0.35, 0.8, 0.35, 0.0)).xyz);
        float shine = pow(max(0.0, dot(reflect(-normalize(vViewPosition), normalize(vNormal)), up)), 60.0);
        outgoingLight += vec3(shine);
        diffuseColor.a = max(diffuseColor.a, shine * 0.95 * smoothstep(3.0, 7.5, length(vViewPosition)));`
        }
        #include <opaque_fragment>`,
      )
  }
  mat.customProgramCacheKey = () => 'gp-peel' + side
  return mat
}

const UP = new T.Vector3(0, 1, 0)
const axis = new T.Vector3()
const step = new T.Quaternion()

/** Turns a ball by as much as it has rolled since the last frame. */
class Roller {
  readonly q = new T.Quaternion()
  readonly at = new T.Vector3()
  /** Direction of the last knock, and what it did in the last frame. */
  readonly knock = new T.Vector3(0, 1, 0)
  private pace = new T.Vector3()
  private seen = false

  move(x: number, y: number, z: number, r: number, dt: number) {
    const { at } = this
    const dx = x - at.x
    const dy = y - at.y
    const dz = z - at.z
    const far = Math.hypot(dx, dz)
    if (this.seen && far > 1e-4 && far < 4) {
      axis.set(dz / far, 0, -dx / far)
      this.q.premultiply(step.setFromAxisAngle(axis, far / r)).normalize()
    }
    if (this.seen && dt > 0) {
      axis.set(dx, dy, dz).divideScalar(dt)
      const jolt = axis.clone().sub(this.pace)
      if (jolt.length() > 3) this.knock.copy(jolt).normalize()
      this.pace.copy(axis)
    }
    this.seen = true
    at.set(x, y, z)
  }
  lose() {
    this.seen = false
  }
}

const m = new T.Matrix4()
const press = new T.Matrix4()
const one = new T.Vector3(1, 1, 1)

/** Squashes along `n` by a share, and swells across it. */
function squash(n: T.Vector3, by: number, out: T.Matrix4) {
  const a = 1 + by * 0.5
  const d = -by * 1.5
  const { x, y, z } = n
  // prettier-ignore
  return out.set(
    a + d * x * x, d * x * y, d * x * z, 0,
    d * x * y, a + d * y * y, d * y * z, 0,
    d * x * z, d * y * z, a + d * z * z, 0,
    0, 0, 0, 1,
  )
}

export const BALL_COLOR = '#ff8a1c'

export function buildToys(
  track: GpTrack,
  shapes: ToyShapes | undefined,
  phone: boolean,
) {
  const root = new T.Group()
  root.matrixAutoUpdate = false
  const coat = coatMaterial(coatUniforms())
  const flocks: { f: Flock; clear: number; reach: number }[] = []
  const flock = (
    shape: Bag | T.BufferGeometry | Pair,
    n: number,
    radius: number,
    clear: number,
    reach: number,
    mat?: T.Material,
  ) => {
    const skin = mat ?? (Array.isArray(shape) ? coat : flockPaint())
    const f = new Flock(shape, n, radius, skin)
    if (!mat?.transparent) for (const m of f.meshes) m.layers.enable(CASTS)
    flocks.push({ f, clear, reach })
    root.add(...f.meshes)
    return f
  }

  /** One flock for each shape that things of a list have. */
  const kinds = <D extends { look?: string }>(
    list: readonly D[],
    key: (d: D) => string,
    make: (d: D) => Bag | T.BufferGeometry | T.Object3D | Pair,
    radius: (d: D) => number,
    clear: number,
    reach: number,
    skin?: (d: D) => T.MeshLambertMaterial | undefined,
  ) => {
    const found = new Map<string, Flock>()
    return list.map((d) => {
      const k = key(d)
      let f = found.get(k)
      if (!f) {
        const o = make(d)
        const clay = o instanceof T.Object3D
        const solid = (o: T.Object3D | Bag) =>
          o instanceof Bag ? geometryOf([o]) : solidOf(o)
        const whole = clay || o instanceof Bag
        // Farther off it needs fewer corners.
        const plain =
          whole && look.fine && withFine(pen.fine * AFAR, () => make(d))
        f = flock(
          plain
            ? [solid(o), solid(plain as T.Object3D | Bag)]
            : clay
              ? solidOf(o)
              : o,
          list.length,
          radius(d),
          clear,
          reach,
          clay
            ? coatMaterial(coatUniforms())
            : (skin?.(d) ?? (whole ? flockPaint() : undefined)),
        )
        if (plain) f.swap = 30
        found.set(k, f)
      }
      return f
    })
  }

  const crates = track.crates ?? []
  const spots = crates.length ? crateSpots(track) : null
  const pose = {} as GpAtPose
  const yaws = crates.map((c, i) => {
    const turn = Math.sin(i * 12.9898) * 0.16
    return at(track, c.s, c.lateral, pose).yaw + turn
  })
  const crateOf = kinds(
    crates,
    (c) => `${c.look}/${c.r}/${c.tall}`,
    (c) =>
      shapes?.crate?.(c) ??
      crateShape(look.fine, c.r ?? CRATE_R, c.tall ?? 1.7),
    (c) => (c.r ?? CRATE_R) * 2,
    1.6,
    phone ? 90 : 170,
  )

  const balls: readonly GpLoose[] = track.balls ?? []
  const rollers = balls.map(() => new Roller())
  const looseOf = kinds(
    balls,
    (d) => d.look ?? '',
    (d) => shapes?.ball?.(d) ?? new T.IcosahedronGeometry(1, phone ? 6 : 14),
    looseR,
    1.2,
    220,
    (d) => (shapes?.ball?.(d) ? undefined : footballSkin()),
  )

  const goals = track.goals ?? []
  const goalOf = kinds(
    goals,
    (g) => `${g.look}/${g.wide}/${g.tall}`,
    (g) => shapes?.goal?.(g) ?? plainGoal(g),
    (g) => g.wide,
    0,
    260,
  )
  const kept = goals.filter((g) => g.keeper)
  const keeperOf = kinds(
    kept,
    (g) => g.keeper!,
    (g) => shapes?.keeper?.(g) ?? plainKeeper(),
    () => 2.5,
    1.5,
    200,
  )
  const leans = goals.map(() => 0)

  const hoops = (track.rides ?? []).flatMap((r) =>
    r.kind === 'cannon'
      ? (r.rings ?? []).map(([u, lat, wide = 3.4, worth = 1]) => {
          const p = flightPlace(track, r, u, lat, {} as GpAtPose)
          return { x: p.x, y: p.y + 0.8, z: p.z, yaw: p.yaw, wide, worth }
        })
      : [],
  )
  const rings = hoops.length
    ? flock(hoopShape(look.fine), hoops.length, 4, 1, 400)
    : null
  // One that is worth more has all the colours, and turns fast.
  const treats = hoops.some((h) => h.worth > 1)
    ? flock(hoopShape(look.fine, true), hoops.length, 4, 1, 600)
    : null
  for (const f of [rings, treats])
    if (f) {
      f.swap = 40
      f.rim = [1, 4]
    }

  const drift = (track.rides ?? []).flatMap((ride) =>
    ride.kind === 'cannon'
      ? (ride.debris ?? []).map((d, i) => ({ ride, d, i }))
      : [],
  )
  const drifts = kinds(
    drift.map((o) => o.d),
    (d) => `${d.look}/${d.r}`,
    (d) => shapes?.debris?.(d) ?? plainRock(d.r),
    (d) => d.r * 1.8,
    1,
    500,
  )
  const hung = { on: false } as DebrisPose

  const rides = track.rides?.some((r) => r.kind === 'ball')
  const skins = rides
    ? [T.BackSide, T.FrontSide].map((side, i) => {
        const f = flock(
          new T.IcosahedronGeometry(1, phone ? 6 : 12),
          4,
          BALL_R * 1.2,
          0.6,
          320,
          peel(side, BALL_COLOR),
        )
        f.mesh.renderOrder = 20 + i
        return f
      })
    : null
  const own = [0, 1, 2, 3].map(() => new Roller())

  return {
    root,
    update(
      gp: GpState,
      t: number,
      dt: number,
      heart: (k: GpKart, out: T.Vector3) => T.Vector3,
      decals: Decals,
    ) {
      for (const { f } of flocks) f.begin()
      if (spots)
        crates.forEach((c, i) => {
          const cool = gp.crates?.[i]?.cool ?? 0
          if (cool > 12) return
          const u = 1 - cool / 12
          const size = cool > 0 ? u * (1.6 - 0.6 * u) : 1
          crateOf[i].add(
            spots[i * 3],
            spots[i * 3 + 1],
            spots[i * 3 + 2],
            yaws[i],
            0,
            0,
            size,
          )
        })
      balls.forEach((d, i) => {
        const b = gp.balls?.[i]
        const roller = rollers[i]
        if (!b?.live) return roller.lose()
        const r = looseR(d)
        roller.move(b.x, b.y, b.z, r, dt)
        m.compose(roller.at, roller.q, one).scale(one.clone().setScalar(r))
        looseOf[i].addAs(m)
        const p = track.samples[b.i] ?? track.samples[0]
        const lat = -((b.x - p.x) * p.nx + (b.z - p.z) * p.nz)
        const floor = p.y - lat * p.ny
        const high = Math.max(0, b.y - r - floor)
        decals.add(
          DECAL.shadow,
          b.x,
          floor + 0.06,
          b.z,
          p.yaw,
          r * (1 + high * 0.06),
          r * (1 + high * 0.06),
          p.pitch,
          0,
          Math.max(0.25, 0.75 - high * 0.04),
          Math.max(0, 1 - high),
        )
      })
      goals.forEach((g, i) => {
        const p = at(track, g.s, g.lateral, pose)
        // Shapes are open towards +z. Balls come from behind the line.
        const turn = (g.dir ?? 1) > 0 ? 0 : Math.PI
        goalOf[i].add(p.x, p.y, p.z, p.yaw + turn)
      })
      kept.forEach((g, n) => {
        const i = goals.indexOf(g)
        const state = gp.goals?.[i]
        const lat = state?.lat ?? g.lateral
        const dive = state?.dive ?? 0
        const p = at(track, keeperS(g), lat, pose)
        const turn = (g.dir ?? 1) > 0 ? 0 : Math.PI
        const lean = dive < 0 ? 1.35 : dive > 0 ? 0.5 : 0
        leans[i] += (lean - leans[i]) * Math.min(1, dt * 9)
        const hop = dive < 0 ? 0 : Math.abs(Math.sin(t * 5 + i)) * 0.12
        keeperOf[n].add(
          p.x,
          p.y + hop,
          p.z,
          p.yaw + turn,
          0,
          Math.sin(t * 5 + i) * 0.08 + leans[i] * (i % 2 ? -1 : 1),
          1.15,
        )
      })
      hoops.forEach((h, i) => {
        if (h.worth > 1) treats?.add(h.x, h.y, h.z, h.yaw, 0, t * 2.4, h.wide)
        else rings?.add(h.x, h.y, h.z, h.yaw, 0, t * 0.8 + i, h.wide)
      })
      if (gp.hazards !== false)
        drift.forEach(({ ride, i }, n) => {
          const p = debrisAt(track, ride, i, t * 60, gp.leaderLap || 1, hung)
          if (p.on)
            drifts[n].add(p.x, p.y, p.z, p.yaw + n, t * 0.7 + n, t * 0.5 + n)
        })
      if (!skins) return
      for (const k of gp.karts) {
        const roller = own[k.seat]
        if (!inBall(track, k)) {
          roller.lose()
          continue
        }
        heart(k, axis)
        roller.move(axis.x, axis.y, axis.z, BALL_R, dt)
        const left = (k.rideN ?? 0) / DENT
        const by = 0.24 * left * Math.cos((1 - left) * 7)
        m.compose(roller.at, roller.q, one)
        m.setPosition(0, 0, 0)
        m.premultiply(squash(roller.knock, by, press))
        m.scale(one.clone().setScalar(BALL_R)).setPosition(roller.at)
        for (const f of skins) f.addAs(m)
      }
    },
    view(cam: T.PerspectiveCamera, fogFar: number, small = false) {
      for (const { f, clear, reach } of flocks)
        f.view(cam, Math.min(fogFar, reach), clear, small)
    },
  }
}

const out = new T.Vector3()
/**
 * The middle of the ball round a kart: its foot is on the road, and the road
 * may be the side of a flume.
 */
export function ballHeart(track: GpTrack, k: GpKart, to = out) {
  const n = track.samples.length
  const i = Math.round((k.wrapS / track.lapLength) * n) % n
  const p = track.samples[i]
  const lat = -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
  const slope = slopeOf(p, lat) - p.ny / (Math.hypot(p.nx, p.nz) || 1)
  const climb = p.ty / (Math.hypot(p.tx, p.tz) || 1)
  // The way up out of the surface.
  to.set(
    p.nx * slope - p.tx * climb,
    1,
    p.nz * slope - p.tz * climb,
  ).normalize()
  if (k.mode !== 'ground') to.lerp(UP, 0.5).normalize()
  to.multiplyScalar(BALL_R)
  return to.set(to.x + k.x, to.y + k.y, to.z + k.z)
}
