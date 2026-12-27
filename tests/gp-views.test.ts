import * as T from 'three'
import { afterEach, describe, expect, it } from 'vitest'
import { look } from '../packages/view/gp/light'
import { NIBBLE } from '../packages/view/gp/motes'
import { Particles } from '../packages/view/gp/particles'
import { Weather } from '../packages/view/gp/weather'
import { dropGrain, sceneryMaterial, Sieve } from '../packages/view/gp/world'

const { fine } = look
afterEach(() => {
  look.fine = fine
  dropGrain()
})

describe('GP outlines before paint', () => {
  it('lends scenery to a scene of its own and gives it back as it was', () => {
    look.fine = true
    const world = new T.Scene()
    const tree = new T.Mesh(new T.BufferGeometry(), sceneryMaterial(true))
    const kart = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial())
    world.add(tree, kart)
    const mine = tree.material
    const sky = new T.Color('#abcdef')
    let drawn = 0
    new Sieve().lend([tree, kart], sky, (scene) => {
      drawn++
      // Only what has an outline, and nothing of it reaches the picture.
      expect(scene.children).toEqual([tree])
      expect(scene.background).toBe(sky)
      expect(tree.material).not.toBe(mine)
      expect((tree.material as T.Material).colorWrite).toBe(false)
    })
    expect(drawn).toBe(1)
    expect(tree.material).toBe(mine)
    expect(tree.parent).toBe(world)
  })

  it('moves leaves in the outline just as in the picture', () => {
    look.fine = true
    for (const kind of [null, 'CLONED', 'CLONE_FADING'] as const) {
      const mat = sceneryMaterial(true, kind) as T.ShaderMaterial
      const mesh = new T.Mesh(new T.BufferGeometry(), mat)
      new Sieve().lend([mesh], null, () => {
        const bare = mesh.material as T.Material as T.ShaderMaterial
        expect(bare.vertexShader).toBe(mat.vertexShader)
        expect(bare.defines).toEqual(mat.defines)
        expect(bare.side).toBe(mat.side)
      })
    }
  })
})

describe('GP effects in four views', () => {
  const thrown = (more: number) => {
    const motes = new Particles(1000, 4)
    motes.more = more
    motes.burst(NIBBLE, 10, 0, 0, 0, 1, 1)
    motes.update(0)
    return (motes.mesh.geometry as T.InstancedBufferGeometry).instanceCount
  }

  it('throws fewer small bits, but never none', () => {
    expect(thrown(4)).toBe(40)
    expect(thrown(2)).toBe(20)
    expect(thrown(1)).toBe(10)
  })

  it('lets a share of the rain fall', () => {
    const weather = new Weather(1000)
    const drops = () =>
      (
        (weather.group.children[0] as T.Mesh)
          .geometry as T.InstancedBufferGeometry
      ).instanceCount
    weather.update(1, 0)
    expect(drops()).toBe(1000)
    weather.share = 0.5
    weather.update(1, 0)
    expect(drops()).toBe(500)
  })
})
