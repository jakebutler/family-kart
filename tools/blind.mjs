/**
 * Counting needs no picture. Run in a page before anything else: whatever is
 * drawn then costs no time, and three still counts it.
 */
export const blind = () => {
  const gl = WebGL2RenderingContext.prototype
  for (const name of Object.getOwnPropertyNames(gl))
    if (/^(draw(Elements|Arrays|Range)|readPixels)/.test(name))
      gl[name] = () => {}
}
