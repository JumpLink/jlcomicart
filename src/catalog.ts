import { bagItems, inBag, toggleBag, type BagItem } from './bag'
import { find, full, INDEX, isImg, loadPage, loadSearch, thumb, type Block, type Card, type Cat, type Entry, type Img } from './data'
import { h, icon } from './dom'
import { getLang, t, UI, type Text } from './i18n'

export const CATS: Record<Cat, { title: Text; intro: Text }> = {
  comics: {
    title: { de: 'Das Comicregal', en: 'The comic shelf' },
    intro: { de: 'Von Asterix bis X-Men. Tippen Sie ein Heft an, dann sehen Sie, was davon da ist.', en: 'From Asterix to X-Men. Pick an issue to see what is in stock. The stock lists are in German.' },
  },
  originals: {
    title: { de: 'Der Planschrank: Originalzeichnungen', en: 'The plan chest: original drawings' },
    intro: { de: 'Jedes Blatt ist ein Einzelstück. Wo die Abbildung noch klein ist, folgt ein besserer Scan.', en: 'Every sheet is one of a kind. Where the picture is still small, a better scan will follow.' },
  },
  books: {
    title: { de: 'Das Bücherregal', en: 'The bookcase' },
    intro: { de: 'Alte Kinderbücher, Sachbücher, Romane und Pop-ups.', en: 'Old children’s books, non-fiction, novels and pop-ups.' },
  },
  barks: {
    title: { de: 'Alles von Carl Barks', en: 'Everything by Carl Barks' },
    intro: { de: 'Lithographien, Portfolios, Figuren und Hefte des Zeichners, der Entenhausen groß gemacht hat.', en: 'Lithographs, portfolios, figures and comics by the artist who made Duckburg great.' },
  },
  prints: {
    title: { de: 'Signierte Drucke und Poster', en: 'Signed prints and posters' },
    intro: { de: 'Limitierte Blätter und Plakate.', en: 'Limited prints and posters.' },
  },
  figures: {
    title: { de: 'Die Vitrine', en: 'The glass cabinet' },
    intro: { de: 'Figuren, Pins, Anhänger und Buttons.', en: 'Figures, pins, pendants and buttons.' },
  },
  offers: { title: { de: 'Sonderangebote', en: 'Special offers' }, intro: { de: '', en: '' } },
  legal: { title: UI.legal, intro: { de: '', en: '' } },
}

const INKS = ['#8d2f23', '#1f5a47', '#28527a', '#a8701c', '#5b3a63', '#3c4a2c']
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

/** Stand-in for a series without a picture: a drawn cover that shows its title. */
const placeholder = (title: string) =>
  h('span', { class: 'cover blank', style: `--ink:${INKS[hash(title) % INKS.length]}` }, h('b', {}, title), h('i', {}, 'J.L.'))

const picture = (i: Img, alt: string, big = false) =>
  h('img', { src: big ? full(i.src) : thumb(i), width: i.w, height: i.h, alt, loading: 'lazy', decoding: 'async' })

export function shelf(cat: Cat): HTMLElement {
  const c = CATS[cat]
  const items = INDEX[cat].map((e: Entry) =>
    h('li', {}, h('a', { href: `#/blatt/${e.id}` },
      e.cover ? h('span', { class: 'cover' }, picture(e.cover, '')) : placeholder(e.title),
      h('span', { class: 'name' }, e.title))))
  return h('div', {}, t(c.intro) && h('p', { class: 'intro' }, t(c.intro)), h('ul', { class: `shelf shelf-${cat}` }, ...items))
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
const line = (s: string) => s.split(LINK).map((p) => (p.toLowerCase() === 'info@jlcomicart.de' ? h('a', { href: `mailto:${p}` }, p) : p))

export function bagButton(item: BagItem): HTMLElement {
  const b = h('button', { class: 'take', onclick: () => { toggleBag(item); draw() } })
  const draw = () => {
    const on = inBag(item.key)
    b.setAttribute('aria-pressed', String(on))
    b.replaceChildren(icon('bag'), t(on ? UI.taken : UI.take))
  }
  draw()
  return b
}

const pictures = (blocks: Block[]): Img[] => blocks.flatMap((b) => ('cards' in b ? b.cards.flatMap((c) => c.img.filter(isImg)) : []))

function card(c: Card, id: string, title: string, n: { at: number }, k: number, few: boolean): HTMLElement {
  const shots = c.img.map((i) => {
    if (!isImg(i)) return h('div', { class: 'missing' }, t(UI.noImage))
    const at = n.at++
    return h('a', { class: 'shot', href: `#/blatt/${id}/${at + 1}`, 'aria-label': t(UI.look) }, picture(i, c.text[0] ?? title, few))
  })
  const [head, ...rest] = c.text
  const isHead = head && head.length < 80
  const text = paragraphs(isHead ? rest : c.text)
  const more = c.img.filter(isImg).find((i) => i.more && find(i.more))?.more
  const img = c.img.find(isImg)
  const wide = few || text.join('').length > 700
  return h('article', { class: wide ? 'card wide' : 'card' },
    h('div', { class: 'shots' }, ...shots),
    (c.text.length > 0 || more) && h('div', { class: 'words' },
      isHead && h('h3', {}, head),
      ...text.map((l) => h('p', { class: /^(Preis|Price|P rice)\b/i.test(l) || /\d\s?€/.test(l) ? 'price' : '' }, ...line(l))),
      h('div', { class: 'row' },
        more && h('a', { class: 'more', href: `#/blatt/${more}` }, find(more)?.entry.title ?? ''),
        c.text.length > 0 && bagButton({ key: `${id}:${k}`, title, detail: c.text.slice(0, 3).join(', '), img: img && thumb(img), page: id }))))
}

/** One or two pieces, or one with a long story: each gets the full width. */
const roomy = (cards: Card[]) => cards.length < 3 || (cards.length < 7 && cards.some((c) => c.text.join('').length > 700))

function table(rows: string[][]): HTMLElement {
  const cols = Math.max(...rows.map((r) => r.length))
  const isHead = rows[0].some((c) => /^(Nummer|Titel|Preis|Zustand|Künstler)/.test(c)) && rows.length > 1
  const tr = (r: string[], tag: 'td' | 'th') => {
    const filled = r.filter(Boolean)
    if (filled.length === 1) return h('tr', {}, h(tag, { colspan: cols, class: 'whole' }, ...line(filled[0])))
    return h('tr', {}, ...r.map((c, i) => h(tag, i === r.length - 1 && r.length < cols ? { colspan: cols - i } : {}, ...line(c))))
  }
  return h('div', { class: 'table', tabindex: 0, role: 'region', 'aria-label': t(UI.list) },
    h('table', {}, isHead && h('thead', {}, tr(rows[0], 'th')), h('tbody', {}, ...rows.slice(isHead ? 1 : 0).map((r) => tr(r, 'td')))))
}

export async function sheet(id: string): Promise<{ el: HTMLElement; images: Img[] }> {
  const found = find(id)
  const blocks = await loadPage(id)
  const title = found?.entry.title ?? id
  const n = { at: 0 }
  let k = 0
  const legal = found?.cat === 'legal'
  const el = h('div', { class: `paper ${legal ? 'legal' : ''} ${found?.cat === 'originals' ? 'large' : ''}` }, ...blocks.map((b) => {
    if ('cards' in b) return h('div', { class: 'cards' }, ...b.cards.map((c) => card(c, id, title, n, k++, roomy(b.cards) && c.text.length > 0)))
    if ('rows' in b) return table(b.rows)
    // The heading of the old page repeats the title above it.
    const lines = b.text.filter((l) => l !== title && l !== 'Original Artwork')
    return lines.length > 0 && h('div', { class: 'prose' }, ...paragraphs(lines).map((l) => h('p', {}, ...line(l))))
  }))
  if (legal) {
    el.prepend(h('p', { class: 'intro' }, getLang() === 'de'
      ? 'Dies ist eine Vorschau des neuen Auftritts. Sie liegt bei GitHub Pages; beim Aufruf verarbeitet GitHub Ihre IP-Adresse. Tasche, Sprache und Ton merkt sich nur Ihr eigenes Gerät. Die folgenden Texte stammen unverändert von www.jlcomicart.de.'
      : 'This is a preview of the new website. It is hosted on GitHub Pages, and GitHub processes your IP address when you visit. Bag, language and sound are remembered on your own device only. The German texts below are taken unchanged from www.jlcomicart.de.'))
  } else {
    el.append(h('div', { class: 'row end' }, bagButton({ key: id, title, detail: '', img: found?.entry.cover && thumb(found.entry.cover), page: id })))
  }
  return { el, images: pictures(blocks) }
}

export const imagesOf = async (id: string): Promise<Img[]> => pictures(await loadPage(id))

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
let query = ''

export function searchPanel(): HTMLElement {
  const out = h('ul', { class: 'hits' })
  const status = h('p', { class: 'intro', role: 'status' })
  const input = h('input', { type: 'search', placeholder: t(UI.searchHint), 'aria-label': t(UI.searchLabel), autocomplete: 'off', enterkeyhint: 'search' })
  input.value = query
  let timer = 0
  const run = async () => {
    query = input.value
    const words = fold(query).split(/\s+/).filter(Boolean)
    if (words.join('').length < 2) { out.replaceChildren(); status.textContent = ''; return }
    let data
    try { data = await loadSearch() } catch { status.textContent = t(UI.failed); return }
    if (query !== input.value) return
    const score = new Map<string, { n: number; best: string; img?: string; title: string }>()
    for (const [page, text, img] of data) {
      const f = find(page)
      if (!f || f.cat === 'legal') continue
      const title = f.entry.title
      const hay = fold(`${title} ${text}`)
      if (!words.every((w) => hay.includes(w))) continue
      const inTitle = words.every((w) => fold(title).includes(w))
      const s = score.get(page)
      if (!s) score.set(page, { n: inTitle ? 1000 : 1, best: text, img, title })
      else { s.n++; if (img && !s.img) { s.img = img; s.best = text } }
    }
    const hits = [...score].sort((a, b) => b[1].n - a[1].n).slice(0, 80)
    status.textContent = hits.length ? `${score.size} ${t(UI.hits)}` : t(UI.none)
    out.replaceChildren(...hits.map(([page, s]) => {
      const cover = find(page)?.entry.cover
      const src = s.img ? full(s.img) : cover && thumb(cover)
      return h('li', {}, h('a', { href: `#/blatt/${page}` },
        src ? h('img', { src, alt: '', loading: 'lazy' }) : h('span', { class: 'nopic' }),
        h('span', {}, h('b', {}, s.title), h('small', {}, s.best))))
    }))
  }
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(run, 140) })
  if (query) void run()
  return h('div', { class: 'paper' }, h('form', { class: 'find', onsubmit: (e: Event) => { e.preventDefault(); input.blur() } }, input), status, out)
}

export function bagPanel(): HTMLElement {
  const el = h('div', { class: 'paper' })
  const draw = () => {
    const items = bagItems()
    if (!items.length) { el.replaceChildren(h('p', { class: 'intro' }, t(UI.bagEmpty))); return }
    const body = t(UI.mailHello) + items.map((i) => `- ${i.title}${i.detail ? `: ${i.detail}` : ''}`).join('\n') + t(UI.mailBye)
    el.replaceChildren(
      h('p', { class: 'intro' }, t(UI.bagIntro)),
      h('ul', { class: 'hits' }, ...items.map((i) => h('li', {},
        h('a', { href: `#/blatt/${i.page}` }, i.img ? h('img', { src: i.img, alt: '' }) : h('span', { class: 'nopic' }),
          h('span', {}, h('b', {}, i.title), h('small', {}, i.detail))),
        h('button', { class: 'round dark', 'aria-label': `${t(UI.remove)}: ${i.title}`, onclick: () => { toggleBag(i); draw() } }, icon('close'))))),
      h('a', { class: 'big', href: `mailto:info@jlcomicart.de?subject=${encodeURIComponent(t(UI.mailSubject))}&body=${encodeURIComponent(body)}` }, t(UI.ask)))
  }
  draw()
  return el
}
