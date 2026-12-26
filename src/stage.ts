import { Alive } from './alive'
import { h, icon, quadMatrix } from './dom'
import { t, UI } from './i18n'
import { SCENES, type Hotspot, type Quad, type SceneId } from './scenes'

const RATIO = 16 / 9
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The painted room: a pannable picture with things to click on. */
export class Stage {
  readonly el = h('main', { class: 'stage' })
  private pan = h('div', { class: 'pan' })
  private room = h('div', { class: 'room' })
  private backdrop = h('div', { class: 'backdrop' })
  private left = h('button', { class: 'edge edge-l', onclick: () => this.nudge(-1) }, icon('left'))
  private right = h('button', { class: 'edge edge-r', onclick: () => this.nudge(1) }, icon('right'))
  private sentence = h('p', { class: 'sentence', 'aria-hidden': 'true' })
  private placed: { el: HTMLElement; quad: Quad; w: number; h: number }[] = []
  private current?: SceneId
  private alive = new Alive(() => this.el.inert)
  private busy = Promise.resolve()

  constructor(private readonly act: (spot: Hotspot) => void) {
    this.pan.append(this.room)
    this.el.append(this.backdrop, this.pan, this.left, this.right, this.sentence)
    this.pan.addEventListener('scroll', () => this.edges(), { passive: true })
    new ResizeObserver(() => this.layout()).observe(this.el)
  }

  get scene(): SceneId | undefined { return this.current }

  /** Change rooms. Calls queue up, so quick back and forward clicks end in the right room. */
  show(id: SceneId, from?: Hotspot): Promise<void> {
    this.busy = this.busy.then(() => this.change(id, from))
    return this.busy
  }

  private async change(id: SceneId, from?: Hotspot): Promise<void> {
    if (id === this.current) return
    const first = !this.current
    const img = new Image()
    img.src = this.src(id)
    if (!first && !calm()) {
      if (from) {
        const [x, y, w, hh] = from.box
        this.room.style.transformOrigin = `${x + w / 2}% ${y + hh / 2}%`
        this.room.classList.add('walk')
      }
      this.el.classList.add('dark')
      await wait(from ? 520 : 260)
    }
    await img.decode().catch(() => undefined)
    this.current = id
    this.render()
    this.el.classList.remove('dark')
  }

  private src(id: SceneId): string {
    const tall = this.el.clientHeight * devicePixelRatio
    return `./scene/${SCENES[id].image}${tall > 850 ? '' : '-s'}.webp`
  }

  /** `stay`: only the words change, the visitor keeps looking at the same spot. */
  render(stay = false): void {
    if (!this.current) return
    const seen = this.pan.scrollLeft
    const scene = SCENES[this.current]
    const src = this.src(this.current)
    this.room.className = 'room'
    this.room.style.transformOrigin = ''
    this.placed = []
    this.backdrop.style.backgroundImage = `url(./scene/${scene.image}-s.webp)`
    this.say('')
    const parts: (HTMLElement | SVGSVGElement)[] = []
    for (const spot of scene.hotspots) {
      if (spot.art) {
        const { src: art, quad, bare } = spot.art
        const w = quad[1][0] - quad[0][0], hh = (quad[3][1] - quad[0][1]) / RATIO
        const el = h('div', { class: bare ? 'art bare' : 'art' }, h('img', { src: `./img/${art}.webp`, alt: '', draggable: 'false' }))
        this.placed.push({ el, quad, w: 300, h: (300 * hh) / w })
        parts.push(el)
      }
    }
    // The frames of the painting are cut out: the art lies behind it and always fits.
    const painting = h('img', { class: 'painting', src, alt: t(scene.title), draggable: 'false' })
    parts.push(painting, ...this.alive.room(this.current, painting))
    for (const g of scene.glows) parts.push(h('i', { class: g.fire ? 'glow fire' : 'glow', style: `left:${g.x}%;top:${g.y}%;width:${g.r}%` }))
    if (scene.chalk) {
      const el = h('div', { class: 'chalk', 'aria-hidden': 'true' }, t(scene.chalk.text))
      this.placed.push({ el, quad: scene.chalk.quad, w: 100, h: 200 })
      parts.push(el)
    }
    // Small things last, so that they stay on top of large ones they overlap with.
    const byRoom = [...scene.hotspots].sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])
    for (const spot of byRoom) parts.push(this.spot(spot))
    this.room.replaceChildren(...parts)
    this.left.setAttribute('aria-label', t(UI.left))
    this.right.setAttribute('aria-label', t(UI.right))
    this.layout()
    this.pan.scrollLeft = stay ? seen : (this.room.offsetWidth * scene.focus) / 100 - this.pan.clientWidth / 2
    this.edges()
  }

  private spot(spot: Hotspot): HTMLElement {
    const [x, y, w, hh] = spot.box
    const label = t(spot.label)
    const show = () => this.say(label)
    const hide = () => this.say('')
    return h('button', {
      class: 'spot', 'aria-label': label, style: `left:${x}%;top:${y}%;width:${w}%;height:${hh}%`,
      onclick: () => { this.say(label); this.act(spot) },
      onpointerenter: show, onfocus: show, onpointerleave: hide, onblur: hide,
    }, h('span', { class: 'glint' }), h('span', { class: 'tag' }, label))
  }

  say(text: string): void {
    this.sentence.textContent = text
    this.sentence.classList.toggle('on', !!text)
  }

  hints(): void {
    this.el.classList.remove('hints')
    void this.el.offsetWidth
    this.el.classList.add('hints')
    setTimeout(() => this.el.classList.remove('hints'), 4200)
  }

  private layout(): void {
    const W = this.el.clientWidth, H = this.el.clientHeight
    if (!W || !H) return
    const mid = this.room.offsetWidth ? (this.pan.scrollLeft + W / 2) / this.room.offsetWidth : .5
    // Fill the window; on very wide ones crop at most an eighth of the height and show the rest as backdrop.
    const height = Math.min(Math.max(H, W / RATIO), H * 1.125)
    const width = height * RATIO
    this.room.style.width = `${width}px`
    this.room.style.height = `${height}px`
    this.room.style.marginLeft = `${Math.max(0, (W - width) / 2)}px`
    this.room.style.marginTop = `${(H - height) / 2}px`
    this.pan.scrollLeft = mid * width - W / 2
    for (const p of this.placed) {
      p.el.style.width = `${p.w}px`
      p.el.style.height = `${p.h}px`
      p.el.style.transform = quadMatrix(p.w, p.h, p.quad.map(([x, y]) => [(x / 100) * width, (y / 100) * height] as const))
    }
    this.alive.resize()
    this.edges()
  }

  private edges(): void {
    const max = this.pan.scrollWidth - this.pan.clientWidth
    // A sliver beyond the edge is not worth an arrow.
    const idle = max < this.pan.clientWidth * .12
    this.left.hidden = idle || this.pan.scrollLeft < 12
    this.right.hidden = idle || this.pan.scrollLeft > max - 12
  }

  private nudge(dir: number): void {
    this.pan.scrollBy({ left: dir * this.pan.clientWidth * .7, behavior: calm() ? 'auto' : 'smooth' })
  }
}
