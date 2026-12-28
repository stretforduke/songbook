#!/usr/bin/env python3
"""Build downloads/stretford-uke-songbook.pdf from the site. Needs Google Chrome.
Run from the repo root after changing songs: python3 tools/make_pdf.py"""
import functools, http.server, os, re, subprocess, sys, tempfile, threading

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
OUT = 'downloads/stretford-uke-songbook.pdf'

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256      # the default (5) drops chord images when Chrome asks for many at once

class Quiet(http.server.SimpleHTTPRequestHandler):
    failed = []
    def log_message(self, *a): pass
    def log_error(self, *a): self.failed.append(self.path)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['bundle','exec','jekyll','build','--quiet','--baseurl','','-d',f'{tmp}/site'], check=True)
    server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=f'{tmp}/site'))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/print/'
    def chrome(*args):
        return subprocess.run([CHROME,'--headless=new','--disable-gpu',f'--user-data-dir={tmp}/chrome',
            '--virtual-time-budget=300000',*args,url], check=True, capture_output=True, text=True).stdout
    report = re.search(r'data-report="([^"]*)"', chrome('--dump-dom'))
    if not report or 'broken-images:0' not in report[1] or Quiet.failed:
        sys.exit(f'Not building the PDF. Page check: {report and report[1]}; failed requests: {Quiet.failed[:5]}')
    print('page check:', report[1])
    os.makedirs('downloads', exist_ok=True)
    chrome('--no-pdf-header-footer', f'--print-to-pdf={OUT}')
    server.shutdown()
print(f'{OUT}  {os.path.getsize(OUT)/1e6:.1f} MB')
