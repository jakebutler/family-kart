import type { ServerResponse } from 'node:http'

// The fragment goes only to this page and is exchanged in a same-origin POST.
// Never add a query parameter, analytics or third-party scripts here.
export function gate(
  res: ServerResponse,
  nonce: string,
  role: 'host' | 'racer',
) {
  const host = role === 'host'
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    .end(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Family Kart · ${host ? 'Host sign-in' : 'Race invitation'}</title>
<style>
*{box-sizing:border-box}body{font:600 17px/1.45 system-ui;margin:0;min-height:100svh;display:grid;place-items:center;background:repeating-linear-gradient(-58deg,transparent 0 7vw,#1e7cc111 7vw 14vw),radial-gradient(circle at 60% 18%,#1886db,#0d3a7d 52%,#07112c);color:white;padding:1.5rem 0}
main{width:min(90vw,24rem);padding:1.8rem;border:2px solid #537ab8;border-radius:1.25rem;background:#101f42;box-shadow:0 .5rem 0 #080f22}
strong{display:flex;align-items:center;gap:.7rem;letter-spacing:.1em;font-weight:900;font-style:italic;color:#ffdc35}
strong:before{content:"";width:3rem;height:1.2rem;transform:skewX(-18deg);background:conic-gradient(white 25%,transparent 0 50%,white 0 75%,transparent 0) 0 0/.8rem .8rem}
h1{margin:.7rem 0;font-size:1.6rem}input,button{width:100%;border:0;border-radius:.6rem;font:inherit;padding:.85rem;margin:.6rem 0}
button{background:linear-gradient(#ffe95c,#ffbd12);color:#111e3c;box-shadow:0 .2rem 0 #d48c10;font-weight:800;cursor:pointer}
button:disabled{opacity:.6}button:focus-visible,input:focus-visible{outline:.2rem solid #5cf0ff;outline-offset:.18rem}p{margin:.75rem 0;color:#c8d9fb}
</style><main><strong>FAMILY KART</strong>
<h1>${host ? 'Host a private race' : 'Your race invitation'}</h1>
${
  host
    ? `<form method="post"><label for="key">Private host key</label>
<input type="password" id="key" autocomplete="current-password" required>
<button>Open race room</button></form>`
    : ''
}
<p role="status">${host ? 'Drivers join with the invitation from your race room.' : 'Checking your invitation…'}</p></main>
<script nonce="${nonce}">
const statusText=document.querySelector('p'),form=document.querySelector('form')
async function login(payload,url) {
 try {
  let result
  for(let tries=0;tries<30;tries++){
   result=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   if(result.status!==503)break
   statusText.textContent='Waiting for the TV…'
   await new Promise(done=>setTimeout(done,2000))
  }
  if(result.ok){ location.replace(url);return }
  statusText.textContent=result.status===429?'Too many sign-in attempts. Wait a minute and reopen the page.':form?'Check the host key and try again.':'Ask the host for a fresh invitation. The original link may have expired.'
 } catch { statusText.textContent='Could not reach the race. Check your connection and reopen the link.' }
 if(form)form.querySelector('button').disabled=false
}
if(form){
 form.onsubmit=e=>{
  e.preventDefault()
  form.querySelector('button').disabled=true
  login({hostKey:document.getElementById('key').value.trim()},'/host/')
 }
}else{
 const room=new URLSearchParams(location.search).get('room')
 const invitation=new URLSearchParams(location.hash.slice(1)).get('invite')
 history.replaceState(null,'',location.pathname+location.search)
 if(room && invitation)login({room,invitation},'/pad/?room='+encodeURIComponent(room))
 else statusText.textContent='Open the full private invitation from the host. The room code alone does not grant access.'
}
</script></html>`)
}
