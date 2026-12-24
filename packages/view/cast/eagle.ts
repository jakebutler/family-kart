import { limb, mix, split } from './clay'
import { MAT } from './mats'

/** The bald eagle that lifts a lost kart back to the road. */
export function eagle() {
  const [dark, brown, snow] = ['#3f2a1f', '#6a4a35', '#fff8ea']
  const body = limb(null, 0, 3.1, 0, (c) => {
    const p = c.as(MAT.feather, 0.4)
    p.skin(
      (u, _a, x, y, z) =>
        split(
          mix(dark, brown, 0.5 + 0.5 * Math.sin(x * 40 + y * 60)),
          snow,
          (-z - 0.62) * 4 + u * 0,
        ),
      [
        [0, -0.02, 0.95, 0.05, 0.03],
        [0, 0.0, 0.6, 0.22, 0.16],
        [0, 0.04, 0.12, 0.38, 0.32],
        [0, 0.12, -0.35, 0.36, 0.33],
        [0, 0.24, -0.66, 0.24, 0.24],
        [0, 0.33, -0.9, 0.22, 0.21],
        [0, 0.34, -1.08, 0.13, 0.13],
        [0, 0.33, -1.14, 0, 0],
      ],
      { steps: 14 },
    )
    // A hooked beak, and eyes under a stern brow.
    c.as(MAT.skin, 0.8).skin(
      ['#ffc22e', '#ffb01c', '#e88a10'],
      [
        [0, 0.33, -1.02, 0.1, 0.1],
        [0, 0.33, -1.18, 0.085, 0.09],
        [0, 0.26, -1.34, 0.045, 0.06],
        [0, 0.14, -1.38, 0, 0],
      ],
      { steps: 8 },
    )
    c.both((q) => {
      q.as(MAT.skin, 1).ball('#1d1a22', 0.15, 0.4, -1.0, 0.045, 0.05, 0.05)
      p.skin(
        snow,
        [
          [0, 0, 0, 0, 0],
          [0, 0, 0, 0, 0],
        ],
        { straight: true },
      )
      q.as(MAT.feather, 0.3).ball(snow, 0.14, 0.47, -1.0, 0.09, 0.03, 0.1, {
        z: -0.35,
        x: 0.25,
      })
      // Legs in feathered trousers, talons that hold the straps.
      q.as(MAT.feather, 0.3).ball(brown, 0.2, -0.24, 0.06, 0.13, 0.2, 0.15)
      const leg = q.as(MAT.skin, 0.6)
      leg.rod('#ffb51f', [0.22, -0.32, 0.05], [0.3, -0.58, 0], 0.05, 0.045)
      for (const a of [-0.5, 0, 0.5])
        leg.skin(
          ['#ffb51f', '#ffb51f', '#2a2024'],
          [
            [0.3, -0.56, 0, 0.04],
            [0.3 + a * 0.2, -0.62, -0.13, 0.036],
            [0.3 + a * 0.24, -0.72, -0.15, 0.01],
          ],
          { steps: 5 },
        )
      const strap = q.as(MAT.cloth, 0.3, 0, 1)
      strap.rod('#e8cf9a', [0.3, -0.6, 0], [0.55, -2.3, -0.35], 0.03, 0.03, 6)
      strap.rod('#e8cf9a', [0.3, -0.6, 0], [0.55, -2.3, 0.6], 0.03, 0.03, 6)
    })
    // The white fan of the tail.
    for (let i = -3; i <= 3; i++)
      c.at(0, 0, 0.72, { y: i * 0.17 })
        .as(MAT.feather, 0.4)
        .skin(
          snow,
          [
            [0, 0, 0, 0.07, 0.014],
            [0, -0.01 * Math.abs(i), 0.34, 0.09, 0.014],
            [0, -0.03 * Math.abs(i), 0.6, 0.07, 0.01],
            [0, -0.03 * Math.abs(i), 0.66, 0, 0],
          ],
          { steps: 6, sides: 8, flat: true },
        )
  })
  const flaps = [-1, 1].map((side) =>
    limb(body, side * 0.25, 0.15, -0.1, (pen) => {
      const c = side > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
      const f = c.as(MAT.feather, 0.4)
      f.skin(
        [brown, dark],
        [
          [0, 0, 0, 0.3, 0.1],
          [0.7, 0.07, -0.12, 0.27, 0.08],
          [1.5, 0.06, -0.1, 0.18, 0.05],
          [2.1, 0, 0.05, 0.05, 0.02],
        ],
        { across: [0, 0, 1], steps: 9 },
      )
      // Long flight feathers, spread like fingers at the tip.
      for (let i = 0; i < 15; i++) {
        const u = i / 14
        const x = 0.15 + u * 1.95
        const yaw = -0.05 + u * u * 1.35
        f.at(x, 0.02 - u * 0.03, 0.12 - u * 0.12, { y: yaw, x: 0.06 }).skin(
          mix(brown, '#241812', 0.35 + 0.65 * u),
          [
            [0, 0, 0, 0.07, 0.012],
            [0, 0, 0.4, 0.1, 0.012],
            [0, -0.01, 0.62 + u * 0.18, 0.08, 0.01],
            [0, -0.02, 0.72 + u * 0.22, 0, 0],
          ],
          { steps: 5, sides: 8, flat: true },
        )
        if (i < 13)
          f.at(x, 0.045 - u * 0.03, 0.06 - u * 0.1, { y: yaw, x: 0.05 }).skin(
            mix('#8a6446', brown, u),
            [
              [0, 0, 0, 0.07, 0.012],
              [0, 0, 0.22, 0.09, 0.012],
              [0, -0.01, 0.38, 0, 0],
            ],
            { steps: 4, sides: 8, flat: true },
          )
      }
    }),
  )
  body.visible = false
  return { eagle: body, flaps }
}
