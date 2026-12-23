import * as T from 'three'
import { LIP } from '../../../../gp/courses/longbeach'
import type { GpHazardPose } from '../../../../gp/types'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { hash } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { twin } from './coaster'
import {
  arm,
  crab,
  gull,
  jelly,
  octopus,
  pelican,
  ray,
  school,
  seal,
  sub,
  whale,
} from './creatures'
import { dressed } from './festive'
import { drowse, hat, jojo, shades } from './jojo'
import { surge } from './surge'
import { BOWL } from './ground'
import { off, spot } from './kit'
import {
  balloon,
  bigFan,
  bowling,
  bumper,
  CARS,
  CREST,
  disc,
  ferris,
  gulls,
  GULLS,
  lowrider,
  mattress,
  pinball,
  pins,
  PINS,
  rides,
  shows,
  TRAINS,
  trains,
  volleyball,
  wake,
} from './machines'
import { CAROUSEL, JOJO, SWING } from './park'
import { WHEEL } from './pike'
import { FITTING, front, THEATRE } from './row'
import { hullMid, STEM, STERN } from './ship'
import { fitting, floater, surfers } from './stars'
import { chase } from './structure'
import { watchOf } from './watch'
import { between, face, grown, lay, W0 } from './wave'
import { LIPS, yawner } from './yawn'

const TURN = Math.PI * 2
const sin = Math.sin

/** How hard a thing has just been hit, from its own clock. */
const pulse = (t: number, every: number, long: number) => {
  const u = (t % every) / long
  return u < 1 ? sin(u * Math.PI) : 0
}

// Everything has a `reach`, for each model on show is a draw of its own. What
// lies under water is hidden from afar anyway.
const roles: Record<string, Role> = {
  lowrider: {
    make: lowrider,
    radius: 4,
    reach: 140,
    always: true,
    play(o, p, f) {
      // It waits at the kerb and dances on its springs.
      const hop = p.active
        ? Math.abs(sin(f.t * 7)) * 0.16
        : p.cue
          ? Math.abs(sin(f.t * 9)) * 0.5
          : Math.max(0, sin(f.t * 3)) * 0.24
      part(o, 'tail').rotation.x = hop
      part(o, 'nose').position.y = p.cue ? Math.abs(sin(f.t * 4.5)) * 0.24 : 0
    },
  },
  hopper: {
    make: mattress,
    radius: 3,
    reach: 140,
    always: true,
    play(o, _p, f) {
      const bob = 0.72 + sin(f.t * 3.1) * 0.12
      part(o, 'top').position.y = bob
      part(o, 'coils').scale.y = bob
      part(o, 'top').rotation.z = sin(f.t * 2.2) * 0.05
    },
  },
  bowling: {
    make: bowling,
    radius: 2,
    reach: 130,
    play(o, p) {
      part(o, 'ball').rotation.x = -p.turn
    },
  },
  disc: {
    make: disc,
    radius: 1.4,
    reach: 110,
    always: true,
    play(o, p) {
      part(o, 'disc').rotation.y = p.lateral * 0.9
    },
  },
  seal: {
    make: seal,
    radius: 2.6,
    reach: 140,
    always: true,
    play(o, p, f) {
      o.scale.setScalar(1.25)
      const w = sin(f.t * 7)
      part(o, 'body').rotation.z = w * 0.09
      part(o, 'head').rotation.y = sin(f.t * 0.9) * 0.5
      part(o, 'head').rotation.z = -w * 0.07
      part(o, 'mop').rotation.z = w * 0.4
      part(o, 'mop').position.x = 0.5 * Math.sign(-p.vLat || 1)
      for (const s of [0, 1]) part(o, `fin${s}`).rotation.x = w * 0.3 - 0.3
    },
  },
  arm: {
    make: arm,
    radius: 16,
    reach: 90,
    play(o, p, f) {
      // He reaches over from the right, whichever way the hand moves.
      if (p.vLat > 0) o.rotation.y += Math.PI
      part(o, 'hand').rotation.z = sin(f.t * 6) * 0.16
      part(o, 'hand').scale.setScalar(1 + p.warn * 0.2)
    },
  },
  jelly: {
    make: jelly,
    radius: 3.4,
    reach: 80,
    always: true,
    play(o, p, f) {
      const t = f.t * 2.3 + p.id
      const k = sin(t)
      const bell = part(o, 'bell')
      bell.scale.set(1 + k * 0.1, 1 - k * 0.14, 1 + k * 0.1)
      for (let i = 0; i < 4; i++) {
        part(o, `hair${i}`).rotation.x = sin(t - 1 + i) * 0.22
        part(o, `hair${i}`).rotation.z = Math.cos(t - 1 + i) * 0.22
      }
      o.position.y += k * 0.2
    },
  },
  ray: {
    make: ray,
    radius: 5,
    reach: 100,
    play(o, _p, f) {
      const w = sin(f.t * 3.4)
      part(o, 'wing0').rotation.z = -w * 0.5
      part(o, 'wing1').rotation.z = w * 0.5
      part(o, 'tail').rotation.y = sin(f.t * 2) * 0.3
      o.position.y += w * 0.2 + 0.8
      o.rotation.z = sin(f.t * 1.1) * 0.12
    },
  },
  pelican: {
    make: pelican,
    radius: 3,
    reach: 140,
    play(o, _p, f) {
      o.scale.setScalar(1.35)
      const w = sin(f.t * 2.7)
      o.rotation.z = w * 0.16
      o.rotation.x = 0.1
      part(o, 'bird').rotation.z = -w * 0.3
      part(o, 'bird').rotation.y = 0.7 + w * 0.2
      part(o, 'wing0').rotation.z = -0.5 - w * 0.45
      part(o, 'wing1').rotation.z = 0.5 - w * 0.45
    },
  },
  volleyball: {
    make: volleyball,
    radius: 2.6,
    reach: 130,
    play(o, p) {
      part(o, 'ball').rotation.x = -p.turn
    },
  },
  gull: {
    make: (far) => gull(far, 1.7),
    radius: 4,
    reach: 140,
    play(o, p, f) {
      const w = sin(f.t * (p.u < 0.5 ? 5 : 15))
      part(o, 'wing0').rotation.z = -w * 0.5
      part(o, 'wing1').rotation.z = w * 0.5
      part(o, 'loot').visible = p.u > 0.5
      o.rotation.x = p.u < 0.5 ? -0.3 : 0.4
    },
  },
  bumper: {
    make: bumper,
    radius: 2.4,
    reach: 130,
    always: true,
    play(o, p, f) {
      // They bump by themselves now and then, to stay in practice.
      const k = pulse(f.t + p.id * 1.7, 2.6, 0.34)
      part(o, 'cap').position.y = 1.4 + k * 0.42
      part(o, 'ring').scale.setScalar(1 + k * 0.16)
      part(o, 'ring').visible = k > 0.2 || (f.t * 2 + p.id) % 2 > 0.7
      o.rotation.y += Math.PI + Math.PI
    },
  },
  pinball: {
    make: pinball,
    radius: 2,
    reach: 120,
    play(o, p) {
      part(o, 'ball').rotation.x = -p.turn
    },
  },
}

/** Where a train is after `t` seconds: slow up the hill, fast down it. */
const RUN = (() => {
  const n = 240
  const len = twin.getLength()
  const top = 36
  const times = [0]
  for (let i = 0; i < n; i++) {
    const p = twin.getPointAt((i + 0.5) / n)
    const up = twin.getTangentAt((i + 0.5) / n).y
    const v =
      i / n < 0.3 && up > 0.2
        ? 6.4
        : Math.sqrt(256 + 14 * Math.max(0, top - p.y))
    times.push(times[i] + len / n / v)
  }
  const all = times[n]
  // When a train comes to the top of its drop.
  let top0 = 0
  let best = 1e9
  for (let i = 0; i < n; i++) {
    const p = twin.getPointAt((i + 0.5) / n)
    const d = Math.hypot(p.x + 64, p.z + 165) + Math.abs(p.y - 35.6)
    if (d < best) [best, top0] = [d, times[i]]
  }
  return {
    all,
    crest: top0,
    at(t: number) {
      const u = ((t % all) + all) % all
      let i = 0
      while (i < n - 1 && times[i + 1] < u) i++
      return (i + (u - times[i]) / (times[i + 1] - times[i])) / n
    },
    len,
  }
})()

export function* cast(stage: Stage, phone: boolean): Generator<string, Cast> {
  const { track } = stage
  const all: Actor[] = []
  const add = (
    make: (far: boolean) => T.Group,
    radius: number,
    at: T.Vector3,
    shine?: number,
  ) => {
    const a = actor(make, phone, radius)
    a.at.copy(at)
    a.rig.root.position.copy(at)
    if (shine !== undefined) a.rig.shine.value = shine
    all.push(a)
    return a
  }
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  const plays: ((f: Frame) => void)[] = []
  const live = (a: Actor, play: (o: T.Object3D, f: Frame) => void) => {
    plays.push((f) => {
      a.live = true
      play(a.rig.root, f)
    })
    return a
  }

  // Jojo in person. He is asked to look after the fairground, and he is there.
  const seat = spot(stage, JOJO.x, JOJO.n, { face: JOJO.face })
  const him = add(
    (far) => {
      const root = joint(null, 0, 0, 0)
      jojo(root, far, dressed.has(track) ? hat : undefined).scale.setScalar(
        JOJO.size,
      )
      return root
    },
    13,
    V(seat.x, seat.y - 0.3, seat.z),
  )
  live(him, (o, f) => {
    o.rotation.y = -seat.yaw
    drowse(o, f.t)
  }).at.y += 7

  yield 'cast'
  // The wheel over the Pike.
  const hub = stage.sample(WHEEL.s)
  const wheel = add(ferris, WHEEL.r + 4, V(hub.x, hub.y + WHEEL.up, hub.z), 0.5)
  live(wheel, (o, f) => {
    o.rotation.y = -hub.yaw
    const a = f.t * 0.16
    part(o, 'rim').rotation.x = -a
    const flash = Math.floor(f.t * 2.5) % 2 === 0
    part(o, 'lampsA').visible = flash
    part(o, 'lampsB').visible = !flash
    for (let i = 0; i < 16; i++) {
      const c = part(o, `c${i}`)
      const k = a + (i / 16) * TURN
      c.position.set(0, sin(k) * WHEEL.r, Math.cos(k) * WHEEL.r)
      c.rotation.x = sin(f.t * 1.3 + i) * 0.07
    }
  })

  yield 'cast'
  // What can be seen from everywhere shares one model: two trains that race for
  // ever on the inner track, bulbs that run along the coaster, and the gulls.
  const everywhere = add(
    (far) => {
      const root = joint(null, 0, 0, 0)
      root.add(trains(far), chase(far), gulls(far))
      return root
    },
    190,
    V(0, 0, 0),
    0.4,
  )
  everywhere.at.set(40, 30, -40)
  const m = new T.Matrix4()
  const [p0, p1] = [V(0, 0, 0), V(0, 0, 0)]
  const up = V(0, 1, 0)
  const watch = watchOf(track)
  let clock = 0
  live(everywhere, (o, f) => {
    // The next train hurries or waits, so as to race whoever comes to the drop.
    let rate = 1
    if (watch.climb) {
      const goal = RUN.crest - (238 - watch.climb) / 25
      let off = 1e9
      for (let t = 0; t < TRAINS; t++) {
        let d = goal - clock - (t * RUN.all) / TRAINS
        d -= Math.round(d / RUN.all) * RUN.all
        if (Math.abs(d) < Math.abs(off)) off = d
      }
      rate = Math.max(0.2, Math.min(3, 1 + off * 1.4))
    }
    clock += Math.min(4, f.dt) * rate
    for (let t = 0; t < TRAINS; t++) {
      const lead = RUN.at(clock + (t * RUN.all) / TRAINS) * RUN.len
      for (let c = 0; c < CARS; c++) {
        const d = (lead - c * 3.5 + RUN.len) % RUN.len
        twin.getPointAt(d / RUN.len, p0)
        twin.getPointAt(((d + 1.2) % RUN.len) / RUN.len, p1)
        const car = part(o, `t${t}c${c}`)
        car.position.copy(p0)
        car.quaternion.setFromRotationMatrix(m.lookAt(p0, p1, up))
      }
    }
    // Two bulbs of three are alight.
    for (let i = 0; i < 3; i++)
      part(o, `run${i}`).visible = Math.floor(f.t * 5) % 3 !== i
  })

  yield 'cast'
  // Jojo yawns at the foot of the drop.
  const sleepy = add(
    (far) => yawner(far, dressed.has(track)),
    20,
    V(LIPS.x, 0, -LIPS.n),
  )
  sleepy.at.y = 18
  sleepy.rig.root.rotation.y = Math.PI
  live(sleepy, (o, f) => {
    const t = f.t
    // At the height of the yawn his glasses ride up.
    const gape = Math.max(0, sin(t * 0.8)) ** 2
    part(o, 'shades').position.y = 19.2 + gape * 0.9
    part(o, 'shades').rotation.x = -0.1 - gape * 0.16
    part(o, 'nose').scale.set(1 + sin(t * 9) * 0.05, 1 - sin(t * 9) * 0.07, 1)
    const flick = t % 4.3 < 0.6 ? sin((t % 4.3) * 21) * 0.12 : 0
    part(o, 'ear0').rotation.set(-0.12 + sin(t * 1.1) * 0.06, 0, 0.04 + flick)
    part(o, 'ear1').rotation.set(-0.3, 0, -0.5 - sin(t * 1.3) * 0.1)
  })

  yield 'cast'
  // In Julia's shop he tried on the shop.
  const room = stage.sample(FITTING.s)
  const [jx, jy, jz] = off(room, FITTING.lat, FITTING.up)
  const fit = add(fitting, 14, V(jx, jy, jz))
  fit.at.y += 6
  live(fit, (o, f) => {
    // He wriggles now and then. Nothing comes of it.
    const w = Math.max(0, sin(f.t * 0.9)) ** 2 * sin(f.t * 11) * 0.03
    o.rotation.set(0, Math.PI - room.yaw + Math.PI + w * 2, w)
    const him = part(o, 'jojo')
    drowse(him, f.t + 3)
    const wave = sin(f.t * 5)
    part(him, 'paw0').rotation.z = -1.9 + wave * 0.35
    part(him, 'paw0').position.y = 2
    part(him, 'paw1').position.y = 2.02
  })

  yield 'cast'
  // In the wave he surfs just ahead of whoever comes, with two sea lions.
  const gang = add(
    (far) =>
      surfers(
        far,
        dressed.has(track)
          ? (b, f) => {
              shades(b, f)
              hat(b, f)
            }
          : shades,
      ),
    11,
    V(0, 0, 0),
    0.3,
  )
  let at0 = 936
  const [ex, ey, ez] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]
  live(gang, (o, f) => {
    const busy = f.t - watch.seen < 0.6
    const goal = busy ? watch.surf + 12 : 940 + sin(f.t * 0.4) * 24
    const most = Math.min(LIP - 5, Math.max(W0 + 24, goal))
    at0 += (most - at0) * (1 - Math.exp(-f.dt * 3.4))
    const ride = (s: number, k: number, inset: number, lean: number) => {
      const p = between(stage, s)
      const [x, y, z] = lay(p, face(s, k, inset))
      const h = Math.hypot(p.nx, p.nz) || 1
      // Up leans out of the wall; back is against the way.
      ey.set((-p.nx / h) * lean, 1, (-p.nz / h) * lean).normalize()
      ez.set(-sin(p.yaw), -sin(p.pitch), Math.cos(p.yaw))
      ex.crossVectors(ey, ez).normalize()
      ez.crossVectors(ex, ey)
      m.makeBasis(ex, ey, ez)
      return [x, y, z] as const
    }
    const g = grown(at0)
    const sway = sin(f.t * 1.7)
    const [x, y, z] = ride(at0, 2.1 + sway * 0.5, 1.5, 0.42 + sway * 0.12)
    o.position.set(x, y, z)
    gang.at.copy(o.position)
    o.quaternion.setFromRotationMatrix(m)
    const b = part(o, 'board')
    b.rotation.set(sin(f.t * 2.3) * 0.05, 0.12 + sway * 0.16, 0)
    const him = part(o, 'jojo')
    // He looks back at the driver, and waves a paw.
    him.rotation.y = 0.5 + sin(f.t * 0.8) * 0.2
    drowse(him, f.t)
    part(him, 'paw1').rotation.z = 1.5 + sin(f.t * 6) * 0.4
    for (const i of [0, 1]) {
      const l = part(o, `lion${i}`)
      // They leap from the wall in turns.
      const u = (f.t * 0.55 + i * 0.5) % 1
      // They dive before the lip, where the kart takes off.
      const up = Math.sin(u * Math.PI) * g * Math.min(1, (LIP - 13 - at0) / 9)
      l.position.set(4 + i * 1.6, up * 3.2 - 1.9, -2 - i * 5 - u * 7)
      l.rotation.set(-1 + u * 2, 0, 0.3)
      l.visible = up > 0.1
    }
  })

  yield 'cast'
  // And beside the wreck of the bow he floats, asleep, on a rubber ring.
  const buoy = stage.sample(756)
  const [bx, , bz] = off(buoy, 11.5)
  const nap = add(floater, 7, V(bx, 0, bz), 0.4)
  live(nap, (o, f) => {
    o.position.y = 0.1 + sin(f.t * 1.1) * 0.2
    o.rotation.set(
      sin(f.t * 0.9) * 0.07,
      0.4 - buoy.yaw + sin(f.t * 0.2) * 0.4,
      sin(f.t * 1.2) * 0.07,
    )
    drowse(part(o, 'jojo'), f.t * 0.7)
  })

  yield 'cast'
  // Carousel and swings share one model.
  const c0 = spot(stage, CAROUSEL.x, CAROUSEL.n)
  const w0 = spot(stage, SWING.x, SWING.n)
  const fair = add(rides, 26, V(c0.x, c0.y, c0.z), 0.4)
  fair.at.set((c0.x + w0.x) / 2, c0.y + 5, (c0.z + w0.z) / 2)
  live(fair, (o, f) => {
    part(o, 'round').rotation.y = -f.t * 0.5
    for (let i = 0; i < 6; i++)
      part(o, `mount${i}`).position.y = 1.5 + sin(f.t * 2 + i * 2.1) * 0.5
    const top = part(o, 'top')
    top.position.set(
      w0.x - c0.x,
      10.2 + sin(f.t * 0.6) * 0.5 + w0.y - c0.y,
      w0.z - c0.z,
    )
    top.rotation.y = f.t * 0.9
    for (let i = 0; i < 10; i++) part(o, `seat${i}`).rotation.z = 0.5
  })

  yield 'cast'
  // Ten pins in the middle of the bowl. They fall when the ball comes by, and
  // the machine sets them up again.
  const lane0 = spot(stage, BOWL.x, BOWL.n, { s: 450 })
  const rack = add(pins, 17, V(lane0.x, lane0.y + 0.34, lane0.z), 0.6)
  let struck = -99
  live(rack, (o, f) => {
    o.rotation.y = 0.9
    const t = f.t - struck
    for (let i = 0; i < PINS; i++) {
      const p = part(o, `p${i}`)
      const d = t - 0.1 - hash(i) * 0.5
      const fall = d > 0 && d < 5 ? Math.min(1, d * 1.5) : 0
      const down =
        fall *
        fall *
        (1 + (d > 0.66 && d < 1.6 ? sin((d - 0.66) * 9) * 0.05 : 0))
      const back = d >= 5 && d < 6.4 ? 1 - (d - 5) / 1.4 : 0
      p.rotation.set(
        -down * 1.45,
        hash(i * 7) * 1.8 - 0.9,
        sin(f.t * 1.4 + i) * 0.02,
        'YXZ',
      )
      p.position.y = down * 0.9 + back * 9
      p.visible = !(d >= 4.4 && d < 5)
    }
  })

  yield 'cast'
  // The marquee, and the record that turns next door.
  const art = front(stage, THEATRE.s, THEATRE.side)
  const disk = front(stage, 53, 1)
  const film = add(shows, 14, V(art.x, art.y, art.z), 0.5)
  film.at.set((art.x + disk.x) / 2, art.y + 7, (art.z + disk.z) / 2)
  live(film, (o, f) => {
    o.rotation.y = -art.yaw
    const face = part(o, 'board')
    face.position.set(3.72, 4.94, 2.6)
    face.rotation.y = 0.72
    for (let i = 0; i < 3; i++)
      part(o, `show${i}`).visible = i === Math.min(3, Math.max(1, f.lap)) - 1
    const r = part(o, 'record')
    // From one front to the next, along the street.
    const along =
      (disk.x - art.x) * Math.cos(art.yaw) + (disk.z - art.z) * sin(art.yaw)
    const out =
      -(disk.x - art.x) * sin(art.yaw) + (disk.z - art.z) * Math.cos(art.yaw)
    r.position.set(along, 10.7, out + 0.2)
    r.rotation.set(0, 0.8, f.t * 1.4, 'YXZ')
  })

  yield 'cast'
  // The harbor.
  const cop = stage.site(812, 18.8, -4.4)
  const octo = add(octopus, 12, V(cop.x, cop.y, cop.z), 0.3)
  octo.at.y = 0
  live(octo, (o, f) => {
    o.rotation.y = -cop.yaw + 0.5
    const go = f.t % 6 > 3
    part(o, 'head').rotation.z = sin(f.t * 1.2) * 0.06
    part(o, 'head').position.y = sin(f.t * 1.5) * 0.18
    part(o, 'look').position.x = go ? 0.24 : -0.24
    part(o, 'lamp').visible = f.t % 0.6 > 0.3
    part(o, 'stop').rotation.x = go ? 0.9 : sin(f.t * 5) * 0.1
    part(o, 'go').rotation.x = go ? sin(f.t * 5) * 0.1 : 0.9
    for (let i = 0; i < 6; i++)
      part(o, `leg${i}`).rotation.z = sin(f.t * 1.4 + i * 1.3) * 0.16
  })
  const lane = [820, 868]
  const boat = add(sub, 6, V(0, 0, 0), 0.6)
  live(boat, (o, f) => {
    const w = sin(f.t * 0.19)
    const at = stage.site(
      (lane[0] + lane[1]) / 2 + ((lane[1] - lane[0]) / 2) * w,
      -20.5,
      -2.7,
    )
    o.position.set(at.x, at.y + sin(f.t * 0.9) * 0.3, at.z)
    // It turns round at both ends without hurry.
    const speed = Math.cos(f.t * 0.19)
    o.rotation.set(
      0,
      -at.p.yaw + Math.PI * (0.5 - 0.5 * Math.max(-1, Math.min(1, speed * 3))),
      0,
    )
    part(o, 'screw').rotation.z = f.t * 7
    part(o, 'eye').rotation.y = sin(f.t * 0.7) * 1.4
    boat.at.copy(o.position)
  })
  const pupils = stage.site(852, 8, -3.4)
  const fish = add(school, 6, V(pupils.x, pupils.y, pupils.z), 0.4)
  live(fish, (o, f) => {
    o.position.y = pupils.y + sin(f.t * 0.5) * 0.7
    for (let k = 0; k < 3; k++)
      part(o, `ring${k}`).rotation.y = f.t * (k % 2 ? 0.7 : -0.9)
  })

  yield 'cast'
  // A paddling pool below the flight.
  const under = stage.onRoad(1012, -6)
  const tub = stage.land.height(under.x, under.z) + 1.7
  const big = add(whale, 10, V(under.x, tub, under.z), 0.5)
  live(big, (o, f) => {
    o.rotation.y = -under.yaw + 0.5
    o.position.y = tub + sin(f.t * 0.8) * 0.3
    part(o, 'body').rotation.x = sin(f.t * 0.8 + 1) * 0.05
    part(o, 'tail').rotation.x = sin(f.t * 1.6) * 0.3
  })
  const vent = stage.onRoad(1052, 7)
  const blower = add(bigFan, 5, V(vent.x, vent.y + 0.03, vent.z))
  live(blower, (o, f) => {
    o.rotation.y = -vent.yaw
    part(o, 'blades').rotation.y = f.t * 9
  })

  yield 'cast'
  // Two crabs with a net between them.
  const sides = [1062, 1087].map((s) => stage.site(s, -18.4))
  const team = add(
    (far) => {
      const root = joint(null, 0, 0, 0)
      crab(root, far, '#ff5a45', '#fff4dc').name = 'red'
      crab(root, far, '#ff9a2e', '#2fc4bd').name = 'gold'
      return root
    },
    22,
    V(sides[0].x, 0, sides[0].z),
    0.5,
  )
  team.at.set((sides[0].x + sides[1].x) / 2, 3, (sides[0].z + sides[1].z) / 2)
  const ball = V(0, 0, 0)
  let served = -9
  live(team, (o, f) => {
    o.position.set(0, 0, 0)
    for (const [i, name] of ['red', 'gold'].entries()) {
      const c = part(o, name)
      const at = sides[i]
      c.scale.setScalar(1.7)
      c.position.set(at.x, at.y, at.z)
      // Eyes on the ball while there is one, on the road when there is not.
      const near = f.t - served < 0.3
      const aim = near ? Math.atan2(ball.x - at.x, ball.z - at.z) : -at.yaw
      c.rotation.y = aim
      const d = near ? Math.hypot(ball.x - at.x, ball.z - at.z) : 99
      const reach = Math.max(0, 1 - d / 22)
      c.position.y +=
        Math.abs(sin(f.t * (4 + reach * 6) + i)) * (0.12 + reach * 0.9)
      part(c, 'claw0').rotation.z = 0.2 + sin(f.t * 5 + i) * 0.2 + reach * 0.5
      part(c, 'claw1').rotation.z = -0.2 - sin(f.t * 5 + i) * 0.2 - reach * 0.5
      part(c, 'look').rotation.x = near ? -Math.min(0.5, ball.y * 0.05) : 0
    }
  })

  yield 'cast'
  // Gulls wheel over the ship, the beach and the coaster.
  const homes = [V(84, 34, -88), V(90, 26, 92), V(-24, 44, -140)]
  live(everywhere, (o, f) => {
    for (let i = 0; i < GULLS; i++) {
      const g = part(o, `g${i}`)
      const h = homes[i % 3]
      const r = 14 + hash(i) * 22
      const a = f.t * (0.16 + hash(i * 3) * 0.12) * (i % 2 ? 1 : -1) + i
      g.position.set(
        h.x + Math.cos(a) * r,
        h.y + sin(f.t * 0.5 + i) * 3,
        h.z + sin(a) * r,
      )
      const way = i % 2 ? 1 : -1
      g.rotation.set(0, -a + (way > 0 ? Math.PI : 0), way * -0.3)
      // They glide, then row a little.
      const w = sin(f.t * 8 + i) * Math.max(0.12, sin(f.t * 0.7 + i * 2)) * 0.6
      part(g, 'wing0').rotation.z = -w
      part(g, 'wing1').rotation.z = w
    }
  })

  yield 'cast'
  // The last lap: the old ship has got under way.
  const foam = add(wake, 84, V(0, 0, 0), 0)
  foam.at.set((STERN + STEM) / 2, 0, -94 + hullMid)
  plays.push((f) => {
    foam.live = f.lap >= 3
    if (!foam.live) return
    const o = foam.rig.root
    part(o, 'run').position.x = -((f.t * 7) % CREST)
    part(o, 'run').position.y = sin(f.t * 3) * 0.1
    part(o, 'bow').scale.y = 1 + sin(f.t * 5) * 0.2
  })

  yield 'cast'
  // And the wave has grown.
  const tube = stage.sample(944)
  const high = add((far) => surge(stage, far), 62, V(0, 0, 0), 0.6)
  high.at.set(tube.x, 12, tube.z)
  plays.push((f) => {
    high.live = f.lap >= 3
  })

  yield 'cast'
  // The balloon hangs over the street until it is his turn to come down.
  const hang = stage.sample(84)
  const float = add(balloon, 12, V(0, 0, 0), 0.7)
  const seen = { id: -1, t: -9, x: 0, y: 0, z: 0, yaw: 0 }
  live(float, (o, f) => {
    const sway = sin(f.t * 0.5)
    const home = V(hang.x + sway * 2 + 15, 26 + sin(f.t * 0.7) * 0.8, hang.z)
    const down = f.t - seen.t < 0.2 && f.lap >= 2
    const goal = down ? p0.set(seen.x, seen.y, seen.z) : home
    if (o.position.lengthSq() < 1) o.position.copy(goal)
    // Never a jump: he takes his time.
    o.position.lerp(goal, 1 - Math.exp(-f.dt * 2.6))
    // He always looks at whoever comes.
    o.rotation.set(
      sin(f.t * 0.8) * 0.05,
      Math.PI + sway * 0.12,
      sin(f.t * 0.6) * 0.06,
    )
    part(o, 'air').scale.setScalar(1 + sin(f.t * 1.1) * 0.012)
    float.at.copy(o.position)
  })

  yield 'cast'
  // Seen from the road these are small, or hidden, from farther away than this.
  const shown: [Actor, number][] = [
    [sleepy, 230],
    [fit, 100],
    [gang, 170],
    [nap, 110],
    [fair, 150],
    [rack, 130],
    [film, 110],
    [octo, 80],
    [boat, 80],
    [fish, 70],
    [big, 120],
    [blower, 60],
    [team, 110],
    [float, 190],
    [foam, 190],
    [high, 210],
  ]
  for (const [a, reach] of shown) a.reach = reach

  const base = castRoles(track, phone, roles, {
    actors: all,
    play(f) {
      now = f.t
      for (const play of plays) play(f)
    },
  })
  let now = 0
  return {
    ...base,
    pose(p: GpHazardPose, nth: number, f: Frame) {
      if (p.look === 'jojo' && (p.active || p.cue))
        Object.assign(seen, { t: now, x: p.x, y: p.y, z: p.z })
      if (p.look === 'bowling' && p.active && p.u > 0.52 && now - struck > 9)
        struck = now
      if (p.look === 'volleyball' && p.active) {
        ball.set(p.x, p.y, p.z)
        served = now
      }
      base.pose(p, nth, f)
    },
  }
}
