/** Does the processor draw, because there is no graphics chip? */
export const slowChip = (chip: string) =>
  /swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip)

/**
 * Lets the first corner of a triangle give what is flat across it. WebGL takes
 * the last, which Metal cannot do: for each draw with a flat value the browser
 * then rewrites the index first, in the middle of a picture. All three corners
 * agree here, so nothing looks different. Call it again for a new context.
 */
export function firstCorner(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
) {
  const ext = gl.getExtension('WEBGL_provoking_vertex') as {
    provokingVertexWEBGL(mode: number): void
    FIRST_VERTEX_CONVENTION_WEBGL: number
  } | null
  ext?.provokingVertexWEBGL(ext.FIRST_VERTEX_CONVENTION_WEBGL)
}

let slow: boolean | undefined
/** The same for this computer or phone. Without any 3D the answer is yes as well. */
export function drawsSlowly() {
  if (slow !== undefined) return slow
  slow = true
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return slow
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
  slow = slowChip(String(name))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return slow
}

// Read at once: the phone tidies its address up after joining.
const insists =
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('quality')

/**
 * May a page draw drivers in 3D for the menus? Not where the processor would
 * have to do it: the page would not answer meanwhile. `?quality=` insists.
 */
export const picturesCheap = () => insists || !drawsSlowly()
