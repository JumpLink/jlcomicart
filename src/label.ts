import { find, full, thumb, type Img } from './data'
import { h, icon } from './dom'
import { t, UI } from './i18n'
import { isMarked, toggleMark, type Mark } from './marks'

/** What the sign on a frame tells about the work in it. */
export interface Piece {
  page: string
  key: string
  title: string
  artist: string
  lines: string[]
  /** What the page says about this and its neighbours alike. */
  about: string[]
  img?: Img
  at?: number
  more?: string
}

/** The old pages broke their lines by hand. Put running text together again, keep short lines apart. */
export function paragraphs(lines: string[]): string[] {
  const out: string[] = []
  let prev = ''
  for (const l of lines) {
    const flows = prev.length > 58 && !/[.:!?]$/.test(prev)
    if (out.length && flows) out[out.length - 1] += ` ${l}`
    else out.push(l)
    prev = l
  }
  return out
}

const LINK = /(info@jlcomicart\.de)/gi
export const line = (s: string) => s.split(LINK).map((p) => (p.toLowerCase() === 'info@jlcomicart.de' ? h('a', { href: `mailto:${p}` }, p) : p))

const FACT = /^((?:[\p{L}.]+ ){0,2}?(?:Preis|Price|Format|Seitenformat|Size|Größe|Zustand|Auflage|Medium|Titel|Title|Nummer|Herausg\.|Herausgeber|Published|Storycode)(?: ?\/ ?\p{L}+\.?| \p{L}+)?)\s*:\s*(.*)$/iu
const isPrice = (l: string) => /^(Preis|Price|P rice)\b/i.test(l) || /\d\s?€/.test(l)
const isSold = (lines: string[]) => lines.some((l) => /^((Preis|Price)\s*:\s*)?verkauft\b/i.test(l)) && !lines.some((l) => /\d\s?€/.test(l))

/** Facts such as size and price as a small table, everything else as text. */
export function details(lines: string[]): HTMLElement[] {
  const out: HTMLElement[] = []
  const all = paragraphs(lines)
  for (let n = 0; n < all.length; n++) {
    const fact = FACT.exec(all[n])
    // "Price :" with the answer on the next line.
    const value = fact && (fact[2] || all[n + 1])
    if (!fact || !value || value.length > 90) {
      out.push(h('p', { class: isPrice(all[n]) ? 'price' : '' }, ...line(all[n])))
      continue
    }
    if (!fact[2]) n++
    let list = out.at(-1)
    if (list?.tagName !== 'DL') out.push(list = h('dl', {}))
    list.append(h('div', { class: isPrice(fact[1]) ? 'price' : '' }, h('dt', {}, fact[1]), h('dd', {}, ...line(value))))
  }
  return out
}

/** The first line, if it can serve as a title. */
export const headOf = (text: string[]): string | undefined =>
  text[0] && text[0].length < 80 && !/[:!]\s*$/.test(text[0]) && !FACT.test(text[0]) ? text[0] : undefined

export function markButton(item: Mark): HTMLElement {
  const b = h('button', { class: 'take', onclick: () => { toggleMark(item); draw() } })
  const draw = () => {
    const on = isMarked(item.key)
    b.setAttribute('aria-pressed', String(on))
    b.replaceChildren(icon('marks'), t(on ? UI.marked : UI.mark))
  }
  draw()
  return b
}
export const markOf = (p: Piece): Mark =>
  ({ key: p.key, title: p.artist, detail: [p.title === p.artist ? '' : p.title, ...p.lines.slice(0, 2)].filter(Boolean).join(', '), img: p.img && thumb(p.img), page: p.page, at: p.at })

/** The brass sign on the lower rail. A red dot means sold, as in every gallery. */
export function sign(p: Piece, nth: number, of: number): HTMLElement {
  const sold = isSold(p.lines)
  const b = h('button', { class: 'sign', 'aria-haspopup': 'dialog', title: p.title, onclick: () => { openInfo(p, () => { b.classList.toggle('marked', isMarked(p.key)) }) } },
    sold && h('i', { class: 'sold', role: 'img', 'aria-label': t(UI.sold) }),
    h('span', {}, p.title), of > 1 && h('small', {}, `${nth + 1}/${of}`), icon('info'))
  b.classList.toggle('marked', isMarked(p.key))
  return b
}

function openInfo(p: Piece, closed: () => void): void {
  const close = () => box.close()
  const box = h('dialog', { class: 'info', 'aria-label': p.title, onclick: (e: Event) => { if (e.target === box) close() } },
    h('div', { class: 'info-card' },
      h('button', { class: 'round dark', 'aria-label': t(UI.close), onclick: close }, icon('close')),
      p.title !== p.artist && h('p', { class: 'kicker' }, p.artist),
      h('h2', {}, p.title),
      ...details(p.lines),
      !p.lines.length && !p.about.length && h('p', {}, t(UI.noDetails)),
      p.about.length > 0 && h('div', { class: 'about' }, ...details(p.about)),
      h('div', { class: 'row' },
        markButton(markOf(p)),
        p.at !== undefined && h('a', { class: 'more', href: `#/blatt/${p.page}/${p.at + 1}` }, t(UI.look)),
        p.more && h('a', { class: 'more', href: `#/blatt/${p.more}` }, find(p.more)?.entry.title ?? ''))))
  box.addEventListener('close', () => { box.remove(); closed() })
  document.querySelector('.layer')?.append(box)
  box.showModal()
}

export const big = (i: Img, alt: string): HTMLElement =>
  h('img', { src: full(i.src), width: i.w, height: i.h, alt, loading: 'lazy', decoding: 'async', style: `--w:${i.w};--r:${i.w / i.h}` })
