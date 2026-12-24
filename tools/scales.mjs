/**
 * Runs in the page before anything else. Notes how many things WebGL keeps, and
 * how many bytes they take, in `window.scales`.
 */
export function scales() {
  const gl = WebGL2RenderingContext.prototype
  const kept = new Map()
  const bound = new Map()
  const sum = { buffer: 0, texture: 0, target: 0 }
  const keep = (thing, part, kind, bytes) => {
    if (!thing) return
    const parts = kept.get(thing) ?? new Map()
    kept.set(thing, parts)
    sum[kind] += bytes - (parts.get(part)?.[1] ?? 0)
    parts.set(part, [kind, bytes])
  }
  const wrap = (name, after) => {
    const plain = gl[name]
    gl[name] = function (...a) {
      const out = plain.apply(this, a)
      after(this, a, out)
      return out
    }
  }
  wrap('bindBuffer', (_, [at, b]) => bound.set(at, b))
  wrap('bufferData', (_, [at, data]) =>
    keep(
      bound.get(at),
      0,
      'buffer',
      typeof data === 'number' ? data : data.byteLength,
    ),
  )
  let unit = 0
  const units = new Map()
  wrap('activeTexture', (_, [u]) => (unit = u))
  wrap('bindTexture', (_, [at, t]) => units.set(unit + ':' + at, t))
  const wide = (format, type) =>
    ({
      [0x8058]: 4,
      [0x8c43]: 4,
      [0x881a]: 8,
      [0x8814]: 16,
      [0x81a6]: 4,
      [0x81a5]: 2,
      [0x88f0]: 4,
      [0x8cac]: 4,
      [0x8229]: 1,
      [0x822d]: 2,
      [0x822f]: 4,
      [0x822e]: 4,
    })[format] ?? (type === 0x140b ? 8 : 4)
  const face = (at) => (at >= 0x8515 && at <= 0x851a ? 0x8513 : at)
  wrap('texStorage2D', (_, [at, levels, format, w, h]) => {
    let bytes = 0
    for (let i = 0; i < levels; i++)
      bytes += Math.max(1, w >> i) * Math.max(1, h >> i) * wide(format)
    keep(units.get(unit + ':' + at), 0, 'texture', bytes)
  })
  // Arrays, such as the surfaces of skins.ts.
  wrap('texStorage3D', (_, [at, levels, format, w, h, deep]) => {
    let bytes = 0
    for (let i = 0; i < levels; i++)
      bytes += Math.max(1, w >> i) * Math.max(1, h >> i) * deep * wide(format)
    keep(units.get(unit + ':' + at), 0, 'texture', bytes)
  })
  wrap('texImage3D', (_, [at, level, format, w, h, deep, , , type]) =>
    keep(
      units.get(unit + ':' + at),
      at + '.' + level,
      'texture',
      w * h * deep * wide(format, type),
    ),
  )
  wrap('texImage2D', (_, a) => {
    const [at, level, format] = a
    const thing = units.get(unit + ':' + face(at))
    const [w, h, type] =
      a.length > 6
        ? [a[3], a[4], a[7]]
        : [a[5]?.width ?? 0, a[5]?.height ?? 0, a[4]]
    keep(thing, at + '.' + level, 'texture', w * h * wide(format, type))
  })
  wrap('generateMipmap', (_, [at]) => {
    const thing = units.get(unit + ':' + at)
    const base = kept.get(thing)?.get(at + '.0')
    if (base) keep(thing, 'mips', 'texture', Math.round(base[1] / 3))
  })
  let render = null
  wrap('bindRenderbuffer', (_, [, r]) => (render = r))
  wrap('renderbufferStorage', (_, [, format, w, h]) =>
    keep(render, 0, 'target', w * h * wide(format)),
  )
  wrap('renderbufferStorageMultisample', (_, [, n, format, w, h]) =>
    keep(render, 0, 'target', Math.max(1, n) * w * h * wide(format)),
  )
  const drop = (_, [thing]) => {
    for (const [kind, bytes] of kept.get(thing)?.values() ?? [])
      sum[kind] -= bytes
    kept.delete(thing)
  }
  for (const name of ['deleteBuffer', 'deleteTexture', 'deleteRenderbuffer'])
    wrap(name, drop)
  // Counted only, for finding what is never let go.
  const count = {}
  for (const kind of [
    'Buffer',
    'Texture',
    'Renderbuffer',
    'Framebuffer',
    'VertexArray',
    'Program',
    'Shader',
  ]) {
    count[kind] = 0
    wrap('create' + kind, () => count[kind]++)
    wrap('delete' + kind, (_, [thing]) => {
      if (thing) count[kind]--
    })
  }
  window.scales = sum
  // The largest things, to see where it all goes.
  const names = new WeakMap()
  wrap('texStorage2D', (_, [at, , format, w, h]) =>
    names.set(units.get(unit + ':' + at), `${w}x${h} ${format.toString(16)}`),
  )
  wrap('texStorage3D', (_, [at, , format, w, h, deep]) =>
    names.set(
      units.get(unit + ':' + at),
      `${w}x${h}x${deep} ${format.toString(16)}`,
    ),
  )
  window.largest = (kind, n = 20) =>
    [...kept]
      .map(([thing, parts]) => {
        let bytes = 0
        for (const [k, b] of parts.values()) if (k === kind) bytes += b
        return [Math.round(bytes / 1048576), names.get(thing) ?? '']
      })
      .sort((a, b) => b[0] - a[0])
      .slice(0, n)
  window.things = count
}
