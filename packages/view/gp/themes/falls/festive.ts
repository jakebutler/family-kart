import {
  candyCane,
  greatTree,
  lights,
  present,
  SNOW,
  snowman,
  wreath,
} from '../../festive'
import { reach } from '../../land'
import { type Bag, KIND } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'

import { GATES, ROOFED } from './bridge'
import { LODGE } from './gorge'
import { hip, spot, sub } from './parts'
import { MILL } from './mill'
import { DEPOT, HALL, LINE, PLOTS, SHOP_LAT } from './street'
import { SHOPS } from './town'
import { CABIN, from } from './woodland'

type Spot = readonly [number, number, number]
const RED = '#e0263a'

/** A big satin bow with two tails, facing +z. */
function bow(b: Bag, x: number, y: number, z: number, r: number, far = false) {
  b.kind = KIND.plain
  for (const s of [-1, 1]) {
    b.box(RED, x + s * r * 0.55, y + r * 0.12, z, r * 0.95, r * 0.62, r * 0.3, {
      z: s * 0.36,
    })
    if (!far)
      b.box(
        '#a3152a',
        x + s * r * 0.6,
        y + r * 0.13,
        z + r * 0.12,
        r * 0.5,
        r * 0.26,
        r * 0.14,
        {
          z: s * 0.36,
        },
      )
    b.box('#c81f34', x + s * r * 0.32, y - r * 0.62, z, r * 0.3, r, r * 0.12, {
      z: s * 0.3,
    })
  }
  b.box('#ff5468', x, y + r * 0.04, z + r * 0.08, r * 0.34, r * 0.4, r * 0.36)
}

/** A fir garland with bulbs in it, from one place to another. */
function swag(b: Bag, p: Spot, q: Spot, far: boolean, sag = 0.5, n = 6) {
  const at = (i: number): Spot => {
    const k = i / n
    return [
      p[0] + (q[0] - p[0]) * k,
      p[1] + (q[1] - p[1]) * k - sag * 4 * k * (1 - k),
      p[2] + (q[2] - p[2]) * k,
    ]
  }
  b.kind = KIND.leaf
  for (let i = 0; i < n; i++)
    b.tube('#1f7a45', ...at(i), 0.17, ...at(i + 1), 0.17, far ? 3 : 5, false)
  b.kind = KIND.plain
  lights(
    b,
    [p[0], p[1], p[2] + 0.12],
    [q[0], q[1], q[2] + 0.12],
    far,
    sag,
    0.8,
    0.2,
  )
}

/** A little fir with warm bulbs and a star. */
function firling(b: Bag, tall: number, far: boolean) {
  const wide = tall * 0.3
  b.kind = KIND.leaf
  const tiers = far ? 2 : 4
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const y = tall * (0.08 + u * 0.8)
    const h = Math.min(tall * (far ? 0.62 : 0.42), tall - y)
    b.cone(
      i % 2 ? '#1d6b40' : '#237a49',
      0,
      y,
      0,
      wide * (1 - u * 0.86),
      h,
      far ? 5 : 8,
      i * 0.7,
    )
  }
  b.kind = KIND.plain
  b.glow = 1
  const beads = far ? 9 : 30
  for (let i = 0; i < beads; i++) {
    const u = i / beads
    const a = Math.sqrt(u) * 30
    const r = wide * (1 - u) ** 0.95 * 0.98 + 0.08
    const w = tall * (far ? 0.05 : 0.03)
    b.box(
      ['#ffe9a8', '#ff5a4a', '#ffe9a8', '#6fd0ff', '#ffd23c'][i % 5],
      Math.cos(a) * r,
      tall * (0.12 + u * 0.8),
      Math.sin(a) * r,
      w,
      w,
      w,
    )
  }
  for (const z of [0, Math.PI / 2])
    b.box('#ffe04a', 0, tall * 1.03, 0, tall * 0.16, tall * 0.045, 0.1, {
      z: z + 0.78,
    })
  b.glow = 0
}

/** Christmas in Snoqualmie: the buildings are the ones of every day. */
export function* festive(stage: Stage): Steps<void> {
  // ---- The start ----------------------------------------------------------
  // The great tree is the first thing that everybody sees from the grid.
  const tree = spot(stage, 20.5, -37, 0)
  stage.land.cast(tree.x, tree.z, 6, 6, 0.4)
  stage.stand(tree, (b, far) => greatTree(b, 20, far))
  stage.lamp(tree, '#ffd9a0', 24, 1.7, 5)
  yield 'great tree'
  stage.stand(spot(stage, 14.6, -44.5, 0.5), (b, far) => snowman(b, far), 1.05)
  // The old engine leads the sleigh this week.
  const loco = spot(stage, LINE.x, LINE.engine, 0, LINE.y + 0.3)
  stage.stand(loco, (b, far) => {
    wreath(b, 0, 2.9, 4.95, 1, far)
    bow(b, 0, 2.1, 5.2, 0.7, far)
  })
  // Presents pile up on the hand car and the platform.
  stage.stand(spot(stage, -22.4, -8.5, -Math.PI / 2, 0.95), (b, far) => {
    const tones = ['#e0263a', '#2f7fd0', '#ffd23c', '#1f9d57', '#8f5bb0']
    for (let i = 0; i < (far ? 3 : 8); i++)
      present(
        b,
        tones[i % 5],
        -2.8 + (i % 4) * 1.6,
        i > 3 ? 1.1 : 0,
        i > 3 ? 0.2 : 0,
        1.25,
        i + 2,
        far,
      )
  })

  // The depot: snow on the roof, lights under the eaves and round the tower.
  stage.stand(spot(stage, DEPOT.x, DEPOT.z, -Math.PI / 2, 1.05), (b, far) => {
    hip(b, SNOW, 7, 18.6, 2.4, 2.2, {
      over: 1.1,
      flare: 0.3,
      edge: SNOW,
      kind: KIND.snow,
    })
    lights(b, [-14.3, 4.35, 6.4], [4.8, 4.35, 6.4], far, 0.12, 0.9, 0.24)
    const ring = far ? 4 : 9
    for (let i = 0; i < ring; i++) {
      const p = (k: number): Spot => {
        const a = (k / ring) * Math.PI * 2 + Math.PI / 8
        return [8.6 + Math.cos(a) * 4.5, 5.8, 2.6 + Math.sin(a) * 4.5]
      }
      lights(b, p(i), p(i + 1), far, 0.1, 0.9, 0.24)
    }
    wreath(b, -3, 3.55, 6, 0.7, far)
    wreath(b, 8.6, 5.2, 6.1, 0.8, far)
  })
  // A ribbon round the leg of the water tower would freeze. A wreath will not.
  stage.stand(stage.site(84, -21), (b, far) =>
    wreath(b, 0, 11.4, 3.7, 1.2, far),
  )
  yield 'great tree'

  // ---- Main Street --------------------------------------------------------
  SHOPS.forEach((o, i) => {
    const q = stage.site(PLOTS[i], SHOP_LAT)
    stage.stand({ ...q, y: q.p.y + 0.14 }, (b, far) => {
      const w = (o.w ?? 9) / 2
      if (o.top !== 'gable') {
        b.kind = KIND.snow
        b.box(SNOW, 0, o.h + 0.36, -0.3, w * 2 + 0.3, 0.24, 7.2)
        b.kind = KIND.plain
      }
      lights(b, [-w, o.h - 0.1, 4.1], [w, o.h - 0.1, 4.1], far, 0.3, 0.9, 0.24)
      if (!far) {
        lights(
          b,
          [-w + 0.4, 2.75, 5.35],
          [w - 0.4, 2.75, 5.35],
          false,
          0.1,
          0.8,
          0.17,
        )
        if (i % 2) wreath(b, 0, 2, 3.86, 0.42)
      }
    })
  })
  const hall = stage.site(HALL, SHOP_LAT - 1.4)
  stage.stand({ ...hall, y: hall.p.y + 0.14 }, (b, far) => {
    wreath(b, 0, 8.6, 4.05, 1.2, far)
    for (const s of [-1, 1]) {
      lights(b, [s * 2.4, 7.3, 5], [s * 9, 7.3, 5], far, 0.3, 0.9, 0.26)
      // Up the steep roof of the tower.
      lights(b, [s * 2.6, 16.6, 4.3], [0, 22, 1.7], far, 0.3, 0.8, 0.26)
      if (!far) swag(b, [s * 3, 3.9, 6.3], [s * 1.2, 3.9, 6.3], false, 0.3, 3)
    }
  })
  stage.stand(spot(stage, 22, -101, 0.5, 0.9), (b, far) => {
    b.place(22, 6.6, -101, 0.5)
    firling(b, 5.5, far)
  })
  // Lights across the road, all through the town.
  for (const s of [24, 46, 92, 112, 132, 152]) {
    const p = stage.sample(s)
    const l = -(reach(p, -1) + 1.1)
    const r = reach(p, 1) + 1.1
    stage.stand(stage.onRoad(s), (b, far) => {
      for (const x of [l, r])
        b.tube('#2b5a44', x, -0.6, 0, 0.16, x, 8.3, 0, 0.12, 5)
      lights(b, [l, 8.2, 0], [r, 8.2, 0], far, 1.1, 0.9, 0.3)
      const star = (l + r) / 2
      b.glow = 1
      b.kind = KIND.plain
      for (let i = 0; i < (far ? 2 : 4); i++)
        b.box('#ffe27a', star, 6.6, 0, 1.7, 0.26, 0.14, {
          z: (i * Math.PI) / (far ? 2 : 4),
        })
      b.glow = 0
      if (!far) wreath(b, l, 6.6, 0.2, 0.6)
      if (!far) wreath(b, r, 6.6, 0.2, 0.6)
    })
    stage.lamp(
      { x: p.x, y: p.y, z: p.z },
      s % 4 ? '#ffb0a0' : '#ffe0a0',
      13,
      0.8,
      5.5,
    )
  }
  yield 'street lights'

  // ---- The woods and the river --------------------------------------------
  // Even the moss has put on lights.
  for (const [s, side] of [
    [186, -1],
    [214, 1],
    [246, -1],
    [276, 1],
    [306, -1],
    [334, 1],
  ]) {
    const p = stage.sample(s)
    const at = stage.site(s, side * (reach(p, side) + 4.6))
    stage.stand({ ...at, y: stage.land.height(at.x, at.z) - 0.2 }, (b, far) =>
      firling(b, 6.4, far),
    )
    stage.lamp(at, '#ffcf90', 11, 0.9, 3)
  }
  for (const [s, turn] of [
    [ROOFED.s0, 0],
    [ROOFED.s1, Math.PI],
  ]) {
    const at = stage.onRoad(s)
    const w = reach(at.p, 1) + 0.75
    stage.stand(
      at,
      (b, far) => {
        // Bows on the doors, and a wreath over the middle.
        for (const e of [-1, 1]) {
          bow(b, e * (w - 0.1), 4.6, 0.8, 1.05, far)
          swag(b, [e * w, 7.9, 0.75], [0, 10.9, 0.75], far, 0.2, 4)
        }
        wreath(b, 0, turn ? 9 : 7.55, 0.75, turn ? 1.2 : 0.75, far)
      },
      1,
      turn,
    )
  }
  for (const s of GATES) {
    const at = stage.onRoad(s)
    const w = reach(at.p, 1) + 0.9
    stage.stand(at, (b, far) => {
      swag(b, [-w, 7.5, 0.4], [w, 7.5, 0.4], far, 0.5, far ? 3 : 7)
      for (const e of [-1, 1]) bow(b, e * w, 5.4, 0.45, 0.95, far)
      bow(b, 0, 7.4, 0.5, 1.1, far)
    })
  }

  // Steve hung the lights. Mary straightened them.
  const home = spot(stage, CABIN.x, CABIN.z, CABIN.yaw, 4.9)
  stage.stand(home, (b, far) => {
    b.kind = KIND.snow
    for (const e of [-1, 1])
      b.box(SNOW, e * 1.5, 7.55, 0.6, 3.3, 0.24, 10.6, { z: -e * 0.62 })
    b.kind = KIND.plain
    lights(b, [-6.3, 4.3, 7.75], [6.3, 4.3, 7.75], far, 0.14, 0.8, 0.26)
    for (const e of [-1, 1]) {
      lights(b, [e * 4.6, 4.1, 6.4], [0, 6.9, 6.4], far, 0.05, 0.8, 0.24)
      swag(b, [e * 2.2, 3.9, 7.7], [e * 6, 3.9, 7.7], far, 0.5, 4)
    }
    wreath(b, 0, 2.1, 3.5, 0.55, far)
  })
  const yard = from(home, 9.6, 0, 8)
  stage.stand(
    { ...yard, y: stage.land.height(yard.x, yard.z) - 0.2 },
    (b, far) => firling(b, 9, far),
  )
  stage.lamp(yard, '#ffd9a0', 15, 1.2, 4)
  yield 'lights in the woods'

  // ---- The lodge, bright from the river far below --------------------------
  stage.stand(spot(stage, LODGE.x, LODGE.z, LODGE.yaw, LODGE.y), (b, far) => {
    hip(b, SNOW, 14.6, 23, 3.6, 2.7, {
      over: 1.2,
      flare: 0.3,
      edge: SNOW,
      kind: KIND.snow,
    })
    for (const [x, z, w, rise] of [
      [0, 9, 5.6, 5.4],
      [-11.4, 8.6, 3.8, 3.8],
      [11.4, 8.6, 3.8, 3.8],
    ]) {
      for (const e of [-1, 1])
        lights(b, [x + e * w, 10.6, z], [x, 10.6 + rise, z], far, 0, 1, 0.34)
      wreath(b, x, 11.4, z - 0.7, x ? 0.9 : 1.5, far)
    }
    lights(b, [-17, 1.2, 15.1], [17, 1.2, 15.1], far, 0.1, 1.3, 0.34)
    for (const x of [-9, 0, 9]) bow(b, x, 1.2, 15.2, 1, far)
    // Round the roof of the tower.
    const n = far ? 4 : 8
    for (let i = 0; i < n; i++) {
      const p = (k: number): Spot => {
        const a = (k / n) * Math.PI * 2
        return [17.4 + Math.cos(a) * 5, 13.7, 3.4 + Math.sin(a) * 5]
      }
      lights(b, p(i), p(i + 1), far, 0, 1.2, 0.34)
    }
    sub(b, -14.8, 0.55, 11.6, 0, () => firling(b, 8, far))
  })
  yield 'lodge lights'

  // ---- The mill, and home -------------------------------------------------
  stage.stand(spot(stage, MILL.x, MILL.z, MILL.yaw, MILL.y), (b, far) => {
    for (let i = 0; i < 4; i++) {
      const x = -10.95 + i * 7.3
      for (const e of [-1, 1])
        lights(b, [x + e * 3.6, 7.9, 8.4], [x, 11.3, 8.4], far, 0, 0.9, 0.3)
    }
    for (const x of [-14.6, -7.3, 0, 7.3, 14.6]) bow(b, x, 5.6, 7.5, 0.85, far)
    wreath(b, 0, 14.9, 7.6, 1.3, far)
  })
  const shed = stage.onRoad(1048)
  const w = Math.max(reach(shed.p, -1), reach(shed.p, 1)) + 3.4
  stage.stand(shed, (b, far) => {
    for (const z of [-9.9, 10.5]) {
      swag(b, [-w, 7.7, z], [0, 7.7, z], far, 0.6, far ? 2 : 6)
      swag(b, [0, 7.7, z], [w, 7.7, z], far, 0.6, far ? 2 : 6)
    }
    for (const e of [-1, 1]) bow(b, e * w, 5.8, 10.4, 1.1, far)
    for (const e of [-1, 1])
      lights(b, [e * (w + 1.6), 8.6, 11.7], [0, 12.4, 11.7], far, 0, 0.9, 0.32)
  })
  // Candy canes along the last fences.
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1]) {
      const s = 1102 + i * 8
      const lat = side * (reach(stage.sample(s), side) + 1)
      stage.close(
        stage.onRoad(s, lat),
        (b) => candyCane(b, 2.5, i),
        1,
        side < 0 ? 0 : Math.PI,
      )
    }
  yield 'mill lights'
}
