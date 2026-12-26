import type { Text } from './i18n'

export interface Choice { label: Text; to?: string; href?: string | Text }
export interface Node { text: Text; choices: Choice[] }

const MAIL = 'mailto:info@jlcomicart.de'
const PHONE = 'tel:+494721554700'
const more: Choice = { label: { de: 'Ich habe noch eine Frage.', en: 'I have another question.' }, to: 'questions' }
const bye: Choice = { label: { de: 'Danke, ich sehe mich um.', en: 'Thank you, I’ll look around.' } }

/** Facts come from the contact and buying pages of www.jlcomicart.de. */
export const TALK: Record<string, Node> = {
  hello: {
    text: {
      de: 'Guten Abend und willkommen! Die Comics stehen links, die Originalzeichnungen hängen hinter dem Vorhang, und ganz hinten wartet das Barks-Kabinett. Was darf es sein?',
      en: 'Good evening and welcome! The comics are on the left, the original drawings hang behind the curtain, and the Barks study is right at the back. What can I do for you?',
    },
    choices: [
      { label: { de: 'Haben Sie Originalzeichnungen?', en: 'Do you have original drawings?' }, to: 'originals' },
      { label: { de: 'Ich möchte Comics verkaufen.', en: 'I would like to sell comics.' }, to: 'sell' },
      { label: { de: 'Wie kann ich bestellen?', en: 'How do I order?' }, to: 'order' },
      { label: { de: 'Gibt es diesen Laden wirklich?', en: 'Does this shop really exist?' }, to: 'real' },
      bye,
    ],
  },
  questions: {
    text: { de: 'Nur zu, ich habe Zeit.', en: 'Go ahead, I have time.' },
    choices: [
      { label: { de: 'Haben Sie Originalzeichnungen?', en: 'Do you have original drawings?' }, to: 'originals' },
      { label: { de: 'Ich möchte Comics verkaufen.', en: 'I would like to sell comics.' }, to: 'sell' },
      { label: { de: 'Wie kann ich bestellen?', en: 'How do I order?' }, to: 'order' },
      { label: { de: 'Gibt es diesen Laden wirklich?', en: 'Does this shop really exist?' }, to: 'real' },
      { label: { de: 'Wie erreiche ich Sie?', en: 'How can I reach you?' }, to: 'contact' },
      bye,
    ],
  },
  originals: {
    text: {
      de: 'Aber ja: Don Rosa, Daan Jippes, Volker Reiche, Don Martin, Bud Sagendorf und viele mehr. Jede Zeichnung gibt es genau einmal. Gehen Sie ruhig nah heran, dafür ist die Lupe da.',
      en: 'Of course: Don Rosa, Daan Jippes, Volker Reiche, Don Martin, Bud Sagendorf and many more. Each drawing exists only once. Do step closer, that is what the magnifying glass is for.',
    },
    choices: [
      { label: { de: 'Zeigen Sie mir die Galerie.', en: 'Show me the gallery.' }, href: '#/galerie' },
      { label: { de: 'Ich möchte gleich die ganze Liste sehen.', en: 'I’d like to see the whole list.' }, href: '#/regal/originals' },
      more,
    ],
  },
  sell: {
    text: {
      de: 'Immer gern! Gesucht werden deutsche und amerikanische Comics, Pop-up-Bücher, signierte Drucke, Originalzeichnungen, Poster, Portfolios und Comicfiguren. Besonders alles von Carl Barks, zu MAD und Don Martin und von Bud Sagendorf.',
      en: 'Always welcome! We buy German and US comics, pop-up books, signed prints, original artwork, posters, portfolios and comic figurines. Above all anything by Carl Barks, MAD, Don Martin or Bud Sagendorf.',
    },
    choices: [
      { label: { de: 'Per E-Mail anbieten', en: 'Offer by email' }, href: { de: `${MAIL}?subject=Ankauf`, en: `${MAIL}?subject=Selling%20comics` } },
      { label: { de: 'Anrufen: 04721 554700', en: 'Call: +49 4721 554700' }, href: PHONE },
      more,
    ],
  },
  order: {
    text: {
      de: 'Merken Sie sich alles, was Ihnen gefällt, und schicken Sie die Liste per E-Mail. J.L. Comic Art meldet sich mit Preis und Versandkosten. Verschickt wird weltweit, gut verpackt und versichert, gegen Vorkasse oder innerhalb Deutschlands per Nachnahme.',
      en: 'Save everything you like and send the list by email. J.L. Comic Art will get back to you with prices and shipping costs. We ship worldwide, well packed and insured, against prepayment.',
    },
    choices: [
      { label: { de: 'Merkliste öffnen', en: 'Open the saved list' }, href: '#/merkliste' },
      { label: { de: 'Versandbedingungen und AGB lesen', en: 'Read the shipping terms' }, href: '#/blatt/kontaktmain' },
      more,
    ],
  },
  real: {
    text: {
      de: 'Der Laden ist gemalt, und mich gibt es auch nur hier. Echt sind die Comics und Zeichnungen: J.L. Comic Art ist seit 1994 ein Versandhandel aus Cuxhaven, geführt von Jörn Legde. Nach Terminabsprache können Sie sich die Stücke dort ansehen.',
      en: 'The shop is painted, and so am I. The comics and drawings are real: J.L. Comic Art has been a mail-order business in Cuxhaven, Germany, since 1994, run by Jörn Legde. You can see the pieces there by appointment.',
    },
    choices: [{ label: { de: 'Wie vereinbare ich einen Termin?', en: 'How do I make an appointment?' }, to: 'contact' }, more, bye],
  },
  contact: {
    text: {
      de: 'J.L. Comic Art, Jörn Legde, Achtern Kugelfang 2, 27476 Cuxhaven. Am einfachsten per E-Mail oder Telefon.',
      en: 'J.L. Comic Art, Jörn Legde, Achtern Kugelfang 2, 27476 Cuxhaven, Germany. Email or phone is easiest.',
    },
    choices: [
      { label: { de: 'E-Mail schreiben: info@jlcomicart.de', en: 'Write an email: info@jlcomicart.de' }, href: MAIL },
      { label: { de: 'Anrufen: 04721 554700', en: 'Call: +49 4721 554700' }, href: PHONE },
      { label: { de: 'Impressum lesen', en: 'Read the legal notice' }, href: '#/blatt/kontaktmain' },
      bye,
    ],
  },
  phone: {
    text: {
      de: 'Die Leitung ist frei. Unter +49 4721 554700 meldet sich J.L. Comic Art in Cuxhaven.',
      en: 'The line is free. Dial +49 4721 554700 for J.L. Comic Art in Cuxhaven, Germany.',
    },
    choices: [
      { label: { de: 'Jetzt anrufen', en: 'Call now' }, href: PHONE },
      { label: { de: 'Lieber eine E-Mail schreiben', en: 'I’d rather write an email' }, href: MAIL },
      { label: { de: 'Auflegen', en: 'Hang up' } },
    ],
  },
}
