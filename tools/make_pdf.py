#!/usr/bin/env python3
"""Build landscape and portrait PDFs of every songbook in _data/books.yml. Needs Google Chrome.
Run from the repo root after changing songs:  python3 tools/make_pdf.py [YYYY-MM-DD]
The date in the file names and on the cover defaults to today. The PDFs are published as a
GitHub release (command printed at the end); _data/pdf.yml points the downloads page at them."""
import datetime, functools, http.server, os, re, subprocess, sys, tempfile, threading, urllib.parse

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
REPO = 'stretforduke/songbook'
ORIENTATIONS = ('landscape', 'portrait')
BOOKS = re.findall(r'^- id: (\w+)', open('_data/books.yml', encoding='utf-8').read(), re.M)
when = datetime.datetime.strptime(sys.argv[1], '%Y-%m-%d') if len(sys.argv) > 1 else datetime.date.today()
edition = f'{when.day} {when:%B %Y}'
tag = when.strftime('%Y-%m-%d')
def filename(book, orientation):          # the main book's name has no extra word
    part = '' if book == 'main' else f'{book}-'
    return f'downloads/stretford-uke-{part}songbook-{tag}-{orientation}.pdf'
names = {(b, o): filename(b, o) for b in BOOKS for o in ORIENTATIONS}

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256      # the default (5) drops chord images when Chrome asks for many at once

class Quiet(http.server.SimpleHTTPRequestHandler):
    failed = []
    def log_message(self, *a): pass
    def log_error(self, *a): self.failed.append(self.path)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([sys.executable,'tools/build_chords.py'], check=True)
    subprocess.run(['bundle','exec','jekyll','build','--quiet','--baseurl','','-d',f'{tmp}/site'], check=True)
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=f'{tmp}/site'))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    os.makedirs('downloads', exist_ok=True)
    for (book, orientation), name in names.items():
        page = f'/print/{book}-{orientation}/'
        def chrome(*args):
            return subprocess.run([CHROME,'--headless=new','--disable-gpu',*(['--no-sandbox'] if os.environ.get('CI') else []),f'--user-data-dir={tmp}/chrome',
                '--virtual-time-budget=300000',*args,f'http://127.0.0.1:{server.server_port}{page}?edition={urllib.parse.quote(edition)}'],
                check=True, capture_output=True, text=True).stdout
        report = re.search(r'data-report="([^"]*)"', chrome('--dump-dom'))
        if not report or 'broken-images:0' not in report[1] or 'contents-overflow:0' not in report[1] or 'CUT' in report[1] or Quiet.failed:
            sys.exit(f'Not building the {book} {orientation} PDF. Page check: {report and report[1]}; failed requests: {Quiet.failed[:5]}')
        chrome('--no-pdf-header-footer', f'--print-to-pdf={name}')
        print(f'{name}  {os.path.getsize(name)/1e6:.1f} MB  ({report[1]})', flush=True)
    server.shutdown()

os.makedirs('_data', exist_ok=True)
with open('_data/pdf.yml', 'w') as f:
    f.write(f'# written by tools/make_pdf.py\nedition: {edition}\nbooks:\n')
    for book in BOOKS:
        f.write(f'  {book}:\n' + ''.join(
            f'    {o}: https://github.com/{REPO}/releases/download/{tag}/{os.path.basename(names[book, o])}\n' for o in ORIENTATIONS))

print('\nTo publish, then commit and push _data/pdf.yml:')
print(f'  gh release create {tag} {" ".join(names.values())} -R {REPO} --target main --title "Songbook, {edition}" --notes "Printable songbooks, landscape and portrait."')
