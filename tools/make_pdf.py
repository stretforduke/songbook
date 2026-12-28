#!/usr/bin/env python3
"""Build the landscape and portrait songbook PDFs from the site. Needs Google Chrome.
Run from the repo root after changing songs:  python3 tools/make_pdf.py [YYYY-MM-DD]
The date in the file names and on the cover defaults to today. The PDFs are published as a
GitHub release (command printed at the end); _data/pdf.yml points the home page at it."""
import datetime, functools, http.server, os, re, subprocess, sys, tempfile, threading, urllib.parse

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
REPO = 'stretforduke/songbook'
PAGES = {'landscape': '/print/', 'portrait': '/print-portrait/'}
when = datetime.datetime.strptime(sys.argv[1], '%Y-%m-%d') if len(sys.argv) > 1 else datetime.date.today()
edition = f'{when.day} {when:%B %Y}'
tag = when.strftime('%Y-%m-%d')
names = {o: f'downloads/stretford-uke-songbook-{tag}-{o}.pdf' for o in PAGES}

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
    for orientation, page in PAGES.items():
        def chrome(*args):
            return subprocess.run([CHROME,'--headless=new','--disable-gpu',*(['--no-sandbox'] if os.environ.get('CI') else []),f'--user-data-dir={tmp}/chrome',
                '--virtual-time-budget=300000',*args,f'http://127.0.0.1:{server.server_port}{page}?edition={urllib.parse.quote(edition)}'],
                check=True, capture_output=True, text=True).stdout
        report = re.search(r'data-report="([^"]*)"', chrome('--dump-dom'))
        if not report or 'broken-images:0' not in report[1] or 'contents-overflow:0' not in report[1] or 'CUT' in report[1] or Quiet.failed:
            sys.exit(f'Not building the {orientation} PDF. Page check: {report and report[1]}; failed requests: {Quiet.failed[:5]}')
        chrome('--no-pdf-header-footer', f'--print-to-pdf={names[orientation]}')
        print(f'{names[orientation]}  {os.path.getsize(names[orientation])/1e6:.1f} MB  ({report[1]})')
    server.shutdown()

os.makedirs('_data', exist_ok=True)
with open('_data/pdf.yml', 'w') as f:
    f.write('# written by tools/make_pdf.py\n' + f'edition: {edition}\n' + ''.join(f'{o}: https://github.com/{REPO}/releases/download/{tag}/{os.path.basename(n)}\n' for o, n in names.items()))
print('\nTo publish, then commit and push _data/pdf.yml:')
print(f'  gh release create {tag} {" ".join(names.values())} -R {REPO} --target main --title "Songbook, {edition}" --notes "Printable songbook, landscape and portrait."')
