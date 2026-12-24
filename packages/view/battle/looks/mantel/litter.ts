import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import { groundAt } from '../../stock'
import { as, ball, jit, lathe, mix, pipe, skin, smooth, tone } from './kit'
import { free, onRim, spotFor } from './rim'
import { close } from './stuff'

/**
 * What lies about in the snow and the sand of the towns, for a kart that goes
 * slowly: low enough to be driven over, and never in the way of a wheel.
 */

const PI = Math.PI

/** Draws on level ground, and lays it over the hills of this globe. */
export function drape(
  b: Bag,
  site: Site,
  i: number,
  [x, z, yaw]: readonly [number, number, number],
  draw: () => void,
) {
  const room = site.def.rooms[i]
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
  b.place(x, 0, z, yaw)
  const from = b.pos.length
  draw()
  b.rework(from, (v) =>
    v.setY(v.y + groundAt(room, x + v.x * c - v.z * s, z + v.x * s + v.z * c)),
  )
}

/** Up to `n` spots with this much room, well apart from each other. */
export function spots(
  site: Site,
  i: number,
  n: number,
  room: number,
  seed: number,
) {
  const o = site.def.rooms[i]
  const out: [number, number, number][] = []
  for (let k = 0; k < n * 14 && out.length < n; k++) {
    const a = hash(k * 3 + seed) * PI * 2
    const r = Math.sqrt(hash(k * 5 + seed + 1)) * (o.r - 1.4)
    const [x, z] = [o.x + Math.cos(a) * r, o.z + Math.sin(a) * r]
    if (free(site, i, x, z) < room) continue
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - z) < room * 2.2)) continue
    out.push([x, z, hash(k * 7 + seed) * PI * 2])
  }
  return out
}

/** A towel on the sand, with stripes, a fringe and a crease or two. */
export function towel(b: Bag, k: number) {
  const pair = [
    ['#ff5f6d', '#fff6e6'],
    ['#1fa7a0', '#ffe27a'],
    ['#3d6fd6', '#fff6e6'],
    ['#ff9a3c', '#7a3fa0'],
  ][k % 4]
  as(b, KIND.fabric, () => {
    skin(
      b,
      14,
      24,
      (u, v) => [
        (u - 0.5) * 1.15,
        0.035 +
          0.022 * Math.sin(u * 9 + v * 4 + k) +
          0.09 * smooth(0.93, 1, v) * hash(k),
        (0.5 - v) * 2.1,
      ],
      (u, v) =>
        Math.floor(v * 12) % 3 === 0 || Math.abs(u - 0.5) > 0.43
          ? pair[1]
          : pair[0],
      { cells: true },
    )
    for (let q = 0; q < 16; q++)
      for (const s of [-1, 1])
        b.box(
          pair[1],
          (q / 15 - 0.5) * 1.1,
          0.03,
          s * 1.11,
          0.025,
          0.014,
          0.12,
          { y: jit(q + s) * 0.3 },
        )
  })
}

export function starfish(b: Bag, hue: string, r: number) {
  as(b, KIND.gloss, () => {
    const c = ink(hue)
    const top = b.vert(0, 0.075, 0, c, 1.12)
    const n = 20
    const at = (k: number) => {
      const a = (k / n) * PI * 2
      const q =
        r * (0.36 + 0.64 * Math.abs(((k / 4 + 0.5) % 1) - 0.5) ** 1.2 * 2)
      return [Math.cos(a) * q, Math.sin(a) * q] as const
    }
    const mid = Array.from({ length: n }, (_, k) => {
      const [x, z] = at(k)
      return b.vert(x * 0.6, 0.06, z * 0.6, c, 1.06)
    })
    const rim = Array.from({ length: n }, (_, k) => {
      const [x, z] = at(k)
      return b.vert(x, 0.004, z, c, 0.78)
    })
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n
      b.tri(top, mid[q], mid[k])
      b.tri(mid[k], mid[q], rim[k])
      b.tri(rim[k], mid[q], rim[q])
    }
  })
}

/** Half a scallop with its ribs. */
export function shell(b: Bag, hue: string, r: number) {
  as(b, KIND.gloss, () =>
    skin(
      b,
      18,
      5,
      (u, v) => {
        const a = mix(-0.25, PI + 0.25, u)
        const q = r * v * (1 + 0.05 * Math.cos(u * PI * 18))
        return [
          Math.cos(a) * q,
          0.01 +
            r * 0.42 * Math.sin(Math.min(1, 1.15 - v) * PI * 0.5) +
            r * 0.05 * Math.cos(u * PI * 18) * v,
          -Math.sin(a) * q + r * 0.4,
        ]
      },
      (u, v) =>
        tone(hue, 0.14 * Math.cos(u * PI * 18) + 0.16 * Math.sin(v * 14)),
      { flip: true },
    ),
  )
}

/** Turrets out of a bucket, with a flag and a moat. */
export function castle(b: Bag, far: boolean) {
  const sand = '#e6bd80'
  as(b, KIND.snow, () => {
    for (const [x, z, r, h] of [
      [0, 0, 0.34, 0.62],
      [0.52, 0.1, 0.2, 0.4],
      [-0.5, 0.14, 0.2, 0.42],
      [0.05, 0.5, 0.18, 0.32],
    ]) {
      lathe(
        b,
        tone(sand, -0.05),
        x,
        0,
        z,
        [
          [r * 1.5, 0],
          [r * 1.08, 0.06],
          [r * 0.9, h],
          [0, h + 0.01],
        ],
        far ? 9 : 22,
      )
      if (!far)
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * PI * 2
          b.box(
            sand,
            x + Math.cos(a) * r * 0.78,
            h + 0.04,
            z + Math.sin(a) * r * 0.78,
            0.09,
            0.09,
            0.08,
            { y: -a },
          )
        }
    }
  })
  as(b, KIND.gloss, () => {
    b.tube('#fffaf2', 0, 0.6, 0, 0.012, 0, 1.05, 0, 0.01, 5)
    b.box('#ff4a5c', 0.12, 0.97, 0, 0.22, 0.14, 0.012)
    // The bucket and the spade.
    lathe(
      b,
      '#2f7fe0',
      0.85,
      0,
      0.62,
      [
        [0.12, 0.02],
        [0.17, 0.3],
        [0.15, 0.3],
        [0.1, 0.06],
        [0, 0.06],
      ],
      far ? 9 : 20,
    )
  })
}

/** Little prints in a row, two and two: a hare, or a deer. */
function prints(b: Bag, hue: string, n: number, hare: boolean) {
  as(b, KIND.snow, () => {
    for (let k = 0; k < n; k++) {
      const z = (k - n / 2) * (hare ? 0.95 : 0.6)
      const x = 1.6 * Math.sin(k * 0.23)
      for (const [u, v, l] of hare
        ? [
            [-0.13, -0.16, 0.13],
            [0.13, -0.16, 0.13],
            [0.02, 0.1, 0.07],
            [-0.03, 0.27, 0.07],
          ]
        : [
            [k % 2 ? 0.12 : -0.12, 0.03, 0.09],
            [k % 2 ? 0.18 : -0.06, 0.03, 0.09],
          ]) {
        const c = ink(hue)
        const mid = b.vert(x + u, 0.012, z + v, c, 0.82)
        const rim = Array.from({ length: 8 }, (_, q) => {
          const a = (q / 8) * PI * 2
          return b.vert(
            x + u + Math.cos(a) * l * 0.5,
            0.016,
            z + v + Math.sin(a) * l,
            c,
            1,
          )
        })
        for (let q = 0; q < 8; q++) b.tri(mid, rim[(q + 1) % 8], rim[q])
      }
    }
  })
}

/** Cones, twigs and red berries under the trees. */
export function twigs(b: Bag, seed: number) {
  as(b, KIND.wood, () => {
    for (let k = 0; k < 5; k++) {
      const a = hash(seed + k) * PI * 2
      const [x, z] = [jit(seed + k * 3) * 0.5, jit(seed + k * 5) * 0.5]
      b.tube(
        k % 2 ? '#6b4a30' : '#8a6340',
        x,
        0.03,
        z,
        0.02,
        x + Math.cos(a) * 0.45,
        0.05,
        z + Math.sin(a) * 0.45,
        0.01,
        5,
      )
    }
  })
  as(b, KIND.gloss, () => {
    for (let k = 0; k < 7; k++)
      ball(
        b,
        '#d8222c',
        jit(seed + k * 11) * 0.4,
        0.04,
        jit(seed + k * 13) * 0.4,
        0.045,
        0.045,
        8,
        5,
      )
  })
  as(b, KIND.wood, () => {
    for (let k = 0; k < 2; k++) {
      const [x, z] = [jit(seed + k * 17) * 0.6, jit(seed + k * 19) * 0.6]
      for (let q = 0; q < 5; q++)
        lathe(
          b,
          tone('#7a5232', 0.1 * jit(q)),
          x,
          0.02 + q * 0.045,
          z,
          [
            [0.05, 0],
            [0.11 - q * 0.017, 0.05],
            [0.02, 0.06],
          ],
          9,
        )
    }
  })
}

/** Ridges that the wind has combed into the sand. */
export function combed(b: Bag, seed: number) {
  as(b, KIND.snow, () => {
    // Alike in height and hue to the sand, so that only low light shows them.
    for (let k = 0; k < 13; k++) {
      const wide =
        2.7 * Math.sin(((k + 1) / 14) * PI) ** 0.6 * (1 + 0.24 * jit(k))
      const z = (k - 6) * 0.27
      const off = jit(k * 3 + seed) * 0.5
      skin(
        b,
        18,
        2,
        (u, v) => {
          const x = (u - 0.5) * 2 * wide + off
          const fade = Math.sin(u * PI) ** 0.5
          return [
            x,
            0.003 + 0.013 * Math.sin(v * PI) * fade,
            z -
              (v - 0.5) * 0.17 * fade +
              0.24 * noise2(x * 0.8 + seed, k * 0.16) +
              0.07 * noise2(x * 2.6, k * 0.5 + seed),
          ]
        },
        (_, v) => (v > 0.4 ? '#ead0a2' : '#dfbf8c'),
      )
    }
  })
}

const kinds = {
  snoqualmie(site: Site, i: number) {
    site.both(i, (b, far) => {
      if (far) return
      spots(site, i, 9, 1.4, 41).forEach((p, k) =>
        drape(b, site, i, p, () => twigs(b, k * 40)),
      )
      spots(site, i, 5, 2.6, 77).forEach((p, k) =>
        drape(b, site, i, p, () => prints(b, '#8f9fce', 9 + k, k % 2 === 0)),
      )
    })
  },
  lindsay(site: Site, i: number) {
    site.both(i, (b, far) => {
      if (far) return
      spots(site, i, 4, 2.4, 13).forEach((p, k) =>
        drape(b, site, i, p, () => prints(b, '#a9b0cc', 9, k % 2 > 0)),
      )
      spots(site, i, 10, 1.1, 29).forEach((p, k) =>
        drape(b, site, i, p, () => {
          // An orange or two that fell off the cart, and green leaves.
          as(b, KIND.gloss, () => {
            for (let q = 0; q < 2 + (k % 3); q++)
              ball(
                b,
                '#ff8a1c',
                jit(k + q) * 0.7,
                0.12,
                jit(k * q) * 0.7,
                0.14,
                0.13,
                14,
                9,
              )
          })
          as(b, KIND.fabric, () => {
            for (let q = 0; q < 6; q++) {
              const [x, z] = [jit(k * 9 + q) * 0.9, jit(k * 7 + q * 3) * 0.9]
              skin(
                b,
                3,
                3,
                (u, v) => [
                  x + (u - 0.5) * 0.17 * Math.sin(v * PI),
                  0.02 + 0.04 * Math.abs(u - 0.5) + 0.03 * v,
                  z - v * 0.26,
                ],
                q % 2 ? '#3f8f3a' : '#66ab44',
              )
            }
          })
        }),
      )
    })
  },
  longbeach(site: Site, i: number) {
    for (const a of [-2.3, 1.7])
      onRim(site, i, spotFor(site, i, a, 2.6), (b, far) => castle(b, far))
    site.both(i, (b, far) => {
      spots(site, i, 4, 1.9, 5).forEach((p, k) =>
        drape(b, site, i, p, () => {
          if (!far) return towel(b, k)
          as(b, KIND.fabric, () =>
            b.box(k % 2 ? '#1fa7a0' : '#ff5f6d', 0, 0.03, 0, 1.1, 0.03, 2),
          )
        }),
      )
      if (far) return
      const shells = () =>
        spots(site, i, 16, 1.1, 61).forEach((p, k) =>
          drape(b, site, i, p, () => {
            if (k % 3 === 0)
              return starfish(b, k % 2 ? '#ff7a4a' : '#ff9ab0', 0.34)
            for (let q = 0; q < 3; q++) {
              const from = b.pos.length
              shell(b, ['#ffe3d6', '#ffb7a6', '#d9c3ff'][(k + q) % 3], 0.17)
              const [x, z] = [jit(k * 3 + q) * 0.6, jit(k * 5 + q) * 0.6]
              b.rework(from, (v) => v.set(v.x + x, v.y, v.z + z))
            }
          }),
        )
      close(b, shells)
      close(b, () =>
        spots(site, i, 11, 2, 91).forEach((p, k) =>
          drape(b, site, i, [p[0], p[1], 0.5 + jit(k) * 0.2], () =>
            combed(b, k),
          ),
        ),
      )
    })
  },
  sanfrancisco(site: Site, i: number) {
    site.both(i, (b, far) => {
      if (far) return
      spots(site, i, 4, 2.4, 19).forEach((p, k) =>
        drape(b, site, i, p, () => prints(b, '#a3a0d6', 8, k % 2 === 0)),
      )
      // Paper streamers from the parade.
      spots(site, i, 9, 1.2, 53).forEach((p, k) =>
        drape(b, site, i, p, () =>
          as(b, KIND.fabric, () => {
            const hue = ['#e8332c', '#ffc93a', '#ff6fa8'][k % 3]
            pipe(
              b,
              hue,
              Array.from({ length: 22 }, (_, q) => {
                const a = q * 0.75
                return [
                  q * 0.08 - 0.9 + Math.cos(a) * 0.12,
                  0.05 + 0.04 * Math.sin(a * 1.7),
                  Math.sin(a) * 0.14,
                ]
              }),
              0.022,
              4,
            )
            for (let q = 0; q < 12; q++)
              b.box(
                ['#ffc93a', '#e8332c', '#3fb8a8', '#fff6e6'][q % 4],
                jit(k * 7 + q),
                0.02,
                jit(k * 5 + q * 3),
                0.09,
                0.012,
                0.06,
                { y: q },
              )
          }),
        ),
      )
    })
  },
}

export function dressGround(town: keyof typeof kinds) {
  return function litter(site: Site, i: number) {
    kinds[town](site, i)
  }
}

/** Beds of flowers in the bends of the crookedest street in the world. */
export function bed(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  k: number,
) {
  const hues = [
    ['#ff5f9a', '#ff9ac0', '#fff0f6'],
    ['#6f7ff0', '#a9b4ff', '#eef0ff'],
    ['#ff8a4a', '#ffd06a', '#fff3d0'],
  ][k % 3]
  as(b, KIND.fabric, () =>
    ball(b, '#3f7f3f', x, y - 0.05, z, 0.98, 0.3, far ? 9 : 26, far ? 4 : 9),
  )
  if (far)
    return as(b, KIND.fabric, () =>
      ball(b, hues[0], x, y + 0.03, z, 0.8, 0.27, 8, 4),
    )
  // Heads of blossom, close together, with a crumb of snow on some.
  for (let q = 0; q < 34; q++) {
    const a = q * 2.4
    const out = Math.sqrt((q + 0.5) / 34) * 0.92
    const high = 0.27 * Math.sqrt(Math.max(0, 1 - out * out))
    const [u, v] = [x + Math.cos(a) * out, z + Math.sin(a) * out]
    as(b, KIND.fabric, () =>
      ball(
        b,
        q % 7 === 3 ? '#66ab44' : hues[(q * 5) % 3],
        u,
        y + high,
        v,
        0.12 + 0.035 * hash(q + k),
        0.075,
        7,
        4,
      ),
    )
    if (q % 6 === 1)
      as(b, KIND.snow, () =>
        ball(b, '#f6f9ff', u, y + high + 0.06, v, 0.11, 0.04, 6, 3),
      )
  }
}
