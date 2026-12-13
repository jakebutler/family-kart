import * as T from 'three'
import type { Kart } from '../sim'

// One small reusable burst per car. Parent it to the kart so occlusion,
// instant replay and every camera see the same contact.
export function sideSparks(body: T.Group) {
  const flash = new T.Group()
  body.add(flash)
  const gold = new T.MeshBasicMaterial({ color: 0xffd332 })
  const white = new T.MeshBasicMaterial({ color: 0xfffddd })
  const shard = new T.OctahedronGeometry(1)
  const bits = Array.from({ length: 7 }, (_, i) => {
    const mesh = new T.Mesh(shard, i % 2 ? gold : white)
    flash.add(mesh)
    return mesh
  })
  return (tick: number, k: Kart) => {
    const b = k.bump
    const age = b ? (tick - b.tick) / 18 : 1
    flash.visible = !!b && age >= 0 && age < 1
    if (!b || !flash.visible) return 0
    const strength = 0.35 + 0.65 * b.force
    flash.position.set(b.side * 0.91, 0.28, 0)
    bits.forEach((bit, i) => {
      const a = i * 2.39
      const speed = 0.72 + strength * (i % 3) * 0.4
      bit.position.set(
        b.side * age * 0.24,
        0.08 + age * (1.85 + Math.cos(a)) - 1.65 * age * age,
        Math.sin(a) * age * speed + age * 0.52,
      )
      const s = (1 - age) * strength
      bit.scale.set(0.068 * s, 0.214 * s, 0.064 * s)
      bit.rotation.set(a + age * 3, 0.1, 0.3)
    })
    return b.side * strength * (1 - age) * Math.sin(age * 7.2)
  }
}
