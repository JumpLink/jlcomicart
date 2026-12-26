import indexJson from './data/index.json'

export type Cat = 'originals' | 'comics' | 'books' | 'barks' | 'prints' | 'figures' | 'offers' | 'legal'
export interface Img { src: string; w: number; h: number; more?: string }
export interface Missing { missing: 1 }
export interface Card { img: (Img | Missing)[]; text: string[] }
export type Block = { cards: Card[] } | { rows: string[][] } | { text: string[] }
export interface Entry { id: string; title: string; n: number; cover?: Img; parent?: string }

export const INDEX = indexJson as Record<Cat | 'details', Entry[]>

const byId = new Map<string, { entry: Entry; cat: Cat }>()
for (const [cat, list] of Object.entries(INDEX)) if (cat !== 'details') for (const entry of list) byId.set(entry.id, { entry, cat: cat as Cat })
for (const entry of INDEX.details) {
  const parent = byId.get(entry.parent ?? '')
  if (parent && !byId.has(entry.id)) byId.set(entry.id, { entry, cat: parent.cat })
}
export const find = (id: string) => byId.get(id)

const cache = new Map<string, Promise<unknown>>()
function load<T>(file: string): Promise<T> {
  let p = cache.get(file)
  if (!p) {
    p = fetch(`./data/${file}.json`).then((r) => {
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(file))
    cache.set(file, p)
  }
  return p as Promise<T>
}
export const loadPage = (id: string) => load<Block[]>(id)
export const loadSearch = () => load<[page: string, text: string, img?: string][]>('search')

export const isImg = (i: Img | Missing): i is Img => 'src' in i
export const full = (src: string): string => `./img/${src}.webp`
/** The importer writes a small version only for pictures above 400 px. */
export const thumb = (i: Img): string => (Math.max(i.w, i.h) > 400 ? `./img/${i.src}.s.webp` : full(i.src))
