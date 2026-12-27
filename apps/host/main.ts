import { soloRecord, soloResult, levelName } from './solo'
import { Passport, stopAt, stops, type Stop } from './passport'
import { openTrip, stampMessage } from './roadtrip'
import { Trial } from './trial'
import { confirmGame } from './confirm'
import { Replay } from './replay'
import { RaceFilm } from './race-film'
import { coursePackets } from '../../packages/contracts/course'
import {
  options,
  setup,
  roadOf,
  saveOptions,
  titleOf,
  type Key,
  type Options,
} from './setup'
import { gpOn, gpRename } from './gp-courses'
import { Front } from './front'
import { Flight, sweep } from './flyover'
import { Highlights } from './highlights'
import { board } from './board'
import { Paper, type Note } from './paper'
import { arenaNote, luckyPicture, noteOf, stripPicture } from './scenes'
import { Tally } from './gp-tally'
import { GrandTrial, staffGhost } from './gp-trial'
import { TourHost, tourRoute } from './tour'
import { TourShow, type Waiting } from './tour-show'
import { CupHost } from './cup'
import { Rival } from '../../packages/sim/rivals'
import { CUPS } from '../../packages/sim/tour'
import { portrait } from '../../packages/contracts/faces'
import { crew as cast, driverOf } from '../../packages/contracts/crew'
import { season } from '../../packages/contracts/holiday'
import { casting } from './crew'
import { paintGrid, photos } from './crew-grid'
import { bootHoliday } from './holiday'
import { names } from '../../packages/contracts'
import { showAwards, celebrate } from './awards'
import {
  cue,
  fanfare,
  openStudio,
  hear,
  setAudible,
  silence,
  warmAudio,
  type Cue,
  type Where,
} from './audio'
import { course, setRoute, giftRows } from '../../packages/sim'
import { broadcastHUD } from './broadcast'
import { host, type Room } from 'joinstick/host'
import { renderSVG } from 'uqr'
import {
  el,
  neutral,
  randomId,
  message,
  symbols,
  colors,
  type Input,
  type Phase,
  type Status,
} from '../../packages/contracts'
import {
  type Race,
  createRace,
  step,
  ordered,
  rank,
  clock,
  raceMs,
  active,
  HZ,
  LENGTH,
} from '../../packages/sim'
import { controls, icon } from './ui'
import type { Track } from '../../packages/view'
import './style.css'
import './lobby.css'
import './cockpit.css'
import './solo.css'
import './gp-trial.css'
import { guide, readCourse } from './copilot'
import { gpAllowed } from './gp-flag'
import {
  battleApi,
  configureGp,
  drainGp,
  enterArena,
  enterGp,
  fillGpStatus,
  gpNews,
  gpCountShown,
  gpCpu,
  gpGoLabel,
  gpHash,
  gpKeyboard,
  gpName,
  gpPendingTune,
  gpNeedsNeutral,
  gpPadInput,
  gpSetHelp,
  gpToggleKeyHelp,
  gpProgress,
  gpSession,
  gpViewMsg,
  leaveGp,
  stepGpHost,
} from './gp-host'
import { Links } from './links'
import { Steps } from '../../packages/sim/steps'
import {
  gpBanner,
  gpCoach,
  gpHud,
  gpHudCss,
  gpHudReset,
  gpHush,
  gpNotes,
  hintOf,
  itemLocked,
} from './gp-hud'
import {
  balloonColors,
  balloonRow,
  battleAims,
  battleHud,
  battleHudCss,
  battleOut,
  battleNotes,
  battleTime,
  prankIn,
} from './battle-hud'
import { BattleShow } from './battle-show'
import { bindGpTune, hideGpTune, toggleGpTune } from './gp-tune'

el('app').innerHTML = controls
const btn = (id: string) => el<HTMLButtonElement>(id)
/** The room under the tree, behind everything but the races. */
const front = new Front()
/** What slides over the screen while something is built. */
const paper = new Paper((name) => play(name as Cue))
const dialog = el<HTMLDialogElement>('info')
type Driver = {
  use: number
  token: string
  gen: string
  seq: number
  last: number
  missing: number
  /** It said that it would be quiet until then. */
  busy?: number
  /** The brake makes a kart hop while nobody races. */
  honked?: boolean
  /** Until when a phone that lost its line in the lobby is still ready. */
  keen?: number
  ready: boolean
  input: Input
  connected: boolean
  needsNeutral: boolean
}
const seats = new Map<number, Driver>()
let phase: Phase = 'lobby',
  room: Room,
  race = createRace([]),
  track: Track | undefined,
  epoch = 0,
  demo = false,
  resuming = false
let sound = true,
  audio: AudioContext | undefined
let timer = 0,
  countdown = 0,
  pauseReason = '',
  loaded = false
const notified = new Set<number>()
let keyboardUse = false
const keys = new Set<string>()
const query = new URLSearchParams(location.search)
let director = query.get('tv') === 'director'
let settings = options(query),
  demoSeat = 0,
  splitDemo = false,
  pending = false
let trial: Trial | undefined
/** The Grand Prix Cup and the show between its races. */
const tour = new TourHost()
const show = new TourShow((name, how) => play(name, undefined, how))
/** Which arena comes next, and the slow motion at the end of a battle. */
const battles = new BattleShow()
/** Counts for the awards of the current Grand Prix race. */
let tally = new Tally()
/** The current Grand Prix time trial, if there is one. */
let run: GrandTrial | undefined
const replay = new Replay()
/** The whole of the last Grand Prix race. */
const film = new RaceFilm()
function replayAction(): [string, () => void][] {
  if (film.ready) return [['Watch replay', () => void film.play(track!)]]
  return replay.ready ? [['Watch replay', () => replay.play(track!)]] : []
}
const tournament = new CupHost()
let cup = tournament
const grid = [0, 1, 2, 3]
const rivals = new Map<number, Rival>()
const personal = () => director || config?.remote
const resultBySeat = new Map<number, string>()
let lastSent = -Infinity
/** When the race starts by itself, now that every phone is ready. */
let startAt = 0
/** What each phone was last told about its own race. */
const told = new Map<number, string | undefined>()
let frameTime = 0,
  qualifies = false
const solo = () => settings.mode === 'solo'
const battle = () => settings.mode === 'battle'
const multi = () => settings.mode === 'cup' || battle()
/** Is this a cup across several Grand Prix courses? */
const grand = () => settings.mode === 'cup' && gpAllowed()
const grandTrial = () => settings.mode === 'trial' && gpOn(settings.key)
const keyboardOnly = () =>
  (solo() ||
    battle() ||
    (gpAllowed() && (settings.mode === 'cup' || settings.mode === 'trial'))) &&
  !seats.size
function roster() {
  const people = demo ? [demoSeat] : [...seats.keys()].sort()
  const all =
    settings.mode !== 'trial' && (demo || settings.fill || solo() || grand())
      ? grid
      : people
  const cpu = all.filter((i) => !people.includes(i))
  return { people, all, cpu }
}
function configured(all: number[], seed = 1): Race {
  const r = createRace(all, seed)
  r.difficulty = settings.skill
  r.hazards = settings.hazards
  r.looks = [...cast]
  if (gpSession())
    configureGp(
      r,
      settings.hazards || grandTrial(),
      colors.map((_, i) => justSteer() && i === demoSeat),
      settings.skill,
    )
  return r
}
/** In Family the kart drives on by itself on the keyboard too, as on phones. */
const justSteer = () => demo && settings.skill === 'easy' && !grandTrial()
let store: Storage | null = null
try {
  store = localStorage
} catch {}
const passport = new Passport(store, gpAllowed())
async function visit(stop: Stop, restart = false) {
  if (!loaded || pending) return
  const key = gpRename(stop) as Key
  const keepDriver = demo
  if (phase === 'results') {
    await paper.cover()
    reset()
  }
  if (phase !== 'lobby') return
  await applySettings(
    { ...settings, mode: solo() ? 'solo' : 'race', key, steal: false },
    director,
  )
  if (keepDriver && restart && settings.key === key && !seats.size)
    await begin(true)
  await paper.tear()
}
btn('trip').onclick = () => openTrip(passport, (id) => void visit(id))
/** What the card in the corner says about the next race. */
function chosen(): Note & { kind: string } {
  if (battle())
    return {
      kind: 'Balloon battle',
      ...(settings.arena === 'surprise'
        ? {
            place: '',
            title: 'Surprise arena',
            trick: 'Nobody knows where you go next',
            picture: luckyPicture(),
          }
        : arenaNote(settings.arena)),
    }
  if (grand()) {
    const { name } = CUPS[tour.rules?.cup ?? settings.cup]
    const count = tour.count || settings.route.length
    return {
      kind: 'Grand Prix Cup',
      place: '',
      title: name,
      trick: tour.active
        ? `Race ${tour.completed + 1} of ${count} comes next`
        : `${count} races, one winner`,
      picture: stripPicture(tour.active ? tour.keys : settings.route),
    }
  }
  return {
    kind: solo()
      ? 'Single player'
      : settings.mode === 'trial'
        ? 'Time trial'
        : settings.mode === 'cup'
          ? 'Three heats'
          : 'Next race',
    ...noteOf(settings.key),
  }
}
function modeName() {
  el('miles').textContent = passport.complete
    ? 'Complete!'
    : passport.count + ' / 6 stamps'
  const { kind, title, trick, picture } = chosen()
  const card = btn('chooser')
  if (card.dataset.shows !== picture) {
    card.dataset.shows = picture
    card.querySelector('.thumb')!.innerHTML = picture
  }
  el('kind').textContent = kind + (director ? ' · TV cameras' : '')
  el('course').textContent = title
  el('trick').textContent = trick
  btn('start').innerHTML =
    icon('play') +
    (solo()
      ? 'Start solo'
      : settings.mode === 'trial'
        ? 'Start trial'
        : battle()
          ? 'Start battle'
          : grand()
            ? tour.active
              ? tour.label
              : 'Start cup'
            : settings.mode === 'cup'
              ? tournament.label
              : 'Start race')
  if (startAt)
    btn('start').innerHTML =
      icon('play') +
      'Start now · ' +
      Math.max(1, Math.ceil((startAt - performance.now()) / 1000))
}
// Only sanitized course geometry and the render snapshot are shared. Tokens,
// readiness and player-specific status always use the individually bound slot.
function sendView(i?: number, preload = false) {
  if (demo || !seats.size || (i !== undefined && !seats.get(i)?.connected))
    return
  const deliver = (payload: unknown) =>
    i === undefined ? room.broadcast(payload) : room.send(i + 1, payload)
  if (gpSession()) {
    const snap = phase === 'lobby' ? configured(grid) : race
    deliver(
      personal() ? gpViewMsg(snap, epoch) : { t: 'view', epoch, race: null },
    )
    return
  }
  if (preload && personal())
    for (const packet of coursePackets(course)) deliver(packet)
  deliver({
    t: 'view',
    epoch,
    race: personal() ? (phase === 'lobby' ? configured(grid) : race) : null,
  })
}
/**
 * Milliseconds between pictures of the race on a direct line, and through the
 * server. A little less than two and four pictures of the TV.
 */
const SHOT = 30
const FAR_SHOT = 60
let lastFar = -Infinity
/** Shows the race to every phone, more often to those that are near. */
function shareRace(now: number) {
  const far = now - lastFar >= FAR_SHOT
  if (far) lastFar = now
  const phones = [...seats].filter(([, d]) => d.connected).map(([i]) => i)
  if (!phones.length || (!far && !phones.some((i) => links.live(i)))) return
  const shot = gpSession() ? gpViewMsg(race, epoch) : { t: 'view', epoch, race }
  for (const i of phones)
    if (!links.send(i, shot) && far) room.send(i + 1, shot)
}
function render(busy = false) {
  el('broadcast').hidden = !director
  el('views').hidden = director
  el('game').classList.toggle('directing', director)
  const drawn = battles.draw(race, track!, director, busy, steps.due)
  if (director) broadcastHUD(race, track!.caption)
  else if (drawn && race.battle)
    for (const seat of race.views ?? []) {
      const pane = document.getElementById('pane' + seat)
      if (pane) battleAims(race, seat, pane, track!.spots(seat))
    }
  return drawn
}
function changeView() {
  if (!director && !demo && !config.remote && phase === 'race')
    pause('Phone cameras enabled. Resume when everyone is ready.')
  qualifies = false
  frameTime = 0
  director = !director
  saveOptions(settings, director)
  modeName()
  sendView(undefined, !config.remote)
  broadcast()
  if (phase !== 'lobby' && race.karts.length) render()
}
/** What has to be built for these settings. */
const worldOf = (o: Options) =>
  o.mode === 'battle'
    ? 'battle ' + battles.arenaFor(o.arena)
    : [o.key, o.mode === 'trial'].join()
/** Puts the road for these settings under the wheels, in either engine. */
async function openCourse(o: Options) {
  if (o.mode === 'battle') {
    await enterArena(battles.arenaFor(o.arena))
    setRoute(null, false)
    gpHudCss()
    battleHudCss()
    return
  }
  if (await enterGp(o.key, o.mode === 'trial')) {
    setRoute(null, false)
    gpHudCss()
    if (o.mode === 'trial') void staffGhost(o.key, o.skill)
    return
  }
  leaveGp()
  hideGpTune()
  setRoute(roadOf(o.key), o.mode !== 'trial')
}
/** Is the picture of the course older than the settings? */
let stale = true
/** Is Christmas in what has been built? */
let festive = season.on
/**
 * Builds the picture of the course. It takes some seconds, so somebody has to
 * have covered the screen with something nice before.
 */
async function buildTrack() {
  if (track && !stale && track.festive === season.on) return
  front.rest()
  // Two worlds cannot be built at once. The room gives up when it has to rest,
  // so this is soon. Whatever may go wrong there, the race begins.
  await Promise.race([
    front.built,
    new Promise((done) => setTimeout(done, 4000)),
  ])
  const view = await import('../../packages/view')
  const scale = track?.scale
  track?.dispose()
  track = undefined
  track = await view.Track.open(el<HTMLCanvasElement>('track'))
  if (scale !== undefined) track.scale = scale
  track.draw(configured(grid))
  stale = false
}
/** What the paper says before the race. */
const invitation = (): Note =>
  battle()
    ? arenaNote(battles.arenaFor(settings.arena))
    : grand() && tour.active
      ? {
          ...noteOf(settings.key),
          place: `Race ${tour.completed + 1} of ${tour.count}`,
        }
      : noteOf(settings.key)
/** Goes back to the room under the tree. */
async function goHome(first: () => unknown = reset) {
  await paper.cover()
  try {
    await first()
  } finally {
    await paper.tear()
  }
}
async function applySettings(next: Options, tv: boolean, build = false) {
  if (!loaded || pending || phase !== 'lobby') return
  const changed =
    worldOf(next) !== worldOf(settings) ||
    next.key === 'studio' ||
    festive !== season.on
  try {
    // A studio track that cannot be read must fail before anything is torn down.
    if (next.mode !== 'battle' && !gpOn(next.key)) roadOf(next.key)
    loaded = false
    lobby()
    if (changed) {
      stale = true
      await openCourse(next)
    }
    settings = next
    director = tv
    festive = season.on
    if (build) await buildTrack()
    warn('')
    saveOptions(settings, director)
    seats.forEach((d) => (d.ready = false))
    fresh('lobby')
    sendView(undefined, true)
  } catch (e) {
    warn('Unable to load that course. ' + String(e))
  } finally {
    const now = performance.now()
    seats.forEach((d) => {
      if (d.connected) d.last = now
    })
    loaded = true
    lobby()
  }
}
front.arrived = (seat) => {
  const pan = (seat - 1.5) / 2
  play('unwrap', undefined, { pan })
  play('driver', undefined, { take: driverOf(cast[seat]), delay: 0.85, pan })
}
front.swapped = (seat) => {
  const pan = (seat - 1.5) / 2
  play('turntable', undefined, { pan })
  play('driver', undefined, { take: driverOf(cast[seat]), delay: 0.4, pan })
}
// Everything that can be pressed makes itself heard.
document.addEventListener('click', (e) => {
  const hit = (e.target as Element).closest?.('button,a,input')
  if (!hit || hit.closest('#game')) return
  play(
    hit.id === 'close' || /Back|Close/.test(hit.className + hit.id)
      ? 'back'
      : hit.closest('.picks')
        ? 'choose'
        : 'move',
  )
})
btn('chooser').onclick = btn('setup').onclick = () => {
  if (!loaded || pending) return
  if (phase !== 'lobby') {
    changeView()
    return
  }
  showSetup(settings)
}
btn('single').onclick = () =>
  showSetup({ ...settings, mode: 'solo', fill: true, steal: false })
function rememberedSkill() {
  try {
    const saved = store?.getItem('family-kart:solo-skill')
    if (saved === 'easy' || saved === 'normal' || saved === 'hard') return saved
  } catch {}
  return settings.skill
}
function showSetup(initial: Options) {
  if (phase !== 'lobby' || pending || !loaded) return
  const skill =
    initial.mode === 'solo' && !solo() ? rememberedSkill() : initial.skill
  setup(
    { ...initial, skill },
    (initial.mode === 'solo' ||
      initial.mode === 'battle' ||
      (gpAllowed() && (initial.mode === 'cup' || initial.mode === 'trial'))) &&
      !seats.size
      ? false
      : director,
    config.remote,
    tournament,
    async (next, tv, driver) => {
      if (next.mode === 'solo' && seats.size > 1) {
        warn('Single player uses one phone. Remove extra players first.')
        return
      }
      await applySettings(next, tv)
      if (!solo() && keyboardOnly() && !el('warn').textContent) {
        demoSeat = driver
        splitDemo = false
        await begin(true)
      } else if (next.mode === 'solo' && solo() && next.key === settings.key) {
        demoSeat = driver
        try {
          store?.setItem('family-kart:solo-skill', settings.skill)
        } catch {}
        if (!seats.size && !el('warn').textContent) {
          splitDemo = false
          await begin(true)
        }
      }
    },
    () => seats.size,
    demoSeat,
    tour,
  )
  front.go('choose')
  dialog.onclose = () => {
    lobby()
    dialog.onclose = null
    // Someone switched Christmas on or off, but did not press Done.
    if (festive !== season.on) void applySettings(settings, director)
  }
}
async function garage(i: number) {
  if (!loaded || pending || phase !== 'lobby') return
  const { openGarage } = await import('./garage')
  openGarage(
    i,
    (seat) => {
      if (seats.size) {
        warn(
          'Phones are connected. Start from the grid or disconnect phones to test drive.',
        )
        return
      }
      splitDemo = false
      demoSeat = seat
      void begin(true)
    },
    config.cloud || config.remote || !address
      ? undefined
      : (seat) => {
          if (seats.has(seat)) {
            warn(names[seat] + ' already has a driver.')
            return
          }
          el('details').innerHTML =
            '<h2>Drive as ' +
            names[seat] +
            '</h2><p>Scan on your iPhone · Player ' +
            (seat + 1) +
            '</p><div id="driverQR" style="margin:auto;width:min(45vh,65vw)"></div><p id="claim"></p>'
          el('driverQR').innerHTML = renderSVG(
            url +
              '/pad/?room=' +
              room.code +
              '&driver=' +
              (seat + 1) +
              '&look=' +
              cast[seat],
            { border: 4, ecc: 'M' },
          )
          dialog.showModal()
          const check = setInterval(() => {
            if (!dialog.open || !el('claim')) {
              clearInterval(check)
              return
            }
            if (seats.has(seat)) {
              clearInterval(check)
              dialog.close()
            }
          }, 250)
        },
  )
}
grid.forEach((i) => (btn('driver' + i).onclick = () => garage(i)))
btn('garage').onclick = () => garage(demoSeat)

const stats = {
  build: '0.3.0',
  started: new Date().toISOString(),
  races: 0,
  drops: 0,
  frames: [] as number[],
  events: [] as { ms: number; event: string }[],
}
const event = (label: string) =>
  stats.events.push({ ms: Math.round(performance.now()), event: label })
function warn(text: string) {
  el('warn').textContent = text
  el('warn').hidden = !text
}
function play(name: Cue, seat?: number, more?: Where) {
  if (!sound || !audio || !document.hasFocus()) return
  cue(audio, name, seat, more)
  if (season.on && (name === 'count' || name === 'go'))
    cue(audio, 'sleighBells')
}
function unlockSound() {
  if (!window.AudioContext) return
  try {
    const first = !audio
    audio ??= new AudioContext()
    audio.onstatechange ??= soundTip
    if (audio.state !== 'running') void audio.resume().catch(() => {})
    if (first) warmAudio(audio)
  } catch {
    // An unavailable audio device must never prevent a player from racing.
  }
}
/** Browsers keep a page silent until somebody touches the laptop. */
function soundTip() {
  el('soundTip').hidden = !sound || !audio || audio.state === 'running'
}
if (sound) window.setTimeout(openStudio, 600)
document.addEventListener('pointerdown', unlockSound)
document.addEventListener('keydown', unlockSound)
btn('manual').disabled = btn('chooser').disabled = true
let inviteLink = ''
async function refreshInvite() {
  const resp = await fetch('/config?room=' + encodeURIComponent(room.code), {
    cache: 'no-store',
  })
  if (!resp.ok) throw Error('Sign in again to issue a remote invitation.')
  const data = await resp.json()
  if (!data.invitation) throw Error('Invite unavailable.')
  inviteLink =
    location.origin +
    '/pad/?room=' +
    room.code +
    '#invite=' +
    encodeURIComponent(data.invitation)
  showQR()
  if (el('copyInvite')) el('addr').textContent = inviteLink
}
let config: {
    remote: boolean
    cloud: boolean
    addresses: string[]
    port: number
  },
  address = '',
  url = ''
function showQR() {
  url =
    config.remote || config.cloud
      ? location.origin
      : 'http://' + (address || location.hostname) + ':' + config.port
  el('code').textContent = room.code
  el('qr').innerHTML = renderSVG(
    inviteLink || url + '/pad/?room=' + room.code,
    {
      // The card around it is white as well.
      border: 2,
      ecc: 'M',
    },
  )
  el('hint').textContent = config.remote
    ? 'Private invitation · Scan to race'
    : config.cloud
      ? 'Private preview • sign-in required'
      : address
        ? 'Phones need the same Wi-Fi'
        : 'No Wi-Fi address detected'
}
btn('manual').onclick = () => {
  if (config.remote) {
    el('details').innerHTML =
      '<h2>Invite drivers</h2><p>Share privately. Invitations last 15 minutes and renew here automatically.</p><p class="addr" id="addr"></p><button class="btn primary" id="copyInvite">Copy invite</button>'
    el('addr').textContent = inviteLink
    btn('copyInvite').onclick = async () => {
      try {
        await navigator.clipboard.writeText(inviteLink)
        btn('copyInvite').textContent = 'Copied!'
      } catch {
        btn('copyInvite').textContent = 'Select the link above'
      }
    }
    dialog.showModal()
    return
  }
  el('details').innerHTML =
    '<h2>Join by code</h2><p>Open this address on your phone using the same private Wi-Fi, then enter the room code.</p><p class="addr" id="addr"></p><b class="large">' +
    room.code +
    '</b><p id="network"></p>'
  el('addr').textContent = url + '/pad/'
  if (config.cloud)
    el('network').textContent =
      'This is your private cloud preview. For four iPhones on your Wi-Fi, launch the Mac download on your laptop.'
  else if (!config.addresses.length)
    el('network').textContent =
      'No Wi-Fi interface found. Join a Wi-Fi network and restart the launcher. You can still play on the keyboard.'
  else {
    el('network').textContent = 'Laptop address '
    const select = document.createElement('select')
    for (const ip of config.addresses) select.add(new Option(ip, ip))
    select.value = address
    select.onchange = () => {
      address = select.value
      showQR()
      el('addr').textContent = url + '/pad/'
    }
    el('network').append(select)
    el('network').append(
      document.createElement('br'),
      'Choose the Wi-Fi address if you use a VPN. Guest networks can block connections between devices. Try a private hotspot and reload the host after switching networks.',
    )
  }
  dialog.showModal()
}
btn('close').onclick = () => dialog.close()
btn('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    warn('Use the browser’s full screen command.')
  }
}
btn('sound').onclick = () => {
  sound = !sound
  setAudible(sound)
  btn('sound').innerHTML = icon(sound ? 'sound' : 'mute')
  if (!sound && audio) silence(audio)
  soundTip()
  btn('sound').setAttribute('aria-pressed', String(sound))
  play('ready')
}
function report() {
  const sorted = stats.frames.slice().sort((a, b) => a - b)
  const ms = sorted.reduce((a, b) => a + b, 0)
  return {
    build: stats.build,
    automated: navigator.webdriver,
    started: stats.started,
    display: [innerWidth, innerHeight],
    races: stats.races,
    drops: stats.drops,
    activeSeconds: +(ms / 1000).toFixed(1),
    frames: sorted.length,
    p95ms: +(sorted[Math.ceil(0.95 * sorted.length) - 1] || 0).toFixed(2),
    maxMs: +(sorted.at(-1) || 0).toFixed(2),
    events: stats.events,
  }
}
btn('stats').onclick = () => {
  if (phase === 'race' || phase === 'countdown') pause('Test metrics')
  const r = report()
  el('details').innerHTML =
    `<h2>Test metrics</h2><p>Four phones · Split-screen Snow Circuit · ${r.races} completed</p>
 <p>Active time <b>${r.activeSeconds} s / 180 s</b><br>Frame p95 <b>${r.p95ms} ms</b> · Worst <b>${r.maxMs} ms</b><br>Connection drops <b>${r.drops}</b></p>
 <p>Film thumb and screen for touch latency. Frame timing measures the laptop only.</p>
 <label>3D resolution <select id="scale"><option value="0">Automatic${track?.picture ?? ''}</option><option value="1">100%</option><option value="0.85">85%</option><option value="0.7">70%</option></select></label><p><button class="btn primary" id="save">Save test log</button></p>`
  const sel = el<HTMLSelectElement>('scale')
  sel.value = String(track?.scale ?? 0)
  sel.onchange = () => {
    if (track) track.scale = Number(sel.value)
  }
  btn('save').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...r, intervals: stats.frames }, null, 2)], {
        type: 'application/json',
      }),
    )
    a.download = 'family-kart-test.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  dialog.showModal()
}
function send(i: number) {
  const d = seats.get(i)
  if (!d || !d.connected) return
  const k = demo ? undefined : race.karts.find((k) => k.seat === i)
  const finished = !!k && !active(k)
  const data: Status = {
    t: 'status',
    mode: settings.mode,
    driver: names[i],
    looks: [...cast],
    people: [...seats.keys()],
    holiday: season.on,
    course: gpSession() ? gpName() : course?.name || 'Snow Circuit',
    ...(flight && { fly: true }),
    countdown:
      phase === 'countdown'
        ? race.gp
          ? gpCountShown(race)
          : Math.min(3, countdown)
        : undefined,
    driving:
      k && !finished && phase === 'race' && !battle() && !personal()
        ? {
            charge: k.drift?.charge ?? 0,
            burst: k.drift?.burst ?? 0,
            position: rank(race, k),
            percent: Math.max(
              0,
              Math.min(
                100,
                Math.round(
                  race.gp
                    ? 100 * gpProgress(race, k.seat)
                    : (100 * k.s) / LENGTH,
                ),
              ),
            ),
            ms: Math.floor(raceMs(race)),
          }
        : undefined,
    remote: config.remote,
    shared: director,
    party: !!giftRows.length || gpSession(),
    engine: gpSession() ? 'gp' : 'road',
    courseKey: battle() ? battles.arenaFor(settings.arena) : settings.key,
    ...(gpSession() && race.gp
      ? fillGpStatus(race, i, k ? rank(race, k) : 1)
      : {}),
    cup: grand() ? cupStatus(i) : undefined,
    heat:
      settings.mode === 'cup' && !grand()
        ? Math.min(
            3,
            cup.completed +
              (phase === 'results' && resultBySeat.has(i) ? 0 : 1),
          )
        : undefined,
    result: resultBySeat.get(i),
    next: nextWord(),
    hint: phase === 'race' && gpSession() ? wayOf(i) : undefined,
    locked: phase === 'race' && gpSession() && itemLocked(race, i),
    held: k?.gift.held ?? null,
    gen: d.gen,
    epoch,
    phase,
    seat: i,
    ready: d.ready,
    finished,
    text: finished
      ? k?.retired
        ? battle()
          ? 'Out of balloons'
          : 'Retired'
        : 'Finished!'
      : phase === 'lobby'
        ? d.ready
          ? 'Ready!'
          : show.view === 'next'
            ? 'Tap Ready for the next race'
            : 'Try steering, then ready up'
        : phase === 'pause'
          ? d.ready
            ? 'Paused'
            : 'Tap ready to return'
          : phase === 'results'
            ? 'Results'
            : phase === 'countdown'
              ? 'Get set!'
              : gpSession()
                ? 'Steer • Brake'
                : 'Steer • Auto gas',
  }
  if (data.battle && finished) {
    data.battle.watching = track?.watching(i)
    data.battle.prank = prankIn(race, i)
  }
  room.send(i + 1, data)
}
/**
 * The one obvious button after a race. Every phone has it too, so that nobody
 * has to get up from the sofa.
 */
function onward() {
  if (phase !== 'results' || document.body.classList.contains('recap'))
    return null
  return show.open
    ? document.querySelector<HTMLButtonElement>('#tour .tour-actions .primary')
    : el('shade').hidden
      ? null
      : document.querySelector<HTMLButtonElement>('#options .primary')
}
/** What the button on the phones says. A replay ends first. */
const nextWord = () => (film.playing ? 'End replay' : onward()?.dataset.pad)
let toldNext: string | undefined
function tellNext() {
  const next = nextWord()
  if (next === toldNext) return
  toldNext = next
  broadcast()
}
const wayOf = (seat: number) => {
  const hint = hintOf(seat)
  return hint ? { kind: hint.kind, words: hint.words } : undefined
}
function broadcast() {
  seats.forEach((_, i) => send(i))
}
/** Tells each phone what changed for its own driver. */
function sendNews() {
  for (const [i] of seats) {
    const news =
      gpNews(race, i) +
      (track?.watching(i) ?? '') +
      prankIn(race, i) +
      (hintOf(i)?.key ?? '') +
      itemLocked(race, i)
    if (told.get(i) !== news) send(i)
    told.set(i, news)
  }
}
/** What a phone shows about the cup it is racing in. */
function cupStatus(seat: number): Status['cup'] {
  const row = tour.table.find((s) => s.seat === seat)
  // The points come a moment after the flag. Until then there is nothing new.
  const counted = tour.races.at(-1)?.seed === race.seed
  const over = phase === 'results'
  const after = tour.completed > 0 && (!over || counted)
  return {
    name: tour.active ? tour.name : CUPS[settings.cup].name,
    race: tour.completed + (over && counted ? 0 : 1),
    races: tour.count || settings.route.length,
    place: after ? row?.place : undefined,
    points: row?.total ?? 0,
    gained: row?.earned ?? 0,
    moved: row?.moved ?? 0,
    done: tour.finished,
  }
}
function fresh(p: Phase) {
  if (p !== 'results') {
    endParty()
    moments.skip()
    film.stop()
  }
  phase = p
  epoch++
  onGrid = false
  waitUntil = 0
  if (p !== 'race' || !demo) keys.clear()
  keyboardUse = false
  lastInput.clear()
  if (p === 'pause' || p === 'countdown') race.karts.forEach(hud)
  seats.forEach((d) => {
    d.input = neutral()
    d.needsNeutral = true
  })
  document.body.dataset.phase = p
  if (p === 'results' || p === 'pause') gpHush()
  event((demo ? 'demo ' : '') + phase)
  broadcast()
}
function lockedSeats() {
  if (settings.mode !== 'cup' || grand() || !tournament.active) return null
  return tournament.seats.filter((i) => !tournament.cpu.includes(i))
}
/** Seats the drivers, and tells the grid and the phones who came. */
function recast() {
  casting.deal({
    people: seats.size ? [...seats.keys()].sort() : [demoSeat],
    keyboard: !seats.size,
    course: settings.key,
    round: stats.races,
    // A cup keeps its drivers from the first race to the podium.
    keep: !!lockedSeats() || (grand() && !!tour.completed),
  })
  if (!paintGrid()) return
  broadcast()
  sendView()
}
casting.changed = () => lobby()
function lobby() {
  if (phase !== 'lobby') return
  recast()
  modeName()
  crew()
  btn('trip').disabled = !loaded || pending
  btn('garage').disabled = !loaded || pending
  btn('chooser').disabled = !loaded || pending
  const fixed = lockedSeats()
  const enough =
    solo() || settings.mode === 'trial'
      ? seats.size === 1
      : fixed
        ? fixed.join() === [...seats.keys()].sort().join()
        : !multi() || grand() || settings.fill || seats.size >= 2
  el('count').textContent = seats.size + ' / 4'
  el('lobby').dataset.guests = String(seats.size)
  front.seat(
    grid.map((i) => {
      const d = seats.get(i)
      return { look: d ? cast[i] : -1, ready: !!d?.ready }
    }),
  )
  if (!dialog.open) front.go(seats.size ? 'lobby' : 'title')
  const everyone =
    seats.size > 0 && [...seats.values()].every((d) => d.connected && d.ready)
  for (let i = 0; i < 4; i++) {
    const d = seats.get(i),
      seat = el('seat' + i)
    seat.classList.toggle('occupied', !!d)
    seat.classList.toggle('ready', !!d?.ready)
    el('seatlabel' + i).textContent = d
      ? d.connected
        ? d.ready
          ? 'Ready!'
          : 'Getting ready'
        : 'Reconnecting'
      : fixed
        ? fixed.includes(i)
          ? 'Return here'
          : tournament.cpu.includes(i)
            ? 'Computer'
            : 'Reserved'
        : settings.fill || grand()
          ? solo() && seats.size
            ? 'Computer'
            : 'Scan to join'
          : 'Open seat'
    btn('drop' + i).hidden = !d
    btn('drop' + i).onclick = () => {
      if (d) {
        room.kick(i + 1)
        seats.delete(i)
        lobby()
      }
    }
  }
  el('tip').textContent =
    (solo() || (gpAllowed() && settings.mode === 'trial')) && !seats.size
      ? 'Scan the code, or press Start to use the keyboard'
      : keyboardOnly()
        ? 'Scan the code with your phones, or press Start to use the keyboard'
        : settings.mode === 'trial' && seats.size > 1
          ? 'For time trials, keep one driver on the grid'
          : !enough && fixed
            ? 'Cup drivers · ' +
              fixed.map((i) => 'P' + (i + 1) + ' ' + names[i]).join(' / ')
            : !enough && seats.size
              ? 'Add a phone, or turn on Fill with CPUs in setup'
              : everyone
                ? seats.size < 4 && !solo() && settings.mode !== 'trial'
                  ? 'Off we go! There is still time to scan and join'
                  : 'Everyone is ready. Off we go!'
                : seats.size
                  ? 'Get ready on your phone, and off we go'
                  : 'Point your phone’s camera at the code'
  btn('start').disabled =
    !loaded || (!keyboardOnly() && (!everyone || !enough)) || pending
  btn('single').disabled = !loaded || seats.size > 1 || pending
  btn('single').textContent = solo()
    ? levelName[settings.skill] + ' · Change'
    : 'Single player'
  btn('demo').hidden = solo()
  btn('single').title =
    seats.size > 1
      ? 'Keep one phone connected to race solo.'
      : 'Race against three computer drivers'
  btn('demo').disabled = !loaded || !!seats.size || pending
}
/**
 * Starts the race once every phone is ready, so that nobody has to walk back to
 * the laptop. With free seats it waits a little longer for the last phones.
 */
function autoStart() {
  const go =
    phase === 'lobby' &&
    !!seats.size &&
    !show.view &&
    !btn('start').disabled &&
    !document.hidden &&
    // A cup on the first engine asks who is back before it starts.
    (settings.mode !== 'cup' || grand()) &&
    !document.querySelector('dialog[open]')
  if (!go) {
    if (!startAt) return
    startAt = 0
    if (phase === 'lobby') lobby()
    return
  }
  const now = performance.now()
  if (!startAt) {
    const full = seats.size === 4 || solo() || settings.mode === 'trial'
    startAt = now + (full ? 5000 : 12000)
  } else if (now >= startAt) {
    startAt = 0
    void begin(false)
    return
  }
  modeName()
}
function linkLost(i: number) {
  const d = seats.get(i)
  if (!d || !d.connected) return
  links.close(i)
  d.connected = false
  // A phone that is back soon is still ready, and nobody wonders why it waits.
  if (d.ready && phase === 'lobby') d.keen = performance.now() + 30000
  d.ready = false
  d.input = neutral()
  d.missing = performance.now()
  event('lost P' + (i + 1))
  if (phase === 'lobby') {
    front.steer(i, 0)
    lobby()
    return
  }
  // Before the green light nobody loses anything. See holdStart.
  if (phase === 'countdown' || onGrid) return
  if (!demo && race.karts.some((k) => k.seat === i && active(k))) {
    if (qualifies) stats.drops++
    pause('Controller disconnected')
  }
}
/** Hears one phone, whichever way it speaks. */
let heard: (slot: number, data: unknown) => void = () => {}
const links = new Links(
  (seat, signal) => room.send(seat + 1, signal),
  (seat, data) => {
    // Only its thumbs come this way. All else is for the server to bring.
    if ((data as { t?: unknown } | null)?.t === 'controls')
      heard(seat + 1, data)
  },
)
function listen() {
  room.on('join', ({ slot }) => {
    if (seats.get(slot - 1)?.connected) linkLost(slot - 1)
    room.send(slot, { t: 'identify' })
  })
  room.on('message', ({ slot, data }) => heard(slot, data))
  heard = (slot, data) => {
    const v = message.safeParse(data)
    if (!v.success) return
    const m = v.data,
      i = slot - 1
    let d = seats.get(i)
    if (m.t === 'hello') {
      const fixed = lockedSeats()
      const freshBinding = !d || !d.connected
      const soloFull = solo() && !d && seats.size > 0
      if (
        soloFull ||
        (d && d.token !== m.token) ||
        (!d &&
          (phase !== 'lobby' || pending || (fixed && !fixed.includes(i)))) ||
        demo
      ) {
        const next =
          phase === 'lobby' && !pending && !demo && !soloFull
            ? (fixed ?? grid).find((s) => !seats.has(s))
            : undefined
        room.send(slot, {
          t: 'denied',
          solo: soloFull,
          later: phase !== 'lobby' || pending || demo,
          retry: next === undefined ? undefined : next + 1,
        })
        room.kick(slot)
        return
      }
      if (!d || !d.connected) {
        d = {
          use: 0,
          token: m.token,
          gen: randomId(),
          seq: -1,
          // Back in time for the start, so there is no need to tap again.
          ready:
            (starters.includes(i) &&
              (pending || phase === 'countdown' || onGrid)) ||
            (phase === 'lobby' && (d?.keen ?? 0) > performance.now()),
          connected: true,
          missing: 0,
          last: performance.now(),
          input: neutral(),
          needsNeutral: true,
        }
        seats.set(i, d)
        if (phase === 'lobby' && m.look !== undefined) casting.pick(i, m.look)
        event('bound P' + (i + 1))
      }
      send(i)
      if (freshBinding) void links.open(i, d.gen)
      if (personal() && freshBinding) sendView(i, true)
      if (phase === 'lobby') lobby()
      return
    }
    if (!d || m.gen !== d.gen) return
    if (m.t === 'look') {
      if (phase === 'lobby') {
        casting.pick(i, m.look)
        lobby()
      }
      // The answer also tells a phone that somebody else was faster.
      send(i)
      return
    }
    if (m.t === 'direct') {
      links.answer(i, m.id, m.sdp)
      return
    }
    if (m.t === 'busy') {
      d.busy = performance.now() + 8000
      return
    }
    if (m.t === 'bye') {
      if (phase === 'lobby' || phase === 'results') {
        seats.delete(i)
        links.close(i)
        if (phase === 'lobby') lobby()
      } else {
        const starting = phase === 'countdown' || onGrid
        linkLost(i)
        if (starting) pause('Controller disconnected')
      }
      return
    }
    if (!d.connected) {
      room.send(slot, { t: 'identify' })
      return
    }
    if (m.seq <= d.seq || m.epoch !== epoch) return
    d.last = performance.now()
    d.seq = m.seq
    if (d.needsNeutral) {
      if (gpSession() ? gpNeedsNeutral(m) : m.steer || m.brake) return
      d.needsNeutral = false
      d.use = m.use ?? 0
    }
    const use =
      d.input.use ||
      ((m.use ?? 0) > d.use && phase === 'race' && (gpSession() || !m.brake))
    d.use = Math.max(d.use, m.use ?? 0)
    d.input = gpSession()
      ? gpPadInput(m, use)
      : { steer: m.steer, brake: m.brake, use }
    if (gpSession() && race.gp?.autoGas && m.autoGas !== undefined)
      race.gp.autoGas[i] = !!m.autoGas
    if (gpSession() && m.help !== undefined) gpSetHelp(race, i, m.help)
    if (phase === 'results') {
      // The phones turn the page as well.
      const pressed = m.ready !== d.ready
      d.ready = m.ready
      if (pressed) {
        if (document.body.classList.contains('recap')) moments.skip()
        else if (film.playing) film.stop()
        else onward()?.click()
      }
      return
    }
    if (flight) {
      // Everybody is ready. What they press now means: go on.
      if (m.ready !== d.ready || (m.brake && !d.honked)) flight.land()
      d.honked = m.brake
      send(i)
      return
    }
    if (phase === 'lobby') {
      front.steer(i, m.steer)
      if (m.brake && !d.honked) front.hop(i)
      d.honked = m.brake
    }
    if ((phase === 'lobby' || phase === 'pause') && m.ready !== d.ready) {
      d.ready = m.ready
      send(i)
      if (phase === 'lobby') lobby()
      if (d.ready) {
        const many = [...seats.values()].filter((d) => d.ready).length
        play('ready', i, { pitch: [0, 0, 4, 7, 12][many] })
      }
    }
  }
  room.on('leave', ({ slot }) => linkLost(slot - 1))
  let lost = 0
  room.on('status', (state) => {
    clearTimeout(lost)
    if (state === 'connected') warn('')
    else if (state === 'closed')
      warn('Room closed. Reload to start a new room.')
    // A TV that was deaf for a moment is back before anybody can read this.
    else
      lost = window.setTimeout(
        () => warn('Server connection lost. Reconnecting…'),
        1500,
      )
    if (
      state !== 'connected' &&
      !demo &&
      (phase === 'race' || phase === 'countdown')
    ) {
      seats.forEach((d, i) => {
        if (d.connected) linkLost(i)
      })
    }
    if (state === 'connected')
      for (let i = 1; i <= 4; i++)
        if (room.connected(i)) room.send(i, { t: 'identify' })
  })
}
/** Back to the grid. Between the races of a cup its show stays on top. */
function reset(keepShow: unknown = false) {
  if (pending) return
  hideGpTune()
  tour.interrupt()
  if (keepShow !== true) show.close()
  cup.interrupt()
  cup = tournament
  resultBySeat.clear()
  el('confetti')?.remove()
  warn('')
  qualifies = false
  demo = false
  resuming = false
  race = createRace([])
  trial = undefined
  run = undefined
  el('shade').hidden = true
  el('game').hidden = true
  el('lobby').hidden = false
  btn('pause').hidden = true
  seats.forEach((d) => (d.ready = false))
  // Between the races of a cup its card covers the room.
  if (keepShow !== true) front.wake()
  fresh('lobby')
  sendView()
  lobby()
}
function stage() {
  const set = race.karts.filter((k) => race.views?.includes(k.seat))
  el('views').className = 'players' + set.length
  el('views').innerHTML =
    set
      .map(
        (
          k,
        ) => `<div class="pane" style="--c:${colors[k.seat]};--n:${names[k.seat].length}" id="pane${k.seat}">
 <b class="flag">${symbols[k.seat]} P${k.seat + 1} · ${names[k.seat]}</b><b class="place"></b>
 <div class="turnhint"><svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M3 30V14a7 7 0 017-7h7V1l13 10-13 10v-6h-5a2 2 0 00-2 2v13z"/></svg><span></span></div><div class="charge" hidden><i></i></div><div class="prize"></div><div class="indicator"></div><div class="progress"><div></div></div><span class="distance"></span>
 <div class="over"></div></div>`,
      )
      .join('') +
    (set.length === 3 ? '<div class="standings" id="standings"></div>' : '')
  el('lobby').hidden = true
  el('game').hidden = false
  btn('pause').hidden = false
  if (gpSession()) gpHudReset()
  race.karts.forEach(hud)
  show.close()
}
const seatNames = (list: number[]) =>
  new Intl.ListFormat('en').format(list.map((i) => 'P' + (i + 1)))
const waitText = (list: number[]) => 'Waiting for ' + seatNames(list) + '…'
/** Gives a phone that has just dropped out a moment to come back. */
async function gather(people: number[]) {
  const until = performance.now() + REJOIN
  for (;;) {
    const gone = people.filter((i) => !seats.get(i)?.connected)
    if (
      people.some(
        (i) => !seats.has(i) || (!gone.includes(i) && !seats.get(i)!.ready),
      )
    )
      throw Error('All drivers must be ready.')
    if (!gone.length) return
    if (performance.now() > until)
      throw Error(
        seatNames(gone) +
          ' did not come back. Check that phone and start again.',
      )
    warn(waitText(gone))
    await new Promise((done) => setTimeout(done, 100))
  }
}
/** The look round before a race, while it is on. */
let flight: Flight | null = null
/** The places that have been on the paper this evening. */
const seen = new Set<string>()
async function begin(isDemo: boolean) {
  if (!loaded || pending || (!isDemo && btn('start').disabled)) return
  if (phase === 'lobby') cup = isDemo ? new CupHost(true) : tournament
  const previous = demo
  demo = isDemo
  const { people, all, cpu } = roster()
  starters = demo ? [] : people
  pending = true
  try {
    let seed = crypto.getRandomValues(new Uint32Array(1))[0]
    if (grand()) {
      if (!tour.active)
        await tour.start(
          settings.cup,
          settings.route,
          settings.skill,
          settings.hazards,
          isDemo ? demoSeat : null,
        )
      seed = await tour.begin(isDemo ? demoSeat : null)
    } else if (settings.mode === 'cup') {
      if (
        cup.active &&
        !demo &&
        !(await confirmGame(
          'Returning drivers',
          people.map((i) => 'P' + (i + 1) + ' ' + names[i]).join(' · '),
          'Same drivers',
        ))
      ) {
        demo = previous
        return
      }
      const encoded = new TextEncoder().encode(JSON.stringify(course))
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', encoded)),
        (x) => x.toString(16).padStart(2, '0'),
      ).join('')
      seed = await cup.begin(
        all,
        {
          key: settings.key,
          hash,
          difficulty: settings.skill,
          hazards: settings.hazards,
        },
        settings.steal,
        cpu,
      )
    }
    if (!demo) await gather(people)
    warn('')
    const place = worldOf(settings)
    await paper.cover(invitation())
    el('shade').hidden = true
    el('confetti')?.remove()
    endParty()
    front.rest()
    await buildTrack()
    const now = performance.now()
    seats.forEach((d) => {
      if (d.connected) d.last = now
    })
    replay.clear()
    film.clear()
    moments.clear()
    battles.clear()
    lastInput.clear()
    notified.clear()
    resultBySeat.clear()
    rivals.clear()
    race = configured(all, seed)
    tally = new Tally()
    homeAt = 0
    trial = undefined
    run = undefined
    if (grandTrial()) {
      run = new GrandTrial(
        store,
        settings.key,
        settings.skill,
        gpHash(),
        all[0],
        await staffGhost(settings.key, settings.skill),
        !gpPendingTune(),
      )
      run.before(race)
      run.show(race)
    } else if (settings.mode === 'trial') {
      const bytes = new TextEncoder().encode(JSON.stringify(course))
      const key = Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
        (b) => b.toString(16).padStart(2, '0'),
      ).join('')
      let cache: Storage | null = null
      try {
        cache = localStorage
      } catch {}
      trial = new Trial(
        [key, settings.skill, !!course && settings.hazards].join('.'),
        cache,
      )
      trial.update(race)
    }
    race.views = demo && splitDemo && !trial && !run ? all : people
    race.cpu = cpu
    for (const i of cpu) rivals.set(i, new Rival(settings.skill))
    qualifies =
      !demo &&
      people.length === 4 &&
      !course &&
      !director &&
      !multi() &&
      !gpSession()
    if (!gpSession()) readCourse()
    stage()
    render()
    // Whoever sees a place for the first time reads what is special about it.
    const known = seen.has(place)
    seen.add(place)
    const grid = looks ? (track?.flies ?? null) : null
    if (grid !== null) {
      // Who has been here this evening only sees who stands on the grid.
      flight = new Flight(
        invitation(),
        (t) => track!.fly(race, t),
        () => play('hint'),
        known ? grid : 0,
      )
      broadcast()
    }
    await paper.tear(known || flight ? 900 : 2600)
    if (flight) {
      flight.start()
      await flight.landed
      flight = null
    }
    resuming = false
    if (grid === null) countIn()
    else await sweep(countIn)
  } catch (e) {
    cup.interrupt()
    tour.interrupt()
    demo = previous
    warn(e instanceof Error ? e.message : String(e))
    if (paper.over) {
      el('game').hidden = true
      el('lobby').hidden = false
      front.wake()
      void paper.tear()
    }
  } finally {
    pending = false
    lobby()
  }
}
btn('start').onclick = () => {
  if (keyboardOnly()) {
    splitDemo = false
    void begin(true)
  } else void begin(false)
}
btn('demo').onclick = () => {
  splitDemo = false
  demoSeat = 0
  void begin(true)
}

function countIn() {
  el('shade').hidden = true
  btn('pause').hidden = false
  timer = performance.now() + 3000
  countdown = 4
  const player = demo
    ? `<strong>P${demoSeat + 1} · ${names[demoSeat]}</strong> `
    : ''
  if (gpSession()) {
    el('coach').innerHTML = demo
      ? player +
        (battle() ? '<span>Pop their balloons!</span>' : '') +
        (justSteer()
          ? '<span><kbd>←</kbd> <kbd>→</kbd> Steer</span>'
          : '<span><kbd>↑</kbd> Gas</span>') +
        '<span><kbd>↓</kbd> Brake</span><span><kbd>X</kbd> Item</span><span><kbd>H</kbd> Steering help</span><span><kbd>T</kbd> Tune</span>'
      : battle()
        ? 'Pop the balloons of the others · Tap ITEM to use what you find'
        : 'Steer with the stick · Tap BRAKE for tight bends · Tap ITEM to use'
  } else {
    el('coach').innerHTML = demo
      ? player +
        '<span><kbd>← →</kbd> Steer</span><span><kbd>Space</kbd> Brake</span>' +
        (giftRows.length ? '<span><kbd>X</kbd> Item</span>' : '') +
        (!trial && !director ? '<span><kbd>S</kbd> Views</span>' : '')
      : 'Auto gas · Steer into a bend and let go on gold'
  }
  el('go').textContent = ''
  fresh('countdown')
  frameTime = 0
  lastSent = -Infinity
  render()
}
function overlay(
  eyebrow: string,
  title: string,
  body: string,
  items: [string, () => void, (string | undefined)?][],
) {
  el('shade').hidden = false
  btn('pause').hidden = true
  el('eyebrow').textContent = eyebrow
  el('title').textContent = title
  el('body').innerHTML = body
  el('options').replaceChildren()
  for (const [i, [label, fn, pad]] of items.entries()) {
    const b = document.createElement('button')
    b.className = 'btn ' + (i === 0 ? 'primary' : 'ghost')
    b.textContent = label
    if (pad) b.dataset.pad = pad
    b.onclick = fn
    el('options').append(b)
  }
  // Enter goes on, for whoever plays on the keyboard. Wait a moment, so that a
  // key held down in the race does not skip the screen.
  if (keyboardOnly()) {
    const first = el('options').firstElementChild as HTMLButtonElement | null
    setTimeout(() => {
      if (first?.isConnected && !el('shade').hidden) first.focus()
    }, 900)
  }
}
function pause(reason: string) {
  if (phase === 'countdown' && !resuming) {
    reset()
    // In the middle of a cup, everyone gets ready again on the same card.
    if (grand() && tour.active && tour.completed) void nextRace()
    return
  }
  if (phase !== 'race' && phase !== 'countdown' && phase !== 'pause') return
  pauseReason = reason
  resuming = true
  if (phase !== 'pause') {
    fresh('pause')
    overlay('Pit stop', 'Race paused', '<p id="why"></p>', [
      ['Resume', countIn],
      [
        'Back to lobby',
        async () => {
          if (
            demo ||
            (await confirmGame(
              'Back to lobby?',
              'This round will be abandoned.',
              'Leave round',
            ))
          )
            void goHome()
        },
      ],
    ])
    const b = document.createElement('button')
    b.id = 'retire'
    b.className = 'btn ghost'
    b.textContent = 'Retire missing'
    b.onclick = () => {
      for (const k of race.karts)
        if (active(k) && !rivals.has(k.seat) && !seats.get(k.seat)?.connected) {
          if (race.battle) battleApi()!.leaveBattle(race, k.seat)
          else k.retired = true
        }
      if (race.gp && race.battle && race.gp.flow === 'finish') {
        race.done = true
        results()
        return
      }
      if (!race.karts.some(active)) results()
    }
    el('options').append(b)
  }
  pausedUI()
}
function pausedUI() {
  const missing = race.karts.filter(
    (k) =>
      active(k) &&
      !demo &&
      !rivals.has(k.seat) &&
      !seats.get(k.seat)?.connected,
  )
  const waiting = race.karts.filter(
    (k) =>
      active(k) && !demo && !rivals.has(k.seat) && !seats.get(k.seat)?.ready,
  )
  // Nobody has to drive before there is something to see.
  const dark = !!track?.dark
  const remain = Math.ceil(
    Math.max(
      0,
      ...missing.map(
        (k) => 20000 - performance.now() + seats.get(k.seat)!.missing,
      ),
    ) / 1000,
  )
  el('why').textContent = missing.length
    ? 'Waiting for ' +
      missing.map((k) => 'P' + (k.seat + 1)).join(', ') +
      '. Reopen the controller.' +
      (remain ? '  ' + remain + 's' : '')
    : waiting.length
      ? 'Tap Ready on ' + waiting.map((k) => 'P' + (k.seat + 1)).join(', ')
      : dark
        ? 'The picture is coming back. One moment…'
        : pauseReason
  el('options').querySelector('button')!.disabled = !!waiting.length || dark
  btn('retire').hidden = !missing.length || !!remain
}
btn('pause').onclick = () => pause('Paused by host')
async function endCup() {
  try {
    await cup.end()
    reset()
  } catch (e) {
    warn(String(e))
  }
}
async function recordCup() {
  if (pending) return
  pending = true
  try {
    await cup.commit(race)
  } catch (e) {
    overlay(
      'Family cup',
      'Save interrupted',
      '<p id="saveError"></p>' + cup.html(),
      [
        ['Retry save', recordCup],
        ['Export', () => cup.export()],
        [
          'End cup',
          async () => {
            if (
              await confirmGame(
                'End cup?',
                'Delete saved standings and the unsaved heat?',
                'Delete cup',
              )
            )
              void endCup()
          },
        ],
      ],
    )
    el('saveError').textContent = String(e)
    return
  } finally {
    pending = false
  }
  race.karts.forEach((k) =>
    resultBySeat.set(
      k.seat,
      (cup.finished ? cup.title + ' · ' : '') +
        (k.finish === null ? 'DNF' : clock(k.finish)) +
        ' · ' +
        cup.total(k.seat) +
        ' pts',
    ),
  )
  broadcast()
  overlay(demo ? 'Practice cup' : 'Family cup', cup.title, cup.html(), [
    [
      cup.finished ? 'Finish cup' : 'Next heat',
      cup.finished ? endCup : () => (demo ? begin(true) : goHome()),
    ],
    ...replayAction(),
    ['Export scores', () => cup.export()],
    ...(cup.finished ? [] : [['Lobby', goHome] as [string, () => void]]),
  ])
  celebrate()
}
/** Who drove this seat in the last race. */
const whoDrove = (seat: number) =>
  tour.races.at(-1)?.humans.includes(seat) ? 'Player ' + (seat + 1) : 'CPU'
let showTimer = 0
/** Moves the show along by itself. Phones have no button for it. */
function later(view: string, run: () => void, ms: number) {
  clearTimeout(showTimer)
  showTimer = window.setTimeout(() => show.view === view && run(), ms)
}
async function recordTour() {
  const humans = race.karts.map((k) => k.seat).filter((i) => !rivals.has(i))
  try {
    await tour.commit(race, humans, tally.deeds)
  } catch (e) {
    warn(String(e))
    reset()
    return
  }
  for (const s of tour.table)
    resultBySeat.set(
      s.seat,
      (s.finish ? places[s.finish - 1] : 'Out of time') +
        ' · +' +
        s.earned +
        (s.earned === 1 ? ' point' : ' points'),
    )
  broadcast()
  await recap()
  if (phase !== 'results') return
  const go = tour.finished ? podium : nextRace
  const goLater = () => {
    if (tour.finished || seats.size) later('table', go, 9000)
  }
  await show.results(tour, whoDrove, [
    {
      label: tour.finished ? 'To the podium' : 'Next race',
      run: go,
      pad: tour.finished ? 'To the podium!' : 'Next race!',
    },
    ...(film.ready
      ? [
          {
            label: 'Watch replay',
            run: async () => {
              // The table waits until the replay is over.
              clearTimeout(showTimer)
              await film.play(track!)
              if (phase === 'results') goLater()
            },
          },
        ]
      : []),
    { label: 'Lobby', run: () => goHome() },
  ])
  goLater()
}
/** Loads the next course behind its card, while everyone gets ready. */
async function nextRace() {
  clearTimeout(showTimer)
  if (pending || !tour.active || tour.finished) return
  if (!tour.kept) warn('')
  show.next(tour, [
    { label: 'Start race', run: startNext, id: 'tourGo' },
    { label: 'Lobby', run: () => goHome() },
  ])
  reset(true)
  crew()
  // Let the card appear before the course takes the processor.
  await new Promise((done) => setTimeout(done, 420))
  if (show.view !== 'next') return
  await applySettings({ ...settings, key: tour.key! }, director, true)
}
const startNext = () => {
  splitDemo = false
  void begin(!seats.size)
}
/** Updates the seats on the next-race card. Starts once every phone is ready. */
function crew() {
  if (show.view !== 'next') return
  const phones = [...seats.values()]
  const waiting = grid.map<Waiting>((seat) => {
    const d = seats.get(seat)
    return {
      seat,
      phone: !phones.length
        ? seat === demoSeat
          ? 'ready'
          : null
        : d
          ? !d.connected
            ? 'away'
            : d.ready
              ? 'ready'
              : 'waiting'
          : null,
    }
  })
  const open = loaded && !pending && settings.key === tour.key
  const everyone = phones.every((d) => d.connected && d.ready)
  show.crew(
    tour,
    waiting,
    !open
      ? 'Getting the course ready…'
      : !phones.length
        ? 'Press Enter to race'
        : everyone
          ? 'Here we go!'
          : 'Tap Ready on your phone. Join any time with code ' + room.code,
    open && everyone,
  )
  if (open && everyone && phones.length) later('next', startNext, 1400)
  else clearTimeout(showTimer)
}
async function podium() {
  clearTimeout(showTimer)
  for (const s of tour.table)
    resultBySeat.set(
      s.seat,
      ['You won the cup!', 'So close!', 'On the podium!', 'Well raced!'][
        s.place - 1
      ],
    )
  broadcast()
  // The cup is handed over at home, under the tree.
  await paper.cover({
    place: tour.name,
    title: 'And the cup goes to…',
    trick: 'Everybody gets a prize',
    picture: stripPicture(tour.keys),
  })
  await Promise.race([
    front.mend(),
    new Promise((done) => setTimeout(done, 6000)),
  ])
  const gala = front.gala(
    tour.table.map(({ seat, place }) => ({ seat, place })),
  )
  void show.podium(
    tour,
    whoDrove,
    tour.awards,
    [
      {
        label: 'Another cup',
        run: () => void endTour(true),
        pad: 'Another cup!',
      },
      { label: 'Finish', run: () => void endTour(false) },
    ],
    gala,
    paper.tear(1700),
  )
}
async function endTour(again: boolean) {
  await goHome(async () => {
    await tour.end()
    reset()
    const route = tourRoute(settings.cup, false)
    await applySettings({ ...settings, route, key: route[0] }, director)
  })
  if (again) showSetup(settings)
}
/** The best moment of the race once more, before anybody looks at a table. */
const moments = new Highlights()
/** Without the look round before a race and the one back after it, for tests. */
const looks = query.get('fly') !== '0'
async function recap() {
  moments.finish()
  if (!looks || !moments.ready || !track) return
  document.body.classList.add('recap')
  await sweep(() => (el('go').textContent = ''))
  if (phase === 'results') await moments.play(track)
  document.body.classList.remove('recap')
}
/** Ends the party in the room under the tree, if there is one. */
let endParty = () => {}
/** After every race the drivers meet on the steps, beside the table. */
async function party(order: number[]) {
  const mine = race
  if (moments.ready) await recap()
  else await new Promise((done) => setTimeout(done, 1500))
  // It may still be under construction, and somebody may drive on meanwhile.
  await front.mend()
  const over = () => race !== mine || phase !== 'results' || show.open
  if (over() || !front.ready) return
  await sweep(() => {
    if (over()) return
    const gala = front.gala(
      order.map((seat, i) => ({ seat, place: i + 1 })),
      { alone: true, lean: -0.19 },
    )
    document.body.classList.add('party')
    endParty = () => {
      endParty = () => {}
      document.body.classList.remove('party')
      gala?.end()
    }
  })
}
function results() {
  if (phase === 'results') return
  fresh('results')
  void front.mend()
  if (qualifies && race.karts.every((k) => k.finish !== null)) stats.races++
  play(fanfare(race))
  const stop = stopAt(settings.key)
  const mark = passport.finish(settings.key, race)
  const trip = mark && stop ? stampMessage(stop, passport, mark) : ''
  const next = passport.next(settings.key)
  // After one race there is another place to see. That is the big button.
  const visitNext: [string, () => void, string][] =
    (settings.mode === 'race' || solo()) && settings.key !== 'studio'
      ? [
          [
            'Next: ' + titleOf(gpRename(next) as Key),
            () => void visit(next, true),
            'Next race!',
          ],
        ]
      : []
  if (grand()) {
    void recordTour()
    return
  }
  if (settings.mode === 'cup') {
    overlay('Family cup', 'Saving heat…', '', [])
    void recordCup()
    return
  }
  const a = race.battle
  const list = a ? battleApi()!.battleOrder(race) : ordered(race)
  const winners = a
    ? a.winners
    : list
        .filter((k) => k.finish !== null && k.finish === list[0].finish)
        .map((k) => k.seat)
  const outcome = solo() ? soloRecord(settings.key, settings.skill, race) : null
  const outcomeOfTrial = run?.finish()
  const lapRecord = outcomeOfTrial ?? trial?.finish(race)
  const title =
    lapRecord?.title ??
    (winners.length === 0
      ? 'No finishers'
      : winners.length > 1
        ? a
          ? 'Shared victory!'
          : 'Photo finish • Tie'
        : names[winners[0]] + ' wins!')
  const rows = list
    .map((k) => {
      const i = k.seat,
        d = a?.drivers[i]
      const detail = d
        ? d.gone
          ? 'Left'
          : d.pops + (d.pops === 1 ? ' pop' : ' pops')
        : k.finish === null
          ? 'DNF'
          : clock(k.finish)
      resultBySeat.set(
        i,
        (lapRecord
          ? title
          : winners.includes(i)
            ? 'You won!'
            : a
              ? places[battleApi()!.battlePlace(race, i) - 1] + ' place'
              : k.finish === null
                ? title
                : places[list.indexOf(k)] + ' place') +
          ' · ' +
          (outcomeOfTrial?.detail ?? detail),
      )
      return (
        '<div class="line"><b style="color:' +
        colors[i] +
        '">' +
        portrait(i) +
        (rivals.has(i) ? 'CPU' : 'Player ' + (i + 1)) +
        ' · ' +
        names[i] +
        '</b><span>' +
        (d?.balloons ? balloonRow(d.balloons, balloonColors(race)[i]) : '') +
        ' ' +
        detail +
        '</span></div>'
      )
    })
    .join('')
  broadcast()
  overlay(
    lapRecord
      ? outcomeOfTrial
        ? gpName() + ' · ' + levelName[settings.skill]
        : 'Time trial'
      : solo()
        ? 'Single player · ' + levelName[settings.skill]
        : demo
          ? 'Keyboard rehearsal'
          : a
            ? gpName()
            : 'Finish line',
    title,
    outcomeOfTrial
      ? outcomeOfTrial.html + trip
      : rows +
          (outcome ? soloResult(outcome) : '') +
          (lapRecord
            ? '<p class="award">' + lapRecord.detail + '</p>'
            : outcome && !race.gp
              ? ''
              : showAwards(race, tally)) +
          trip,
    [
      ...visitNext,
      [
        outcomeOfTrial
          ? 'Try again'
          : a
            ? 'Rematch!'
            : demo
              ? 'Drive again'
              : 'Race again',
        a ? rematch : () => (demo ? begin(true) : goHome()),
        outcomeOfTrial ? 'Try again' : a ? 'Rematch!' : 'Race again',
      ],
      ...(solo()
        ? [
            [
              'Difficulty',
              async () => {
                await goHome()
                showSetup(settings)
              },
            ] as [string, () => void],
          ]
        : []),
      ...replayAction(),
      ['Lobby', () => void goHome()],
      ...(!demo && !solo()
        ? [
            [
              'Change players',
              () => {
                room.close()
                location.reload()
              },
            ] as [string, () => void],
          ]
        : []),
    ],
  )
  if (visitNext.length) el('options').children[0].id = 'tripNext'
  if (trip) btn('tripReview').onclick = () => openTrip(passport)
  if (winners.length) celebrate()
  if (!lapRecord) void party(list.map((k) => k.seat))
}

/** Once more, and on to another arena for those who like surprises. */
async function rematch() {
  const keyboard = demo
  await paper.cover()
  battles.next()
  reset()
  if (settings.arena === 'surprise') await applySettings(settings, director)
  if (keyboard) await begin(true)
  else await paper.tear()
}

const places = ['1st', '2nd', '3rd', '4th']
/** The time to beat, and how far ahead of it this driver is. */
function trialHud(run: GrandTrial, pane: HTMLElement) {
  const place = pane.querySelector<HTMLElement>('.place')!
  place.classList.add('trial-rival')
  if (place.textContent !== run.rival) place.textContent = run.rival
  let split = pane.querySelector<HTMLElement>('.trial-split')
  if (!split) {
    split = document.createElement('b')
    split.className = 'trial-split'
    pane.append(split)
  }
  const live = !!run.split && performance.now() < run.split.until
  split.hidden = !live
  if (!live) return
  split.classList.toggle('good', run.split!.good)
  if (split.textContent !== run.split!.text) split.textContent = run.split!.text
}
function hud(k: Race['karts'][number]) {
  const i = k.seat,
    pane = el('pane' + i)
  if (!pane || !race.views?.includes(i)) return
  const set = (s: string, t: string) => {
    const node = pane.querySelector(s)!
    if (node.textContent !== t) node.textContent = t
  }
  if (race.battle) {
    const watching = track?.watching(i) ?? ''
    battleHud(race, i, pane, !rivals.has(i), !demo, watching)
    const d = race.battle.drivers[i]
    const fresh = d.out >= 0 && race.tick - d.out < 150 && !race.done
    set('.over', race.gp!.flow === 'race' && fresh ? 'Out of balloons!' : '')
    return
  }
  if (race.gp) {
    gpHud(race, i, rank(race, k), pane, !rivals.has(i), !demo)
    if (run) trialHud(run, pane)
    set(
      '.over',
      k.retired
        ? 'Retired'
        : k.finish !== null
          ? 'Finished  ' +
            clock(k.finish) +
            (track?.watching(i) ? '\nWatching ' + track.watching(i) : '')
          : '',
    )
    return
  }
  guide(k, pane, settings.skill !== 'hard' && !rivals.has(i))
  const meter = pane.querySelector<HTMLElement>('.charge')!
  const charge = k.drift?.charge ?? 0
  meter.hidden = !charge || !active(k)
  meter.classList.toggle('hot', charge >= 18)
  meter.querySelector('i')!.style.width = (charge / 30) * 100 + '%'
  set(
    '.place',
    trial
      ? trial.best
        ? 'Best ' + clock(trial.best)
        : 'Time trial'
      : places[rank(race, k) - 1],
  )
  set(
    '.distance',
    Math.max(0, Math.round(k.s)) + ' / ' + Math.round(LENGTH) + ' m',
  )
  const inp = lastInput.get(i)
  set(
    '.indicator',
    active(k)
      ? inp?.brake
        ? 'BRAKE'
        : inp?.steer
          ? inp.steer < 0
            ? '◀'
            : '▶'
          : ''
      : '',
  )
  const prize = pane.querySelector<HTMLElement>('.prize')!
  const text =
    (charge >= 18
      ? 'RELEASE!'
      : k.drift?.burst
        ? 'CORNER BOOST'
        : k.drift?.slow
          ? 'SAND'
          : k.drift?.grip
            ? 'SLIPPERY'
            : '') ||
    k.gift.notice ||
    (k.gift.ticks
      ? '» TURBO'
      : k.gift.held
        ? { Dash: '» Dash', Swap: '⇄ Swap', 'Catch-up': 'ϟ Catch-up' }[
            k.gift.held
          ] + (demo && i === demoSeat ? ' · X' : '')
        : '')
  set('.prize', active(k) ? text : '')
  prize.style.backgroundColor =
    charge >= 18 || k.drift?.burst || k.gift.ticks
      ? '#007472'
      : k.gift.held === 'Swap'
        ? '#6f3ab8'
        : k.gift.held === 'Catch-up'
          ? '#008561'
          : '#9e5100'
  set(
    '.over',
    k.retired
      ? 'Retired'
      : k.finish !== null
        ? 'Finished  ' + clock(k.finish)
        : '',
  )
  pane.querySelector<HTMLElement>('.progress div')!.style.width =
    Math.max(0, Math.min(100, (k.s / LENGTH) * 100)) + '%'
}
let last = 0,
  steps = new Steps()
/** How long a start waits for a phone that dropped out. */
const REJOIN = 10000
/** The drivers of the race that is about to start, on phones. */
let starters: number[] = []
/** From the green light until every phone has answered it. */
let onGrid = false
let waitUntil = 0
const lastInput = new Map<number, Input>()
/** The computer drives everyone for a while, or to the finish. For tests. */
function runAhead(seconds = Infinity) {
  if (!race.gp || !['countdown', 'race', 'pause'].includes(phase)) return false
  autopilot = true
  const inputs = new Map<number, Input>()
  while (race.gp.flow === 'countdown') {
    stepGpHost(race, inputs)
    run?.update(race, 0)
  }
  if (phase === 'countdown') fresh('race')
  onGrid = false
  for (let n = seconds * HZ; n > 0 && !race.done; n--) tick(true)
  autopilot = false
  if (race.done) results()
  return true
}
/** Set by tests: the computer drives everyone. */
let autopilot = false
/** When the last person came home, while computer drivers still race. */
let homeAt = 0
/** One step of the race. A quiet step makes no sound and shows no notes. */
function tick(quiet = false) {
  battles.before(race)
  const before = race.karts.map((k) => ({
    held: k.gift.held,
    bursts: k.drift?.chains ?? 0,
  }))
  for (const k of race.karts) {
    const ai = rivals.get(k.seat)
    if (ai)
      lastInput.set(
        k.seat,
        race.gp ? gpCpu(race, k.seat, settings.skill) : ai.input(race, k),
      )
  }
  if (autopilot)
    for (const k of race.karts)
      if (!rivals.has(k.seat))
        lastInput.set(k.seat, gpCpu(race, k.seat, 'hard'))
  run?.before(race)
  if (race.battle)
    for (const [seat, input] of lastInput)
      if (battleOut(race, seat, input)) track?.another(seat)
  if (race.gp) stepGpHost(race, lastInput)
  else step(race, lastInput, settings.mode === 'cup' ? cup.onSwap : undefined)
  if (race.gp) {
    if (!race.battle) tally.update(race)
    run?.update(race, performance.now())
    if (quiet) return
    drainGp(race, play)
    if (race.battle) battleNotes(race)
    else gpNotes(race)
    if (race.gp.events.some((e) => e.kind === 'finalLap'))
      gpBanner('Final lap!', 1900)
    else if (race.gp.events.some((e) => e.kind === 'lap'))
      gpBanner('Lap ' + (race.gp.leaderLap || 2), 1300)
  }
  trial?.update(race)
  replay.capture(race)
  film.capture(race)
  if (looks) moments.watch(race, (seat) => !rivals.has(seat))
  keyboardUse = false
  lastInput.forEach((input) => {
    if (input.use) input.use = false
  })
  race.karts.forEach((k, index) => {
    const prev = before[index]
    const { held } = k.gift
    if (prev.held !== held) {
      if (!demo) send(k.seat)
      if (!rivals.has(k.seat))
        play(held ? 'pickup' : (prev.held ?? 'pickup'), k.seat)
    }
    if ((k.drift?.chains ?? 0) > prev.bursts && !rivals.has(k.seat))
      play('boost', k.seat)
  })
}
/** What the family looks at between races. Empty while they drive. */
const view = () =>
  paper.over
    ? 'wrap'
    : flight
      ? 'intro'
      : show.view ||
        (phase !== 'lobby'
          ? ''
          : dialog.open
            ? 'choose'
            : seats.size
              ? 'lobby'
              : 'title')
function frame(now: number) {
  requestAnimationFrame(frame)
  if (audio)
    hear(audio, race, {
      phase,
      view: view(),
      music: settings.music,
      on: sound && document.hasFocus(),
    })
  let elapsed = Math.max(0, now - last)
  last = now
  if (flight) return flight.frame(elapsed)
  if (phase !== 'race' && phase !== 'countdown') return
  if (phase === 'countdown') {
    if (holdStart()) {
      timer += elapsed
      return
    }
    if (race.gp) {
      for (const k of race.karts) {
        if (!rivals.has(k.seat))
          lastInput.set(
            k.seat,
            demo
              ? gpKeyboard(race, k.seat, keys, keyboardUse)
              : (seats.get(k.seat)?.input ?? {
                  steer: 0,
                  brake: false,
                  gas: false,
                }),
          )
      }
      for (
        let n = steps.take(elapsed);
        n > 0 && race.gp.flow === 'countdown';
        n--
      ) {
        for (const k of race.karts) {
          if (rivals.has(k.seat))
            lastInput.set(k.seat, gpCpu(race, k.seat, settings.skill))
        }
        stepGpHost(race, lastInput)
        run?.update(race, now)
        drainGp(race, play)
      }
      const label = gpGoLabel(race)
      if (el('go').textContent !== label) {
        el('go').textContent = label
        play(label === 'GO!' ? 'go' : 'count')
        broadcast()
      }
      if (race.gp.flow === 'race') {
        checkPads()
        if (holdStart()) return
        fresh('race')
        timer = now + 700
        elapsed = 0
        steps.clear()
        onGrid = !demo
      }
    } else {
      const time = Math.max(0, Math.ceil((timer - performance.now()) / 1000))
      if (countdown !== time) {
        countdown = time
        el('go').textContent = (time || 'GO!') + ''
        if (time) broadcast()
        play(time ? 'count' : 'go')
      }
      if (!time) {
        checkPads()
        if (holdStart()) return
        fresh('race')
        timer = now + 700
        elapsed = 0
        steps.clear()
        onGrid = !demo
      }
    }
  } else {
    // Hold the starting grid until all active pads acknowledge this epoch
    // with neutral controls. A slow scene transition cannot start a kart early.
    if (onGrid) {
      if (holdStart()) return
      elapsed = 0
      timer = now + 700
      onGrid = false
    }
    if (qualifies) frameTime += elapsed
    // The race stands still while the page does, so a hitch costs nobody
    // anything. The step limit below keeps the karts from jumping.
    if (!demo && elapsed > 4000) {
      if (frameTime) stats.frames.push(frameTime)
      frameTime = 0
      pause('Display interrupted')
      return
    }
    if (now >= timer) el('go').textContent = ''
    for (const k of race.karts) {
      if (!rivals.has(k.seat))
        lastInput.set(
          k.seat,
          demo
            ? race.gp
              ? gpKeyboard(race, k.seat, keys, keyboardUse)
              : {
                  steer:
                    Number(keys.has('ArrowRight') || keys.has('KeyD')) -
                    Number(keys.has('ArrowLeft') || keys.has('KeyA')),
                  brake: keys.has('Space') || keys.has('ArrowDown'),
                  use: keyboardUse,
                }
            : (seats.get(k.seat)?.input ?? neutral()),
        )
    }
    if (!demo) checkPads()
    if (phase !== 'race') {
      if (frameTime) stats.frames.push(frameTime)
      frameTime = 0
      return
    }
    for (
      let n = steps.take(elapsed, battles.pace(race, homeAt, now));
      n > 0 && !race.done;
      n--
    )
      tick()
    if (steps.behind && !demo) event('Dropped simulation backlog')
    if (!demo)
      for (const k of race.karts)
        if (!active(k) && !notified.has(k.seat)) {
          notified.add(k.seat)
          send(k.seat)
          event('Finish P' + (k.seat + 1))
        }
    // Nobody wants to watch the computer finish. Once every person is home and
    // has seen it, the rest of the race runs at once. A battle is fun to watch,
    // and only goes a little faster after a while.
    if (
      race.gp &&
      !race.done &&
      race.karts.every((k) => !active(k) || rivals.has(k.seat))
    ) {
      homeAt ||= now
      const until = performance.now() + 9
      if (!race.battle && now - homeAt > 2600)
        while (!race.done && performance.now() < until) tick(true)
    }
    if (race.done) results()
  }
  const seconds = (race.deadline - raceMs(race)) / 1000
  el('clock').textContent =
    phase === 'countdown'
      ? gpSession()
        ? gpName()
        : course?.name || 'Snow Circuit'
      : run
        ? clock(run.ms).slice(0, -1)
        : race.battle
          ? battleTime(race)
          : seconds <= 45
            ? Math.max(0, Math.ceil(seconds)) + ' s left'
            : clock(raceMs(race)).slice(0, -1)
  race.karts.forEach(hud)
  if (race.views?.length === 3)
    board(
      el('standings'),
      race.battle ? 'Balloons left' : 'Who is ahead?',
      (race.battle ? battleApi()!.battleOrder(race) : ordered(race)).map(
        (k, i) => ({
          seat: k.seat,
          place: race.battle ? String(i + 1) : places[rank(race, k) - 1],
          name: names[k.seat],
          who: rivals.has(k.seat)
            ? 'Computer'
            : symbols[k.seat] + ' Player ' + (k.seat + 1),
          color: colors[k.seat],
          face: portrait(k.seat),
          extra: race.battle
            ? race.battle.drivers[k.seat].balloons
              ? balloonRow(
                  race.battle.drivers[k.seat].balloons,
                  balloonColors(race)[k.seat],
                )
              : 'Out'
            : undefined,
        }),
      ),
    )
  // The grid has already rendered. Keep both GO transition frames free
  // for the phone handshake until a simulation tick can move the karts.
  if (
    phase !== 'countdown' &&
    (phase !== 'race' || elapsed > 0) &&
    render(phase === 'race') &&
    frameTime > 0
  ) {
    stats.frames.push(frameTime)
    frameTime = 0
  }
  if (personal() && !demo && now - lastSent >= SHOT) {
    lastSent = now
    shareRace(now)
    // The picture alone says nothing about coins, items and laps.
    if (race.gp && phase === 'race') sendNews()
  } else if (
    !demo &&
    !personal() &&
    phase === 'race' &&
    now - lastSent >= 125
  ) {
    lastSent = now
    if (!race.battle) broadcast()
    else {
      const v = battleApi()!.radarOf(race)
      room.broadcast({ t: 'radar', epoch, v })
      sendNews()
    }
  }
}
window.addEventListener('resize', () => {
  if (track && phase === 'countdown') render()
})
/**
 * Keeps the karts on the grid while a phone reconnects or is still busy
 * loading the course. Without it one short dropout would cancel the start.
 */
function holdStart() {
  const gone = race.karts
    .filter((k) => {
      const d = seats.get(k.seat)
      return (
        !demo &&
        active(k) &&
        !rivals.has(k.seat) &&
        (!d?.connected || (onGrid && d.needsNeutral))
      )
    })
    .map((k) => k.seat)
  const now = performance.now()
  if (!gone.length) {
    if (waitUntil) warn('')
    waitUntil = 0
    return false
  }
  waitUntil ||= now + REJOIN
  // The answer to the green light takes a moment. That is not worth a line.
  if (!onGrid || now > waitUntil - REJOIN + 1200) warn(waitText(gone))
  if (now < waitUntil) return true
  waitUntil = 0
  warn('')
  gone.forEach(linkLost)
  onGrid = false
  pause('Controller disconnected')
  if (phase !== 'pause')
    warn(seatNames(gone) + ' did not come back. Get ready again to start.')
  return true
}
let lastCheck = 0
function checkPads() {
  const now = performance.now()
  // While this page stands still it hears nobody. That is not the phones' fault.
  const stall = now - lastCheck - 200
  lastCheck = now
  if (stall > 0) seats.forEach((d) => (d.last = Math.min(now, d.last + stall)))
  // Warm-up is neutral. Socket leave events still cancel countdown immediately.
  if (!loaded || (phase === 'countdown' && now < timer)) return
  if (onGrid) return
  const live = phase === 'race' || phase === 'countdown'
  for (const [i, d] of seats) {
    if (!d.connected) continue
    const quiet = now - d.last
    // Release the controls at once, but ride out a short stall. A phone goes
    // quiet for a moment during system gestures and Wi-Fi hiccups.
    if (live && quiet > 350) d.input = neutral()
    // A phone that draws its first picture of a course stands still. A closed
    // connection is noticed without waiting for this.
    if (now < (d.busy ?? 0)) continue
    if (quiet > (phase === 'lobby' && (!d.ready || pending) ? 6000 : 1600))
      linkLost(i)
  }
}
setInterval(() => {
  checkPads()
  autoStart()
  tellNext()
  if (phase === 'pause') pausedUI()
}, 40)
window.addEventListener('pointerdown', () => flight?.land())
window.addEventListener('keydown', (e) => {
  if (flight && !e.repeat) {
    e.preventDefault()
    flight.land()
    return
  }
  if (
    document.documentElement.classList.contains('replaying') ||
    document.querySelector('dialog[open]')
  )
    return
  const target = e.target
  if (
    target instanceof HTMLElement &&
    (target.closest('#gpTune') ||
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  )
    return
  if (!e.repeat && demo && phase === 'race' && e.code === 'KeyX')
    keyboardUse = true
  if (
    demo &&
    (race.gp
      ? [
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'Space',
          'KeyA',
          'KeyD',
          'KeyW',
          'KeyX',
          'KeyR',
          'ShiftLeft',
          'ShiftRight',
        ]
      : ['ArrowLeft', 'ArrowRight', 'Space', 'KeyA', 'KeyD', 'ArrowDown']
    ).includes(e.code)
  ) {
    e.preventDefault()
    keys.add(e.code)
  }
  if (
    !e.repeat &&
    gpSession() &&
    (demo || solo()) &&
    e.key.toLowerCase() === 't'
  )
    void toggleGpTune()
  if (
    !e.repeat &&
    demo &&
    race.gp &&
    (phase === 'race' || phase === 'countdown') &&
    e.code === 'KeyH'
  )
    gpCoach(
      settings.skill === 'easy'
        ? 'On the Family level steering help is always on'
        : gpToggleKeyHelp()
          ? 'Steering help is on. It keeps you near the middle of the road'
          : 'Steering help is off',
      2600,
    )
  if (!e.repeat && e.key.toLowerCase() === 'v' && loaded) changeView()
  if (!e.repeat && e.key.toLowerCase() === 'p' && phase === 'race')
    pause('Paused by host')
  if (
    !e.repeat &&
    demo &&
    phase === 'race' &&
    e.code === 'KeyS' &&
    !trial &&
    !run &&
    !director
  ) {
    splitDemo = !splitDemo
    race.views = splitDemo ? grid : [demoSeat]
    stage()
  }
  if (e.key === 'Escape' && demo && !pending) reset()
  // One key is enough to play, unless a button is about to be pressed anyway.
  if (
    e.key === 'Enter' &&
    !e.repeat &&
    phase === 'lobby' &&
    !show.view &&
    !(target instanceof HTMLButtonElement)
  )
    btn(seats.size || keyboardOnly() ? 'start' : 'demo').click()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  if (phase === 'race' || phase === 'countdown') pause('Window lost focus')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Window hidden')
})
// The view repairs itself. Nobody should drive blind until then.
addEventListener('webglcontextlost', () => pause('Picture interrupted'), true)
/** Picks up a Grand Prix Cup where it stopped, after a reload or a crash. */
async function resumeTour() {
  if (!gpAllowed() || !(await tour.load())) return
  // A link that asks for something else wins. The cup waits in race setup.
  if (query.get('mode') && !grand()) return
  if (tour.finished && !grand()) {
    await tour.end()
    return
  }
  const { cup, difficulty, hazards, driver } = tour.rules!
  settings = {
    ...settings,
    mode: 'cup',
    key: tour.key!,
    cup,
    route: tour.keys,
    skill: difficulty,
    hazards,
    fill: true,
    steal: false,
  }
  demoSeat = driver ?? demoSeat
}
async function boot() {
  bootHoliday()
  void paper.cover(undefined, true)
  await resumeTour()
  try {
    await openCourse(settings)
  } catch {
    settings.key = gpAllowed() ? 'falls' : 'snow'
    settings.steal = false
    await openCourse(settings)
    warn('Could not load that circuit. Using ' + titleOf(settings.key) + '.')
  }
  try {
    if (!gpAllowed() && (await tournament.load()) && settings.mode === 'cup') {
      const saved = tournament.course()!
      if (tournament.finished) {
        overlay('Saved tournament', tournament.title, tournament.html(), [
          ['Finish cup', endCup],
          ['Export scores', () => tournament.export()],
        ])
      } else {
        const key = saved.key as Options['key']
        setRoute(roadOf(key), true)
        settings = {
          ...settings,
          mode: 'cup',
          key,
          skill: saved.difficulty as Options['skill'],
          hazards: saved.hazards,
          steal: tournament.steal,
          fill: !!tournament.cpu.length,
        }
      }
    }
  } catch (e) {
    warn('Saved cup unavailable. ' + String(e))
  }
  modeName()
  lobby()
  try {
    sessionStorage.removeItem('joinstick:host')
  } catch {}
  config = await (await fetch('/config')).json()
  if (config.remote && query.get('tv') !== 'split') director = true
  address = config.addresses[0] || ''
  room = await host({ slots: 4, server: location.origin })
  listen()
  if (config.remote) {
    await refreshInvite()
    setInterval(() => refreshInvite().catch((e) => warn(String(e))), 600000)
  } else showQR()
  btn('manual').disabled = false
  event('QR visible')
  fresh('lobby')
  await front.open(season.on, 6000)
  loaded = true
  lobby()
  void paper.tear(1100)
  void front.built.then(() => setTimeout(photos, 2500))
  unlockSound()
  soundTip()
  bindGpTune(
    () => {
      const keyboard = demo || (solo() && !seats.size)
      reset()
      void begin(keyboard)
    },
    () => race,
  )
  ;(window as unknown as { familyKart: unknown }).familyKart = {
    race: () => race,
    phase: () => phase,
    gp: () => !!race.gp,
    /** The computer drives everyone to the finish, or for some seconds. */
    finish: runAhead,
    /** The computer takes the wheel, or gives it back. */
    drive: (on: boolean) => (autopilot = on),
    /** Big words, to see whether they fit. */
    say: gpBanner,
    /** Holds the look round at a second of it. Null lets it go on. */
    hold: (t: number | null) => flight && (flight.held = t),
  }
  if (tour.finished && grand()) void podium()
  requestAnimationFrame(frame)
}
boot().catch((err) => {
  console.error(err)
  warn(
    'Could not start the race room. Enable hardware acceleration in Chrome, then reload. ' +
      err.message,
  )
})
