// Native confirm blocks socket processing, including heartbeats. Keep the
// connection and the watchdog running while the family checks the lineup.
export function confirmGame(title: string, details: string, action: string) {
  const panel = document.createElement('dialog')
  panel.className = 'confirmGame'
  panel.innerHTML =
    '<form method="dialog"><h2></h2><p></p><button value="cancel" class="btn ghost" autofocus>Cancel</button> <button value="ok" id="confirm-action" class="btn primary"></button></form>'
  panel.querySelector('h2')!.textContent = title
  panel.querySelector('p')!.textContent = details
  panel.querySelector('#confirm-action')!.textContent = action
  document.body.appendChild(panel)
  return new Promise<boolean>((resolve) => {
    panel.onclose = () => {
      panel.remove()
      resolve(panel.returnValue === 'ok')
    }
    panel.showModal()
  })
}
