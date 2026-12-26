import { full, type Img } from './data'
import { h, icon } from './dom'
import { t, UI } from './i18n'

const MAX = 6
interface Point { x: number; y: number }

/** Looking closely: pinch, wheel, double tap or buttons to zoom, drag to move, swipe to turn. */
export class Viewer {
  readonly el: HTMLElement
  private img = h('img', { class: 'sheet', draggable: 'false', alt: '' })
  private box = h('div', { class: 'desk' })
  private count = h('span', { class: 'count' })
  private note = h('span', { class: 'remark' })
  private scale = 1
  private pos: Point = { x: 0, y: 0 }
  private pointers = new Map<number, Point>()
  private start?: { p: Point; time: number }
  private lastTap = 0
  private observer = new ResizeObserver(() => this.reset())

  constructor(private list: Img[], private at: number, title: string, private go: (n: number) => void, close: () => void) {
    this.box.append(this.img)
    const many = list.length > 1
    this.el = h('section', { class: 'viewer', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      this.box,
      h('header', { class: 'head viewer-top' }, h('strong', {}, title), this.count,
        h('button', { class: 'round', 'aria-label': t(UI.close), 'data-close': true, onclick: close }, icon('close'))),
      h('footer', { class: 'viewer-foot' },
        this.note,
        h('div', { class: 'tools' },
          many && h('button', { class: 'round', 'aria-label': t(UI.prev), onclick: () => this.turn(-1) }, icon('left')),
          h('button', { class: 'round', 'aria-label': t(UI.zoomOut), onclick: () => this.zoom(1 / 1.6) }, icon('minus')),
          h('button', { class: 'round', 'aria-label': t(UI.zoomIn), onclick: () => this.zoom(1.6) }, icon('plus')),
          many && h('button', { class: 'round', 'aria-label': t(UI.next), onclick: () => this.turn(1) }, icon('right')))))
    this.img.addEventListener('load', () => this.box.classList.remove('wait'))
    this.box.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY / 400), e) }, { passive: false })
    this.box.addEventListener('pointerdown', (e) => this.down(e))
    this.box.addEventListener('pointermove', (e) => this.move(e))
    this.box.addEventListener('pointerup', (e) => this.up(e))
    this.box.addEventListener('pointercancel', (e) => { this.pointers.delete(e.pointerId) })
    this.observer.observe(this.box)
    this.show(at)
  }

  dispose(): void { this.observer.disconnect() }

  show(n: number): void {
    this.at = n
    const i = this.list[n]
    this.box.classList.add('wait')
    this.img.src = full(i.src)
    this.count.textContent = this.list.length > 1 ? `${n + 1} / ${this.list.length}` : ''
    this.note.textContent = Math.max(i.w, i.h) < 1000 ? t(UI.preview) : ''
    this.reset()
  }

  key(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft') this.turn(-1)
    else if (e.key === 'ArrowRight') this.turn(1)
    else if (e.key === '+') this.zoom(1.6)
    else if (e.key === '-') this.zoom(1 / 1.6)
  }

  private turn(d: number): void {
    const n = this.at + d
    if (n >= 0 && n < this.list.length) this.go(n)
  }

  private reset(): void {
    const i = this.list[this.at]
    // A small scan grows to 1.6 times its size at most: more would only show blur.
    const fit = Math.min((this.box.clientWidth - 24) / i.w, (this.box.clientHeight - 24) / i.h, 1.6)
    this.img.style.width = `${i.w * fit}px`
    this.img.style.height = `${i.h * fit}px`
    this.scale = 1
    this.pos = { x: 0, y: 0 }
    this.apply()
  }

  private apply(): void {
    const roomX = Math.max(0, (this.img.offsetWidth * this.scale - this.box.clientWidth) / 2 + 12)
    const roomY = Math.max(0, (this.img.offsetHeight * this.scale - this.box.clientHeight) / 2 + 12)
    if (this.scale === 1) this.pos = { x: 0, y: 0 }
    this.pos = { x: Math.min(roomX, Math.max(-roomX, this.pos.x)), y: Math.min(roomY, Math.max(-roomY, this.pos.y)) }
    this.img.style.transform = `translate(${this.pos.x}px, ${this.pos.y}px) scale(${this.scale})`
    this.box.classList.toggle('zoomed', this.scale > 1)
  }

  private zoom(factor: number, at?: { clientX: number; clientY: number }): void {
    const next = Math.min(MAX, Math.max(1, this.scale * factor))
    const f = next / this.scale
    if (at) {
      const r = this.box.getBoundingClientRect()
      const x = at.clientX - r.left - r.width / 2, y = at.clientY - r.top - r.height / 2
      this.pos = { x: x - (x - this.pos.x) * f, y: y - (y - this.pos.y) * f }
    } else this.pos = { x: this.pos.x * f, y: this.pos.y * f }
    this.scale = next
    this.apply()
  }

  private down(e: PointerEvent): void {
    this.box.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.start = this.pointers.size === 1 ? { p: { x: e.clientX, y: e.clientY }, time: e.timeStamp } : undefined
  }

  private move(e: PointerEvent): void {
    const old = this.pointers.get(e.pointerId)
    if (!old) return
    const now = { x: e.clientX, y: e.clientY }
    if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)?.[1]
      if (other) {
        const f = Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(old.x - other.x, old.y - other.y) || 1)
        this.pos = { x: this.pos.x + (now.x - old.x) / 2, y: this.pos.y + (now.y - old.y) / 2 }
        this.zoom(f, { clientX: (now.x + other.x) / 2, clientY: (now.y + other.y) / 2 })
      }
    } else if (this.scale > 1) {
      this.pos = { x: this.pos.x + now.x - old.x, y: this.pos.y + now.y - old.y }
      this.apply()
    }
    this.pointers.set(e.pointerId, now)
  }

  private up(e: PointerEvent): void {
    this.pointers.delete(e.pointerId)
    const s = this.start
    this.start = undefined
    if (!s) return
    const dx = e.clientX - s.p.x, dy = e.clientY - s.p.y
    if (Math.hypot(dx, dy) < 8) {
      if (e.timeStamp - this.lastTap < 320) { this.zoom(this.scale > 1 ? 1 / MAX : 2.5, e); this.lastTap = 0 }
      else this.lastTap = e.timeStamp
    } else if (this.scale === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) this.turn(dx < 0 ? 1 : -1)
  }
}
