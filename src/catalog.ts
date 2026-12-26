import { bagItems, inBag, toggleBag, type BagItem } from './bag'
import { find, full, INDEX, isImg, loadPage, loadSearch, thumb, type Block, type Card, type Cat, type Entry, type Img } from './data'
import { h, icon } from './dom'
import { getLang, t, UI, type Text } from './i18n'
import { frameOf, HANGING, overviewPlace, sheetPlace, type Place } from './places'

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

export function overview(cat: Cat): HTMLElement {
  const c = CATS[cat]
  const place = overviewPlace(cat)
  const items = INDEX[cat].map((e: Entry) => {
    const pic = e.cover && picture(e.cover, '')
    return h('li', {}, h('a', { href: `#/blatt/${e.id}` },
      pic ? (place === 'wall' ? framed(pic, frameOf(e.id)) : h('span', { class: 'cover' }, pic)) : placeholder(e.title),
      h('span', { class: 'name' }, h('span', {}, e.title))))
  })
  return h('div', {}, t(c.intro) && h('p', { class: 'intro note' }, t(c.intro)), h('ul', { class: `all on-${place}` }, ...items))
}

const framed = (inner: HTMLElement, frame: string) => h('span', { class: `frame ${frame}` }, h('span', { class: 'mat' }, inner))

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
const size = (i: Img) => Math.max(i.w, i.h)
/** One or two pieces, or a few of which one has a long story: each gets the full width. */
const roomy = (cards: Card[]) => cards.length < 3 || (cards.length < 7 && cards.some((c) => c.text.join('').length > 700))

/** On the wall the work itself leads: pictures without words join the piece before them, the largest comes first. */
function hang(blocks: Block[], id: string): Block[] {
  const first = HANGING.get(id)
  const rank = (i: Img | { missing: 1 }) => (isImg(i) ? (i.src === first ? 1e6 : size(i)) : 0)
  return blocks.map((b) => {
    if (!('cards' in b)) return b
    const cards: Card[] = []
    b.cards.forEach((c, k) => {
      const last = cards.at(-1)
      const alone = !c.text.length && (b.cards[k + 1]?.text.length ?? 1) > 0 && b.cards[k - 1]?.text.length
      if (last && alone) last.img = [...last.img, ...c.img]
      else cards.push({ ...c })
    })
    for (const c of cards) c.img = [...c.img].sort((x, y) => rank(y) - rank(x))
    const lead = cards.findIndex((c) => c.img.some((i) => isImg(i) && i.src === first))
    if (lead > 0) cards.unshift(...cards.splice(lead, 1))
    return { cards }
  })
}
async function pageOf(id: string): Promise<{ blocks: Block[]; place: Place }> {
  const found = find(id)
  const place = found ? sheetPlace(found.entry, found.cat) : 'counter'
  const blocks = await loadPage(id)
  return { place, blocks: place === 'wall' ? hang(blocks, id) : blocks }
}

interface Context { id: string; title: string; place: Place; at: number; k: number; originals: boolean }

function card(c: Card, ctx: Context, wide: boolean, extra?: HTMLElement): HTMLElement {
  const { id, title, place } = ctx
  const shots = c.img.map((i, nth) => {
    if (!isImg(i)) return h('div', { class: 'missing note' }, t(UI.noImage))
    const at = ctx.at++
    const pic = picture(i, c.text[0] ?? title, wide)
    // Among the originals, small pictures show the printed comic, not a work of art.
    const hangs = place === 'wall' && (nth === 0 || !ctx.originals) && (!ctx.originals || at === 0 || size(i) > 560)
    // The easel holds one sheet; what else belongs to it hangs beside it.
    const own = frameOf(id)
    const frame = own === 'easel' && at > 0 ? 'walnut' : own
    return h('a', { class: hangs ? 'shot hangs' : 'shot', href: `#/blatt/${id}/${at + 1}`, 'aria-label': t(UI.look) }, hangs ? framed(pic, frame) : pic)
  })
  const [head, ...rest] = c.text
  const isHead = head && head.length < 80
  const text = paragraphs(isHead ? rest : c.text)
  const more = c.img.filter(isImg).find((i) => i.more && find(i.more))?.more
  const img = c.img.find(isImg)
  const k = ctx.k++
  return h('article', { class: wide ? 'card wide' : 'card' },
    shots.length > 0 && h('div', { class: `shots bay-${place}` }, ...shots),
    (c.text.length > 0 || more || extra) && h('div', { class: 'words note' },
      isHead && h('h3', {}, head),
      ...text.map((l) => h('p', { class: /^(Preis|Price|P rice)\b/i.test(l) || /\d\s?€/.test(l) ? 'price' : '' }, ...line(l))),
      h('div', { class: 'row' },
        more && h('a', { class: 'more', href: `#/blatt/${more}` }, find(more)?.entry.title ?? ''),
        c.text.length > 0 && bagButton({ key: `${id}:${k}`, title, detail: c.text.slice(0, 3).join(', '), img: img && thumb(img), page: id })),
      extra))
}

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

export async function sheet(id: string): Promise<HTMLElement> {
  const found = find(id)
  const { blocks, place } = await pageOf(id)
  const title = found?.entry.title ?? id
  const legal = found?.cat === 'legal'
  const ctx: Context = { id, title, place, at: 0, k: 0, originals: found?.cat === 'originals' }
  const parts: HTMLElement[] = []
  for (let n = 0; n < blocks.length; n++) {
    const b = blocks[n]
    if ('cards' in b) {
      const next = blocks[n + 1]
      // A single cover followed by its stock list: they belong side by side.
      const stock = b.cards.length === 1 && next && 'rows' in next ? next : undefined
      if (stock) n++
      const wide = !!stock || roomy(b.cards)
      parts.push(h('div', { class: 'cards' }, ...b.cards.map((c) => card(c, ctx, wide && (c.text.length > 0 || !!stock), stock && table(stock.rows)))))
    } else if ('rows' in b) parts.push(h('div', { class: 'note' }, table(b.rows)))
    else {
      // The heading of the old page repeats the title above it.
      const lines = b.text.filter((l) => l.toLowerCase() !== title.toLowerCase() && l !== 'Original Artwork')
      if (lines.length) parts.push(h('div', { class: 'prose note' }, ...paragraphs(lines).map((l) => h('p', {}, ...line(l)))))
    }
  }
  const el = h('div', { class: `sheet-flow ${legal ? 'legal' : ''} ${ctx.originals ? 'large' : ''}` }, ...parts)
  if (legal) {
    el.prepend(h('p', { class: 'note' }, getLang() === 'de'
      ? 'Dies ist eine Vorschau des neuen Auftritts. Sie liegt bei GitHub Pages; beim Aufruf verarbeitet GitHub Ihre IP-Adresse. Tasche, Sprache und Ton merkt sich nur Ihr eigenes Gerät. Die folgenden Texte stammen unverändert von www.jlcomicart.de.'
      : 'This is a preview of the new website. It is hosted on GitHub Pages, and GitHub processes your IP address when you visit. Bag, language and sound are remembered on your own device only. The German texts below are taken unchanged from www.jlcomicart.de.'))
  } else {
    el.append(h('div', { class: 'row end note' },
      bagButton({ key: id, title, detail: '', img: found?.entry.cover && thumb(found.entry.cover), page: id }),
      found && INDEX[found.cat].length > 1 && h('a', { class: 'more', href: `#/regal/${found.cat}` }, t(CATS[found.cat].title))))
  }
  return el
}

export const imagesOf = async (id: string): Promise<Img[]> => pictures((await pageOf(id)).blocks)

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
  return h('div', { class: 'paper note' }, h('form', { class: 'find', onsubmit: (e: Event) => { e.preventDefault(); input.blur() } }, input), status, out)
}

export function bagPanel(): HTMLElement {
  const el = h('div', { class: 'paper note' })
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
