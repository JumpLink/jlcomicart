export type Lang = 'de' | 'en'
export type Text = { de: string; en: string }

const KEY = 'jlca-lang'
const stored = localStorage.getItem(KEY)
let lang: Lang = stored === 'de' || stored === 'en' ? stored : navigator.language.startsWith('de') ? 'de' : 'en'

export const getLang = (): Lang => lang
export function setLang(l: Lang): void {
  lang = l
  localStorage.setItem(KEY, l)
}
export const t = (x: Text): string => x[lang]

export const UI = {
  rooms: { de: 'Räume', en: 'Rooms' },
  search: { de: 'Suchen', en: 'Search' },
  bag: { de: 'Tasche', en: 'Bag' },
  hints: { de: 'Hinweise', en: 'Hints' },
  menu: { de: 'Menü', en: 'Menu' },
  close: { de: 'Schließen', en: 'Close' },
  back: { de: 'Zurück', en: 'Back' },
  left: { de: 'Nach links schauen', en: 'Look left' },
  right: { de: 'Nach rechts schauen', en: 'Look right' },
  soundOn: { de: 'Ton einschalten', en: 'Turn sound on' },
  soundOff: { de: 'Ton ausschalten', en: 'Turn sound off' },
  other: { de: 'English', en: 'Deutsch' },
  legal: { de: 'Impressum, AGB, Datenschutz', en: 'Imprint, terms, privacy' },
  contact: { de: 'Kontakt', en: 'Contact' },
  oldSite: { de: 'Klassische Seite', en: 'Classic website' },
  take: { de: 'In die Tasche', en: 'Put in bag' },
  taken: { de: 'In der Tasche', en: 'In your bag' },
  remove: { de: 'Herausnehmen', en: 'Take out' },
  preview: { de: 'Vorschaubild, größerer Scan folgt', en: 'Preview image, larger scan to follow' },
  noImage: { de: 'Bild auf Anfrage', en: 'Image on request' },
  zoomIn: { de: 'Vergrößern', en: 'Zoom in' },
  zoomOut: { de: 'Verkleinern', en: 'Zoom out' },
  next: { de: 'Nächstes Bild', en: 'Next image' },
  prev: { de: 'Voriges Bild', en: 'Previous image' },
  look: { de: 'Bild ansehen', en: 'View image' },
  bagEmpty: {
    de: 'Noch ist nichts drin. Legen Sie hinein, was Ihnen gefällt, dann fragen Sie alles zusammen per E-Mail an.',
    en: 'Nothing in it yet. Put in whatever you like, then ask about everything in a single email.',
  },
  bagIntro: {
    de: 'Preise und Verfügbarkeit nennt Ihnen J.L. Comic Art auf Anfrage. Der Knopf öffnet Ihr E-Mail-Programm mit dieser Liste.',
    en: 'J.L. Comic Art will tell you prices and availability. The button opens your email app with this list.',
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
