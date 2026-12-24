import * as T from 'three'
import { lit } from './light'
import { ease } from './mesh'
import type { Finish, Finishing } from './post'
import type { SkyMix } from './sky'
import { clock } from './world'

/** Sun and sky as lamps for three, and as uniforms for every shader. */
export class Daylight {
  readonly hemi = new T.HemisphereLight()
  readonly sun = new T.DirectionalLight()
  private low = 0

  /** With true `shadows` the sun is stronger and the shade deeper. */
  constructor(
    private mix: SkyMix,
    private shadows: boolean,
  ) {}

  /** Call when the sky has changed. */
  refresh() {
    const { mix, hemi, sun } = this
    hemi.color.copy(mix.hemiSky)
    hemi.groundColor.copy(mix.hemiGround)
    sun.color.copy(mix.sun)
    sun.position.copy(mix.dir).multiplyScalar(100)
    sun.updateMatrixWorld()
    clock.uRain.value = Math.max(mix.rain, mix.wet)
    clock.uSky.value.copy(mix.horizon)
    lit.uNight.value = mix.night
    lit.uLamps.value = Math.max(mix.night, mix.lamps)
    lit.uFrost.value = mix.frost
    lit.uSunDir.value.copy(mix.dir)
    lit.uSunHue.value
      .copy(mix.sun)
      .multiplyScalar((mix.sunPower * (this.shadows ? 1.6 : 1)) / Math.PI)
    lit.uZenith.value.copy(mix.zenith)
    lit.uEarth.value.copy(mix.hemiGround)
    lit.uCloud.value.copy(mix.cloud)
    // Rain clouds soften every shadow, and so does the glow of a low sun.
    this.low = (1 - ease(0.2, 0.55, mix.dir.y)) * (1 - mix.night)
    lit.uCast.value = (1 - 0.62 * mix.rain) * (1 - 0.22 * this.low)
    // Air glows round the sun: a little by day, far more when it is low.
    lit.uHazeAt.value.z =
      (0.05 + 0.2 * this.low) * (1 - 0.7 * mix.rain) * (1 - 0.6 * mix.night)
  }

  /** Without the film finish, light itself must do what `exposure` would. */
  private get plain() {
    return this.mix.exposure * (1 + 0.3 * this.mix.night)
  }

  /** Strength of the light from the sky, above water. */
  get skyPower() {
    const share = this.shadows ? 0.86 + 0.22 * this.low : this.plain
    return this.mix.hemiPower * share
  }

  /** Sets the power for one pane. Less of the sun gets through water. */
  power(under: boolean) {
    const { mix, shadows } = this
    const sun = shadows ? 1.6 : this.plain
    this.hemi.intensity = under ? mix.hemiPower * 0.92 : this.skyPower
    // The same for shaders that do their own light: what matt white returns.
    const k = this.hemi.intensity / Math.PI
    lit.uAbove.value.copy(mix.hemiSky).multiplyScalar(k)
    lit.uBelow.value.copy(mix.hemiGround).multiplyScalar(k * 0.8)
    // A dome of this sky would light a flat, white stone this much.
    const light = (c: T.Color) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b
    const puff = mix.cover * 0.6
    const dome =
      (light(mix.zenith) * 0.55 + light(mix.horizon) * 0.45) * (1 - puff) +
      light(mix.cloud) * puff
    lit.uEnvGain.value = T.MathUtils.clamp(
      light(lit.uAbove.value) / Math.max(0.01, dome),
      0.7,
      3,
    )
    lit.uAside.value
      .copy(mix.hemiSky)
      .lerp(mix.sun, 0.5)
      .multiplyScalar(k * (0.08 + 0.24 * this.low) * (1 - 0.6 * mix.rain))
    this.sun.intensity = mix.sunPower * (under ? 0.5 : 1) * sun
  }

  /** What the air does with the sun, above water. */
  breeze(f: Finish) {
    const { mix } = this
    const sun = mix.dust * (1 - 0.85 * mix.rain) * (1 - 0.8 * mix.night)
    // Clean air, as in a room with a hundred lamps, does not glow round them.
    const glow = 0.02 * mix.night * Math.min(1, mix.dust)
    f.breeze((0.005 + 0.007 * this.low) * sun, 90, 0.03, glow)
  }

  /** How the finished picture should look in this weather. */
  grade(f: Finishing, under: boolean) {
    const { mix } = this
    f.exposure = mix.exposure * (under ? 1.16 : 1.04)
    f.bloom = mix.bloom * (under ? 1.5 : 1)
    f.saturation = mix.saturation * (1.08 - 0.13 * mix.night)
    // A night has real blacks, or it is only a blue day.
    f.contrast = 0.1 + 0.3 * mix.night
    f.vignette = 0.12 + 0.16 * mix.night + (under ? 0.12 : 0)
    f.gain.copy(mix.gain)
    f.lift.copy(mix.lift).multiplyScalar(1 - 0.7 * mix.night)
  }
}
