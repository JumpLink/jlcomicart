#!/usr/bin/env python3
"""Turn the crawled FrontPage pages of the old site into JSON and web-sized images.

Usage: import.py <crawl-dir>   (crawl-dir holds pages/, img/)
Output: public/data/<slug>.json, public/data/search.json, src/data/index.json, public/img/*.webp
"""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from urllib.parse import unquote
from lxml import html
from PIL import Image

SRC = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/data'; IMG = ROOT / 'public/img'
SKIP_IMG = re.compile(r'(arrow|email1|azblau|sumtext|Firmenlogo|a_erde|post\.gif)', re.I)

# category -> pages. Comics and books are read from the old menu pages.
def links(page):
    t = (SRC / 'pages' / page).read_text()
    seen = []
    for m in re.findall(r'href\s*=\s*"([^"#]+?\.html?)"', t, re.I):
        m = unquote(m)
        if m not in seen and (SRC / 'pages' / m).exists(): seen.append(m)
    return seen

ORIGINALS = ['OArtDonRosa','OArtJippes','OArtVReiche','WvanHorn','PatrickBlock','BarksOriginalArtMain','OArtVicar','OArtGilBao','OArtBranca','OArtGonzales','OArtDtDisney','OADtDisney2','OADtDisney3','OArtGShelton','OATedRichards','OADM233','OADaveBerg2','OADaveBerg3','OArtSAragones','OArtJackRickard','OArtBudSagendorf','CYBlondieOA','HLMFdaily1','RomanOA','Flattermann','PauliOA','OArtUlfK','OArtDMack','KellyJones','OArtEChan','SalBuscema','OARBraun','EdHannigan','OArtELarsen','OAKeithGiffen','OAJBennett','OAFFosco','OACAdlard','OAConventionsketche','OADivDisney','OArtDonMartin']
CATS = {
  'originals': [p + '.htm' for p in ORIGINALS],
  'comics': ['ComicsMain.htm'] + [p for p in links('ComicsMain.htm') if p not in ('BarksComics.htm',)],
  'books': links('BooksMain.htm'),
  'barks': ['BarksBioMain.htm','BarksARLithosHauptseite.htm','BarksARMiinilithosHauptseite.htm','BarksComicsMain.htm','BarksPortfoliosMain.htm','BarksStudioMain.htm','BarksFaksimilesMain.htm','BarksDisneySerigraphsMain.htm','BarksEdition313Main.htm','BarksSpecialsMain.htm','BarksPosterMain.htm','BarksPorzellanfiguren.htm','BarksBronzeFiguren.htm'],
  'prints': ['Helnwein.htm','Rovero.htm','DisneyFAPrints.htm','DivSignDrucke.htm','Poster.htm'],
  'figures': ['Comicfiguren.htm','Pins.htm'],
  'offers': ['AngebotdMMain.htm'],
  'legal': ['KontaktMain.htm'],
}
TITLES = {
  'ComicsMain':'Comics von A bis Z','BarksBioMain':'Carl Barks: Biographie','BarksARLithosHauptseite':'Another Rainbow Lithographien','BarksARMiinilithosHauptseite':'Another Rainbow Minilithos','BarksComicsMain':'Barks Comics & Bücher','BarksPortfoliosMain':'Portfolios','BarksStudioMain':'Carl Barks Studio','BarksFaksimilesMain':'Faksimiles','BarksDisneySerigraphsMain':'Disney Serigraphien','BarksEdition313Main':'Edition 313','BarksSpecialsMain':'Barks Specials','BarksPosterMain':'Barks Poster','BarksPorzellanfiguren':'Porzellanfiguren','BarksBronzeFiguren':'Bronzefiguren','Helnwein':'Gottfried Helnwein','Rovero':'Pierpaolo Rovero','DisneyFAPrints':'Disney Fine Art Prints','DivSignDrucke':'Signierte Drucke','Poster':'Comic- und Filmposter','Comicfiguren':'Comicfiguren','Pins':'Pins, Anhänger, Buttons','AngebotdMMain':'Sonderangebote','Jugendbuecher':'Jugendbücher','kunst':'Kunst, Kultur, Geschichte','Maerchen':'Märchen, Fabeln, Sagen','NaturTechnik':'Natur, Technik, Handwerk','PopUp':'Pop-up-Bücher','Reisebuecher':'Reise und Norddeutschland','Schulbücher':'Schulbücher','sammelbilderalben':'Sammelbilderalben','KontaktMain':'Impressum, Versand, AGB, Datenschutz','OADtDisney2':'Disney-Bilderbücher (2)','OADtDisney3':'Disney-Bilderbücher (3)','OArtDtDisney':'Disney-Bilderbücher (1)','OADM233':'Don Martin','OArtDonMartin':'Don Martin: Poster & Bücher','OADaveBerg2':'David Berg: MAD #241','OADaveBerg3':'David Berg: MAD #247','OAConventionsketche':'Convention-Sketche','OADivDisney':'Unbekannter Duck-Zeichner','RomanOA':'SOS-Romanhefte','BarksOriginalArtMain':'Carl Barks','Flattermann':'Wenzel & Kurt Kofron','PauliOA':'Branco Karabajic: Pauli','OArtDonRosa':'Don Rosa','OArtJippes':'Daan Jippes','OArtVReiche':'Volker Reiche','WvanHorn':'William Van Horn','PatrickBlock':'Patrick Block','OArtVicar':'Vicar','OArtGilBao':'Antoni Gil-Bao','OArtBranca':'Daniel Branca','OArtGonzales':'Gonzales','OArtGShelton':'Gilbert Shelton','OATedRichards':'Ted Richards','OArtSAragones':'Sergio Aragonés','OArtJackRickard':'Jack Rickard','OArtBudSagendorf':'Bud Sagendorf','CYBlondieOA':'Chic Young','HLMFdaily1':'Lank Leonard','OArtUlfK':'Ulf K.','OArtDMack':'David Mack','KellyJones':'Kelley Jones','OArtEChan':'Ernie Chan','SalBuscema':'Sal Buscema','OARBraun':'Russell Braun','EdHannigan':'Ed Hannigan','OArtELarsen':'Erik Larsen','OAKeithGiffen':'Keith Giffen','OAJBennett':'Joe Bennett','OAFFosco':'Frank Fosco','OACAdlard':'Charlie Adlard',
}
# Pages that continue the story of another one: their images are appended there.
APPEND = {
  'OArtVicar': ['OAVicarSCR%d' % i for i in range(2, 9)],
  'OArtGilBao': ['OAGilBaoRB2','OAGilBaoRB3','OAGilBaoRB4'],
  'OADaveBerg2': ['OADBergLS241p1819','OADBergLS241p20'],
  'OADaveBerg3': ['OADBergLS247p1415','OADBergLS247p1617','OADBergLS247p18'],
  'OArtSAragones': ['SAgambling'],
}
MENU = {}
# Nude motif: shown on request only on a page that opens for everybody.
HIDE = {'OADMackoil1.JPG'}

def clean(s): return re.sub(r'\s+', ' ', s.replace('\xa0', ' ').replace('\ufffd', '')).strip()

# Hints that only made sense on the old pages.
NOISE = re.compile(r'(Page \d ?)+|1 2 3|(please )?(cli|kli)ck on .*|Klick on .*|Für eine größere Abbildung und weitere Details klicken.*', re.I)
def keep(l): return bool(l) and not re.fullmatch(r'[\W_]+', l) and not NOISE.fullmatch(l)

used = {}
def image(src):
    name = unquote(src).split('/')[-1]
    if SKIP_IMG.search(name): return None
    if name in HIDE: return {'missing': 1}
    f = SRC / 'img/images' / name
    if not f.exists(): return {'missing': 1}
    slug = re.sub(r'[^a-z0-9]+', '-', name.rsplit('.', 1)[0].lower()).strip('-')
    try:
        with Image.open(f) as im: w, h = im.size
    except Exception: return {'missing': 1}
    if max(w, h) < 60: return None
    if slug in used and used[slug] != f: slug += '-b'
    used[slug] = f
    return {'src': slug, 'w': w, 'h': h}

DETAILS = {}  # pages behind a thumbnail: slug -> id of the page that links there
MAINS = set()
def linked(e):
    """A thumbnail of the old site: take the larger picture behind its link, and remember the page."""
    small = image(e.get('src'))
    if not small or 'src' not in small: return small
    a = next((p for p in e.iterancestors('a') if p.get('href')), None)
    if a is None: return small
    href = unquote(a.get('href')).split('#')[0]
    if re.search(r'\.(jpe?g|png)$', href, re.I): big = [image(href)]
    elif re.search(r'\.html?$', href, re.I) and (SRC / 'pages' / href).exists() and href not in MAINS:
        slug = href.rsplit('.', 1)[0]
        small['more'] = pid_of(slug); DETAILS.setdefault(slug, CURRENT[0])
        big = [image(i.get('src')) for i in html.fromstring((SRC / 'pages' / href).read_text()).iter('img') if i.get('src')]
    else: return small
    ratio = small['w'] / small['h']
    big = [b for b in big if b and 'src' in b and abs(b['w'] / b['h'] / ratio - 1) < .12 and b['w'] > small['w']]
    return {**small, **max(big, key=lambda b: b['w'])} if big else small

CURRENT = ['']
def pid_of(slug): return re.sub(r'[^a-z0-9]+', '-', slug.lower().replace('ü', 'ue')).strip('-')

def walk(el):
    """Yield text, line breaks and images in reading order."""
    out = []
    def rec(e):
        if not isinstance(e.tag, str): 
            if e.tail: out.append(e.tail)
            return
        if e.tag in ('script', 'style', 'head', 'title'): pass
        else:
            if e.tag in ('br', 'p', 'td', 'tr', 'div', 'h1', 'h2', 'h3', 'li', 'table'): out.append('\n')
            if e.tag == 'img' and e.get('src'): out.append(linked(e))
            if e.text: out.append(e.text.replace('\n', ' ').replace('\r', ' '))
            for c in e: rec(c)
            if e.tag in ('p', 'td', 'tr', 'div', 'h1', 'h2', 'h3', 'li', 'table'): out.append('\n')
        if e.tail: out.append(e.tail.replace('\n', ' ').replace('\r', ' '))
    if el.text: out.append(el.text.replace('\n', ' ').replace('\r', ' '))
    for c in el: rec(c)
    lines, imgs, buf = [], [], ''
    for x in out:
        if x is None: continue
        if isinstance(x, dict): imgs.append(x)
        elif x == '\n': lines.append(buf); buf = ''
        else: buf += x
    lines.append(buf)
    lines = [clean(l) for l in lines]
    return [l for l in lines if keep(l)], imgs

def table(t):
    """One innermost table -> cards (cells with pictures) and plain rows."""
    cards, rows = [], []
    for tr in t.iter('tr'):
        cells = [walk(td) for td in tr if td.tag in ('td', 'th')]
        pics = [c for c in cells if c[1]]; texts = [c for c in cells if c[0] and not c[1]]
        if pics:
            bare = [c for c in pics if not c[0]]
            for lines, imgs in pics:
                if not lines and len(bare) == 1 and len(texts) == 1: lines = texts.pop(0)[0]
                cards.append({'img': imgs, 'text': lines})
            row = [' · '.join(c[0]) for c in texts]
        else: row = [' · '.join(c[0]) for c in cells]
        # A caption row right below pictures belongs to them.
        if not pics and cards and not rows and len(texts) == len(cards) and all(not c['text'] for c in cards):
            for c, tx in zip(cards, texts): c['text'] = tx[0]
            continue
        if any(row): rows.append(row)
    blocks = []
    if cards: blocks.append({'cards': cards})
    if rows:
        n = max(sum(1 for c in r if c) for r in rows)
        if n > 1: blocks.append({'rows': [[c for c in r] for r in rows]})
        else: blocks.append({'text': [l for r in rows for c in r if c for l in c.split(' · ')]})
    return blocks

def page(slug):
    f = SRC / 'pages' / (slug + '.htm')
    doc = html.fromstring(f.read_text())
    body = doc.find('.//body'); body = doc if body is None else body
    blocks = []
    inner = [t for t in body.iter('table') if t.find('.//table') is None]
    marks = {}
    for i, t in enumerate(inner):
        marks[i] = table(t)
        m = html.Element('span'); m.text = '\n@@%d@@\n' % i; m.tail = t.tail
        t.getparent().replace(t, m)
    # Text and pictures outside of the innermost tables, with the tables put back in place.
    buf_t, buf_i = [], []
    def flush():
        nonlocal buf_t, buf_i
        if buf_i: blocks.append({'cards': [{'img': buf_i, 'text': buf_t}]})
        elif buf_t: blocks.append({'text': buf_t})
        buf_t, buf_i = [], []
    out = []
    def rec(e):
        if isinstance(e.tag, str) and e.tag not in ('script', 'style', 'head'):
            br = e.tag in ('br', 'p', 'td', 'tr', 'div', 'h1', 'h2', 'h3', 'li')
            if br: out.append('\n')
            if e.tag == 'img' and e.get('src'): out.append(linked(e))
            if e.text:
                m = re.fullmatch(r'\s*@@(\d+)@@\s*', e.text)
                out.append(('T', int(m[1])) if m else re.sub(r'[\r\n]', ' ', e.text))
            for c in e:
                rec(c)
            if br: out.append('\n')
        if e.tail and e is not body: out.append(re.sub(r'[\r\n]', ' ', e.tail))
    rec(body)
    line = ''
    def end():
        nonlocal line
        l = clean(line); line = ''
        if keep(l): buf_t.append(l)
    for x in out:
        if x is None: continue
        if isinstance(x, dict):
            end()
            if buf_i and buf_t: flush()
            buf_i.append(x)
        elif isinstance(x, tuple): end(); flush(); blocks.extend(marks[x[1]])
        elif x == '\n': end()
        else: line += x
    end(); flush()
    merged = []
    for b in blocks:
        if merged and 'cards' in b and 'cards' in merged[-1]: merged[-1]['cards'] += b['cards']
        elif merged and 'text' in b and 'text' in merged[-1]: merged[-1]['text'] += b['text']
        else: merged.append(b)
    return merged

def pics(blocks): return [i for b in blocks for c in b.get('cards', []) for i in c['img'] if 'src' in i]

def convert(job):
    slug, f = job
    with Image.open(f) as im:
        im = im.convert('RGB')
        im.thumbnail((2000, 2000)); im.save(IMG / f'{slug}.webp', quality=84)
        # Anything smaller serves as its own thumbnail, see thumb() in src/catalog.ts.
        if max(im.size) > 400:
            im.thumbnail((400, 400)); im.save(IMG / f'{slug}.s.webp', quality=76)

def menu_titles():
    """The menu of the old comic page names its series better than their own <title> does."""
    out = {}
    for a in html.fromstring((SRC / 'pages/ComicsMain.htm').read_text()).iter('a'):
        t = clean(a.text_content())
        if a.get('href') and t: out.setdefault(unquote(a.get('href')).rsplit('.', 1)[0], []).append(t)
    return {k: ' '.join(dict.fromkeys(v)) for k, v in out.items()}

def title_of(slug, blocks):
    if slug in TITLES: return TITLES[slug]
    if slug in MENU: return MENU[slug]
    doc = html.fromstring((SRC / 'pages' / (slug + '.htm')).read_text())
    t = clean(doc.findtext('.//title') or '')
    t = re.sub(r'\s*[-–]?\s*J\.?\s?L\.?\s?Comic\s?Art.*$', '', t, flags=re.I)
    return t or slug

def headline(blocks):
    """Detail pages carry codes like "ARL1" as their title; their first line of text says more."""
    ls = [l for b in blocks for l in b.get('text', []) + [x for c in b.get('cards', []) for x in c['text']] + [x for r in b.get('rows', []) for x in r]]
    return next((l.split(' · ')[0].strip('" „“') for l in ls if 4 < len(l) < 90 and not re.search(r'Preis|Format|:$|^SA ', l)), None)

def entries(pid, blocks):
    """Search index: one entry per card, table row or line of text."""
    for b in blocks:
        for c in b.get('cards', []):
            if c['text']:
                i = next((i['src'] for i in c['img'] if 'src' in i), None)
                yield [pid, ' · '.join(c['text'])[:400]] + ([i] if i else [])
        for r in b.get('rows', []): yield [pid, ' · '.join(x for x in r if x)[:300]]
        for l in b.get('text', []): yield [pid, l[:300]]

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); IMG.mkdir(parents=True, exist_ok=True)
    MENU.update(menu_titles()); index = {}; search = []
    MAINS.update(f for fs in CATS.values() for f in fs)
    # Frames and menus of the old site, not a detail of anything.
    MAINS.update(f.name for f in (SRC / 'pages').iterdir() if 'Main' in f.name or 'Inhalt' in f.name or re.search(r'<frameset', f.read_text(), re.I))
    for cat, files in CATS.items():
        index[cat] = []
        for fn in files:
            slug = fn[:-4]; CURRENT[0] = pid_of(slug)
            blocks = page(slug)
            for extra in APPEND.get(slug, []):
                p = pics(page(extra))
                have = {i['src'] for i in pics(blocks)}
                new = [i for i in p if i['src'] not in have]
                if new: blocks.append({'cards': [{'img': [i], 'text': []} for i in new]})
            if not blocks: continue
            pid = pid_of(slug)
            ps = pics(blocks)
            cover = max(ps, key=lambda i: min(i['w'], 800) * min(i['h'], 800)) if ps else None
            (OUT / f'{pid}.json').write_text(json.dumps(blocks, ensure_ascii=False, separators=(',', ':')))
            search.extend(entries(pid, blocks))
            index[cat].append({'id': pid, 'title': title_of(slug, blocks), 'n': len(ps), **({'cover': cover} if cover else {})})
    index['details'] = []
    done = set()
    while todo := [d for d in DETAILS if d not in done]:
        for slug in todo:
            done.add(slug); CURRENT[0] = DETAILS[slug]
            blocks = page(slug)
            if not blocks: continue
            (OUT / f'{pid_of(slug)}.json').write_text(json.dumps(blocks, ensure_ascii=False, separators=(',', ':')))
            search.extend(entries(pid_of(slug), blocks))
            index['details'].append({'id': pid_of(slug), 'title': headline(blocks) or title_of(slug, blocks), 'n': len(pics(blocks)), 'parent': DETAILS[slug]})
    (OUT / 'search.json').write_text(json.dumps(search, ensure_ascii=False, separators=(',', ':')))
    (ROOT / 'src/data/index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1))
    with ProcessPoolExecutor(4) as ex: list(ex.map(convert, used.items(), chunksize=16))
    for c, l in index.items(): print(c, len(l), [f"{x['title']}({x['n']})" for x in l][:100])
