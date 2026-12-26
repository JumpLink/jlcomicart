// Walks through the built site in Chrome, on a desktop and on a phone at the same time.
// Usage: npm run build && npm test [-- <url>]   Screenshots go to shots/.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const given = process.argv[2]
const server = given ? null : await preview({ preview: { port: 4179 } })
const base = given ?? 'http://localhost:4179/'
const problems = []
mkdirSync('shots', { recursive: true })
process.on('uncaughtException', (e) => { console.log([...problems, String(e)].join('\n')); process.exit(1) })
const browser = await chromium.launch({ channel: 'chrome' })
const check = (ok, what) => { if (!ok) problems.push(what) }

async function open(name, options) {
  const page = await (await browser.newContext({ locale: 'de-DE', ...options })).newPage()
  page.setDefaultTimeout(6000)
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`))
  page.on('pageerror', (e) => problems.push(`${name}: ${e}`))
  page.on('response', (r) => r.status() >= 400 && problems.push(`${name}: ${r.status()} ${r.url()}`))
  await page.goto(base)
  await page.waitForSelector('.painting')
  await page.waitForTimeout(700)
  const shot = (s) => page.screenshot({ path: `shots/${name}-${s}.png` })
  const at = (hash) => page.waitForFunction((x) => location.hash === x, hash, { timeout: 5000 }).then(() => page.waitForTimeout(150)).catch(() => problems.push(`${name}: expected ${hash}, got ${page.url()}`))
  return { page, shot, at }
}
const broken = (page) => page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src))
/** Pictures on the wall that are cut off by it, or hang without a sign. */
const cut = (page) => page.evaluate(() => {
  const s = document.querySelector('.strip')?.getBoundingClientRect()
  const loose = [...document.querySelectorAll('.goods li')].filter((l) => { const r = l.getBoundingClientRect(), g = l.querySelector('.sign')?.getBoundingClientRect(), i = l.querySelector('.cover')?.getBoundingClientRect(); return !g || g.width > r.width + 1 || i.height < 40 || i.top < r.top - 9 }).length
  if (loose) return loose
  return s ? [...document.querySelectorAll('.piece')].filter((p) => { const r = p.getBoundingClientRect(); return r.top < s.top || r.bottom + 10 > s.bottom || r.width > s.width || r.width < 60 || !p.querySelector('.sign') }).length : 0
})
const wide = (page) => page.evaluate(() => document.querySelector('.panel')?.scrollWidth > innerWidth + 1)

async function tour(name, options) {
  const { page, shot, at } = await open(name, options)
  const press = (label) => {
    const l = page.getByRole('button', { name: label, exact: true })
    return options.hasTouch ? l.tap() : l.click()
  }
  await shot('1-strasse')
  await press('Laden betreten'); await at('#/laden'); await page.waitForTimeout(1300); await shot('2-laden')
  await press('Mit dem Ladenbesitzer reden'); await page.waitForTimeout(300); await shot('3-gespraech')
  await page.getByRole('button', { name: 'Gibt es diesen Laden wirklich?' }).click()
  check((await page.locator('.said').innerText()).includes('Cuxhaven'), `${name}: the keeper does not answer`)
  await page.locator('.balloon .round').click()
  await press('Comics im Regal ansehen'); await at('#/regal/comics'); await page.waitForTimeout(700); await shot('4-regal')
  check(!(await wide(page)), `${name}: shelf scrolls sideways`)
  await page.locator('a[href="#/blatt/batman"]').click(); await at('#/blatt/batman'); await page.waitForSelector('table'); await page.waitForTimeout(400); await shot('5-batman')
  check(!(await wide(page)), `${name}: sheet scrolls sideways`)
  await page.keyboard.press('Escape'); await at('#/regal/comics')
  await page.keyboard.press('Escape'); await at('#/laden'); await page.waitForTimeout(500)
  await press('Zur Galerie der Originalzeichnungen'); await at('#/galerie'); await page.waitForTimeout(1300); await shot('6-galerie')
  const flat = await page.evaluate(() => [...document.querySelectorAll('.art img')].filter((i) => i.offsetWidth < 100 || i.offsetHeight < 100).map((i) => i.src))
  check(!flat.length, `${name}: art without size: ${flat}`)
  await press('Don Rosa ansehen'); await at('#/blatt/oartdonrosa'); await page.waitForSelector('.shot img'); await page.waitForTimeout(500); await shot('7-donrosa')
  await page.locator('.sign').first().click(); await page.waitForTimeout(350); await shot('7-schild')
  await page.locator('.info .take').click(); await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog'), null, { timeout: 3000 }).catch(() => {})
  check(!(await page.locator('dialog').count()) && page.url().endsWith('oartdonrosa'), `${name}: Escape does not close the card alone`)
  const left = () => page.evaluate(() => document.querySelector('.strip').scrollLeft)
  await page.getByRole('button', { name: 'Nächstes Bild' }).click(); await page.waitForTimeout(700)
  check((await left()) > 100, `${name}: the wall does not move`)
  await shot('7-weiter')
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(700)
  check((await left()) < 5, `${name}: the arrow key does not walk back`)
  if (!options.hasTouch) {
    await page.mouse.move(700, 450); await page.mouse.wheel(0, 100); await page.waitForTimeout(700)
    check((await left()) > 100, `${name}: the wheel does not walk`)
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(700)
  }
  await page.locator('.shot').first().click(); await at('#/blatt/oartdonrosa/1'); await page.waitForTimeout(700); await shot('8-lupe')
  const scale = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.sheet')).transform).a)
  const box = await page.locator('.desk').boundingBox()
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2
  if (options.hasTouch) {
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: d ? [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }] : [] })
    await touch('touchStart', 30); for (const d of [50, 70, 90]) await touch('touchMove', d); await touch('touchEnd')
  } else { await page.mouse.move(cx, cy); await page.mouse.wheel(0, -400) }
  await page.waitForTimeout(200)
  check((await scale()) > 1.5, `${name}: zoom does not work (${await scale()})`)
  await shot('9-zoom')
  await page.locator('.viewer').getByRole('button', { name: 'Nächstes Bild' }).click(); await at('#/blatt/oartdonrosa/2')
  await page.keyboard.press('Escape'); await at('#/blatt/oartdonrosa')
  check((await left()) > 100, `${name}: the wall does not follow the viewer`)
  await page.keyboard.press('Escape'); await at('#/galerie')
  await page.goto(`${base}#/merkliste`); await page.waitForTimeout(400); await shot('10-merkliste')
  check((await page.locator('.hits li').count()) === 1, `${name}: list is empty`)
  check(decodeURIComponent(await page.locator('.big').getAttribute('href')).includes('Don Rosa'), `${name}: mail lacks the item`)
  await page.goto(`${base}#/suche`); await page.locator('input[type=search]').fill('popeye'); await page.waitForTimeout(900); await shot('11-suche')
  check((await page.locator('.hits li').count()) > 2, `${name}: search finds nothing`)
  await page.goto(`${base}#/barks`); await page.waitForTimeout(1200); await shot('12-barks')
  const fire = await page.locator('.painting').boundingBox()
  const clip = { x: fire.x + fire.width * .47, y: fire.y + fire.height * .64, width: fire.width * .055, height: fire.height * .1 }
  const one = await page.screenshot({ clip }); await page.waitForTimeout(400)
  check(!one.equals(await page.screenshot({ clip })), `${name}: the fire does not burn`)
  if (options.hasTouch) {
    const small = await page.evaluate(() => [...document.querySelectorAll('.spot,.bar button')].filter((b) => { const s = getComputedStyle(b, '::after'); const r = b.getBoundingClientRect(); return Math.max(r.width, parseFloat(s.width) || 0) < 44 || Math.max(r.height, parseFloat(s.height) || 0) < 44 }).map((b) => b.getAttribute('aria-label')))
    check(!small.length, `${name}: too small for a finger: ${small}`)
  }
  for (const b of await broken(page)) problems.push(`${name}: broken picture ${b}`)
  await page.context().close()
}

/** One picture of every kind of place in the catalogue. */
async function places(name, options) {
  const { page, shot } = await open(name, options)
  for (const hash of ['regal/comics', 'regal/books', 'regal/figures', 'regal/originals', 'regal/prints', 'regal/barks', 'blatt/wvanhorn', 'blatt/divsigndrucke', 'blatt/marvel', 'blatt/comicfiguren', 'blatt/barksarlithoshauptseite', 'blatt/poster', 'blatt/romanoa', 'blatt/kontaktmain', 'blatt/oartbudsagendorf', 'blatt/barkscomicsmain', 'blatt/barksporzellanfiguren', 'blatt/barksbronzefiguren', 'blatt/barksportfoliosmain', 'blatt/batman']) {
    await page.evaluate((x) => { location.hash = `#/${x}` }, hash)
    await page.waitForTimeout(650)
    if (await wide(page)) problems.push(`${name} ${hash}: scrolls sideways`)
    if (await cut(page)) problems.push(`${name} ${hash}: pictures cut off`)
    await shot(`ort-${hash.replace('/', '-')}`)
  }
  await page.context().close()
}

/** Every catalogue sheet once, split over a few tabs. */
async function sheets(ids) {
  const { page } = await open('sheets', { viewport: { width: 390, height: 844 } })
  for (const id of ids) {
    await page.evaluate((x) => { location.hash = `#/blatt/${x}` }, id)
    await page.waitForSelector('.sheet-flow, .walk', { timeout: 5000 }).catch(() => problems.push(`${id}: no sheet`))
    await page.waitForTimeout(110)
    if (!(await page.locator('.sheet-flow, .walk').innerText().catch(() => '')).trim()) problems.push(`${id}: empty`)
    if (await wide(page)) problems.push(`${id}: scrolls sideways`)
    if (await cut(page)) problems.push(`${id}: pictures cut off`)
    for (const b of await broken(page)) problems.push(`${id}: broken picture ${b}`)
  }
  await page.context().close()
}

/** The browser decides the language, the visitor can change it, and nobody reads both at once. */
async function languages(name, options, locale, first) {
  const { page, shot } = await open(name, { ...options, locale })
  const other = first === 'de' ? 'en' : 'de'
  const lang = () => page.evaluate(() => document.documentElement.lang)
  const press = async (l) => { const b = page.locator(`.panel .languages [lang=${l}]`).or(page.locator('.corner:not([inert]) [lang=' + l + ']')).first(); await (options.hasTouch ? b.tap() : b.click()); await page.waitForTimeout(500) }
  const words = () => page.locator('.panel').innerText()
  check((await lang()) === first, `${name}: a browser in ${locale} gets ${await lang()}`)
  await shot('strasse')
  await page.evaluate(() => { location.hash = '#/blatt/oartdonrosa' }); await page.waitForSelector('.shot img'); await page.waitForTimeout(400)
  await page.getByRole('button', { name: first === 'de' ? 'Nächstes Bild' : 'Next image' }).click(); await page.waitForTimeout(700)
  const count = () => page.locator('.walk .count').innerText()
  const stood = await count()
  await page.locator('.sign').first().evaluate((b) => b.click()); await page.locator('.info .take').click()
  const card = await page.locator('.info').innerText()
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  await press(other)
  check((await lang()) === other, `${name}: the switch does nothing`)
  check((await count()) === stood, `${name}: the switch loses the place, ${stood} became ${await count()}`)
  await page.locator('.sign').first().evaluate((b) => b.click())
  const card2 = await page.locator('.info').innerText()
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  const [de, en] = first === 'de' ? [card, card2] : [card2, card]
  check(/auf Anfrage/.test(de) && !/on request/i.test(de), `${name}: German card: ${de.slice(0, 200)}`)
  check(/on request/i.test(en) && !/Anfrage|Preis|Seite /.test(en), `${name}: English card: ${en.slice(0, 200)}`)
  await page.evaluate(() => { location.hash = '#/merkliste' }); await page.waitForSelector('.hits li')
  const saved = await words(); await press(first); await page.waitForSelector('.hits li')
  check(saved !== await words() && (await page.locator('.hits small').innerText()) !== saved, `${name}: the saved list stays in the other language`)
  await page.evaluate(() => { location.hash = '#/blatt/kontaktmain' }); await page.waitForSelector('.legal'); await page.waitForTimeout(300)
  await page.evaluate(() => document.querySelector('.panel').scrollTo(0, 1200)); await press(other)
  check((await page.evaluate(() => document.querySelector('.panel').scrollTop)) > 900, `${name}: the switch scrolls back to the top`)
  await shot('recht')
  await page.reload(); await page.waitForSelector('.legal')
  check((await lang()) === other, `${name}: the choice is forgotten`)
  await page.context().close()
}

const desktop = { viewport: { width: 1440, height: 900 } }
const phone = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
const index = JSON.parse(readFileSync('src/data/index.json', 'utf8'))
const ids = Object.values(index).flat().map((e) => e.id)
const part = (n, of) => ids.filter((_, i) => i % of === n)
await Promise.all([
  tour('desktop', desktop), places('desktop', desktop),
  tour('phone', phone), places('phone', phone),
  languages('de', phone, 'de-AT', 'de'), languages('en', desktop, 'en-GB', 'en'), languages('fr', phone, 'fr-FR', 'en'),
  ...(given ? [] : [0, 1, 2].map((n) => sheets(part(n, 3)))),
])
await browser.close()
await server?.close()
console.log(problems.length ? problems.join('\n') : `ok: two tours${given ? '' : `, ${ids.length} sheets`}`)
process.exit(problems.length ? 1 : 0)
