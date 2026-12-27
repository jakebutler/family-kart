import * as T from 'three'
import { BOX_HOVER, boxHeight, coinHeight } from '../../gp/items'
import { locate, place } from '../../gp/rides/mag'
import { cableAt } from '../../gp/rides/rail'
import {
  at,
  blankFrame,
  deckRise,
  eulerOf,
  type GpFrame,
  onLap,
} from '../../gp/track'
import {
  GP_ITEMS,
  type GpItemId,
  type GpKart,
  type GpProjectile,
  type GpTrack,
} from '../../gp/types'
import { coatMaterial, coatUniforms } from './coat'
import { type Decals, DECAL } from './decals'
import { Flock } from './flock'
import { lean, type Leaning } from './lean'
import { magAt } from './mag'
import {
  baubleShape,
  boxShape,
  coinShape,
  hoopShape,
  itemShape,
  parcelShapes,
  scrapShapes,
  shardShape,
} from './items'
import { look } from './light'
import { Scraps } from './scraps'
import { CASTS } from './shadow'
import { nearestSample } from './sight'

/** Metres from the road to the back of a salmon that carries a kart. */
export const PERCH = 1.2
/** How much larger an item box is than its model. */
const BOX_SIZE = 1.4
/** Metres from the middle of the ring under a box to its rim. */
const BOX_RING = 1.75
/** Seconds in which a box pops up when it is back. */
const BOX_POP = 0.2

/** Where something hangs over a mag road, or undefined on any other. */
function leanAt(track: GpTrack, s: number, lat: number, up: number) {
  return magAt(track, s) && poseOf(place(track, s, lat, up, blankFrame()))
}
const poseOf = (f: GpFrame): Leaning => ({
  x: f.x,
  y: f.y,
  z: f.z,
  ...eulerOf(f, { yaw: 0, pitch: 0, roll: 0 }),
})

/** How the road lies under something that was thrown. */
function leanOf(track: GpTrack, p: GpProjectile): Leaning | null {
  if (!track.rides) return null
  const { s } = track.samples[nearestSample(track, p.x, p.y, p.z)]
  if (!magAt(track, s)) return null
  const { lat, s: at } = locate(track, p, s)
  const { x, y, z } = p
  return { ...poseOf(place(track, at, lat, 0, blankFrame())), x, y, z }
}

export function buildPickups(
  track: GpTrack,
  phone: boolean,
  holiday = false,
  /** Where item boxes float, if not in rows across the road. */
  places?: { x: number; y: number; z: number }[],
) {
  // All of it is made of what karts are made of.
  const fine = look.fine
  const coat = coatMaterial(coatUniforms())
  const soap = coatMaterial(coatUniforms(), { soap: true })
  // Every box of the course has to fit: one too many would be there unseen.
  const count = Math.max(
    1,
    places?.length ?? track.boxes.reduce((n, row) => n + row.lanes.length, 0),
  )
  const boxes = holiday
    ? parcelShapes(fine).map(
        (p, _, all) =>
          new Flock(p, Math.ceil(count / all.length), 1.3 * BOX_SIZE, coat),
      )
    : [
        new Flock(
          boxShape(fine),
          count,
          1.2 * BOX_SIZE,
          coatMaterial(coatUniforms(), { crystal: true }),
        ),
      ]
  // A present leaves paper and ribbon behind, and a box its splinters.
  const many = phone ? 4 : 9
  const scraps = new Scraps(
    holiday
      ? scrapShapes(fine).map(([paper, curl]) => [
          { pair: paper, mat: coat, many, drag: 1.5 },
          { pair: curl, mat: coat, many: many - 3, drag: 0.9 },
        ])
      : [[{ pair: shardShape(fine), mat: soap, many: many * 2, drag: 0.4 }]],
  )
  // Presents stay the right way up, so that their bows show.
  const tip = holiday ? 0.14 : 0.42
  const coins = new Flock(
    holiday ? baubleShape(fine) : coinShape(fine),
    track.coins.length,
    0.6,
    coat,
  )
  const rings = new Flock(hoopShape(fine), track.rings.length, 4, coat)
  rings.swap = 34
  const loose = Object.fromEntries(
    GP_ITEMS.map((id) => [
      id,
      new Flock(itemShape(id, fine), 24, 1.2, id === 'bubble' ? soap : coat),
    ]),
  ) as Record<GpItemId, Flock>
  const flocks = [...boxes, coins, rings, ...Object.values(loose)]
  const root = new T.Group()
  root.matrixAutoUpdate = false
  for (const f of [...flocks, ...scraps.flocks]) root.add(...f.meshes)
  if (fine)
    for (const f of [...boxes, coins, ...Object.values(loose)])
      for (const m of f.meshes) m.layers.enable(CASTS)

  const spots: ({ x: number; y: number; z: number } | Leaning)[] =
    places ??
    track.boxes.flatMap((row) =>
      row.lanes.map((lane) => {
        const tilt = leanAt(track, row.s, lane, row.y ?? BOX_HOVER)
        if (tilt) return tilt
        const p = at(track, row.s, lane)
        return { x: p.x, y: boxHeight(track, row, lane, p.y), z: p.z }
      }),
    )
  const money = track.coins.map((c) => {
    const tilt = leanAt(track, c.s, c.lateral, c.y ?? 0.85)
    if (tilt) return tilt
    const p = at(track, c.s, c.lateral)
    return { x: p.x, y: coinHeight(track, c, p.y), z: p.z, yaw: p.yaw }
  })
  const hoops = track.rings.map((r) => {
    const tilt = leanAt(track, r.s, r.lateral, r.y)
    if (tilt) return { ...r, ...tilt }
    const p = at(track, r.s, r.lateral)
    return { ...r, x: p.x, z: p.z, yaw: p.yaw }
  })
  type Arrows = {
    x: number
    y: number
    z: number
    yaw: number
    halfW: number
    halfL: number
    pitch: number
    bank: number
    /** How the road lies there, on a mag road. */
    lies?: Leaning
    /** First and last lap that has it, counted by the race leader. */
    lap0?: number
    lap1?: number
  }
  const pads: Arrows[] = track.pads.map((d) => {
    const p = at(track, d.s, d.lateral)
    const q = track.samples[Math.round(d.s / 2) % track.samples.length]
    const tilt = leanAt(track, d.s, d.lateral, 0.07)
    if (tilt) return { ...d, ...tilt, pitch: 0, bank: 0, lies: tilt }
    // On a raised lane it climbs with the boards.
    const [low, high] = [-1, 1].map((o) => deckRise(track, d.s + o, d.lateral))
    return {
      ...d,
      x: p.x,
      y: p.y + 0.07,
      z: p.z,
      yaw: p.yaw,
      pitch: p.pitch + Math.atan((high - low) / 2),
      bank: Math.atan(-q.ny / Math.hypot(q.nx, q.nz)),
    }
  })

  /** Where a ring lies on the road below a box. High ones have none. */
  const marks = places
    ? places.map((p) => ({ ...p, y: p.y - BOX_HOVER + 0.05 }))
    : track.boxes.flatMap((row) =>
        row.lanes.map((lane) => {
          if (row.y !== undefined || cableAt(track, row.s, lane) !== null)
            return null
          const tilt = leanAt(track, row.s, lane, 0.05)
          if (tilt) return tilt
          const p = at(track, row.s, lane)
          const q = track.samples[Math.round(row.s / 2) % track.samples.length]
          return {
            x: p.x,
            y: p.y + 0.05,
            z: p.z,
            yaw: p.yaw,
            pitch: p.pitch,
            bank: Math.atan(-q.ny / Math.hypot(q.nx, q.nz)),
          }
        }),
      )

  /** Which boxes were there a moment ago, and since when. */
  const there = spots.map(() => false)
  const since = spots.map(() => -Infinity)
  let begun = false

  return {
    root,
    /** More boost pads, where there is no road to count along. */
    lay: (more: readonly Arrows[]) => void pads.push(...more),
    update(
      t: number,
      state: { cool: number }[],
      purse: { cool: number }[],
      karts: GpKart[],
      projectiles: GpProjectile[],
      decals: Decals,
      /** The leader's lap: some pads and rings are there for one lap only. */
      lap = 1,
    ) {
      for (const f of flocks) f.begin()
      const lanes = state.length >= spots.length ? 1 : 4
      spots.forEach((b, i) => {
        const cool = state[Math.floor(i / lanes)]?.cool ?? 0
        // Seen is there to be taken: a phone knows no more than that, and
        // nobody may drive through a box that is not back yet.
        const taken = cool > 0
        if (taken && there[i]) {
          const near = (k: GpKart) => Math.hypot(k.x - b.x, k.z - b.z)
          const by = karts.reduce((a, k) => (near(k) < near(a) ? k : a))
          if (near(by) < 9) scraps.burst(i, b.x, b.y, b.z, by.vx, by.vz)
        }
        if (!taken && !there[i] && begun) since[i] = t
        there[i] = !taken
        if (taken) return
        // Pops back with a small overshoot, never too small to be seen.
        const age = t - since[i]
        const u = age >= 0 && age < BOX_POP ? 0.4 + (0.6 * age) / BOX_POP : 1
        const size = u * (1.6 - 0.6 * u)
        const mark = marks[i]
        if (mark) {
          lean('roll' in mark ? mark : null)
          decals.add(
            DECAL.box,
            mark.x,
            mark.y,
            mark.z,
            'yaw' in mark ? mark.yaw : 0,
            BOX_RING * size,
            BOX_RING * size,
            'bank' in mark ? mark.pitch : 0,
            'bank' in mark ? mark.bank : 0,
          )
        }
        lean('roll' in b ? b : null)
        boxes[i % boxes.length].add(
          b.x,
          b.y + Math.sin(t * 2.1 + i) * 0.09,
          b.z,
          t * 1.3 + i * 0.7,
          tip,
          tip,
          size * BOX_SIZE,
        )
      })
      begun = true
      scraps.update(t)
      money.forEach((c, i) => {
        if ((purse[i]?.cool ?? 0) > 0) return
        lean('roll' in c ? c : null)
        coins.add(
          c.x,
          c.y + Math.sin(t * 3 + i * 0.6) * 0.05,
          c.z,
          c.yaw + t * 2.6 + i * 0.35,
        )
      })
      // The next ring for anyone in the air or the river swells and beats.
      hoops.forEach((h, i) => {
        if (!onLap(h, lap)) return
        let near = 0
        for (const k of karts) {
          if (k.mode !== 'glide' && k.mode !== 'swim') continue
          const ds = h.s - k.wrapS
          if (ds > -2 && ds < 60) near = Math.max(near, 1 - Math.abs(ds) / 60)
        }
        lean('roll' in h ? h : null)
        const beat = 1 + near * (0.1 + 0.07 * Math.sin(t * 9))
        rings.add(
          h.x,
          h.y,
          h.z,
          h.yaw,
          0,
          t * (0.7 + near) + i,
          h.radius * beat,
        )
      })
      for (const p of pads) {
        if (!onLap(p, lap)) continue
        lean(p.lies ?? null)
        decals.add(
          DECAL.pad,
          p.x,
          p.y,
          p.z,
          p.yaw,
          p.halfW,
          p.halfL,
          p.pitch,
          p.bank,
        )
      }
      for (const p of projectiles) {
        if (!p.live) continue
        const tilt = leanOf(track, p)
        lean(tilt)
        const flap = p.kind === 'jay' ? Math.sin(t * 18) * 0.3 : 0
        loose[p.kind].add(
          p.x,
          p.y + (p.kind === 'jay' ? 0.6 : 0.24),
          p.z,
          (tilt ?? p).yaw + (p.kind === 'peel' ? t : 0),
          0,
          p.kind === 'seeker' ? Math.sin(t * 9) * 0.25 : flap,
          p.kind === 'jay' ? 1.5 : 1.3,
        )
      }
      // What a driver holds floats over their head, for everyone to see. Held
      // out as a shield, it drops down behind the bumper instead.
      for (const k of karts) {
        if (!k.item || k.rouletteTicks > 0 || k.trail) continue
        if (k.mode === 'rescue' || k.mode === 'spin') continue
        lean(k.flat ? k : null)
        loose[k.item].add(
          k.x - Math.sin(k.yaw) * 0.2,
          k.y + 3 + Math.sin(t * 3 + k.seat) * 0.05,
          k.z + Math.cos(k.yaw) * 0.2,
          k.item === 'star' ? k.yaw : k.yaw + Math.sin(t * 1.6) * 0.5,
          0,
          0,
          0.52,
        )
      }
      // The salmon that brings somebody back to the others swims under the kart.
      for (const k of karts) {
        if (!k.carry || k.ride !== undefined || k.mode === 'rescue') continue
        lean(k.flat ? k : null)
        const beat = Math.sin(t * 13 + k.seat)
        loose.salmon.add(
          k.x + Math.cos(k.yaw) * beat * 0.08,
          k.y + PERCH * 0.42,
          k.z + Math.sin(k.yaw) * beat * 0.08,
          k.yaw + beat * 0.13,
          k.flat ? 0 : k.pitch,
          beat * 0.09,
          4,
        )
      }
      lean(null)
    },
    view(cam: T.PerspectiveCamera, fogFar: number, small = false) {
      const far = Math.min(fogFar, phone ? 95 : 150)
      for (const f of boxes) f.view(cam, far, 3.6, small)
      for (const f of scraps.flocks) f.view(cam, 60, 1.2, small)
      coins.view(cam, phone ? 62 : 95, 2, small)
      rings.view(cam, fogFar, 4, small)
      for (const f of Object.values(loose)) f.view(cam, far, 2.2, small)
    },
  }
}
