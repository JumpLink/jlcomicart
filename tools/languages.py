#!/usr/bin/env python3
"""Split the pages of the old site, which mix German and English, into a German and an English version.

Usage: languages.py prepare <folder>   write the groups of lines that still need a translation
       languages.py check [package]    list what is missing or looks like the wrong language
       languages.py build              write public/data/{de,en}/*.json
Reads content/*.json (from import.py) and tools/i18n/*.json, which hold per group of lines, by line number:
  "d" / "e"            this line belongs to the German / English version only
  {"de": …, "en": …}   what it says in each language; a language left out keeps the line as it is
  0                    the same in both, although it looks like one language (titles, names)
The group "*" holds lines by their text, for all groups that do not say otherwise.
Lines that are not listed are the same in both, or follow the fixed RULES below.
"""
import hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, TR, OUT = ROOT / 'content', ROOT / 'tools/i18n', ROOT / 'public/data'

# Whole lines of the price lists. The first pattern that fits wins; \\1 keeps numbers and names.
PRICE = r'(?:auf Anfrage ?/ ?on request|on request ?/ ?auf Anfrage|auf Anfrage|on request)'
RULES = [(re.compile(p, re.I), de, en) for p, de, en in [
  (r'(?:Preis|Price) ?: ?' + PRICE + r' ?!?', 'Preis : auf Anfrage', 'Price : on request'),
  (PRICE + r' ?!?', 'auf Anfrage', 'on request'),
  (r'(?:Preis|Price|P rice) ?: ?€?', 'Preis :', 'Price :'),
  (r'(?:Preis|Price) ?: ?([\d.,\-–]+ ?€)', r'Preis : \1', r'Price : \1'),
  (r'(?:Preis : )?([\d.,\-–]+ ?€) \+ Versand', r'\1 + Versand', r'\1 plus shipping'),
  (r'(?:(?:Preis|Price) ?: ?)?verkauft ?/ ?sold', 'verkauft', 'sold'),
  (r'Preis', 'Preis', 'Price'), (r'Nummer', 'Nummer', 'Number'), (r'Zustand', 'Zustand', 'Condition'), (r'Titel', 'Titel', 'Title'),
  (r'Titel ?/ ?Nummer', 'Titel / Nummer', 'Title / number'),
  (r'Zustand ?: ?gut', 'Zustand : gut', 'Condition : good'), (r'Zustand ?: ?sehr gut', 'Zustand : sehr gut', 'Condition : very good'),
  (r'sehr guter Zustand', 'sehr guter Zustand', 'very good condition'), (r'guter Zustand', 'guter Zustand', 'good condition'),
  (r'Topzustand ?!?', 'Topzustand', 'top condition'),
  (r'alle (?:Preise|Angebote) zzgl\. Versand(?:kosten)?', 'alle Preise zzgl. Versandkosten', 'all prices plus shipping'),
  (r'weitere Details ?/ ?Fotos auf Anfrage ?!?', 'weitere Details / Fotos auf Anfrage', 'more details / photos on request'),
  (r'Heft ungelesen, in Folie mit Backboard', 'Heft ungelesen, in Folie mit Backboard', 'unread, bagged and boarded'),
  (r'Hefte ungelesen, in Folie mit Backboard', 'Hefte ungelesen, in Folie mit Backboard', 'all unread, bagged and boarded'),
  (r'Hefte ungelesen, in Folie mit Backboard, HC Schuber', 'Hefte ungelesen, in Folie mit Backboard, HC Schuber', 'all unread, bagged and boarded, in a hardcover slipcase'),
  (r'(\d+) Hefte?', r'\1 Hefte', r'\1 issues'),
  (r'Ankündigungsplakat( \d{4})?', r'Ankündigungsplakat\1', r'Promotional poster\1'),
  (r'Format ?: ?([\d.,/ ]+(?:cm)? ?x ?[\d.,/ ]+ ?cm)', r'Format : \1', r'Size : \1'),
  (r'von Carl Barks|by Carl Barks', 'von Carl Barks', 'by Carl Barks'),
  (r'Condition of Slipcase & Books : excellent', 'Zustand von Schuber und Büchern : ausgezeichnet', 'Condition of slipcase and books : excellent'),
  (r'Price : actually sold out', 'Preis : zurzeit ausverkauft', 'Price : currently sold out'),
  (r'Titel der deutschen Ausgabe', 'Titel der deutschen Ausgabe', 'Title of the German edition'),
  (r'Auflage weltweit : (\d+) regulars \+ (\d+) Gold Plates', r'Auflage weltweit : \1 regulär + \2 Gold Plates', r'Edition worldwide : \1 regulars + \2 gold plates'),
  (r'Format : ([\d.,]+ x [\d.,]+ cm) Bild auf ([\d.,]+ x [\d.,]+ cm) Blatt', r'Format : \1 Bild auf \2 Blatt', r'Size : \1 image on \2 sheet'),
  (r'U\.S\. regular edition (#.*)', r'US-Normalausgabe \1', r'U.S. regular edition \1'),
  (r'(?:Seiten?|Pages?) ?: ?(\d+)', r'Seiten : \1', r'Pages : \1'),
  (r'(\d+) Seiten', r'\1 Seiten', r'\1 pages'),
  (r'(\d+)\. (?:Mini(?:atur)?)lithographie der "Another Rainbow" Reihe', r'\1. Minilithographie der „Another Rainbow“-Reihe', r'\1. mini lithograph in the Another Rainbow series'),
  (r'(\d+)\. Lithographie der "Another Rainbow" Reihe', r'\1. Lithographie der „Another Rainbow“-Reihe', r'\1. lithograph in the Another Rainbow series'),
]]
GERMAN = re.compile(r'\b(und|der|die|das|mit|von|vom|für|ist|sind|auf|ein|eine|einem|einer|eines|nicht|zum|zur|im|aus|bei|nach|wird|werden|auch|oder|als|ohne|alle|weitere|Zustand|Preis|signiert|Seiten|Hefte?|ungelesen|Auflage|Schutzumschlag|Zeichnung|Druck|gedruckt|numeriert|nummeriert|Farben|farbig|gebunden|herausgegeben|Größe|Ausgabe|Umschlag|sehr|guter?|Versand|Jahre|Geschichten?|Buch|Bücher|Band|Bände|Reihe|Bild|Bilder|Blatt|Schuber|komplett|zusammen|vorrätig|Figur|hoch|Zertifikat|Anfrage)\b')
ENGLISH = re.compile(r"\b(the|of|and|with|is|are|was|were|by|for|from|this|that|his|her|on|at|to|in the|published|signed|numbered|condition|price|size|edition of|pages|proofs?|request|sold|colou?rs?|artwork|has|have|an|its|which|all|each)\b", re.I)

def join(lines):
    """The old pages broke their lines by hand. Put running text together again, keep short lines apart."""
    out, prev = [], ''
    for l in lines:
        if out and len(prev) > 58 and not re.search(r'[.:!?]$', prev): out[-1] += ' ' + l
        else: out.append(l)
        prev = l
    return out
def rule(l):
    for p, de, en in RULES:
        m = p.fullmatch(l.strip())
        if m: return m.expand(de), m.expand(en)
def key(lines): return hashlib.sha1('\n'.join(lines).encode()).hexdigest()[:8]
def cells(rows): return list(dict.fromkeys(c for r in rows for c in r if re.search(r'[A-Za-zÄÖÜäöüß]{3}', c)))
def groups(page):
    for b in page:
        if 'text' in b: yield join(b['text'])
        elif 'rows' in b: yield cells(b['rows'])
        else:
            for c in b['cards']: yield join(c['text'])
def pages(): return {p.stem: json.loads(p.read_text()) for p in sorted(SRC.glob('*.json'))}
def known():
    out = {}
    for f in sorted(TR.glob('*.json')):
        if f.stem == 'titles': continue
        new = json.loads(f.read_text())
        out.setdefault('*', {}).update(new.pop('*', {})); out.update(new)
    return out
def open_lines(g): return [n for n, l in enumerate(g) if re.search(r'[A-Za-zÄÖÜäöüß]{3}', l) and not rule(l) and (GERMAN.search(l) or ENGLISH.search(l) or ' / ' in l)]
def pair(l, how, everywhere={}):
    if how is None: how = everywhere.get(l)
    if how == 'd': return l, None
    if how == 'e': return None, l
    if isinstance(how, dict): return how.get('de', l), how.get('en', l)
    return (rule(l) if how is None else None) or (l, l)

def versions(g, tr):
    """The German and the English lines of a group; None where a line has no place in one of them."""
    own = tr.get(key(g), {})
    return [pair(l, own.get(str(n)), tr.get('*', {})) for n, l in enumerate(g)]

# What the lists abbreviate the German way, in lines that otherwise need no translation.
ENGLISH_STYLE = [(re.compile(p), r) for p, r in [
  (r'\bNr\. ?(?=\d|[IVX]+\b)', 'No. '), (r'\bBd\. ?(?=\d)', 'vol. '), (r'\bZ ?(?=[0-6](?:[-+ ,/]|$))', 'Cond. '),
  (r'(\d),(\d{1,2})(?= ?(?:x\b|cm\b|["”€]))', r'\1.\2'), (r'\b(\d{1,3})\.(\d{3})(?= ?€)', r'\1,\2'),
]]
def ordinal(m):
    n = int(m[1]); return f"{n}{'th' if n % 100 in (11, 12, 13) else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')} {m[2]}"
def english(l):
    for p, r in ENGLISH_STYLE: l = p.sub(r, l)
    return re.sub(r'^(\d+)\. ((?:AR |mini)?[ -]?lithograph|mini.?lithograph|AR )', ordinal, l)
def final(l, n):
    """The old site showed its e-mail address as a picture."""
    if not l: return l
    if l in ('E-Mail:', 'Email:'): return l + ' info@jlcomicart.de'
    return english(l) if n else l

def prepare(folder):
    """Eight packages of whole pages, in the order of the catalogue."""
    done, seen, todo = known(), set(), []
    index = json.loads((ROOT / 'src/data/index.json').read_text()); all_pages = pages()
    for cat, entries in index.items():
        for e in entries:
            for g in groups(all_pages[e['id']]):
                k = key(g)
                if k in seen or k in done or not open_lines(g): continue
                seen.add(k); todo.append((cat, e['id'], k, g))
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    legal = [t for t in todo if t[0] == 'legal']; rest = [t for t in todo if t[0] != 'legal']
    size = lambda t: sum(map(len, t[3])); share = sum(map(size, rest)) / 7; packs, n = [[] for _ in range(7)], 0
    for t in rest: packs[min(6, int(n / share))].append(t); n += size(t)
    for n, pack in enumerate([*packs, legal], 1):
        text = ''.join(f'\n# {k}  ({page})\n' + ''.join(f"{i}{'=' if rule(l) else '*' if i in open_lines(g) else ' '} {l}\n" for i, l in enumerate(g)) for _, page, k, g in pack)
        (folder / f'pack{n}.txt').write_text(text); print(n, len(pack), 'groups', len(text))

def check(only=None):
    """Everything is there and in the right language. `only` limits it to the groups of one package."""
    tr, problems, seen = known(), [], set()
    wanted = set(re.findall(r'^# (\w+)', Path(only).read_text(), re.M)) if only else None
    for name, page in pages().items():
        for g in groups(page):
            k = key(g)
            if k in seen or (wanted is not None and k not in wanted): continue
            seen.add(k); own = tr.get(k, {})
            for n in own:
                if not n.isdigit() or int(n) >= len(g): problems.append(f'{k} {name}: there is no line {n}')
            both = versions(g, tr)
            for n, (l, (de, en)) in enumerate(zip(g, both)):
                how = own.get(str(n), tr.get('*', {}).get(l))
                if how == 0: continue
                # A few words of the other language are fine in long texts: titles and quotations.
                bad = lambda x, no, yes: x and len(no.findall(x)) > (0 if len(x) < 60 else 1 + len(yes.findall(x)) // 3) and not (yes.search(x) and len(x) < 60)
                if bad(en, GERMAN, ENGLISH): problems.append(f'{k}:{n} {name}: German in the English version: {en[:110]}')
                if bad(de, ENGLISH, GERMAN): problems.append(f'{k}:{n} {name}: English in the German version: {de[:110]}')
            if any(l.strip() for l in g) and any(not any(x) for x in zip(*both)): problems.append(f'{k} {name}: one version is empty')
            a, b = (sum(len(x) for x in v if x) for v in zip(*both)) if g else (0, 0)
            if max(a, b) > 200 and min(a, b) < .6 * max(a, b): problems.append(f'{k} {name}: one version is much shorter (de {a}, en {b} characters)')
    print('\n'.join(problems)); print(len(problems), 'problems in', len(seen), 'groups'); return not problems

def build():
    tr = known(); both = {'de': {}, 'en': {}}
    for name, page in pages().items():
        for n, lang in enumerate(('de', 'en')):
            new = []
            for b in page:
                if 'text' in b: new.append({'text': [final(v[n], n) for v in versions(join(b['text']), tr) if v[n]]})
                elif 'rows' in b:
                    c = cells(b['rows']); say = {l: final(v[n], n) or '' for l, v in zip(c, versions(c, tr))}
                    new.append({'rows': [[say[x] if x in say else final(x, n) for x in r] for r in b['rows']]})
                else: new.append({'cards': [{'img': c['img'], 'text': [final(v[n], n) for v in versions(join(c['text']), tr) if v[n]]} for c in b['cards']]})
            both[lang][name] = new
    for lang, all_pages in both.items():
        (OUT / lang).mkdir(parents=True, exist_ok=True)
        for name, page in all_pages.items(): (OUT / lang / f'{name}.json').write_text(json.dumps(page, ensure_ascii=False, separators=(',', ':')))
        search = []
        for name, page in all_pages.items():
            for b in page:
                if 'cards' in b:
                    for c in b['cards']:
                        img = next((i['src'] for i in c['img'] if 'src' in i), None)
                        if c['text']: search.append([name, ' · '.join(c['text'])[:400]] + ([img] if img else []))
                else:
                    for t in b.get('text') or [' · '.join(filter(None, r)) for r in b['rows']]: search.append([name, t[:400]])
        (OUT / lang / 'search.json').write_text(json.dumps(search, ensure_ascii=False, separators=(',', ':')))
    titles, file = json.loads((TR / 'titles.json').read_text()), ROOT / 'src/data/index.json'
    index = json.loads(file.read_text())
    for e in (e for entries in index.values() for e in entries):
        if e['id'] in titles:
            e['title'] = titles[e['id']]['de']; e.pop('en', None)
            if titles[e['id']]['en'] != e['title']: e['en'] = titles[e['id']]['en']
    file.write_text(json.dumps(index, ensure_ascii=False, indent=1))
    print('written', len(both['de']), 'pages in two languages')

if __name__ == '__main__':
    what, *arg = sys.argv[1:]
    if what == 'prepare': prepare(arg[0])
    elif what == 'check': sys.exit(not check(*arg))
    else: build()
