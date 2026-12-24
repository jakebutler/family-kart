import type * as T from 'three'

/** Milliseconds to wait for shaders that the driver builds by itself. */
export const PATIENCE = 8000

/**
 * Has the driver build all shaders of a scene side by side, and waits for them.
 * Not for ever: a browser that loses the graphics chip meanwhile never says
 * that they are done, and a race would never begin. Whatever is missing by then
 * is built when it is first drawn.
 */
export function compiled(
  gl: Pick<T.WebGLRenderer, 'compileAsync'>,
  scene: T.Object3D,
  cam: T.Camera,
  patience = PATIENCE,
) {
  return new Promise<void>((done, fail) => {
    const late = setTimeout(done, patience)
    gl.compileAsync(scene, cam)
      .then(() => done(), fail)
      .finally(() => clearTimeout(late))
  })
}
