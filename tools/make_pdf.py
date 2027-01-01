#!/usr/bin/env python3
"""Build landscape and portrait PDFs of the songbooks in _data/books.yml. Needs Google Chrome.
Run from the repo root after changing songs:
    python3 tools/make_pdf.py [changed|all|<book id>|gigs] [YYYY-MM-DD]
"changed" (the default) builds only the books whose PDFs would differ from the published ones.
The date in the file names and on the cover defaults to today. The PDFs are published as a
GitHub release (command printed at the end); _data/pdf.json points the downloads page at them.
"gigs" builds the set lists saved on /gigs/ that have not happened yet and are new or changed, and
records them in _data/gigpdf.json. With PUBLISH=1 it also makes their releases."""
import datetime, functools, hashlib, http.server, json, os, re, subprocess, sys, tempfile, threading, urllib.parse, urllib.request, zoneinfo

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
REPO = 'stretforduke/songbook'
ORIENTATIONS = ('landscape', 'portrait')
BOOKS = re.findall(r'^- id: (\w+)', open('_data/books.yml', encoding='utf-8').read(), re.M)
ORIENTATIONS = ('landscape', 'portrait')
BOOKS = re.findall(r'^- id: (\w+)', open('_data/books.yml', encoding='utf-8').read(), re.M)
args = sys.argv[1:]
which = args.pop(0) if args and not re.match(r'\d{4}-', args[0]) else 'changed'
if which not in ['changed', 'all', 'gigs', *BOOKS]:
    sys.exit(f'Say "changed", "all", "gigs" or one of: {", ".join(BOOKS)}')
when = datetime.datetime.strptime(args[0], '%Y-%m-%d') if args else datetime.date.today()
edition = f'{when.day} {when:%B %Y}'
tag = when.strftime('%Y-%m-%d')
RECORD = '_data/pdf.json'                   # what has been published, book by book
published = json.load(open(RECORD, encoding='utf-8'))['books'] if os.path.exists(RECORD) else {}

def filename(book, orientation):          # the main book's name has no extra word
    part = '' if book == 'main' else f'{book}-'
    return f'downloads/stretford-uke-{part}songbook-{tag}-{orientation}.pdf'

def fingerprint(site, book):
    """Changes whenever the book's PDFs would: its print pages and every picture, style and font they use."""
    digest, files = hashlib.sha256(), set()
    for orientation in ORIENTATIONS:
        page = open(f'{site}/print/{book}-{orientation}/index.html', 'rb').read()
        digest.update(page)
        files.update(re.findall(r'(?:src="|<link rel="stylesheet" href=")(/[^"?#]+)', page.decode()))
    for css in [f for f in files if f.endswith('.css')]:
        for url in re.findall(r'url\(["\']?([^)"\']+)', open(site + css, encoding='utf-8').read()):
            files.add(os.path.normpath(os.path.join(os.path.dirname(css), url)))
    for f in sorted(files):
        digest.update(f.encode() + open(site + f, 'rb').read())
    return digest.hexdigest()[:16]

GIGS_URL = os.environ.get('GIGS_URL', 'https://stretford-uke-songbook-default-rtdb.europe-west1.firebasedatabase.app/gigs.json')
GIG_BUILD = '_data/gigs_build.json'         # read by the plugin to make the gig print pages
GIG_RECORD = '_data/gigpdf.json'            # read by the downloads page

def values(x):        # the database sends lists as lists, or as objects if there are gaps
    return [v for v in (x.values() if isinstance(x, dict) else x or []) if v is not None]

def saved_gigs():
    with urllib.request.urlopen(GIGS_URL, timeout=30) as reply:
        data = json.load(reply) or {}
    return {i: {'id': i, 'name': str(g['name']), 'date': datetime.date.fromisoformat(g['date']).isoformat(),
                'parts': [{'title': str(p.get('title', '')), 'songs': [int(n) for n in values(p.get('songs'))]}
                          for p in values(g.get('parts')) if values(p.get('songs'))]}
            for i, g in data.items() if re.fullmatch(r'[A-Za-z0-9_-]+', i)}

def gig_filename(gig, orientation):
    slug = re.sub(r'[^a-z0-9]+', '-', gig['name'].lower()).strip('-') or 'gig'
    return f'downloads/stretford-uke-{gig["date"]}-{slug}-{orientation}.pdf'

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256      # the default (5) drops chord images when Chrome asks for many at once

class Quiet(http.server.SimpleHTTPRequestHandler):
    failed = []
    def log_message(self, *a): pass
    def log_error(self, *a): self.failed.append(self.path)

def build_pdfs(tmp, names):
    """names: {(book or "gig-<id>", orientation): file to write}"""
    query = '' if which == 'gigs' else f'?edition={urllib.parse.quote(edition)}'
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=f'{tmp}/site'))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    os.makedirs('downloads', exist_ok=True)
    for (book, orientation), name in names.items():
        page = f'/print/{book}-{orientation}/'
        def chrome(*args):
            return subprocess.run([CHROME,'--headless=new','--disable-gpu',*(['--no-sandbox'] if os.environ.get('CI') else []),f'--user-data-dir={tmp}/chrome',
                '--virtual-time-budget=300000',*args,f'http://127.0.0.1:{server.server_port}{page}{query}'],
                check=True, capture_output=True, text=True).stdout
        report = re.search(r'data-report="([^"]*)"', chrome('--dump-dom'))
        if not report or 'broken-images:0' not in report[1] or 'contents-overflow:0' not in report[1] or 'CUT' in report[1] or Quiet.failed:
            sys.exit(f'Not building the {book} {orientation} PDF. Page check: {report and report[1]}; failed requests: {Quiet.failed[:5]}')
        chrome('--no-pdf-header-footer', f'--print-to-pdf={name}')
        print(f'{name}  {os.path.getsize(name)/1e6:.1f} MB  ({report[1]})', flush=True)
    server.shutdown()

def build_site(tmp):
    subprocess.run([sys.executable,'tools/build_chords.py'], check=True)
    subprocess.run(['bundle','exec','jekyll','build','--quiet','--baseurl','','-d',f'{tmp}/site'], check=True)

def gigs_main():
    saved = saved_gigs()
    today = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/London')).date().isoformat()
    upcoming = [g for g in saved.values() if g['date'] >= today and g['parts']]
    old = json.load(open(GIG_RECORD, encoding='utf-8'))['gigs'] if os.path.exists(GIG_RECORD) else []
    record = {g['id']: g for g in old if g['id'] in saved}      # a deleted gig drops off the page
    numbers = {int(m[1]) for f in os.listdir('_songs') if (m := re.match(r'(\d+)-', f))}
    for g in upcoming:
        missing = [n for p in g['parts'] for n in p['songs'] if n not in numbers]
        if missing:
            sys.exit(f'{g["name"]}: no song has number {missing}. Change the list on /gigs/ and save it.')
    built = []
    with tempfile.TemporaryDirectory() as tmp:
        try:
            with open(GIG_BUILD, 'w', encoding='utf-8') as f:
                json.dump({'gigs': upcoming}, f)
            build_site(tmp)
        finally:
            os.remove(GIG_BUILD)
        for g in upcoming:
            key = f'gig-{g["id"]}'
            mark = fingerprint(f'{tmp}/site', key)
            if record.get(g['id'], {}).get('fingerprint') == mark:
                continue
            names = {(key, o): gig_filename(g, o) for o in ORIENTATIONS}
            build_pdfs(tmp, names)
            if os.environ.get('PUBLISH'):
                release(key, f'{g["name"]}, {g["date"]}', list(names.values()))
            record[g['id']] = {'id': g['id'], 'name': g['name'], 'date': g['date'], 'fingerprint': mark, **{
                o: f'https://github.com/{REPO}/releases/download/{key}/{os.path.basename(names[key, o])}' for o in ORIENTATIONS}}
            built.append(g['name'])
    with open(GIG_RECORD, 'w', encoding='utf-8') as f:
        json.dump({'gigs': sorted(record.values(), key=lambda g: (g['date'], g['name']))}, f, indent=2)
        f.write('\n')
    report(f'Rebuilt: {", ".join(built)}' if built else 'No upcoming gig has changed, so nothing was rebuilt.')

def release(tag, title, files):      # one release per gig; publishing again replaces its files
    def gh(*args, **kw):
        return subprocess.run(['gh', 'release', *args, '-R', REPO], **kw)
    if gh('view', tag, capture_output=True).returncode == 0:
        gh('upload', tag, *files, '--clobber', check=True)
    else:
        gh('create', tag, *files, '--target', 'main', '--latest=false', '--title', title,
           '--notes', 'Gig songbook, landscape and portrait.', check=True)

def report(summary):
    print('\n' + summary)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a').write(summary + '\n')

if which == 'gigs':
    gigs_main()
    sys.exit()

with tempfile.TemporaryDirectory() as tmp:
    build_site(tmp)
    prints = {b: fingerprint(f'{tmp}/site', b) for b in BOOKS}
    if which == 'changed':
        build = [b for b in BOOKS if published.get(b, {}).get('fingerprint') != prints[b]]
    else:
        build = BOOKS if which == 'all' else [which]
    names = {(b, o): filename(b, o) for b in build for o in ORIENTATIONS}
    build_pdfs(tmp, names)

record = {}
for book in BOOKS:
    if book in build:
        record[book] = {'edition': edition, 'fingerprint': prints[book], **{
            o: f'https://github.com/{REPO}/releases/download/{tag}/{os.path.basename(names[book, o])}' for o in ORIENTATIONS}}
    elif book in published:
        record[book] = published[book]
with open(RECORD, 'w', encoding='utf-8') as f:
    json.dump({'books': record}, f, indent=2)
    f.write('\n')

report(f'Rebuilt: {", ".join(build)}' if build else 'No songbook has changed, so nothing was rebuilt.')
if build:
    print('\nTo publish, then commit and push _data/pdf.json:')
    print(f'  gh release create {tag} {" ".join(names.values())} -R {REPO} --target main --title "Songbook, {edition}" --notes "Printable songbooks, landscape and portrait."')
