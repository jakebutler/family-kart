import type * as T from 'three'
import { describe, expect, it } from 'vitest'
import { compiled } from '../packages/view/gp/compile'

const [scene, cam] = [{} as T.Scene, {} as T.Camera]
const says = (answer: Promise<T.Object3D>) =>
  ({ compileAsync: () => answer }) as unknown as T.WebGLRenderer

describe('waiting for shaders', () => {
  it('goes on as soon as they are done', async () => {
    const from = performance.now()
    await compiled(says(Promise.resolve(scene)), scene, cam, 5000)
    expect(performance.now() - from).toBeLessThan(2000)
  })
  it('goes on without a browser that never answers', async () => {
    await compiled(says(new Promise(() => {})), scene, cam, 30)
  })
  it('passes on what went wrong', async () => {
    const wrong = says(Promise.reject(Error('No')))
    await expect(compiled(wrong, scene, cam)).rejects.toThrow('No')
  })
})
