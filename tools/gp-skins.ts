import * as T from 'three'
import {
  LAYERS,
  SKIN_PARS,
  skinsOf,
  SKINS,
  type SkinName,
} from '../packages/view/gp/skins'
import { rush } from '../packages/view/gp/steps'

/** Every surface of skins.ts, lit from the upper left, with its name. */
const params = new URLSearchParams(location.search)
const only = params.get('only') as SkinName | null
const canvas = document.getElementById('screen') as HTMLCanvasElement
const gl = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true })
gl.setSize(innerWidth, innerHeight, false)
const skins = skinsOf(gl, Number(params.get('skin') || 1024))
const began = performance.now()
rush(skins.paint(gl))
gl.getContext().finish()
const names = (Object.keys(SKINS) as SkinName[]).filter(
  (n) => !only || n === only,
)
const HUES: Partial<Record<SkinName, string>> = {
  asphalt: '#6b6f76',
  concrete: '#b9b4a8',
  dirt: '#a8763f',
  lawn: '#5f9a35',
  bark: '#7a5a40',
  planks: '#b07a45',
  wood: '#b98a55',
  paint: '#d8342a',
  brick: '#a8503a',
  plaster: '#e9dcc4',
  rock: '#8d8478',
  sand: '#e4c78f',
  snow: '#f4f8ff',
  brushed: '#c4c8cc',
  panel: '#3f7fb0',
  fabric: '#c9493a',
  cardboard: '#c39a68',
  hedge: '#4f8a2c',
  roof: '#b8603c',
  rubber: '#26262a',
  carpet: '#7a4f9a',
  peel: '#f58a1c',
  candy: '#f58ab8',
  glaze: '#3f9f95',
  thatch: '#d9b75c',
}
const mat = new T.ShaderMaterial({
  vertexShader:
    'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    varying vec2 vAt;
    uniform float uLayer, uMetres;
    uniform vec3 uHue;
    ${SKIN_PARS}
    void main() {
      vec3 at = vec3(vAt * uMetres * SKIN[int(uLayer)].x, uLayer);
      vec4 s = texture(uSkin, at), t = texture(uTone, at);
      if (uLayer > ${LAYERS - 3}.5) { gl_FragColor = vec4(vec3(vAt.y > 0.5 ? (vAt.x > 0.5 ? s.g : s.r) : (vAt.x > 0.5 ? s.a : s.b)), 1.0); return; }
      vec3 n = normalize(vec3(-(s.rg - 0.5) * 2.0 * SKIN[int(uLayer)].y, 1.0));
      vec3 l = normalize(vec3(-0.6, 0.6, 0.62)), v = normalize(vec3((0.5 - vAt) * 0.6, 1.0));
      vec3 c = mix(t.rgb, uHue * t.rgb * 2.0, t.a);
      float a = s.a * s.a, nh = max(0.0, dot(n, normalize(l + v)));
      float d = a * a / (3.1416 * pow(nh * nh * (a * a - 1.0) + 1.0, 2.0));
      vec3 o = c * (0.35 * s.b + 1.0 * max(0.0, dot(n, l))) + vec3(0.04) * d * max(0.0, dot(n, l)) * 0.8;
      gl_FragColor = vec4(o, 1.0);
      #include <colorspace_fragment>
    }`,
  uniforms: {
    uSkin: { value: skins.skin.texture },
    uTone: { value: skins.tone.texture },
    uLayer: { value: 0 },
    uMetres: { value: 1 },
    uHue: { value: new T.Color() },
  },
})
const scene = new T.Scene()
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
quad.frustumCulled = false
scene.add(quad)
const cols = only ? 1 : 7
const rows = Math.ceil(names.length / cols)
const w = innerWidth / cols
const h = innerHeight / rows
gl.setScissorTest(true)
const all = Object.keys(SKINS)
names.forEach((n, i) => {
  const x = (i % cols) * w
  const y = innerHeight - (Math.floor(i / cols) + 1) * h
  gl.setViewport(x, y, w - 4, h - 4)
  gl.setScissor(x, y, w - 4, h - 4)
  mat.uniforms.uLayer.value = all.indexOf(n)
  mat.uniforms.uMetres.value = Number(params.get('metres') || SKINS[n].tile)
  mat.uniforms.uHue.value.set(HUES[n] ?? '#808080')
  gl.render(scene, new T.Camera())
  const tag = document.createElement('b')
  tag.textContent = `${n} ${SKINS[n].tile} m`
  tag.style.cssText = `position:fixed;left:${x + 6}px;top:${innerHeight - y - h + 4}px;font:600 14px sans-serif;color:#fff;text-shadow:0 0 3px #000`
  document.body.append(tag)
})
gl.getContext().finish()
Object.assign(window, { skinsMs: performance.now() - began })
