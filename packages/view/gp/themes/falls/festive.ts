import { reach } from '../../land'
import {
  candyCane,
  greatTree,
  lights,
  SNOW,
  snowman,
  wreath,
} from '../../festive'
import type { Stage } from '../../stage'

type Spot = readonly [number, number, number]

/** Christmas in Snoqualmie. The buildings are the ones in props.ts. */
export function festive(stage: Stage) {
  const site = stage.site.bind(stage)

  // The great tree stands on the green, right ahead of the grid.
  let at = site(62, -21)
  stage.land.cast(at.x, at.z, 6, 6, 0.4)
  stage.stand(at, (b, far) => greatTree(b, 21, far))
  stage.stand(site(70, -14.6), (b, far) => snowman(b, far), 1.05)

  // The depot: snow on the roof, lights along the platform and the tower.
  at = site(20, -29)
  stage.stand(at, (b, far) => {
    b.box(SNOW, -2, 3.75, 6.6, 16.7, 0.2, 4.6, { x: 0.12 })
    lights(b, [-10.2, 3.5, 8.9], [6.2, 3.5, 8.9], far, 0.15)
    const ring = far ? 4 : 8
    for (let i = 0; i < ring; i++) {
      const p = (k: number): Spot => {
        const a = (k / ring) * Math.PI * 2 + Math.PI / 8
        return [5.6 + Math.cos(a) * 3.5, 6.2, 3.2 + Math.sin(a) * 3.5]
      }
      lights(b, p(i), p(i + 1), far, 0.1, 0.9)
    }
    wreath(b, 5.6, 5.1, 6.05, 0.85, far)
  })

  // The shops, each with a snowy roof, a string of lights and a wreath.
  for (let i = 0; i < 5; i++) {
    const h = [6.4, 7.6, 5.8, 7, 6.2][i]
    stage.stand(site(116 + i * 10, -21.5), (b, far) => {
      b.box(SNOW, 0, h + 0.72, 0, 9.7, 0.3, 7.7)
      lights(b, [-4.6, h + 0.5, 3.95], [4.6, h + 0.5, 3.95], far, 0.3)
      lights(b, [-4.2, 2.6, 5.1], [4.2, 2.6, 5.1], far, 0.08, 0.8, 0.16)
      wreath(b, 2.7, 1.8, 3.74, 0.46, far)
    })
  }

  // The lodge on its rim, bright from the river far below.
  stage.stand(site(742, -36, 37), (b, far) => {
    for (const s of [-1, 1]) {
      lights(b, [s * 4.8, 7.7, 6.6], [s * 13.6, 7.7, 6.6], far, 0.2, 1.1, 0.26)
      lights(b, [0, 14.6, 8], [s * 5.1, 9.9, 8], far, 0, 0.9, 0.26)
      lights(b, [s * 13.4, 4, 11.7], [0, 4, 11.7], far, 0.25, 1.1, 0.24)
      for (const x of [6.6, 10.6]) wreath(b, s * x, 4.1, 6.3, 0.7, far)
    }
    wreath(b, 0, 11.9, 7.9, 1.35, far)
    b.box(SNOW, 0, 13.35, 0, 1.6, 0.4, 14.2)
  })
  at = site(764, -33, 37)
  stage.stand(at, (b, far) => greatTree(b, 12, far))

  // Strings of lights across the road, from the grid through the town.
  for (const s of [26, 48, 112, 132, 152, 1140, 1164, 1186]) {
    const p = stage.sample(s)
    const l = -(reach(p, -1) + 1.1)
    const r = reach(p, 1) + 1.1
    stage.stand(stage.onRoad(s), (b, far) => {
      for (const x of [l, r])
        b.tube('#2b5a44', x, -0.6, 0, 0.16, x, 7.4, 0, 0.12, 5)
      lights(b, [l, 7.3, 0], [r, 7.3, 0], far, 1.1, 1, 0.26)
      if (!far) wreath(b, l, 6.4, 0.2, 0.55)
      if (!far) wreath(b, r, 6.4, 0.2, 0.55)
    })
  }

  // Candy canes along the fences by the start.
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1]) {
      const s = 1170 + i * 7
      const p = stage.sample(s)
      const lat = side * (reach(p, side) + 1)
      const spot = stage.onRoad(s, lat)
      stage.close(spot, (b) => candyCane(b, 2.5, i), 1, side < 0 ? 0 : Math.PI)
    }

  // One for the lumber yard, whose shed has the road running through it.
  const shed = stage.sample(1048)
  const w = reach(shed, 1) + 1.2
  stage.stand(stage.onRoad(1048), (b, far) => {
    for (const z of [-10.4, 10.7])
      lights(b, [-w, 6.7, z], [w, 6.7, z], far, 0.5, 1, 0.26)
  })
}
