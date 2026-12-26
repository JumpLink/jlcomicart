import '@fontsource/im-fell-dw-pica/400.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/700.css'
import './style.css'
import { CATS, imagesOf, marksPanel, overview, searchPanel, sheet, takeGoal } from './catalog'
import { find, INDEX, titleOf, type Cat } from './data'
import { h, icon } from './dom'
import { getLang, setLang, t, UI, type Lang } from './i18n'
import { marks, onMarks } from './marks'
import { isWall, overviewPlace, sheetPlace, type Place } from './places'
import { SCENES, type Hotspot, type SceneId } from './scenes'
import { bell, soundOn, toggleSound } from './sound'
import { Stage } from './stage'
import { TALK } from './talk'
import { Viewer } from './viewer'
import { walkIn } from './walk'

const app = document.getElementById('app') as HTMLElement
const HOME: Record<Cat, SceneId> = { originals: 'galerie', barks: 'barks', comics: 'laden', books: 'laden', prints: 'laden', figures: 'laden', offers: 'laden', legal: 'laden' }
const isScene = (s: string): s is SceneId => s in SCENES
const isCat = (s: string): s is Cat => s in CATS

let leaving: Hotspot | undefined
const stage = new Stage((spot) => {
  const a = spot.action
  if ('go' in a) {
    leaving = a.zoom ? spot : undefined
    location.hash = `#${a.go}`
  } else if ('talk' in a) talk(a.talk)
  else {
    if (a.ring) bell()
    speak(t(a.say), a.cat ? 'cat' : a.ring ? 'keeper' : undefined)
  }
})
const layer = h('div', { class: 'layer' })
const speech = h('div', { class: 'speech', 'aria-live': 'polite' })
const bar = h('nav', { class: 'bar' })
const corner = h('div', { class: 'corner' })
app.append(stage.el, corner, speech, bar, layer)

// ---- Speech -------------------------------------------------------------
let node = ''
function hush(): void {
  node = ''
  speech.replaceChildren()
  speech.classList.remove('on')
}
function speak(text: string, face?: 'keeper' | 'cat', choices: HTMLElement[] = []): void {
  closeMenu()
  speech.replaceChildren(h('div', { class: 'balloon' },
    face && h('img', { class: 'face', src: `./scene/${face}.webp`, alt: '' }),
    h('div', { class: 'said' }, h('p', {}, text), choices.length > 0 && h('div', { class: 'choices' }, ...choices)),
    h('button', { class: 'round dark', 'aria-label': t(UI.close), onclick: hush }, icon('close'))))
  speech.classList.add('on')
}
function talk(id: string, focus = false): void {
  const { text, choices } = TALK[id]
  speak(t(text), id === 'phone' ? undefined : 'keeper', choices.map((c) => {
    const href = typeof c.href === 'object' ? t(c.href) : c.href
    return href
      ? h('a', { href, onclick: () => { if (href.startsWith('#')) hush() } }, t(c.label))
      : h('button', { onclick: () => (c.to ? talk(c.to, true) : hush()) }, t(c.label))
  }))
  node = id
  if (focus) speech.querySelector<HTMLElement>('.choices > *')?.focus({ preventScroll: true })
}

// ---- Bar and menus --------------------------------------------------------
let menu: HTMLElement | undefined
function closeMenu(): void {
  menu?.remove()
  menu = undefined
  for (const b of bar.querySelectorAll('[aria-expanded]')) b.setAttribute('aria-expanded', 'false')
}
function openMenu(button: HTMLElement, ...items: HTMLElement[]): void {
  const again = button.getAttribute('aria-expanded') === 'true'
  closeMenu()
  if (again) return
  hush()
  button.setAttribute('aria-expanded', 'true')
  menu = h('div', { class: 'menu', onclick: () => closeMenu() }, ...items)
  app.append(menu)
  const r = button.getBoundingClientRect()
  menu.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - menu.offsetWidth / 2, innerWidth - menu.offsetWidth - 8))}px`
  menu.querySelector<HTMLElement>('a,button')?.focus()
}
function drawBar(): void {
  const n = marks().length
  const item = (name: 'rooms' | 'search' | 'marks' | 'hints' | 'menu', run: (b: HTMLElement) => void, pop = false) => {
    const b: HTMLElement = h('button', { 'aria-expanded': pop ? 'false' : undefined, onclick: () => run(b) }, icon(name), h('span', {}, t(UI[name])),
      name === 'marks' && n > 0 && h('em', {}, String(n)))
    return b
  }
  bar.replaceChildren(
    item('rooms', (b) => openMenu(b, ...(Object.keys(SCENES) as SceneId[]).map((s) =>
      h('a', { href: `#/${s}`, 'aria-current': stage.scene === s ? 'page' : undefined }, t(SCENES[s].title)))), true),
    item('search', () => { location.hash = '#/suche' }),
    item('marks', () => { location.hash = '#/merkliste' }),
    item('hints', () => { closeMenu(); hush(); stage.hints() }),
    item('menu', (b) => openMenu(b,
      h('button', { onclick: () => toggleSound() }, t(soundOn() ? UI.soundOff : UI.soundOn)),
      h('button', { onclick: (e: Event) => { e.stopPropagation(); talk('contact') } }, t(UI.contact)),
      h('a', { href: '#/blatt/kontaktmain' }, t(UI.legal)),
      h('a', { href: 'https://www.jlcomicart.de', target: '_blank', rel: 'noopener' }, t(UI.oldSite))), true))
}
/** Both languages in sight, the current one lit. */
const NAMES: Record<Lang, string> = { de: 'Deutsch', en: 'English' }
const languages = (): HTMLElement =>
  h('div', { class: 'languages', role: 'group', 'aria-label': t(UI.language) }, ...(Object.keys(NAMES) as Lang[]).map((l) =>
    h('button', { lang: l, title: NAMES[l], 'aria-label': NAMES[l], 'aria-pressed': String(l === getLang()), onclick: () => speakIn(l) }, l.toUpperCase())))

/** The other language for everything on the screen, without leaving the place where one stands. */
function speakIn(l: Lang): void {
  if (l === getLang()) return
  const talking = node
  setLang(l)
  dress()
  stage.render(true)
  stale = !!panelKey
  void route()
  if (talking) talk(talking)
  if (!stale) corner.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
}
function dress(): void {
  document.documentElement.lang = getLang()
  corner.replaceChildren(languages())
  drawBar()
}

// ---- Routes ---------------------------------------------------------------
let panelKey = ''
/** The open panel still shows the other language. */
let stale = false
let viewer: Viewer | undefined
let returnTo: HTMLElement | null = null
let here = ''
const opened = new Map<string, string>()
const scrolls = new Map<string, number>()

function closeLayer(): void {
  viewer?.dispose()
  viewer = undefined
  panelKey = ''
  layer.replaceChildren()
  for (const el of [stage.el, bar, corner]) el.inert = false
  returnTo?.focus({ preventScroll: true })
  returnTo = null
}

/** A catalogue sheet over the room. `up` is where closing leads. */
async function panel(key: string, title: string, up: string, look: Place, body: () => HTMLElement | Promise<HTMLElement>): Promise<void> {
  if (panelKey === key && !stale) return
  const again = panelKey === key
  stale = false
  if (!panelKey) returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const old = layer.querySelector('.panel')
  const stop = again && old ? walkIn(old)?.stop : undefined
  if (old && panelKey) scrolls.set(panelKey, walkIn(old)?.strip.scrollLeft ?? old.scrollTop)
  panelKey = key
  const close = h('button', { class: 'round', 'aria-label': t(UI.close), 'data-close': true, onclick: () => { location.hash = up } }, icon('close'))
  const content = h('div', { class: 'content' }, h('p', { class: 'intro' }, t(UI.loading)))
  const el = h('section', { class: `panel${again ? ' again' : ''} at-${look} in-${stage.scene ?? ''}${isWall(look) ? ' along' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('header', { class: 'head' }, h('h1', { tabindex: -1 }, title), languages(), close), content)
  layer.replaceChildren(el)
  for (const x of [stage.el, bar, corner]) x.inert = true
  el.querySelector<HTMLElement>(again ? '.languages [aria-pressed=true]' : 'h1')?.focus({ preventScroll: true })
  try {
    const b = await body()
    if (panelKey !== key) return
    content.replaceChildren(b)
    const walk = walkIn(el)
    const goal = takeGoal()
    if (walk) walk.strip.scrollLeft = scrolls.get(key) ?? 0
    else el.scrollTop = scrolls.get(key) ?? 0
    if (stop !== undefined) walk?.stand(stop)
    if (goal !== undefined) walk?.to(goal)
    if (!again) el.querySelector<HTMLElement>('input')?.focus()
  } catch (err) {
    console.error(err)
    content.replaceChildren(h('p', { class: 'intro' }, t(UI.failed)))
  }
}

async function route(): Promise<void> {
  closeMenu()
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
  const [, kind = '', id = '', shot = ''] = decodeURIComponent(location.hash).slice(1).split('/')
  const from = leaving
  const previous = here
  here = location.hash || '#/strasse'
  leaving = undefined
  if (kind !== 'blatt' || !shot) {
    viewer?.dispose()
    viewer?.el.remove()
    viewer = undefined
    const p = layer.querySelector<HTMLElement>('.panel')
    if (p) p.inert = false
  }
  if (kind === '' || isScene(kind)) {
    const s: SceneId = isScene(kind) ? kind : 'strasse'
    hush()
    closeLayer()
    document.title = `${t(SCENES[s].title)} · J.L. Comic Art`
    if (from && s === 'laden' && stage.scene === 'strasse') bell()
    await stage.show(s, from)
    return
  }
  hush()
  if (kind === 'regal' && isCat(id)) {
    const only = INDEX[id].length === 1 ? INDEX[id][0] : undefined
    if (only) { location.replace(`#/blatt/${only.id}`); return }
    void stage.show(stage.scene ?? HOME[id])
    document.title = `${t(CATS[id].title)} · J.L. Comic Art`
    await panel(`regal/${id}`, t(CATS[id].title), `#/${stage.scene ?? HOME[id]}`, overviewPlace(id), () => overview(id))
    return
  }
  const found = kind === 'blatt' ? find(id) : undefined
  if (found) {
    const home = stage.scene ?? HOME[found.cat]
    void stage.show(home)
    const { entry, cat } = found
    // Closing leads back to where the page was opened, else to its shelf.
    if (previous && !previous.startsWith('#/blatt/')) opened.set(id, previous)
    const up = opened.get(id) ?? (entry.parent ? `#/blatt/${entry.parent}` : INDEX[cat].length > 1 ? `#/regal/${cat}` : `#/${home}`)
    const title = titleOf(entry)
    document.title = `${title} · J.L. Comic Art`
    const shown = panel(`blatt/${id}`, title, up, sheetPlace(entry, cat), () => sheet(id))
    if (shot) await look(id, title, Number(shot) - 1)
    await shown
    // The wall behind the viewer keeps step with it.
    if (shot) walkIn(layer)?.to(Number(shot) - 1)
    return
  }
  if (kind === 'suche' || kind === 'merkliste') {
    const home = stage.scene ?? 'laden'
    void stage.show(home)
    const title = t(kind === 'suche' ? UI.searchLabel : UI.marks)
    document.title = `${title} · J.L. Comic Art`
    await panel(kind, title, `#/${home}`, 'counter', () => (kind === 'suche' ? searchPanel() : marksPanel()))
    return
  }
  location.replace('#/strasse')
}

async function look(id: string, title: string, n: number): Promise<void> {
  if (viewer) { viewer.show(n); return }
  let images
  try { images = await imagesOf(id) } catch { return }
  if (!images[n]) { location.replace(`#/blatt/${id}`); return }
  // Turning pages replaces the entry, so that "back" leaves the viewer at once.
  viewer = new Viewer(images, n, title, (k) => location.replace(`#/blatt/${id}/${k + 1}`), () => { location.hash = `#/blatt/${id}` })
  const p = layer.querySelector<HTMLElement>('.panel')
  if (p) p.inert = true
  layer.append(viewer.el)
  viewer.el.querySelector<HTMLElement>('[data-close]')?.focus()
}

addEventListener('hashchange', () => void route())
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.key === 'Escape') {
    if (menu) closeMenu()
    else if (speech.classList.contains('on')) hush()
    else [...layer.querySelectorAll<HTMLElement>('[data-close]')].at(-1)?.click()
  } else if (viewer) viewer.key(e)
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const walk = walkIn(layer)
    if (!walk) return
    e.preventDefault()
    walk.step(e.key === 'ArrowLeft' ? -1 : 1)
  }
})
stage.el.addEventListener('pointerdown', () => { closeMenu(); hush() })
onMarks(drawBar)

dress()
void route().then(() => { if (stage.scene === 'strasse' && !layer.childElementCount) stage.hints() })
