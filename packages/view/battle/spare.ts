import * as T from 'three'
import type { ArenaDef } from '../../battle'
import type { Race } from '../../sim'

const HIGH = 15

/** A soft column of light that is seen over every wall. */
function column() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uShow: { value: 1 } },
    vertexShader: `
      varying vec2 vUv; varying float vRim;
      void main() {
        vUv = uv;
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vRim = abs(dot(n, normalize(at.xyz)));
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform float uT, uShow; varying vec2 vUv; varying float vRim;
      void main() {
        float up = 1.0 - vUv.y;
        float wave = 0.75 + 0.25 * sin(vUv.y * 34.0 - uT * 5.0);
        float a = pow(up, 1.6) * vRim * vRim * wave * uShow;
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.22) * a * 0.85, a);
      }`,
  })
  const mesh = new T.Mesh(
    new T.CylinderGeometry(0.95, 1.25, HIGH, 32, 1, true).translate(
      0,
      HIGH / 2,
      0,
    ),
    mat,
  )
  mesh.renderOrder = 8
  return { mesh, mat }
}

/** The spare balloon that hangs over an item box until somebody has it. */
export class Spare {
  readonly root = new T.Group()
  private balloon: T.Group
  private light = column()
  private show = 0
  private at = -1

  constructor(private def: ArenaDef) {
    const skin = new T.MeshPhysicalMaterial({
      color: '#ffc21a',
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: '#ff9d00',
      emissiveIntensity: 0.35,
    })
    // Round above, narrow below, as a balloon hangs.
    const points: T.Vector2[] = []
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI
      const low = Math.max(0, -Math.cos(a))
      points.push(
        new T.Vector2(
          Math.sin(a) * 0.72 * (1 - 0.16 * low),
          -Math.cos(a) * (0.82 + 0.16 * low),
        ),
      )
    }
    const body = new T.Mesh(new T.LatheGeometry(points, 36), skin)
    const knot = new T.Mesh(new T.ConeGeometry(0.14, 0.2, 14), skin)
    knot.position.y = -1.04
    const ribbon = new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          [0, 1, 2, 3, 4].map(
            (i) =>
              new T.Vector3(
                Math.sin(i * 1.9) * 0.09,
                -1.1 - i * 0.24,
                Math.cos(i * 1.7) * 0.07,
              ),
          ),
        ),
        20,
        0.022,
        6,
      ),
      new T.MeshStandardMaterial({ color: '#fff6dd', roughness: 0.6 }),
    )
    this.balloon = new T.Group()
    this.balloon.add(body, knot, ribbon)
    this.root.add(this.balloon, this.light.mesh)
    this.root.visible = false
  }

  update(race: Race, t: number, dt: number) {
    const at = race.battle?.spare.at ?? -1
    if (at >= 0) this.at = at
    this.show += ((at >= 0 ? 1 : 0) - this.show) * Math.min(1, dt * 7)
    this.root.visible = this.show > 0.02 && this.at >= 0
    if (!this.root.visible) return
    const box = this.def.boxes[this.at]
    this.root.position.set(box.x, box.y, box.z)
    const { balloon, light } = this
    balloon.position.y = 3.1 + 0.16 * Math.sin(t * 2.1)
    balloon.rotation.set(
      0.09 * Math.sin(t * 1.3),
      t * 0.9,
      0.09 * Math.cos(t * 1.7),
    )
    balloon.scale.setScalar(this.show * (1 + 0.05 * Math.sin(t * 6)))
    light.mat.uniforms.uT.value = t
    light.mat.uniforms.uShow.value = this.show
    // The scene does not place anything by itself: see `GpWorld`.
    this.root.updateMatrixWorld(true)
  }

  dispose() {
    this.root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      o.geometry.dispose()
      ;(o.material as T.Material).dispose()
    })
    this.root.removeFromParent()
  }
}
