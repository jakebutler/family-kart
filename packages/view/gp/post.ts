import * as T from 'three'

/** How one pane is finished. */
export type Finishing = {
  exposure: number
  /** 0 is none, 1 is a warm glow around bright things. */
  bloom: number
  saturation: number
  contrast: number
  /** Added to shadows, and multiplied into highlights. */
  lift: T.Color
  gain: T.Color
  vignette: number
  /** Under water the picture sways. */
  wobble: number
  time: number
}

export const blankFinishing = (): Finishing => ({
  exposure: 1,
  bloom: 1,
  saturation: 1,
  contrast: 0,
  lift: new T.Color(0, 0, 0),
  gain: new T.Color(1, 1, 1),
  vignette: 0,
  wobble: 0,
  time: 0,
})

const VERTEX = `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const DECODE = `
vec3 decode(vec3 c) {
  c = max(c, 0.0);
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThan(c, vec3(0.04045))));
}`

/** Four soft fetches, 13 texels wide. The first step keeps only what glares. */
const DOWN = `
varying vec2 vAt;
uniform sampler2D uFrom;
uniform vec2 uStep;
uniform float uFirst;
${DECODE}
vec3 take(vec2 at) {
  vec3 c = min(texture2D(uFrom, at).rgb, vec3(12.0));
  if (uFirst < 0.5) return c;
  c = decode(c);
  float m = max(c.r, max(c.g, c.b));
  float over = max(0.0, m - 0.92);
  // Even out single hot pixels, which would flicker.
  return c * over / (max(m, 0.001) * (1.0 + m * 0.35));
}
void main() {
  vec3 c = take(vAt + uStep * vec2(-1.0, -1.0)) + take(vAt + uStep * vec2(1.0, -1.0))
    + take(vAt + uStep * vec2(-1.0, 1.0)) + take(vAt + uStep * vec2(1.0, 1.0));
  gl_FragColor = vec4(c * 0.25, 1.0);
}`

const UP = `
varying vec2 vAt;
uniform sampler2D uFrom, uFine;
uniform vec2 uStep;
void main() {
  vec3 c = texture2D(uFrom, vAt).rgb * 4.0;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5708;
    vec2 d = vec2(cos(a), sin(a));
    c += texture2D(uFrom, vAt + uStep * d * 1.5).rgb * 2.0;
    c += texture2D(uFrom, vAt + uStep * (d + vec2(-d.y, d.x))).rgb;
  }
  gl_FragColor = vec4(c / 16.0 + texture2D(uFine, vAt).rgb, 1.0);
}`

const FINISH = `
varying vec2 vAt;
uniform sampler2D uFrom, uGlow;
uniform float uExposure, uBloom, uSaturation, uContrast, uVignette, uWobble, uTime;
uniform vec3 uLift, uGain;
${DECODE}
/** Straight up to a point, then an ever gentler slope toward white. */
vec3 shoulder(vec3 c) {
  const float a = 0.62;
  return mix(c, a + (1.0 - a) * (1.0 - exp(-(c - a) / (1.0 - a) * 0.92)), step(a, c));
}
void main() {
  vec2 at = vAt;
  if (uWobble > 0.0)
    at += uWobble * vec2(sin(at.y * 19.0 + uTime * 1.7), cos(at.x * 15.0 + uTime * 1.3))
      * smoothstep(0.0, 0.08, 0.5 - abs(at.x - 0.5)) * smoothstep(0.0, 0.08, 0.5 - abs(at.y - 0.5));
  vec3 c = decode(texture2D(uFrom, at).rgb);
  c += texture2D(uGlow, at).rgb * uBloom;
  c *= uExposure;
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(grey), c, uSaturation), 0.0);
  // Half by the brightest channel, which keeps hues; half by each, which lets
  // fire and lamps burn out to white.
  float top = max(c.r, max(c.g, c.b));
  c = mix(shoulder(c), c * (shoulder(vec3(top)).r / max(top, 0.0001)), 0.55);
  vec2 q = (vAt - 0.5) * vec2(1.0, 0.92);
  c *= 1.0 - uVignette * smoothstep(0.16, 0.62, dot(q, q) * 1.5);
  c = mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThan(c, vec3(0.0031308))));
  c = mix(c, c * c * (3.0 - 2.0 * c), uContrast);
  c = c * uGain + uLift * (1.0 - c);
  // Break up bands in the sky.
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(c + (noise - 0.5) / 255.0, 1.0);
}`

/**
 * Gives each pane its film look. The scene is drawn to a target that can hold
 * more than white, then glare is spread, bright light rolls off gently and the
 * colours are graded. All panes share one target, one after another.
 *
 * The target holds colours in sRGB's curve, past 1 where they glare. Edges then
 * smooth as they do on the screen, and glass, water and haze mix as they would
 * without any of this.
 */
export class Finish {
  private target: T.WebGLRenderTarget
  private down: T.WebGLRenderTarget[]
  private up: T.WebGLRenderTarget[]
  private quad: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private scene = new T.Scene()
  private cam = new T.Camera()
  private first: T.ShaderMaterial
  private wide: T.ShaderMaterial
  private last: T.ShaderMaterial

  static supported(gl: T.WebGLRenderer) {
    return (
      gl.extensions.has('EXT_color_buffer_float') ||
      gl.extensions.has('EXT_color_buffer_half_float')
    )
  }

  /** Bloom takes up to `levels` passes down and one fewer up. */
  constructor(samples: number, levels = 4) {
    this.target = new T.WebGLRenderTarget(4, 4, {
      type: T.HalfFloatType,
      colorSpace: T.SRGBColorSpace,
      samples,
      // Nobody reads the depth again.
      resolveDepthBuffer: false,
    })
    // Three writes a target in linear light unless told it is a screen.
    Object.assign(this.target, { isXRRenderTarget: true })
    const soft = () =>
      new T.WebGLRenderTarget(4, 4, {
        type: T.HalfFloatType,
        depthBuffer: false,
      })
    this.down = Array.from({ length: levels }, soft)
    this.up = Array.from({ length: levels - 1 }, soft)
    const make = (fragmentShader: string, names: string[]) =>
      new T.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        uniforms: Object.fromEntries(
          ['uFrom', 'uStep', ...names].map((n) => [
            n,
            { value: n === 'uStep' ? new T.Vector2() : (0 as unknown) },
          ]),
        ),
      })
    this.first = make(DOWN, ['uFirst'])
    this.wide = make(UP, ['uFine'])
    this.last = make(FINISH, [
      'uGlow',
      'uExposure',
      'uBloom',
      'uSaturation',
      'uContrast',
      'uVignette',
      'uWobble',
      'uTime',
      'uLift',
      'uGain',
    ])
    // One triangle over the screen has no seam.
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    )
    geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    this.quad = new T.Mesh(geo, this.last)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.scene.matrixWorldAutoUpdate = false
  }

  /** Has the driver build all shaders side by side, and waits for them. */
  async ready(gl: T.WebGLRenderer) {
    const wait = [this.first, this.wide, this.last].map((mat) => {
      this.quad.material = mat
      gl.setRenderTarget(mat === this.last ? null : this.down[0])
      return gl.compileAsync(this.scene, this.cam)
    })
    gl.setRenderTarget(null)
    await Promise.all(wait)
  }

  /** Whatever is drawn next lands on this pane's film. */
  begin(gl: T.WebGLRenderer, w: number, h: number) {
    const t = this.target
    if (t.width !== w || t.height !== h) {
      t.setSize(w, h)
      this.down.forEach((d, i) => {
        const k = 4 << i
        d.setSize(Math.max(1, (w / k) | 0), Math.max(1, (h / k) | 0))
        this.up[i]?.setSize(d.width, d.height)
      })
    }
    gl.setRenderTarget(t)
  }

  private pass(
    gl: T.WebGLRenderer,
    mat: T.ShaderMaterial,
    from: T.WebGLRenderTarget,
    to: T.WebGLRenderTarget | null,
    reach: number,
  ) {
    mat.uniforms.uFrom.value = from.texture
    mat.uniforms.uStep.value.set(reach / from.width, reach / from.height)
    this.quad.material = mat
    gl.setRenderTarget(to)
    gl.render(this.scene, this.cam)
  }

  /** Puts the finished pane on the canvas, with `levels` steps of bloom. */
  end(
    gl: T.WebGLRenderer,
    left: number,
    bottom: number,
    w: number,
    h: number,
    f: Finishing,
    levels = this.down.length,
  ) {
    const { up, target } = this
    const down = this.down.slice(0, levels)
    down.forEach((d, i) => {
      this.first.uniforms.uFirst.value = i ? 0 : 1
      this.pass(gl, this.first, i ? down[i - 1] : target, d, 1)
    })
    // Each step up adds the finer glare of its own size.
    let from = down[down.length - 1]
    for (let i = down.length - 2; i >= 0; i--) {
      this.wide.uniforms.uFine.value = down[i].texture
      this.pass(gl, this.wide, from, up[i], 1)
      from = up[i]
    }
    const u = this.last.uniforms
    u.uGlow.value = from.texture
    u.uExposure.value = f.exposure
    u.uBloom.value = f.bloom / down.length
    u.uSaturation.value = f.saturation
    u.uContrast.value = f.contrast
    u.uVignette.value = f.vignette
    u.uWobble.value = f.wobble
    u.uTime.value = f.time
    u.uLift.value = f.lift
    u.uGain.value = f.gain
    gl.setRenderTarget(null)
    gl.setScissor(left, bottom, w, h)
    gl.setViewport(left, bottom, w, h)
    this.pass(gl, this.last, target, null, 1)
  }

  dispose() {
    for (const t of [this.target, ...this.down, ...this.up]) t.dispose()
    for (const m of [this.first, this.wide, this.last]) m.dispose()
    this.quad.geometry.dispose()
  }
}
