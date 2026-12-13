import * as T from 'three'
import { drivers, portrait } from '../../packages/contracts/drivers'
import { symbols } from '../../packages/contracts'
import { buildKart } from '../../packages/view/kart'
import { icon } from './ui'
import './garage.css'

const style = ['Formula racer', 'Jet racer', 'Rally buggy', 'Winged roadster']

export function openGarage(
  seat: number,
  onDrive: (seat: number) => void,
  onClaim?: (seat: number) => void,
) {
  if (document.querySelector('#garage-viewer')) return
  const modal = document.createElement('dialog')
  modal.id = 'garage-viewer'
  modal.setAttribute('aria-label', 'Driver garage')
  modal.innerHTML = `
  <div class="garage-floor">
    <div class="garage-label">THE GARAGE</div>
    <div class="garage-pad"></div>
    <canvas aria-label="Drag to rotate the kart"></canvas>
    <button class="garage-prev" aria-label="Previous driver">${icon('back')}</button>
    <button class="garage-next" aria-label="Next driver">${icon('back')}</button>
  </div>
  <section class="garage-crew">
    <div aria-live="polite" class="garage-profile"></div>
    <div class="garage-roster">${drivers.map((d, i) => `<button style="--paint:${d.color}" aria-label="${d.name}">${portrait(i)}</button>`).join('')}</div>
    <p>Every kart handles the same.</p>
  </section>
  <footer>
   <button class="btn garage-back">${icon('back')}Back</button>
   <button class="btn garage-claim" hidden>Join as driver</button>
   <button class="btn primary garage-drive">${icon('keyboard')}Test drive</button>
  </footer>`
  document.body.appendChild(modal)
  const button = (name: string) =>
    modal.querySelector<HTMLButtonElement>('.garage-' + name)!
  const controls = Array.from(
    modal.querySelectorAll<HTMLButtonElement>('.garage-roster button'),
  )
  const canvas = modal.querySelector('canvas')!
  const profile = modal.querySelector<HTMLElement>('.garage-profile')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(22, 1, 0.1, 50)
  const sun = new T.DirectionalLight(0xfff3d8, 2.25)
  sun.position.set(-45, 100, -35)
  scene.add(new T.HemisphereLight(0xfffafa, 0xacc6ff, 2), sun)
  const models = new Map<number, ReturnType<typeof buildKart>>()
  let renderer: T.WebGLRenderer | undefined
  try {
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  } catch {
    canvas.hidden = true
    canvas.insertAdjacentHTML('afterend', '<div class="garage-picture"></div>')
  }
  let rotation = 0.61,
    resume = 0,
    last = 0,
    frame = 0
  let drag: { id: number; x: number } | undefined
  function show(i: number) {
    seat = (i + drivers.length) % drivers.length
    const d = drivers[seat]
    modal.style.setProperty('--paint', d.color)
    controls.forEach((b, k) =>
      b.setAttribute('aria-pressed', String(k === seat)),
    )
    button('claim').hidden = !onClaim
    button('claim').textContent = 'Join as ' + d.name
    profile.innerHTML = `
      <small><b>${symbols[seat]}</b> PLAYER ${seat + 1} · ${d.species}</small>
      <h2>${d.name}</h2>
      <strong>${d.kart}</strong><span>${style[seat]}</span>`
    if (!renderer) {
      modal.querySelector('.garage-picture')!.innerHTML = portrait(seat)
      return
    }
    if (!models.has(seat)) {
      const actor = buildKart(seat)
      models.set(seat, actor)
      scene.add(actor.kart)
    }
    models.forEach(({ kart }, k) => (kart.visible = k === seat))
    rotation = 0.61
    resume = performance.now() + 1300
    draw(performance.now())
  }
  function draw(now: number) {
    if (!renderer || !modal.open) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (
      Math.floor(w * renderer.getPixelRatio()) !== canvas.width ||
      Math.floor(h * renderer.getPixelRatio()) !== canvas.height
    ) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov =
        (2 * Math.atan(Math.max(3.45, 3.4 / camera.aspect) / 16) * 180) /
        Math.PI
      camera.updateProjectionMatrix()
    }
    if (!drag && !reduce.matches && now > resume)
      rotation += Math.min(60, now - last) * 0.00058
    last = now
    const height = 1.09
    camera.position.set(
      7.73 * Math.sin(rotation),
      height + 2.07,
      -7.73 * Math.cos(rotation),
    )
    camera.lookAt(0, height, 0)
    models.get(seat)?.animate(reduce.matches ? 0 : now * 0.06, 0, 0, false)
    renderer.render(scene, camera)
  }
  function update(now: number) {
    if (!modal.open) return
    if (!reduce.matches && now - last >= 30) draw(now)
    frame = requestAnimationFrame(update)
  }
  canvas.onpointerdown = (e) => {
    drag = { id: e.pointerId, x: e.clientX }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    rotation += ((e.clientX - drag.x) * 5) / canvas.clientWidth
    drag.x = e.clientX
    draw(performance.now())
  }
  canvas.onlostpointercapture = () => {
    drag = undefined
    resume = performance.now() + 2000
  }
  const resize = new ResizeObserver(() => draw(performance.now()))
  resize.observe(canvas)
  let closed = false
  function close() {
    if (closed) return
    closed = true
    cancelAnimationFrame(frame)
    resize.disconnect()
    modal.close()
    modal.remove()
    renderer?.dispose()
    renderer?.forceContextLoss()
  }
  modal.onclose = close
  modal.onkeydown = (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      show(seat + (e.key === 'ArrowLeft' ? -1 : 1))
      if (controls.includes(document.activeElement as HTMLButtonElement))
        controls[seat].focus()
    }
  }
  modal.onkeyup = (e) => e.stopPropagation()
  button('prev').onclick = () => show(seat - 1)
  button('next').onclick = () => show(seat + 1)
  button('back').onclick = close
  button('claim').onclick = () => {
    close()
    onClaim?.(seat)
  }
  button('drive').onclick = () => {
    close()
    onDrive(seat)
  }
  controls.forEach((b, i) => (b.onclick = () => show(i)))
  modal.showModal()
  show(seat)
  button('drive').focus({ preventScroll: true })
  if (renderer) frame = requestAnimationFrame(update)
}
