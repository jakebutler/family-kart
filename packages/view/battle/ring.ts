import * as T from 'three'
import type { ArenaDef } from '../../battle'
import type { Race } from '../../sim'

/** Higher than every wall, so that it is seen from everywhere. */
const HIGH = 11
/** How long one stripe is on the ground, and how high one row of arrows. */
const STRIPE = 3.2

/**
 * The wall of light that closes in at the end. Stripes and arrows run round
 * its foot, it glows where it stands, and thins out toward the top.
 */
export class Ring {
  readonly mesh: T.Mesh<T.CylinderGeometry, T.ShaderMaterial>
  private show = 0
  private r = 0

  constructor(private def: ArenaDef) {
    const { sudden } = def
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        uT: { value: 0 },
        uShow: { value: 0 },
        uRound: { value: 1 },
        uMove: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vAt;
        void main() {
          vUv = uv;
          vec4 at = modelMatrix * vec4(position, 1.0);
          vAt = at.xyz;
          gl_Position = projectionMatrix * viewMatrix * at;
        }`,
      fragmentShader: `
        uniform float uT, uShow, uRound, uMove;
        varying vec2 vUv; varying vec3 vAt;
        void main() {
          float up = vAt.y;
          float along = vUv.x * uRound;
          // A dark and a light stripe at the foot, like the tape of a fence.
          float slant = fract((along - up * 0.9 + uT * 1.6 * uMove) / ${STRIPE.toFixed(1)});
          float soft = fwidth(slant) + 0.02;
          float tape = smoothstep(0.0, soft, slant) * smoothstep(0.5 + soft, 0.5, slant);
          float band = smoothstep(1.25, 1.1, up);
          // Bars of light climb above it and fade.
          float bars = 0.55 + 0.45 * sin(along * 2.6 + sin(uT * 0.7 + along) * 0.7);
          float climb = 0.6 + 0.4 * sin(up * 2.4 - uT * 4.0);
          float veil = pow(clamp(1.0 - up / ${HIGH.toFixed(1)}, 0.0, 1.0), 1.5);
          float foot = exp(-max(up, 0.0) * 2.2);
          float edge = exp(-abs(up - 1.2) * 14.0);
          vec3 c = mix(vec3(1.5, 0.05, 0.22), vec3(1.8, 0.5, 0.06), veil * bars * climb);
          float a = veil * (0.42 + 0.34 * bars * climb);
          c = mix(c, mix(vec3(1.0, 0.1, 0.16), vec3(1.0, 0.93, 0.8), tape), band);
          a = mix(a, 0.85, band);
          c += vec3(1.0, 0.6, 0.25) * (foot * 0.5 + edge * 1.2);
          a = max(a, edge * 0.95);
          // One that is right before the lens does not blind it.
          float near = smoothstep(0.4, 4.0, distance(vAt, cameraPosition));
          a *= uShow * mix(0.25, 1.0, near);
          gl_FragColor = vec4(c * (0.9 + 0.12 * sin(uT * 6.0)), a);
        }`,
    })
    this.mesh = new T.Mesh(
      new T.CylinderGeometry(1, 1, HIGH, 144, 1, true).translate(
        0,
        HIGH / 2 - 0.3,
        0,
      ),
      mat,
    )
    if (sudden.kind === 'close') this.mesh.position.set(sudden.x, 0, sudden.z)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 7
    this.mesh.visible = false
  }

  update(race: Race, t: number, dt: number) {
    const { sudden } = this.def
    const st = race.battle
    const on =
      sudden.kind === 'close' &&
      !!st &&
      st.sudden >= 0 &&
      race.gp?.flow === 'race'
    if (on) this.show = Math.min(1, (st.clock - st.sudden) / 50)
    else this.show *= Math.exp(-dt * 3)
    this.mesh.visible = this.show > 0.02
    if (!this.mesh.visible) return
    // At the end it goes out where it stood.
    if (on) this.r = st.ring
    const { uniforms } = this.mesh.material
    this.mesh.scale.set(this.r, 1, this.r)
    uniforms.uT.value = t
    uniforms.uShow.value = this.show
    // Whole stripes, or there would be a seam.
    uniforms.uRound.value =
      Math.max(1, Math.round((Math.PI * 2 * this.r) / STRIPE)) * STRIPE
    uniforms.uMove.value = 1
    // The scene does not place anything by itself: see `GpWorld`.
    this.mesh.updateMatrixWorld()
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.removeFromParent()
  }
}
