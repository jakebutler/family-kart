import * as T from 'three'
import { FIRST_CREW } from '../../contracts/crew'
import { season } from '../../contracts/holiday'
import type { GpKart } from '../../gp/types'
import type { Race } from '../../sim'
import { buildGpKart, type KartView, poseKart } from './karts'
import { canvasTex } from './mesh'
import type { RoadSurface } from './surface'

/** A see-through kart that repeats an earlier run. */
export class GpGhost {
  private view: KartView
  private look: number
  private depth = new T.MeshBasicMaterial({
    colorWrite: false,
    // Behind the surface itself, which is drawn on top of it.
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 2,
  })
  private fade = { value: 1 }
  private solid: T.SkinnedMesh
  private tag: T.Sprite
  private label = ''

  constructor(
    private scene: T.Scene,
    look: number,
    phone: boolean,
  ) {
    this.look = look
    this.view = buildGpKart(look, phone, season.on)
    const { rig } = this.view
    const mat = rig.material
    mat.transparent = true
    mat.depthWrite = false
    const before = mat.onBeforeCompile
    mat.onBeforeCompile = (s, renderer) => {
      before.call(mat, s, renderer)
      s.uniforms.uFade = this.fade
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', 'uniform float uFade;\n#include <common>')
        .replace(
          '#include <opaque_fragment>',
          `float edge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.6);
outgoingLight = mix(outgoingLight * 1.1, vec3(0.62, 0.92, 1.0), 0.42 + 0.5 * edge);
diffuseColor.a = uFade * (0.34 + 0.6 * edge);
#include <opaque_fragment>`,
        )
    }
    mat.customProgramCacheKey = () => 'gp-ghost'
    // Only the nearest surface shows, not the seat through the door.
    const shape = rig.meshes[0]
    this.solid = new T.SkinnedMesh(shape.geometry, this.depth)
    this.solid.bindMode = T.DetachedBindMode
    this.solid.bind(shape.skeleton, new T.Matrix4())
    this.solid.frustumCulled = false
    this.solid.matrixAutoUpdate = false
    this.solid.renderOrder = 5
    shape.renderOrder = 6
    this.tag = new T.Sprite(
      new T.SpriteMaterial({ transparent: true, depthWrite: false }),
    )
    this.tag.renderOrder = 7
    this.tag.matrixAutoUpdate = false
    rig.addTo(scene)
    scene.add(this.solid, this.tag)
  }

  /** Draws, moves or hides the ghost of this race. */
  static show(
    ghost: GpGhost | null,
    scene: T.Scene,
    race: Race,
    t: number,
    dt: number,
    surface: RoadSurface,
    phone: boolean,
  ) {
    const pose = race.gpGhost
    const look = pose && (pose.look ?? FIRST_CREW[pose.seat])
    if (ghost && look !== undefined && ghost.look !== look) {
      ghost.dispose()
      ghost = null
    }
    if (!ghost && look === undefined) return null
    ghost ??= new GpGhost(scene, look!, phone)
    ghost.update(race, t, dt, surface)
    return ghost
  }

  private update(race: Race, t: number, dt: number, surface: RoadSurface) {
    const pose = race.gpGhost
    const own = race.gp?.karts.find((k) => !race.cpu?.includes(k.seat))
    let away = 99
    let ahead = 99
    if (pose && own) {
      const dx = pose.x - own.x
      const dz = pose.z - own.z
      away = Math.hypot(dx, pose.y - own.y, dz)
      ahead = dx * Math.sin(own.yaw) - dz * Math.cos(own.yaw)
    }
    // Fade away beside the driver, and behind them in front of the lens,
    // where a big ghost would hide the road.
    this.fade.value = Math.max(
      0,
      Math.min(1, (away - 1.4) / 3, away > 30 ? 1 : (ahead + 2.6) / 3),
    )
    const on = !!pose && this.fade.value > 0
    this.view.rig.show(on ? 0 : -1)
    this.solid.visible = this.tag.visible = on
    if (!pose) return
    const { x, y, z, yaw, pitch, roll, v, mode } = pose
    const kart = {
      seat: pose.seat,
      x,
      y,
      z,
      vx: v * Math.sin(yaw),
      vz: -v * Math.cos(yaw),
      yaw,
      pitch,
      roll,
      yawRate: 0,
      mode: mode === 'swim' ? 'swim' : mode,
      inWater: mode === 'swim',
      groundedTicks: 9,
      hopTicks: 0,
      boostTicks: 0,
      starTicks: 0,
      rollTicks: 0,
      trickKind: 0,
      trickPending: false,
      airTicks: 0,
    } as unknown as GpKart
    poseKart(this.view, kart, race.tick, t, dt, surface)
    // The tape knows how far it banked.
    if (mode === 'glide' || mode === 'swim') {
      this.view.root.rotation.z = roll
      this.view.rig.pose()
    }
    if (this.label !== pose.label) this.write(pose.label)
    this.tag.position.set(x, y + (mode === 'glide' ? 4.2 : 2.6), z)
    this.tag.scale.set(1.5, 0.5, 1)
    this.tag.updateMatrix()
    this.tag.updateMatrixWorld(true)
    this.tag.material.opacity = this.fade.value * 0.92
  }

  private write(text: string) {
    this.label = text
    this.tag.material.map?.dispose()
    this.tag.material.map = canvasTex(192, 64, (c) => {
      c.fillStyle = '#0a1e42d9'
      c.beginPath()
      c.roundRect(4, 4, 184, 56, 18)
      c.fill()
      c.strokeStyle = '#9fe9ff'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = '#d6f8ff'
      c.font = '400 38px "Racing Sans One", sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 96, 34)
    })
    this.tag.material.needsUpdate = true
  }

  dispose() {
    for (const m of this.view.rig.meshes) {
      m.removeFromParent()
      m.geometry.dispose()
      m.skeleton.dispose()
    }
    this.view.rig.material.dispose()
    this.solid.removeFromParent()
    this.depth.dispose()
    this.tag.removeFromParent()
    this.tag.material.map?.dispose()
    this.tag.material.dispose()
  }
}
