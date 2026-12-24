import * as camp from '../../packages/view/gp/themes/falls/camp'
import * as station from '../../packages/view/gp/themes/falls/station'
import * as town from '../../packages/view/gp/themes/falls/town'
import * as trees from '../../packages/view/gp/themes/falls/trees'
import { actor } from '../../packages/view/gp/cast'
import type { Frame } from '../../packages/view/gp/theme'
import type { GpHazardPose } from '../../packages/gp/types'
import * as beasts from '../../packages/view/gp/themes/falls/bigfoot'
import * as elks from '../../packages/view/gp/themes/falls/elk'
import * as small from '../../packages/view/gp/themes/falls/critters'
import * as steel from '../../packages/view/gp/themes/falls/rolling'
import * as deep from '../../packages/view/gp/themes/falls/run'
import * as anglers from '../../packages/view/gp/themes/falls/fishers'
import * as home from '../../packages/view/gp/themes/falls/hosts'
import * as cask from '../../packages/view/gp/themes/falls/barrel'
import * as law from '../../packages/view/gp/themes/falls/ranger'
import type { Props } from '../gp-props'
import type * as T from 'three'

/** Something that moves, after two seconds of what it does. */
const live =
  (
    make: (far: boolean) => T.Group,
    play: (o: T.Object3D, f: Frame, u: number) => void,
  ): Props[string] =>
  (_b, far) => {
    const { rig } = actor(make, far, 5)
    for (let i = 0; i <= 120; i++) {
      const t = 4 + i / 60
      play(rig.root, { tick: i, t, dt: 1 / 60, lap: 2, on: true }, i / 120)
    }
    return rig
  }
const pose = (more: Partial<GpHazardPose>) =>
  ({
    id: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    lateral: 0,
    active: false,
    cue: false,
    phase: 0,
    radius: 1,
    ...more,
  }) as GpHazardPose
const none = { x: 0, z: 0, far: 0, a: 0, b: 0 }

export const PROPS: Props = {
  // What moves.
  runner: live(beasts.runner, (o, f, u) =>
    beasts.sprint(o, f, { far: 26 + u * 40, warn: 1, air: 0, hurt: 0 }),
  ),
  leaper: live(beasts.runner, (o, f, u) =>
    beasts.sprint(o, f, { far: 26 + u * 40, warn: 1, air: 5, hurt: 0 }),
  ),
  hosts: live(home.hosts, (o, f) => home.greet(o, f)),
  barrel: live(cask.barrel, (o, f) => cask.dare(o.children[0], f.t, 0.5, 0)),
  fishers: live(anglers.fishers, (o, f) =>
    o.children.forEach((e, i) => {
      e.position.set(i * 2.7 - 2.7, 0, 0)
      anglers.fish(e, i, f.t + 3.3)
    }),
  ),
  postmaster: live(deep.catfish, (o, f) => deep.serve(o, f.t)),
  rangerStops: live(law.ranger, (o, f) => law.guard(o, pose({ cue: true }), f)),
  rangerWaves: live(law.ranger, (o, f) => law.guard(o, pose({}), f)),
  train: live(steel.railway, (o, f) => {
    o.children.forEach((e, i) => {
      e.position.z = i * 8 - 4
      e.visible = i < 2 || i === 5
      if (i === 5) e.position.z = 12
    })
    steel.chug(o, f.t * 6, f.t)
  }),
  logs: live(steel.rollers(3, 0.75, 1.9), (o) =>
    o.children.forEach((e, i) => e.position.set(0, 0, i * 2.4 - 2.4)),
  ),
  gate: live(steel.barrier, (o) =>
    o.children.forEach((e, i) => e.position.set(i * 4, 0, 0)),
  ),
  saw: live(steel.saw, () => {}),
  drone: live(steel.drone, () => {}),
  squirrelsWind: live(small.pitchers, (o, f) =>
    o.children.forEach((e, i) => {
      e.position.set(i * 2.4 - 2.4, 0, 0)
      small.pitch(e, pose({ cue: i === 1, active: i === 2 }), f, i)
    }),
  ),
  cones: live(small.cones, (o) =>
    o.children.forEach((e, i) => e.position.set(i * 1.8 - 1.8, 0, 0)),
  ),
  salmon: live(small.school, (o, f) =>
    o.children.forEach((e, i) => small.swim(e, f, i)),
  ),
  eagleRound: live(small.eagle, (o, f) =>
    small.stoop(o, pose({ cue: true }), f),
  ),
  eagleDive: live(small.eagle, (o, f) =>
    small.stoop(o, pose({ active: true }), f),
  ),
  elkTrot: live(elks.herd, (o, f, u) =>
    o.children.forEach((e, i) => {
      e.position.set(i * 2.6 - 4, 0, 0)
      elks.trot(e, pose({ active: true }), f, i, u * 11)
    }),
  ),
  elkWait: live(elks.herd, (o, f) =>
    o.children.forEach((e, i) => {
      e.position.set(i * 2.6 - 4, 0, 0)
      elks.trot(e, pose({ cue: true }), f, i, 0)
    }),
  ),
  bigfootHides: live(beasts.bigfoot, (o, f) =>
    beasts.stalk(o, pose({}), f, none, -1),
  ),
  bigfootWalks: live(beasts.bigfoot, (o, f, u) =>
    beasts.stalk(
      o,
      pose({ active: true, lateral: 8 }),
      f,
      { ...none, far: u * 3.2 },
      -1,
    ),
  ),
  bigfootStamps: live(beasts.bigfoot, (o, f, u) =>
    beasts.stalk(o, pose({ active: true, lateral: 3 }), f, none, u * 0.84),
  ),
  // Trees and what grows below them.
  spruce: (b, far) => trees.spruce(b, 12, 3.4, 0, far ? 0 : 2, 3),
  spruceMid: (b, far) => trees.spruce(b, 12, 3.4, 1, far ? 0 : 1, 7),
  giant: (b, far) => trees.giant(b, 32, 1.3, far, 4),
  maple: (b, far) => trees.maple(b, 8, 0, far ? 1 : 2, 2),
  birch: (b, far) => trees.birch(b, 9, far ? 1 : 2, 5),
  nurseLog: (b) => trees.nurseLog(b, 7, 0.75, 3),
  stump: (b) => trees.stump(b, 1.2, 2),
  toadstools: (b) => trees.toadstools(b, 0, 0, 0, 5, 3),
  mossRock: (b) => trees.mossRock(b, 1.2, 3),
  swordFern: (b) => trees.swordFern(b, 1, 2),
  bush: (b) => trees.bush(b, 1, 5, '#e5382f'),
  roots: (b) => trees.roots(b, 5, 3),
  // The railway.
  depot: station.depot,
  platform: (b, far) => station.platform(b, far, 26),
  engine: station.engine,
  tender: station.tender,
  caboose: station.caboose,
  roundhouse: station.roundhouse,
  waterTower: station.waterTower,
  tunnel: station.tunnel,
  handcar: station.handcar,
  // Main Street.
  ...Object.fromEntries(
    town.SHOPS.map((o, i): [string, Props[string]] => [
      `shop${i}`,
      (b, far) => town.shop(b, far, o, i + 1),
    ]),
  ),
  hall: town.hall,
  house: (b, far) => town.house(b, far, 2),
  church: town.church,
  bandstand: town.bandstand,
  statue: town.statue,
  // In the woods.
  cabin: camp.cabin,
  crookedShed: camp.crookedShed,
  kennel: camp.kennel,
  dock: camp.dock,
  beaverDam: (b, far) => camp.beaverDam(b, far, 13),
  tent: (b, far) => camp.tent(b, far, '#ff8a3d'),
  campfire: camp.campfire,
  research: camp.research,
  cave: camp.cave,
  mine: camp.mine,
  treehouse: (b, far) => camp.treehouse(b, far, 3),
  burrow: (b, far) => camp.burrow(b, '#e5382f', far),
  lookout: camp.lookout,
  lantern: camp.lantern,
  hangar: camp.hangar,
  windsock: camp.windsock,
  carver: camp.carver,
  mural: town.mural,
}
