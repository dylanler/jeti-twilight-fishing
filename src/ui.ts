import {
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  createElement,
  Expand,
  Fish,
  IconNode,
  MapPin,
  Maximize,
  Minimize,
  Moon,
  MoonStar,
  RotateCcw,
  Settings,
  Sunrise,
  Volume2,
  VolumeX,
  Waves,
  X,
  Mouse,
  Hand,
  EyeOff,
} from 'lucide'
import { art, Catch, species, weight } from './catches'
import { Fishing, save, clamp } from './game'
import './style.css'

const ico = (i: IconNode, size = 21) =>
  createElement(i, { width: size, height: size, 'aria-hidden': 'true' }).outerHTML
const sunset =
  '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 17h22m-19 4h16m-12 3h8M7.5 17a6.5 6.5 0 0113 0M14 7V4M7.4 9.2 5.2 7m15.4 2.2L22.8 7M4.3 13 2 12.3M23.7 13l2.3-.7"/></svg>'
const emblem = `<svg class="emblem" aria-hidden="true" viewBox="0 0 80 76" fill="currentColor">
  <defs><linearGradient id="daylight" x2="0" y2="100%"><stop stop-color="#fff1aa"/><stop offset="1" stop-color="#ff9943"/></linearGradient></defs>
  <path d="M6 44a33.5 33.5 0 0 1 67 0h-2.4a31.1 31.1 0 0 0-62 0Z"/>
  <path d="M22 44a17.5 17.5 0 0 1 35 0Z" fill="url(#daylight)"/>
  <path d="M39 15v6m-13-3 2.8 5m-13 4 5 3M12 39l5 1M52 18l-3 5m13 4-5 3m10 9-5 1" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/>
  <path d="M0 47q17 3 34 0t46 0q-18 0-32 3Q20 54 0 47m6 7q20 4 38 0t29 1q-13-1-31 3T6 54m12 8q15 2 24 0t19 0q-5 0-16 3t-27-3m10 7q12 1 21-1-10 6-21 1Z"/>
</svg>`
const rodIcon =
  '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 27 17 10Q22 4 28 5v15m-18-1 9-10M4 28l-2-1 5-7 2.5 2M28 20v3a3 3 0 0 1-6 0v-2l2 1"/><circle cx="12.7" cy="20.4" r="2.9"/><path d="m16 13 12-8"/></svg>'
const periods = [
  { name: 'Senja', label: 'Golden Senja', time: '6:45 PM', icon: sunset },
  { name: 'Maghrib', label: 'Violet Maghrib', time: '7:25 PM', icon: ico(Moon) },
  { name: 'Malam', label: 'Starry Malam', time: '10:30 PM', icon: ico(MoonStar) },
  { name: 'Subuh', label: 'Misty Subuh', time: '6:10 AM', icon: ico(Sunrise) },
]
const cameras = ['Jetty View', 'Cinematic Side', 'Bobber Close-Up']
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E

export function interfaceFor(game: Fishing, canvas: HTMLCanvasElement) {
  const ui = $('ui')
  ui.innerHTML = `
    <header class="brand" aria-label="Jeti Senja: Kampung Nelayan">
      ${emblem}<section><h1>Jeti Senja</h1><div>Kampung Nelayan</div></section>
    </header>
    <div class="period dock">
      <button class="glass" id="time" aria-label="Change time of day" aria-expanded="false"></button>
      <div id="times" class="menu glass" hidden></div>
    </div>
    <div class="right dock">
      <button class="glass" id="journal" aria-label="Catch Journal">${ico(BookOpen, 22)}<span>Catch Journal</span></button>
      <button class="glass round" id="audio"></button>
      <button class="glass round" id="settings" aria-label="Settings" title="Settings">${ico(Settings, 22)}</button>
    </div>
    <div class="dock location">${ico(MapPin, 19)}Sekinchan, Selangor</div>
    <div class="dock views">
      <button class="glass" id="cam" aria-label="Change camera" aria-expanded="false"></button>
      <button class="glass round" id="full" aria-label="Full screen" title="Full screen">${ico(Maximize, 20)}</button>
      <div class="menu glass" id="cameras" hidden></div>
    </div>
    <div id="fish" class="dock">
      <div class="gauge glass" id="readout" hidden><div><span id="status"></span><strong id="measure"></strong></div>
        <div class="meter" id="meter"><i id="progress"></i></div><div class="meter" id="strain" hidden><i></i></div>
      </div>
      <button id="action" aria-live="polite" aria-keyshortcuts="Space"></button>
      <button class="glass round" id="retrieve" title="Wind line back in" aria-label="Wind line back in" hidden>${ico(RotateCcw, 18)}</button>
    </div>
    <button class="glass round" id="show" title="Show controls" aria-label="Show controls" hidden>${ico(Expand)}</button>
    <dialog id="dialog" aria-labelledby="title"></dialog>
  `
  const dialog = $<HTMLDialogElement>('dialog')
  const action = $<HTMLButtonElement>('action')
  const sound = game.sound
  let menu = '',
    hidden = false,
    catchInfo: Catch | undefined
  let pointer: number | null = null
  // Touch browsers can retarget the final synthetic click to a dialog that
  // appeared in the middle of a long reel. Only accept a new gesture there.
  let landingTouch = false
  const title = (name: string, i: IconNode) =>
    `<div class="title"><h2 id="title">${ico(i, 26)}${name}</h2><button data-close title="Close" aria-label="Close">${ico(X)}</button></div>`
  function audio() {
    $('audio').innerHTML = ico(sound.enabled ? Volume2 : VolumeX, 22)
    const name = sound.enabled ? 'Mute sound' : 'Enable sound'
    $('audio').title = name
    $('audio').setAttribute('aria-label', name)
  }
  function hideControls(hide: boolean) {
    hidden = hide
    ui.classList.toggle('hide', hide)
    $('show').hidden = !hide
  }
  function refresh() {
    const period = periods[game.period]
    $('time').innerHTML =
      `<span class="sun">${period.icon}</span><b>${period.time}</b><span class="rule"></span><span class="pname">${period.name}</span>${ico(ChevronDown, 16)}`
    $('times').innerHTML = periods
      .map(
        (p, i) =>
          `<button data-period="${i}" class="${i === game.period ? 'selected' : ''}"><span class="sun">${p.icon}</span>${p.label}${i === game.period ? ico(Check, 17) : ''}</button>`,
      )
      .join('')
    $('cam').innerHTML = `${ico(Camera, 21)}<span>${cameras[game.camera]}</span>${ico(ChevronUp, 16)}`
    $('cam').title = cameras[game.camera] + ' · Change camera (C)'
    $('cameras').innerHTML = cameras
      .map(
        (name, i) =>
          `<button data-camera="${i}" class="${i === game.camera ? 'selected' : ''}">${name}${i === game.camera ? ico(Check, 17) : ''}</button>`,
      )
      .join('')
    const s = game.stage
    const content = {
      ready: rodIcon + 'Hold to Cast',
      charging: 'Release to Cast',
      flight: ico(Waves) + 'Casting…',
      waiting: ico(Waves) + 'Waiting for a bite…',
      strike: ico(Fish, 24) + 'Strike!',
      reeling: game.held ? 'Reeling…' : 'Hold to Reel',
      retrieve: ico(RotateCcw) + 'Winding in…',
      escaped: 'It got away!',
      landed: 'Landed!',
    }[s]
    action.innerHTML = content
    action.className = s
    action.setAttribute('aria-label', action.textContent!)
    action.title = s === 'ready' ? 'Hold and release · Left mouse, touch or Space' : ''
    $('retrieve').hidden = !['waiting', 'strike', 'reeling'].includes(s)
    $('readout').hidden = !['charging', 'strike', 'reeling'].includes(s)
    $('strain').hidden = s !== 'reeling'
  }
  function progress() {
    const s = game.stage
    const reel = s === 'reeling',
      bite = s === 'strike'
    if (!reel && !bite && s !== 'charging') return
    const value = reel ? game.progress : bite ? 1 - game.elapsed / 3.9 : game.power
    $('progress').style.transform = 'scaleX(' + clamp(value) + ')'
    const hot = game.tension > 0.74
    if (reel) {
      const strain = $('strain')
      strain.classList.toggle('hot', hot)
      strain.children[0].setAttribute('style', 'transform:scaleX(' + clamp(game.tension) + ')')
      action.classList.toggle('warn', hot)
      const text = hot ? 'Ease off!' : game.held ? 'Reeling…' : 'Hold to Reel'
      if (action.textContent !== text) {
        action.textContent = text
        action.setAttribute('aria-label',text)
      }
    }
    $('status').textContent = reel
      ? hot
        ? 'Release to ease tension'
        : 'Reel in the catch'
      : bite
        ? 'A bite!'
        : 'Cast power'
    $('measure').textContent = bite ? 'Tap or press Space' : Math.round(value * 100) + '%'
  }
  game.refresh = refresh
  function closeMenus() {
    $('cameras').hidden = $('times').hidden = true
    $('cam').setAttribute('aria-expanded', 'false')
    $('time').setAttribute('aria-expanded', 'false')
    menu = ''
    game.pause = dialog.open
  }
  function toggleMenu(which: string) {
    const showing = which === menu
    closeMenus()
    if (showing) return
    game.release(true)
    game.pause = true
    menu = which
    $(which).hidden = false
    $(which === 'times' ? 'time' : 'cam').setAttribute('aria-expanded', 'true')
  }
  function modal(html: string, type: string) {
    game.release(true)
    closeMenus()
    game.pause = true
    dialog.className = type
    dialog.innerHTML = html
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector('button')?.focus({ preventScroll: true })
  }
  function close() {
    if (!dialog.open) return
    dialog.close()
    game.pause = false
    if (catchInfo) {
      catchInfo = undefined
      game.reset()
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  function journal() {
    const entries = Object.values(game.log)
    modal(
      `${title('Catch Journal', BookOpen)}
      <div class="summary"><span>${entries.length} of ${species.length} discovered</span><span>${entries.reduce((a, b) => a + b.count, 0)} caught</span></div>
      <div class="entries">${species
        .map(({ id, name, tier }) => {
          const record = game.log[id]
          return `<button data-entry="${id}" class="${record ? 'found' : 'unseen'}">${art(id)}<b>${!record && id >= 6 ? '???' : name}</b><small>${record ? 'Caught × ' + record.count : tier}</small></button>`
        })
        .join('')}</div>
      <p class="footnote">Your catches are saved on this device.</p>`,
      'journal',
    )
  }
  function entry(id: number) {
    const f = species[id],
      record = game.log[id]
    const secret = id >= 6 && !record
    modal(
      `<div class="title"><button id="back">${ico(ChevronLeft, 18)} Journal</button><button aria-label="Close" data-close>${ico(X)}</button></div>
      <div class="illust ${record ? '' : 'unseen'}">${art(id)}</div>
      <div class="tag">${f.tier}</div>
      <h2 id="title">${secret ? '???' : f.name}</h2>
      <h3>${secret ? 'Mystery catch' : f.sub}</h3>
      <p>${record ? f.note : secret ? 'An unexpected find from the waters off Sekinchan.' : 'Catch one to add its colour and story to your journal.'}</p>
      <div class="record">Caught × ${record?.count ?? 0} ${record?.best ? ' · Best ' + weight(record.best) : ''}</div>
      <div class="paging"><button data-entry="${(id + 7) % 8}" aria-label="Previous">${ico(ChevronLeft)}</button>${id + 1} / 8<button data-entry="${(id + 1) % 8}" aria-label="Next">${ico(ChevronRight)}</button></div>`,
      'detail',
    )
  }
  game.popup = (fish) => {
    landingTouch = pointer !== null
    catchInfo = fish
    modal(
      `<div class="tag">${fish.fresh ? 'New discovery' : fish.record ? 'Personal best' : 'Another catch!'}</div>
       <div class="illust">${art(fish.id)}</div>
       <h2 id="title">${fish.name}</h2>
       <h3>${fish.tier}${fish.kg ? ' · ' + weight(fish.kg) : ''}</h3>
       <p>${fish.note}</p>
       <button data-close class="primary">Cast again</button><button id="openBook">${ico(BookOpen, 18)} View journal</button>`,
      'detail result',
    )
  }
  function settings() {
    modal(
      `${title('Settings', Settings)}
      <label>Coastal sounds<input type="range" min="0" max="100" id="level" value="${sound.enabled ? sound.volume * 100 : 0}"></label>
      <label>Cycle time of day<input id="cycle" type="checkbox" ${game.autoTime ? 'checked' : ''}></label>
      <label>Camera sway<input id="sway" type="checkbox" ${game.sway ? 'checked' : ''}></label>
      <button id="hide">${ico(EyeOff, 17)} Hide controls</button>
      <section><h3>How to fish</h3>
      <p>${ico(Mouse, 19)}Hold the cast button, water or Space to build power. Release to cast.</p>
      <p>${ico(Fish, 19)}Watch the float. When it dips and “Strike!” appears, press to hook the catch.</p>
      <p>${ico(Hand, 19)}Hold to reel. If tension runs high, let go briefly, then hold again.</p></section>`,
      'settings',
    )
    $<HTMLInputElement>('level').oninput = (e) => {
      sound.volume = Number((e.target as HTMLInputElement).value) / 100
      sound.enabled = sound.volume > 0
      if (sound.enabled) sound.start()
      sound.mix()
      audio()
      save('volume', sound.volume)
      save('sound', sound.enabled)
    }
    $<HTMLInputElement>('cycle').onchange = (e) =>
      save('cycle', (game.autoTime = (e.target as HTMLInputElement).checked))
    $<HTMLInputElement>('sway').onchange = (e) =>
      save('sway', (game.sway = (e.target as HTMLInputElement).checked))
  }
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  dialog.onclick = (e) => {
    if (landingTouch && e.detail) return
    const el = e.target as Element
    const b = el.closest('button')
    if (el === dialog) {
      const rect = dialog.getBoundingClientRect()
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
        close()
    }
    if (!b) return
    if (b.hasAttribute('data-close')) close()
    else if (b.dataset.entry) entry(Number(b.dataset.entry))
    else if (b.id === 'back' || b.id === 'openBook') journal()
    else if (b.id === 'hide') {
      close()
      hideControls(true)
    }
  }
  $('time').onclick = () => toggleMenu('times')
  $('cam').onclick = () => toggleMenu('cameras')
  $('journal').onclick = journal
  $('settings').onclick = settings
  $('retrieve').onclick = () => game.retrieve()
  $('audio').onclick = () => {
    sound.enabled = !sound.enabled
    if (sound.enabled && !sound.volume) {
      sound.volume = 0.58
      save('volume', 0.58)
    }
    if (sound.enabled) sound.start()
    sound.mix()
    audio()
    save('sound', sound.enabled)
  }
  $('show').onclick = () => hideControls(false)
  if (!document.fullscreenEnabled) $('full').hidden = true
  $('full').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange', () => {
    $('full').innerHTML = ico(document.fullscreenElement ? Minimize : Maximize, 20)
    $('full').title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
  })
  ui.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button')
    if (!b || b === action) return
    if (b.dataset.period) {
      game.setPeriod(+b.dataset.period)
      closeMenus()
    }
    if (b.dataset.camera) {
      game.camera = +b.dataset.camera
      closeMenus()
      refresh()
    }
    if (b !== $('audio')) sound.play('tap')
    b.blur()
  })
  document.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    landingTouch = false
    const el = e.target as HTMLElement
    if (!el.closest('#audio')) sound.start()
    if (menu && !el.closest('.menu,#time,#cam')) {
      closeMenus()
      return
    }
    if (dialog.open) return
    if (el === canvas || el.closest('#action')) {
      e.preventDefault()
      if (hidden) {
        hideControls(false)
        return
      }
      pointer = e.pointerId
      const target = el === canvas ? canvas : action
      target.setPointerCapture(e.pointerId)
      game.press(target === canvas ? (e.clientX / innerWidth - 0.5) * 1.64 : 0)
    }
  })
  function release(e: PointerEvent) {
    if (e.pointerId === pointer) {
      pointer = null
      game.release(e.type !== 'pointerup')
    }
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  canvas.addEventListener('contextmenu', (event) => event.preventDefault())
  action.addEventListener('contextmenu', (event) => event.preventDefault())
  window.addEventListener('blur', () => {
    pointer = null
    game.release(true)
  })
  document.addEventListener('visibilitychange', () => sound.mix())
  window.addEventListener('keydown', (e) => {
    if (dialog.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape') {
      if (hidden) hideControls(false)
      else if (menu) closeMenus()
      else if (game.held) game.release(true)
      else game.retrieve()
      return
    }
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target !== action) return
    sound.start()
    if (e.code === 'KeyJ') journal()
    if (e.code === 'KeyC') {
      closeMenus()
      game.camera = (game.camera + 1) % 3
      refresh()
    }
    if (e.code === 'KeyH') hideControls(!hidden)
    if (hidden || menu) return
    if (e.code === 'Space' || (e.code === 'Enter' && e.target === action)) {
      e.preventDefault()
      game.press()
    }
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') game.release()
  })
  refresh()
  audio()
  return progress
}
