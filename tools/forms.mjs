/**
 * Notes in which forms each shader is used. Run in a page before anything
 * else. A graphics driver finishes a shader only when something is drawn with
 * it, once for each way to blend and to mask it and for each kind of picture
 * that it goes into. `window.forms.seen` has every form, in order, and
 * `window.forms.fresh` those since it was emptied last.
 */
export const forms = () => {
  const gl = WebGL2RenderingContext.prototype
  const all = (window.forms = { seen: new Map(), fresh: [] })
  const names = new WeakMap()
  const formats = new WeakMap()
  const states = new WeakMap()
  let count = 0
  const of = (ctx) => {
    let s = states.get(ctx)
    if (!s)
      states.set(
        ctx,
        (s = {
          on: new Set(),
          unit: 0,
          units: new Map(),
          mask: 'true,true,true,true',
          deep: true,
          blend: '',
          sum: '',
          program: null,
          frame: null,
          buffer: null,
        }),
      )
    return s
  }
  const parts = new WeakMap()
  const after = (name, note) => {
    const real = gl[name]
    gl[name] = function (...a) {
      const out = real.apply(this, a)
      note(of(this), a, out, this)
      return out
    }
  }
  after('createProgram', (s, a, program) => names.set(program, ++count))
  after('shaderSource', (s, [shader, text]) => {
    const kind = /SHADER_TYPE (\w+)/.exec(text)?.[1] ?? ''
    const name = /SHADER_NAME (\S+)/.exec(text)?.[1] ?? ''
    parts.set(shader, `${kind} ${name}`.trim())
  })
  after('attachShader', (s, [program, shader]) => {
    if (parts.get(shader)) names.set(program, `${count} ${parts.get(shader)}`)
  })
  after('useProgram', (s, [program]) => (s.program = program))
  after('enable', (s, [what]) => s.on.add(what))
  after('disable', (s, [what]) => s.on.delete(what))
  after('colorMask', (s, a) => (s.mask = a.map(Boolean).join()))
  after('depthMask', (s, [on]) => (s.deep = !!on))
  after('blendFunc', (s, a) => (s.blend = [...a, ...a].join()))
  after('blendFuncSeparate', (s, a) => (s.blend = a.join()))
  after('blendEquation', (s, [a]) => (s.sum = `${a},${a}`))
  after('blendEquationSeparate', (s, a) => (s.sum = a.join()))
  after('activeTexture', (s, [unit]) => (s.unit = unit))
  after('bindTexture', (s, [, map]) => s.units.set(s.unit, map))
  for (const name of ['texStorage2D', 'texStorage3D', 'texImage2D'])
    after(name, (s, a) => {
      const map = s.units.get(s.unit)
      if (map) formats.set(map, a[2])
    })
  after('bindRenderbuffer', (s, [, buffer]) => (s.buffer = buffer))
  after(
    'renderbufferStorage',
    (s, a) => s.buffer && formats.set(s.buffer, a[1]),
  )
  after(
    'renderbufferStorageMultisample',
    (s, a) => s.buffer && formats.set(s.buffer, `${a[2]}x${a[1]}`),
  )
  const held = new WeakMap()
  const hold = (s, spot, what) => {
    if (!s.frame) return
    const list = held.get(s.frame) ?? {}
    list[spot] = what
    held.set(s.frame, list)
  }
  after('bindFramebuffer', (s, [target, frame], out, ctx) => {
    if (target !== ctx.READ_FRAMEBUFFER) s.frame = frame
  })
  after('framebufferTexture2D', (s, a) => hold(s, a[1], a[3]))
  after('framebufferTextureLayer', (s, a) => hold(s, a[1], a[2]))
  after('framebufferRenderbuffer', (s, a) => hold(s, a[1], a[3]))
  for (const name of [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'drawRangeElements',
  ])
    after(name, (s, a, out, ctx) => {
      const into = s.frame
        ? Object.entries(held.get(s.frame) ?? {})
            .map(([, what]) => (what && formats.get(what)) ?? '')
            .join('+')
        : 'screen'
      const form = [
        names.get(s.program),
        s.on.has(ctx.BLEND) ? `blend ${s.blend}/${s.sum}` : 'solid',
        s.mask === 'true,true,true,true' ? '' : `mask ${s.mask}`,
        s.on.has(ctx.SAMPLE_ALPHA_TO_COVERAGE) ? 'hair' : '',
        s.on.has(ctx.DEPTH_TEST) ? (s.deep ? 'deep' : 'over') : 'flat',
        `into ${into}`,
      ]
        .filter(Boolean)
        .join(', ')
      const n = all.seen.get(form)
      all.seen.set(form, (n ?? 0) + 1)
      if (!n) all.fresh.push(form)
    })
}
