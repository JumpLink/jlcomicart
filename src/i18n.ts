export type Lang = 'de' | 'en'
export type Text = { de: string; en: string }

const KEY = 'jlca-lang'
const stored = localStorage.getItem(KEY)
const isLang = (s?: string | null): s is Lang => s === 'de' || s === 'en'
/** The visitor's own choice, else the first language of the browser that we speak, else English. */
let lang: Lang = isLang(stored) ? stored : navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find(isLang) ?? 'en'

export const getLang = (): Lang => lang
export function setLang(l: Lang): void {
  lang = l
  localStorage.setItem(KEY, l)
}
export const t = (x: Text): string => x[lang]

export const UI = {
  rooms: { de: 'Räume', en: 'Rooms' },
  search: { de: 'Suchen', en: 'Search' },
  marks: { de: 'Merkliste', en: 'Saved' },
  hints: { de: 'Hinweise', en: 'Hints' },
  menu: { de: 'Menü', en: 'Menu' },
  close: { de: 'Schließen', en: 'Close' },
  back: { de: 'Zurück', en: 'Back' },
  left: { de: 'Nach links schauen', en: 'Look left' },
  right: { de: 'Nach rechts schauen', en: 'Look right' },
  soundOn: { de: 'Ton einschalten', en: 'Turn sound on' },
  soundOff: { de: 'Ton ausschalten', en: 'Turn sound off' },
  language: { de: 'Sprache', en: 'Language' },
  legal: { de: 'Impressum, AGB, Datenschutz', en: 'Legal notice, terms, privacy' },
  contact: { de: 'Kontakt', en: 'Contact' },
  oldSite: { de: 'Klassische Seite', en: 'Classic website' },
  mark: { de: 'Merken', en: 'Save' },
  marked: { de: 'Gemerkt', en: 'Saved' },
  remove: { de: 'Von der Merkliste nehmen', en: 'Remove from saved' },
  sold: { de: 'Verkauft', en: 'Sold' },
  noDetails: { de: 'Angaben zu diesem Blatt nennt Ihnen J.L. Comic Art gern auf Anfrage.', en: 'J.L. Comic Art will gladly tell you more about this sheet.' },
  preview: { de: 'Vorschaubild, größerer Scan folgt', en: 'Preview image, larger scan to follow' },
  noImage: { de: 'Bild auf Anfrage', en: 'Image on request' },
  zoomIn: { de: 'Vergrößern', en: 'Zoom in' },
  zoomOut: { de: 'Verkleinern', en: 'Zoom out' },
  next: { de: 'Nächstes Bild', en: 'Next image' },
  prev: { de: 'Voriges Bild', en: 'Previous image' },
  look: { de: 'Bild ansehen', en: 'View image' },
  marksEmpty: {
    de: 'Noch ist nichts gemerkt. Tippen Sie bei einem Werk auf „Merken“, dann finden Sie es hier wieder.',
    en: 'Nothing saved yet. Choose “Save” on a piece and you will find it here again.',
  },
  marksIntro: {
    de: 'Ihre Merkliste bleibt auf diesem Gerät. Wenn Sie möchten, fragen Sie alles zusammen per E-Mail an.',
    en: 'Your list stays on this device. If you like, ask about everything in a single email.',
  },
  ask: { de: 'Per E-Mail anfragen', en: 'Ask by email' },
  mailSubject: { de: 'Anfrage aus dem Comicladen', en: 'Enquiry from the comic shop' },
  mailHello: {
    de: 'Guten Tag,\n\nich interessiere mich für folgende Artikel:\n\n',
    en: 'Hello,\n\nI am interested in the following items:\n\n',
  },
  mailBye: { de: '\n\nMit freundlichen Grüßen\n', en: '\n\nKind regards\n' },
  searchLabel: { de: 'Karteikasten durchsuchen', en: 'Search the card index' },
  searchHint: { de: 'Titel, Künstler, Verlag oder Heftnummer', en: 'Title, artist, publisher or issue' },
  none: { de: 'Dazu steckt nichts im Karteikasten. Versuchen Sie es mit einem kürzeren Begriff.', en: 'Nothing in the card index. Try a shorter word.' },
  hits: { de: 'Treffer', en: 'results' },
  failed: { de: 'Das ließ sich nicht laden. Bitte prüfen Sie die Verbindung und versuchen Sie es noch einmal.', en: 'This could not be loaded. Please check your connection and try again.' },
  loading: { de: 'Einen Moment …', en: 'One moment …' },
  pictures: { de: 'Bilder', en: 'pictures' },
  list: { de: 'Bestandsliste', en: 'Stock list' },
} satisfies Record<string, Text>
