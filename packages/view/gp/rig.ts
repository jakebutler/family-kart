import * as T from 'three'
import { lit, litDefines, litKey, LIT_LOOP, LIT_PARS, look } from './light'
import { Bag, geometryOf, KIND, KINDS } from './mesh'
import { RICH, RIGGED_VERTEX } from './paint'
import { CASTS } from './shadow'
import { markOf, readBits, type ShownJoints } from './shown'
import { clock, ROUND_FOG } from './world'

const white = new T.Color(1, 1, 1)

const PLACE = `
#include <project_vertex>
vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;`

const PARS = `
uniform float uTime, uShine;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
float sunlit = 1.0, open = 1.0;
vec3 solid = vec3(0.0, 1.0, 0.0);
#include <common>
${LIT_PARS}`

const NORMAL = `
#include <normal_fragment_begin>
solid = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
#ifdef FINE
// Drivers are the heroes: shade never swallows them.
sunlit = mix(0.24, 1.0, sunAt(vPlace, solid) * cloudAt(vPlace.xz));
open = openAt(vPlace + vec3(0.0, 0.5, 0.0));
#endif`

/** Lacquer mirrors the sky; tyres and fur hardly do. */
const COAT = `
#include <aomap_fragment>
reflectedLight.indirectDiffuse += diffuseColor.rgb * lampAt(vPlace, solid);
// After dark a little light of their own keeps drivers easy to find.
reflectedLight.indirectDiffuse += diffuseColor.rgb * uNight * vec3(0.13, 0.12, 0.12);
#ifdef FINE
{
  vec3 back = normalize(cameraPosition - vPlace);
  reflectedLight.indirectDiffuse *= mix(open, 1.0, 0.4) * mix(vec3(1.04, 1.12, 1.26), vec3(1.14), sunlit);
  float top = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  float coat = uShine * (0.12 + 0.88 * smoothstep(0.08, 0.4, top));
  reflectedLight.indirectDiffuse += coatAt(solid, back, sunlit, 46.0) * coat * open;
  float rim = pow(1.0 - clamp(dot(back, solid), 0.0, 1.0), 3.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * uSunHue * sunlit * rim * 0.3;
}
#endif`

/**
 * Draws a jointed model in one call. The model's groups stay behind as an
 * invisible skeleton: animate them as usual, then call `pose`.
 */
export class Rig {
  readonly meshes: T.SkinnedMesh[] = []
  private skeleton: T.Skeleton
  private joints: T.Object3D[] = []
  readonly material: T.MeshLambertMaterial
  /** How much it shines: 0 is fur, 1 is lacquer. */
  readonly shine = { value: 0.12 }
  /** Is everything that nothing outside can see left out? */
  readonly trimmed: boolean = true

  /** `models` share one hierarchy and differ only in how finely it is built. */
  constructor(
    readonly root: T.Object3D,
    models: readonly T.Object3D[] = [root],
    /** The triangles that can be seen from outside. */
    outside?: ShownJoints,
    /** Shades each part by its own normals, instead of in flat facets. */
    smooth = true,
  ) {
    const nodes = models.map(nodesOf)
    if (nodes.some((list) => list.length !== nodes[0].length))
      throw Error('Models of one rig need the same joints.')
    // Only groups that hold something need a bone.
    const used = nodes[0].filter((_, i) =>
      nodes.some((list) => list[i]?.children.some(isPart)),
    )
    const slot = new Map(used.map((o, i) => [nodes[0].indexOf(o), i]))
    this.joints = used
    this.material = new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: !smooth,
      side: T.FrontSide,
    })
    const { fine, lamps } = look
    Object.assign(this.material, { defines: litDefines() })
    this.material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <fog_vertex>',
        ROUND_FOG,
      )
      if (!fine && !lamps) return
      Object.assign(s.uniforms, clock, lit, { uShine: this.shine })
      s.vertexShader = s.vertexShader
        .replace('#include <common>', 'varying vec3 vPlace;\n#include <common>')
        .replace('#include <project_vertex>', PLACE)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', PARS)
        .replace('#include <normal_fragment_begin>', NORMAL)
        .replace('#include <lights_fragment_begin>', LIT_LOOP)
        .replace('#include <aomap_fragment>', COAT)
    }
    this.material.customProgramCacheKey = () => 'gp-rig' + litKey()
    this.skeleton = new T.Skeleton(
      used as unknown as T.Bone[],
      used.map(() => new T.Matrix4()),
    )
    this.skeleton.computeBoneTexture()
    // `pose` fills the bones once a frame. Do not repeat it for each pane.
    const fill = this.skeleton.update.bind(this.skeleton)
    this.skeleton.update = () => {}
    this.fill = fill
    // Whatever pens drew has a material for each corner, like the scenery.
    const rich =
      fine &&
      nodes[0].some((o) =>
        o.children.some(
          (m) => isPart(m) && (m as Part).geometry.hasAttribute('fx'),
        ),
      )
    for (const list of nodes) {
      const ends: number[] = []
      const geo = bake(list, slot, ends, smooth || rich, rich)
      this.trimmed = trim(geo, ends, outside) && this.trimmed
      this.ends.push(ends)
      const mesh = new T.SkinnedMesh(geo, rich ? richPaint() : this.material)
      mesh.bindMode = T.DetachedBindMode
      mesh.bind(this.skeleton, new T.Matrix4())
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.visible = false
      mesh.layers.enable(CASTS)
      this.meshes.push(mesh)
    }
    for (const list of nodes)
      for (const node of list)
        for (const part of [...node.children])
          if (isPart(part)) part.removeFromParent()
  }

  private fill: () => void
  /** Where each joint's triangles end in each model's index. */
  private ends: number[][] = []

  /** Copies the skeleton to the GPU's bones. Hidden groups shrink to nothing. */
  pose() {
    this.root.updateMatrixWorld(true)
    let last = 0
    this.joints.forEach((j, i) => {
      if (shown(j)) last = i
      else j.matrixWorld.makeScale(0, 0, 0)
    })
    this.fill()
    // Hidden joints at the end of the list, such as a folded glider, are left
    // out of the draw.
    this.meshes.forEach((m, i) => {
      m.geometry.setDrawRange(0, this.ends[i][last])
    })
  }

  /** Shows one of the models, or none. Distant ones need cast no shadow. */
  show(level: number, casts = true) {
    this.meshes.forEach((m, i) => {
      m.visible = i === level
      if (casts) m.layers.enable(CASTS)
      else m.layers.disable(CASTS)
    })
  }

  addTo(scene: T.Object3D) {
    for (const m of this.meshes) scene.add(m)
    return this
  }
}

let rich: T.ShaderMaterial | null = null
let richKey = ''
/** The surfaces of the scenery, on something that moves. */
function richPaint() {
  const key = litKey()
  if (rich && key === richKey) return rich
  richKey = key
  rich = new T.ShaderMaterial({
    vertexShader: RIGGED_VERTEX,
    fragmentShader: RICH,
    defines: { ...litDefines(), RIGGED: '' },
    uniforms: { ...clock, ...lit },
  })
  return rich
}

type Part = T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>

function shown(o: T.Object3D | null) {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}

function isPart(o: T.Object3D) {
  if (!(o instanceof T.Mesh)) return false
  // Blob shadows are drawn elsewhere.
  return !(o.material as T.Material).transparent
}

function nodesOf(root: T.Object3D) {
  const out: T.Object3D[] = []
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) out.push(o)
  })
  return out
}

/** `fx` of a shape that no pen drew. */
const PLAIN = [0, 128, Math.round((KIND.gloss / KINDS) * 255), 0]

function bake(
  nodes: T.Object3D[],
  slot: Map<number, number>,
  ends: number[],
  smooth: boolean,
  rich: boolean,
) {
  let verts = 0
  let count = 0
  const parts: [Part, number][] = []
  nodes.forEach((node, i) => {
    for (const m of node.children) {
      if (!isPart(m)) continue
      const mesh = m as Part
      parts.push([mesh, slot.get(i)!])
      if (smooth && !mesh.geometry.hasAttribute('normal')) {
        mesh.geometry = mesh.geometry.toNonIndexed()
        mesh.geometry.computeVertexNormals()
      }
      const n = mesh.geometry.getAttribute('position').count
      verts += n
      count += mesh.geometry.index ? mesh.geometry.index.count : n
    }
  })
  const pos = new Float32Array(verts * 3)
  const col = new Float32Array(verts * 3)
  const nor = smooth ? new Float32Array(verts * 3) : null
  // What pens know of each corner: see `fx` and `turned` in mesh.ts.
  const fx = rich ? new Uint8Array(verts * 4) : null
  const turned = rich ? new Int8Array(verts * 4) : null
  const turn = new T.Matrix3()
  const bone = new Uint8Array(verts * 4)
  const weight = new Uint8Array(verts * 4)
  const idx = verts > 65535 ? new Uint32Array(count) : new Uint16Array(count)
  const v = new T.Vector3()
  let at = 0
  let end = 0
  for (const [mesh, b] of parts) {
    const g = mesh.geometry
    const p = g.getAttribute('position')
    const c = g.getAttribute('color')
    const mat = mesh.material
    const flat = mat.color ?? white
    mesh.updateMatrix()
    turn.getNormalMatrix(mesh.matrix)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix)
      v.toArray(pos, (at + i) * 3)
      if (nor)
        v.fromBufferAttribute(g.getAttribute('normal'), i)
          .applyNormalMatrix(turn)
          .toArray(nor, (at + i) * 3)
      if (c && mat.vertexColors) {
        col[(at + i) * 3] = c.getX(i)
        col[(at + i) * 3 + 1] = c.getY(i)
        col[(at + i) * 3 + 2] = c.getZ(i)
      } else flat.toArray(col, (at + i) * 3)
      if (fx && turned) {
        const f = g.getAttribute('fx')
        const w = g.getAttribute('turned')
        const k = (at + i) * 4
        for (let j = 0; j < 4; j++)
          fx[k + j] = f ? Math.round(f.getComponent(i, j) * 255) : PLAIN[j]
        // Down here a corner is on something that moves, not under water.
        if (fx[k + 3] < 128) fx[k + 3] = 0
        for (let j = 0; j < 3; j++)
          turned[k + j] = Math.round(nor![(at + i) * 3 + j] * 127)
        turned[k + 3] = w ? Math.round(w.getComponent(i, 3) * 127) : 0
      }
      bone[(at + i) * 4] = b
      weight[(at + i) * 4] = 255
    }
    const n = g.index ? g.index.count : p.count
    const flip = mesh.matrix.determinant() < 0
    for (let i = 0; i < n; i += 3) {
      const a = at + (g.index ? g.index.getX(i) : i)
      const d = at + (g.index ? g.index.getX(i + 1) : i + 1)
      const e = at + (g.index ? g.index.getX(i + 2) : i + 2)
      idx[end++] = a
      idx[end++] = flip ? e : d
      idx[end++] = flip ? d : e
    }
    at += p.count
    ends[b] = end
  }
  for (let i = 0; i < slot.size; i++) ends[i] ??= ends[i - 1] ?? 0
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  if (nor) geo.setAttribute('normal', new T.BufferAttribute(nor, 3))
  if (fx && turned) {
    geo.setAttribute('fx', new T.BufferAttribute(fx, 4, true))
    geo.setAttribute('turned', new T.BufferAttribute(turned, 4, true))
  }
  geo.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(weight, 4, true))
  geo.setIndex(new T.BufferAttribute(idx, 1))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), Infinity)
  return geo
}

/** Leaves out the triangles that nothing outside can see. */
function trim(geo: T.BufferGeometry, ends: number[], shown?: ShownJoints) {
  if (!shown) return false
  const index = geo.index!.array
  const kept: number[] = []
  let whole = true
  let from = 0
  ends.forEach((to, joint) => {
    const bits = shown[markOf(pointsOf(geo, from, to))]
    const flags = readBits(bits, (to - from) / 3)
    whole &&= !!flags || from === to
    for (let i = from; i < to; i += 3)
      if (!flags || flags[(i - from) / 3])
        kept.push(index[i], index[i + 1], index[i + 2])
    from = to
    ends[joint] = kept.length
  })
  geo.setIndex(
    new T.BufferAttribute(
      index instanceof Uint32Array
        ? Uint32Array.from(kept)
        : Uint16Array.from(kept),
      1,
    ),
  )
  return whole
}

/** The corners of a stretch of triangles, one after the other. */
export function pointsOf(geo: T.BufferGeometry, from: number, to: number) {
  const index = geo.index!.array
  const at = geo.getAttribute('position').array
  const points = new Float32Array((to - from) * 3)
  for (let i = from; i < to; i++)
    for (let c = 0; c < 3; c++)
      points[(i - from) * 3 + c] = at[index[i] * 3 + c]
  return points
}

const paint = new T.MeshLambertMaterial({ vertexColors: true })

/** A joint with its shape. Glowing paint is stored brighter than white. */
export function joint(
  parent: T.Object3D | null,
  x: number,
  y: number,
  z: number,
  draw?: (b: Bag) => void,
) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  if (!draw) return g
  const bag = new Bag()
  draw(bag)
  // Rich paint glows by itself.
  for (let i = 0; !look.fine && i < bag.fx.length; i += 4) {
    const glow = (bag.fx.raw[i + 3] - 0.5) * 2
    if (glow <= 0) continue
    for (let c = 0; c < 3; c++) bag.col.raw[(i / 4) * 3 + c] *= 1 + glow * 1.6
  }
  g.add(new T.Mesh(geometryOf([bag]), paint))
  return g
}
