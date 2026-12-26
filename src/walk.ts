import { h, icon } from './dom'
import { t, UI } from './i18n'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const walks = new WeakMap<Element, Walk>()
export const walkIn = (root: Element): Walk | undefined => {
  const el = root.querySelector('.walk')
  return el ? walks.get(el) : undefined
}

/** A wall to walk along: the pictures hang side by side and the wall moves with them. */
export class Walk {
  readonly el: HTMLElement
  readonly strip: HTMLElement
  private count = h('span', { class: 'count' })
  private prev = h('button', { class: 'round', 'aria-label': t(UI.prev), onclick: () => this.step(-1) }, icon('left'))
  private next = h('button', { class: 'round', 'aria-label': t(UI.next), onclick: () => this.step(1) }, icon('right'))
  /** Where a running movement ends, so that quick clicks add up. */
  private aim?: number
  private rest = 0
  private wheelAt = 0
  private stepAt = 0
  private pushed = 0

  constructor(private stops: HTMLElement[], title: string, ...foot: (Node | false | undefined)[]) {
    this.strip = h('div', { class: 'strip', tabindex: 0, role: 'region', 'aria-label': title }, h('div', { class: 'track' }, ...stops))
    this.el = h('div', { class: 'walk' }, this.strip,
      h('footer', { class: 'viewer-foot' }, ...foot, h('div', { class: 'tools' }, this.count, this.prev, this.next)))
    walks.set(this.el, this)
    this.strip.addEventListener('scroll', () => {
      this.update()
      clearTimeout(this.rest)
      this.rest = window.setTimeout(() => { this.aim = undefined }, 160)
    }, { passive: true })
    this.strip.addEventListener('wheel', (e) => this.wheel(e), { passive: false })
    new ResizeObserver(() => this.update()).observe(this.strip)
  }

  step(d: 1 | -1): void {
    const from = this.aim ?? this.strip.scrollLeft
    const all = this.stops.map((s) => this.place(s))
    const to = d > 0 ? all.find((x) => x > from + 4) : all.reverse().find((x) => x < from - 4)
    if (to !== undefined) this.go(to)
  }

  /** Stand before the picture with this number, as counted by the viewer. */
  to(at: number, smooth = false): void {
    const s = this.stops.find((x) => x.dataset.at === String(at))
    if (s) this.go(this.place(s), smooth)
  }

  /** The picture one stands before. In the other language the notices between them have another width. */
  get stop(): number {
    const { scrollLeft } = this.strip
    const off = this.stops.map((s) => Math.abs(this.place(s) - scrollLeft))
    return off.indexOf(Math.min(...off))
  }
  stand(n: number): void { if (this.stops[n]) this.go(this.place(this.stops[n]), false) }

  private go(left: number, smooth = true): void {
    if (Math.abs(left - this.strip.scrollLeft) < 1) return
    this.aim = left
    this.strip.scrollTo({ left, behavior: smooth && !calm.matches ? 'smooth' : 'instant' })
  }

  private place(s: HTMLElement): number {
    const { clientWidth, scrollWidth } = this.strip
    return Math.max(0, Math.min(scrollWidth - clientWidth, s.offsetLeft + s.offsetWidth / 2 - clientWidth / 2))
  }

  private update(): void {
    const { scrollLeft, clientWidth, scrollWidth } = this.strip
    const seen = this.stops.flatMap((s, n) => {
      const mid = s.offsetLeft + s.offsetWidth / 2 - scrollLeft
      return mid > 0 && mid < clientWidth ? [n + 1] : []
    })
    const still = scrollWidth <= clientWidth + 2
    this.count.textContent = still || !seen.length ? '' : `${seen[0]}${seen.length > 1 ? `–${seen.at(-1)}` : ''} / ${this.stops.length}`
    this.prev.hidden = this.next.hidden = still
    this.prev.disabled = scrollLeft < 4
    this.next.disabled = scrollLeft > scrollWidth - clientWidth - 4
  }

  /** The wheel of a mouse walks from picture to picture; a sideways swipe on a trackpad scrolls by itself. */
  private wheel(e: WheelEvent): void {
    if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
    const note = e.target instanceof Element ? e.target.closest('.notice > .note') : null
    if (note && (e.deltaY > 0 ? note.scrollTop + note.clientHeight < note.scrollHeight - 1 : note.scrollTop > 0)) return
    e.preventDefault()
    if (e.timeStamp - this.wheelAt > 200) this.pushed = 0
    this.wheelAt = e.timeStamp
    this.pushed += e.deltaMode ? e.deltaY * 30 : e.deltaY
    if (Math.abs(this.pushed) < 40 || e.timeStamp - this.stepAt < 320) return
    this.stepAt = e.timeStamp
    this.step(this.pushed > 0 ? 1 : -1)
    this.pushed = 0
  }
}
