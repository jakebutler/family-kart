/**
 * Counting needs no picture. Run in a page before anything else: whatever is
 * drawn then costs no time, and three still counts it.
 */
export const blind = () => {
  const gl = WebGL2RenderingContext.prototype
  for (const name of Object.getOwnPropertyNames(gl))
    if (/^(draw(Elements|Arrays|Range)|readPixels)/.test(name))
      gl[name] = () => {}
  // Scenery is drawn in many stretches at once, by an extension.
  const plain = gl.getExtension
  gl.getExtension = function (name) {
    const found = plain.call(this, name)
    if (found && /multi_draw$/i.test(name))
      for (const k of Object.keys(Object.getPrototypeOf(found)))
        if (/^multiDraw/.test(k)) found[k] = () => {}
    return found
  }
}
