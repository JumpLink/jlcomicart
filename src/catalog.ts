import { find, full, INDEX, isImg, loadPage, loadSearch, thumb, titleOf, type Block, type Card, type Cat, type Entry, type Img } from './data'
import { h, icon } from './dom'
import { getLang, t, UI, type Text } from './i18n'
import { big, details, headOf, line, markButton, markOf, moreTitle, sign, type Piece } from './label'
import { marks, toggleMark, type Mark } from './marks'
import { frameOf, HANGING, isWall, overviewPlace, sheetPlace, type Place } from './places'
import { Walk } from './walk'

export const CATS: Record<Cat, { title: Text; intro: Text }> = {
  comics: {
    title: { de: 'Das Comicregal', en: 'The comic shelf' },
    intro: { de: 'Von Asterix bis X-Men. Tippen Sie ein Heft an, dann sehen Sie, was davon da ist.', en: 'From Asterix to X-Men. Pick an issue to see what is in stock.' },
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

const picture = (i: Img, alt: string) =>
  h('img', { src: thumb(i), width: i.w, height: i.h, alt, loading: 'lazy', decoding: 'async' })

export function overview(cat: Cat): HTMLElement {
  const c = CATS[cat]
  const place = overviewPlace(cat)
  if (isWall(place)) {
    const stops = INDEX[cat].map((e) => h('div', { class: 'hang' }, h('a', { class: 'piece', href: `#/blatt/${e.id}` },
      framed(e.cover ? big(e.cover, '') : placeholder(titleOf(e)), frameOf(e.id)), h('span', { class: 'sign' }, h('span', {}, titleOf(e))))))
    return new Walk(stops, t(c.title), h('span', {}, t(c.intro))).el
  }
  const items = INDEX[cat].map((e: Entry) => {
    const pic = e.cover && picture(e.cover, '')
    return h('li', {}, h('a', { href: `#/blatt/${e.id}` },
      pic ? h('span', { class: 'cover' }, pic) : placeholder(titleOf(e)),
      h('span', { class: 'name' }, h('span', {}, titleOf(e)))))
  })
  return h('div', {}, t(c.intro) && h('p', { class: 'intro note' }, t(c.intro)), h('ul', { class: `all on-${place}` }, ...items))
}

const framed = (inner: HTMLElement, frame: string) => h('span', { class: `frame ${frame}` }, h('span', { class: 'mat' }, inner))

const pictures = (blocks: Block[]): Img[] => blocks.flatMap((b) => ('cards' in b ? b.cards.flatMap((c) => c.img.filter(isImg)) : []))
const size = (i: Img) => Math.max(i.w, i.h)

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

interface Shot { piece: Piece; i: Img | { missing: 1 }; at?: number; nth: number; of: number }

/** A card of the old page as a work with its pictures. */
function shotsOf(c: Card, ctx: Context, about: string[]): { piece: Piece; shots: Shot[] } {
  const { id, title } = ctx
  const head = headOf(c.text)
  const piece: Piece = { page: id, key: `${id}:${ctx.k++}`, title: head ?? title, artist: title, lines: head ? c.text.slice(1) : c.text, about, img: c.img.find(isImg), more: moreOf(c) }
  return { piece, shots: c.img.map((i, nth) => ({ piece, i, at: isImg(i) ? ctx.at++ : undefined, nth, of: c.img.length })) }
}
const signOf = ({ piece, at, nth, of }: Shot) => sign({ ...piece, get about() { return piece.about }, at }, nth, of)
const lookAt = ({ piece, at }: Shot, face: HTMLElement) => at === undefined ? face
  : h('a', { class: 'shot', href: `#/blatt/${piece.page}/${at + 1}`, 'aria-label': `${t(UI.look)}: ${piece.title}` }, face)

/** Things standing on the furniture they were taken from, each with its sign on the board. */
const goods = (place: Place, shots: Shot[], extra = '') =>
  h('ul', { class: `all goods on-${place} ${extra}` }, ...shots.map((s) => h('li', { 'data-at': s.at },
    lookAt(s, h('span', { class: 'cover' }, isImg(s.i) ? big(s.i, s.piece.title) : h('span', { class: 'missing note' }, t(UI.noImage)))), signOf(s))))

/** A single cover with its stock list, which is what one came for and so stays in sight. */
function stockCard(c: Card, ctx: Context, rows: string[][]): HTMLElement {
  const { piece, shots } = shotsOf(c, ctx, [])
  return h('article', { class: 'card' },
    shots.length > 0 && goods(ctx.place, shots, 'one'),
    h('div', { class: 'words note' }, h('h3', {}, piece.title), ...details(piece.lines),
      h('div', { class: 'row' }, piece.more && h('a', { class: 'more', href: `#/blatt/${piece.more}` }, moreTitle(piece.more)), markButton(markOf(piece))),
      table(rows)))
}
const moreOf = (c: Card) => c.img.filter(isImg).find((i) => i.more && find(i.more))?.more

const notice = (broad: boolean, ...inner: HTMLElement[]) =>
  h('div', { class: broad ? 'hang notice broad' : 'hang notice' }, h('div', { class: 'note', tabindex: 0 }, ...inner))

/** The works of a page side by side on the wall, each with its sign. Longer texts hang between them as notices. */
function gallery(blocks: Block[], ctx: Context): HTMLElement[] {
  const { id, title, place } = ctx
  const stops: HTMLElement[] = []
  const pieces: Piece[] = []
  const works = blocks.some((b) => 'cards' in b)
  let about: string[] = []
  let used = false
  /** One came to see the works: words that open the page wait behind the first of them. */
  let intro: HTMLElement[] = []
  for (const b of blocks) {
    if ('rows' in b) stops.push(notice(true, table(b.rows)))
    else if ('text' in b) {
      const lines = ownLines(b.text, title)
      if (!lines.length) continue
      if (used) about = []
      used = false
      if (works && lines.join('').length < 170) about = [...about, ...lines]
      else (works && !stops.length ? intro : stops).push(notice(false, ...lines.map((l) => h('p', {}, ...line(l)))))
    } else {
      used = true
      for (const c of b.cards) {
        const { piece, shots } = shotsOf(c, ctx, about)
        pieces.push(piece)
        for (const s of shots) {
          const { i, at, nth } = s
          // Among the originals, small pictures show the printed comic, not a work of art.
          const hangs = place === 'wall' && (!isImg(i) || (nth === 0 || !ctx.originals) && (!ctx.originals || at === 0 || size(i) > 560))
          const own = frameOf(id)
          // The easel holds one sheet; what else belongs to it hangs beside it.
          const frame = own === 'easel' && at !== 0 ? 'walnut' : own
          const pic = isImg(i) ? big(i, piece.title) : h('span', { class: 'missing' }, t(UI.noImage))
          const face = hangs ? framed(pic, frame) : h('span', { class: place === 'wall' || place === 'posters' ? 'pinned' : 'set' }, pic)
          stops.push(h('div', { class: 'hang', 'data-at': at },
            h('div', { class: hangs && frame === 'easel' ? 'piece stands' : 'piece' }, lookAt(s, face), signOf(s))))
        }
        // A life story is for reading, not for a small sign.
        if (!c.img.length || c.text.join('').length > 1500) stops.push(notice(false, h('h3', {}, piece.title), ...details(piece.lines)))
        stops.push(...intro)
        intro = []
      }
    }
  }
  // Closing words without works of their own belong to all that hang before them.
  if (about.length && !used) for (const p of pieces) p.about = [...p.about, ...about]
  return stops
}

function table(rows: string[][]): HTMLElement {
  const cols = Math.max(...rows.map((r) => r.length))
  const isHead = rows[0].some((c) => /^(Nummer|Titel|Preis|Zustand|Künstler|Number|No\.|Issue|Title|Price|Condition|Artist)/.test(c)) && rows.length > 1
  const tr = (r: string[], tag: 'td' | 'th') => {
    const filled = r.filter(Boolean)
    if (filled.length === 1) return h('tr', {}, h(tag, { colspan: cols, class: 'whole' }, ...line(filled[0])))
    return h('tr', {}, ...r.map((c, i) => h(tag, i === r.length - 1 && r.length < cols ? { colspan: cols - i } : {}, ...line(c))))
  }
  return h('div', { class: 'table', tabindex: 0, role: 'region', 'aria-label': t(UI.list) },
    h('table', {}, isHead && h('thead', {}, tr(rows[0], 'th')), h('tbody', {}, ...rows.slice(isHead ? 1 : 0).map((r) => tr(r, 'td')))))
}

/** The heading of the old page repeats the title above it. */
const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '')
const ownLines = (text: string[], title: string) => text.filter((l) => letters(l) !== letters(title) && !/^original(zeichnung(en)?| artwork| drawings?)$/i.test(l))

export async function sheet(id: string): Promise<HTMLElement> {
  const found = find(id)
  const { blocks, place } = await pageOf(id)
  const title = found ? titleOf(found.entry) : id
  const legal = found?.cat === 'legal'
  const ctx: Context = { id, title, place, at: 0, k: 0, originals: found?.cat === 'originals' }
  const up = found && INDEX[found.cat].length > 1 && h('a', { class: 'all-of', href: `#/regal/${found.cat}` }, t(CATS[found.cat].title).split(': ').at(-1))
  if (isWall(place)) {
    const stops = gallery(blocks, ctx)
    return new Walk(stops, title, up || undefined).el
  }
  const parts: HTMLElement[] = []
  // Here too the goods come first and a long introduction after them.
  let intro: HTMLElement[] = []
  for (let n = 0; n < blocks.length; n++) {
    const b = blocks[n]
    if ('cards' in b) {
      const next = blocks[n + 1]
      // A single cover followed by its stock list: they belong side by side.
      if (b.cards.length === 1 && next && 'rows' in next) {
        parts.push(stockCard(b.cards[0], ctx, next.rows), ...intro)
        intro = []
        n++
        continue
      }
      const works = b.cards.map((c) => shotsOf(c, ctx, []))
      const shots = works.flatMap((w) => w.shots)
      if (shots.length) parts.push(goods(place, shots))
      // A long story is for reading, not for a small sign.
      for (const { piece, shots: own } of works) if (!own.length || piece.lines.join('').length > 1500) parts.push(h('div', { class: 'prose note' }, h('h3', {}, piece.title), ...details(piece.lines)))
      parts.push(...intro)
      intro = []
    } else if ('rows' in b) parts.push(h('div', { class: 'note' }, table(b.rows)))
    else {
      const lines = ownLines(b.text, title)
      const long = !parts.length && lines.join('').length > 300 && blocks.some((x) => 'cards' in x)
      if (lines.length) (long ? intro : parts).push(h('div', { class: 'prose note' }, ...lines.map((l) => h('p', {}, ...line(l)))))
    }
  }
  const el = h('div', { class: `sheet-flow ${legal ? 'legal' : ''}` }, ...parts)
  if (legal) {
    el.prepend(h('p', { class: 'note' }, getLang() === 'de'
      ? 'Dies ist eine Vorschau des neuen Auftritts. Sie liegt bei GitHub Pages; beim Aufruf verarbeitet GitHub Ihre IP-Adresse. Merkliste, Sprache und Ton merkt sich nur Ihr eigenes Gerät. Die folgenden Texte stammen von www.jlcomicart.de.'
      : 'This is a preview of the new website. It is hosted on GitHub Pages, and GitHub processes your IP address when you visit. Saved items, language and sound are remembered on your own device only. The texts below are a translation from www.jlcomicart.de for your convenience. Only the German version is legally binding.'))
  } else {
    el.append(h('div', { class: 'row end note' },
      markButton({ key: id, title, detail: '', img: found?.entry.cover && thumb(found.entry.cover), page: id }),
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
      const title = titleOf(f.entry)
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

/** The picture to stand before when the next wall opens. */
let goal: number | undefined
export function takeGoal(): number | undefined {
  const g = goal
  goal = undefined
  return g
}

/** What was saved in one language is shown in the other: the words come from the page, not from the list. */
async function inThisLanguage(m: Mark): Promise<Mark> {
  const found = find(m.page)
  if (!found) return m
  const title = titleOf(found.entry)
  if (m.key === m.page) return { ...m, title }
  try {
    const { blocks, place } = await pageOf(m.page)
    const ctx: Context = { id: m.page, title, place, at: 0, k: 0, originals: false }
    const own = blocks.flatMap((b) => ('cards' in b ? b.cards : [])).map((c) => shotsOf(c, ctx, []).piece).find((p) => p.key === m.key)
    return own ? { ...markOf(own), at: m.at, img: m.img } : m
  } catch { return m }
}

export async function marksPanel(): Promise<HTMLElement> {
  const el = h('div', { class: 'paper note' })
  const words = new Map((await Promise.all(marks().map(inThisLanguage))).map((m) => [m.key, m]))
  const draw = () => {
    const items = marks().map((m) => words.get(m.key) ?? m)
    if (!items.length) { el.replaceChildren(h('p', { class: 'intro' }, t(UI.marksEmpty))); return }
    const body = t(UI.mailHello) + items.map((i) => `- ${i.title}${i.detail ? `: ${i.detail}` : ''}`).join('\n') + t(UI.mailBye)
    el.replaceChildren(
      h('p', { class: 'intro' }, t(UI.marksIntro)),
      h('ul', { class: 'hits' }, ...items.map((i) => h('li', {},
        h('a', { href: `#/blatt/${i.page}`, onclick: () => { goal = i.at } }, i.img ? h('img', { src: i.img, alt: '' }) : h('span', { class: 'nopic' }),
          h('span', {}, h('b', {}, i.title), h('small', {}, i.detail))),
        h('button', { class: 'round dark', 'aria-label': `${t(UI.remove)}: ${i.title}`, onclick: () => { toggleMark(i); draw() } }, icon('close'))))),
      h('a', { class: 'big', href: `mailto:info@jlcomicart.de?subject=${encodeURIComponent(t(UI.mailSubject))}&body=${encodeURIComponent(body)}` }, t(UI.ask)))
  }
  draw()
  return el
}
