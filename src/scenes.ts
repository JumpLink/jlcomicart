import type { Text } from './i18n'

export type SceneId = 'strasse' | 'laden' | 'galerie' | 'barks'
/** x, y, width, height in percent of the painting. */
export type Box = [number, number, number, number]
/** Four corners (top left, clockwise) in percent of the painting. */
export type Quad = [[number, number], [number, number], [number, number], [number, number]]

export type Action =
  | { go: string; zoom?: boolean }
  | { say: Text; cat?: boolean; ring?: boolean }
  | { talk: string }

export interface Hotspot {
  box: Box
  /** The sentence line, as in the old adventure games: verb plus object. */
  label: Text
  action: Action
  /** A picture of the catalogue that hangs here. */
  art?: { src: string; quad: Quad; /** No white mat around it. */ bare?: boolean }
}
export interface Scene {
  title: Text
  image: string
  /** Where a narrow screen looks first, in percent of the width. */
  focus: number
  hotspots: Hotspot[]
  glows: { x: number; y: number; r: number; fire?: boolean }[]
  /** Chalk on the board in the street. */
  chalk?: { quad: Quad; text: Text }
}

const rect = (l: number, top: number, r: number, b: number): Quad => [[l, top], [r, top], [r, b], [l, b]]

export const SCENES: Record<SceneId, Scene> = {
  strasse: {
    title: { de: 'Vor dem Laden', en: 'Outside the shop' },
    image: 'street',
    focus: 50,
    glows: [{ x: 84.7, y: 40, r: 13 }, { x: 39.5, y: 58, r: 12 }, { x: 60.5, y: 58, r: 12 }],
    chalk: {
      quad: [[30.3, 73.4], [34.2, 73.1], [35.6, 85.1], [31.8, 86]],
      text: { de: 'Treten\nSie\nein!', en: 'Come\non\nin!' },
    },
    hotspots: [
      { box: [46.6, 49, 7, 29.5], label: { de: 'Laden betreten', en: 'Enter the shop' }, action: { go: '/laden', zoom: true } },
      { box: [33.4, 48.5, 12.4, 25], label: { de: 'Comics im Schaufenster ansehen', en: 'Look at the comics in the window' }, action: { go: '/regal/comics' } },
      { box: [54.8, 48.5, 12, 25], label: { de: 'Zeichnungen im Schaufenster ansehen', en: 'Look at the drawings in the window' }, action: { go: '/regal/originals' } },
      { box: [28.6, 71.5, 8, 17.5], label: { de: 'Tafel lesen', en: 'Read the board' }, action: { go: '/regal/offers' } },
      { box: [24, 64, 5.4, 24], label: { de: 'Brief einwerfen (E-Mail)', en: 'Post a letter (email)' }, action: { talk: 'contact' } },
      { box: [72.4, 50.5, 8.4, 34.5], label: { de: 'Anrufen', en: 'Make a phone call' }, action: { talk: 'phone' } },
      {
        box: [51.4, 72.6, 4.4, 10.5], label: { de: 'Katze streicheln', en: 'Stroke the cat' },
        action: { cat: true, say: { de: 'Die Katze blinzelt. Sie kennt jedes Heft im Laden, verrät aber keine Preise.', en: 'The cat blinks. She knows every issue in the shop but never talks about prices.' } },
      },
      {
        box: [61.5, 71.5, 11, 16.5], label: { de: 'Fahrrad ansehen', en: 'Look at the bicycle' },
        action: { say: { de: 'Damit fuhren früher die Hefte aus. Heute übernimmt das die Post, und zwar weltweit.', en: 'It once delivered the comics. These days they go by post, all over the world.' } },
      },
    ],
  },
  laden: {
    title: { de: 'Im Laden', en: 'In the shop' },
    image: 'shop',
    focus: 48,
    glows: [{ x: 24.4, y: 11.5, r: 13 }, { x: 49.9, y: 22, r: 12 }, { x: 75.4, y: 11.5, r: 13 }],
    hotspots: [
      { box: [0, 14, 20.3, 58], label: { de: 'Comics im Regal ansehen', en: 'Browse the comic shelf' }, action: { go: '/regal/comics' } },
      { box: [0.5, 66, 26.5, 32], label: { de: 'In den Kisten suchen', en: 'Search through the crates' }, action: { go: '/suche' } },
      { box: [23.8, 13, 13, 62], label: { de: 'Bücher ansehen', en: 'Look at the books' }, action: { go: '/regal/books' } },
      { box: [45, 32, 11, 27], label: { de: 'Mit dem Ladenbesitzer reden', en: 'Talk to the shopkeeper' }, action: { talk: 'hello' } },
      { box: [37.2, 46, 6.6, 14.5], label: { de: 'Kasse: Sonderangebote ansehen', en: 'Till: see the special offers' }, action: { go: '/regal/offers' } },
      { box: [43.8, 53.6, 5.6, 8], label: { de: 'Telefonieren', en: 'Use the telephone' }, action: { talk: 'phone' } },
      { box: [51, 57, 3.6, 5], label: { de: 'Klingeln', en: 'Ring the bell' }, action: { ring: true, say: { de: 'Pling! „Ich stehe doch direkt vor Ihnen.“', en: 'Ding! “I am standing right in front of you.”' } } },
      { box: [54.5, 52, 8.2, 8.4], label: { de: 'Katze streicheln', en: 'Stroke the cat' }, action: { cat: true, say: { de: 'Sie schnurrt im Schlaf. Vermutlich träumt sie von Entenhausen.', en: 'She purrs in her sleep, probably dreaming of ducks.' } } },
      { box: [59, 25, 14.5, 48.5], label: { de: 'Zur Galerie der Originalzeichnungen', en: 'Go to the original art gallery' }, action: { go: '/galerie', zoom: true } },
      { box: [74.8, 24, 12, 57], label: { de: 'Figuren in der Vitrine ansehen', en: 'Look at the figures in the cabinet' }, action: { go: '/regal/figures' } },
      { box: [84.6, 50, 10.2, 45], label: { de: 'Poster durchsehen', en: 'Go through the posters' }, action: { go: '/blatt/poster' } },
      {
        box: [88, 10, 10.5, 37], label: { de: 'Signierte Drucke ansehen', en: 'See the signed prints' }, action: { go: '/blatt/divsigndrucke' },
        art: { src: 'willeisnersubway', bare: true, quad: [[89.4, 19.3], [96.4, 15.1], [96.5, 42.9], [89.6, 42.9]] },
      },
    ],
  },
  galerie: {
    title: { de: 'Galerie der Originale', en: 'Original art gallery' },
    image: 'gallery',
    focus: 45,
    glows: [{ x: 24.5, y: 10, r: 13 }, { x: 75.4, y: 10, r: 13 }],
    hotspots: [
      { box: [19, 29, 9.8, 22.5], label: { de: 'Don Rosa ansehen', en: 'Look at Don Rosa' }, action: { go: '/blatt/oartdonrosa' }, art: { src: 'donrosatime3', quad: rect(20.4, 31.4, 27.4, 48.5) } },
      { box: [29.7, 29, 9.8, 22.5], label: { de: 'William Van Horn ansehen', en: 'Look at William Van Horn' }, action: { go: '/blatt/wvanhorn' }, art: { src: 'vhornoa-scrooge-1a600', quad: rect(30.9, 31.2, 38, 48.7) } },
      { box: [40.2, 29, 9.8, 22.5], label: { de: 'Daan Jippes ansehen', en: 'Look at Daan Jippes' }, action: { go: '/blatt/oartjippes' }, art: { src: 'jippescover1a700', quad: rect(41.2, 31.2, 48.4, 48.8) } },
      { box: [50.6, 29, 9.8, 22.5], label: { de: 'Romanheft-Titelbilder ansehen', en: 'Look at the pulp cover paintings' }, action: { go: '/blatt/romanoa' }, art: { src: 'sos4oa1c700', quad: rect(51.7, 31.2, 58.9, 48.6) } },
      { box: [61.1, 29, 9.8, 22.5], label: { de: 'Volker Reiche ansehen', en: 'Look at Volker Reiche' }, action: { go: '/blatt/oartvreiche' }, art: { src: 'vreiche27-79d', quad: rect(62.4, 31.6, 69.3, 48.3) } },
      { box: [71.6, 29, 9.8, 22.5], label: { de: 'Vicar ansehen', en: 'Look at Vicar' }, action: { go: '/blatt/oartvicar' }, art: { src: 'oavicarstockcar2a999', quad: rect(72.6, 31.1, 79.8, 48.8) } },
      { box: [31, 59.5, 31.5, 24], label: { de: 'Alle Originalzeichnungen im Planschrank', en: 'All original drawings in the plan chest' }, action: { go: '/regal/originals' } },
      { box: [62.6, 53, 15.8, 40], label: { de: 'Popeye auf der Staffelei ansehen', en: 'Look at Popeye on the easel' }, action: { go: '/blatt/oartbudsagendorf' }, art: { src: 'bssunday62b900', bare: true, quad: [[64.6, 55.4], [77.1, 56.2], [76.3, 73.9], [63.5, 71.8]] } },
      { box: [18, 60, 16.6, 33], label: { de: 'Katze streicheln', en: 'Stroke the cat' }, action: { cat: true, say: { de: 'Wie ist sie so schnell vom Tresen hierhergekommen? Der Sessel ist jedenfalls besetzt.', en: 'How did she get here from the counter so quickly? The armchair is taken, at any rate.' } } },
      { box: [2.5, 14, 13.5, 72], label: { de: 'Zurück in den Laden', en: 'Back to the shop' }, action: { go: '/laden', zoom: true } },
      { box: [85.5, 12, 12, 78], label: { de: 'Ins Barks-Kabinett', en: 'Into the Barks study' }, action: { go: '/barks', zoom: true } },
    ],
  },
  barks: {
    title: { de: 'Barks-Kabinett', en: 'The Barks study' },
    image: 'study',
    focus: 46,
    glows: [{ x: 24.4, y: 11, r: 13 }, { x: 75.4, y: 11, r: 13 }, { x: 49.8, y: 73, r: 15, fire: true }, { x: 86, y: 60, r: 9 }],
    hotspots: [
      { box: [40.5, 17, 19, 26], label: { de: 'Lithographien von Another Rainbow', en: 'Another Rainbow lithographs' }, action: { go: '/blatt/barksarlithoshauptseite' }, art: { src: 'arl2g', bare: true, quad: rect(42.4, 21, 57.6, 39.4) } },
      { box: [18.9, 27.5, 8.6, 20], label: { de: 'Wer war Carl Barks?', en: 'Who was Carl Barks?' }, action: { go: '/blatt/barksbiomain' }, art: { src: 'barksportrat1a', bare: true, quad: rect(20.3, 30.1, 26.2, 45.3) } },
      { box: [27.9, 27.5, 8.6, 20], label: { de: 'Originalzeichnungen von Barks', en: 'Original drawings by Barks' }, action: { go: '/blatt/barksoriginalartmain' }, art: { src: 'large-barks-caliph-of-bagdad-drawing', bare: true, quad: rect(29.2, 30.1, 35.1, 45.3) } },
      { box: [40, 43.6, 20.6, 8], label: { de: 'Porzellanfiguren auf dem Kaminsims', en: 'Porcelain figurines on the mantelpiece' }, action: { go: '/blatt/barksporzellanfiguren' } },
      { box: [19.2, 64, 17.5, 28], label: { de: 'Bronzefiguren', en: 'Bronze figures' }, action: { go: '/blatt/barksbronzefiguren' } },
      { box: [63.2, 18, 19.4, 44], label: { de: 'Barks-Comics und -Bücher', en: 'Barks comics and books' }, action: { go: '/blatt/barkscomicsmain' } },
      { box: [84, 70.5, 16, 14], label: { de: 'Portfolios aufschlagen', en: 'Open the portfolios' }, action: { go: '/blatt/barksportfoliosmain' } },
      { box: [74, 56, 14, 15], label: { de: 'Schreibtisch: alles von und über Barks', en: 'Desk: everything by and about Barks' }, action: { go: '/regal/barks' } },
      { box: [55.2, 54, 16, 37], label: { de: 'In den Sessel setzen', en: 'Sit in the armchair' }, action: { say: { de: 'Es knistert, es ist warm, und der Tag hätte gern noch ein paar Stunden mehr.', en: 'The fire crackles, it is warm, and the day could do with a few more hours.' } } },
      { box: [2, 11, 12.5, 86], label: { de: 'Zurück in die Galerie', en: 'Back to the gallery' }, action: { go: '/galerie', zoom: true } },
    ],
  },
}
