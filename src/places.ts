import type { Cat, Entry } from './data'
import { SCENES } from './scenes'

/** What a catalogue page is shown on: the thing in the room it was opened from, seen from the front. */
export type Place = 'shelf' | 'bookcase' | 'cabinet' | 'wall' | 'posters' | 'drawer' | 'counter' | 'mantel' | 'table' | 'desk'
export type Frame = 'gold' | 'carved' | 'walnut' | 'easel'

const OVERVIEW: Record<Cat, Place> = { comics: 'shelf', books: 'bookcase', figures: 'cabinet', originals: 'drawer', prints: 'wall', barks: 'desk', offers: 'counter', legal: 'counter' }
const SHEET: Record<Cat, Place> = { ...OVERVIEW, originals: 'wall', barks: 'wall' }
const SPECIAL: Record<string, Place> = {
  poster: 'posters', barkspostermain: 'posters',
  barksporzellanfiguren: 'mantel', barksbronzefiguren: 'table', barksspecialsmain: 'cabinet',
  barkscomicsmain: 'bookcase', barksstudiomain: 'bookcase', barksfaksimilesmain: 'bookcase',
  barksportfoliosmain: 'desk', barksbiomain: 'wall',
}
/** One walks along a wall, the mantelpiece and the tables; at everything else one stands and looks. */
export const isWall = (p: Place): boolean => ['wall', 'posters', 'mantel', 'table'].includes(p)
export const overviewPlace = (cat: Cat): Place => OVERVIEW[cat]
export const sheetPlace = (entry: Entry, cat: Cat): Place => SPECIAL[entry.id] ?? (entry.parent && SPECIAL[entry.parent]) ?? SHEET[cat]

/** The frames as painted on the walls; every other page keeps one of them for good. */
const PAINTED: Record<string, Frame> = {
  oartdonrosa: 'gold', wvanhorn: 'carved', oartjippes: 'walnut', romanoa: 'gold', oartvreiche: 'gold', oartvicar: 'gold',
  divsigndrucke: 'carved', barksarlithoshauptseite: 'gold', barksbiomain: 'gold', barksoriginalartmain: 'gold',
  oartbudsagendorf: 'easel',
}
const ALL: Frame[] = ['gold', 'carved', 'walnut']
export const frameOf = (id: string): Frame => PAINTED[id] ?? ALL[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3]

/** Pictures that hang in a room, by the page they open. They come first there. */
export const HANGING = new Map(Object.values(SCENES).flatMap((s) => s.hotspots.flatMap((h) =>
  h.art && 'go' in h.action ? [[h.action.go.split('/')[2], h.art.src] as const] : [])))
