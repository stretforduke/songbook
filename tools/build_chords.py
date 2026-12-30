#!/usr/bin/env python3
"""Check the song files and work out the chord boxes. The website and PDF builds run this first.

Writes _data/songchords.json and assets/chords/*.svg (both generated, not committed)."""
import datetime, glob, html, json, os, re, sys

# One chord inside a bracket: name, then optional bass note, "-Z" mark and beat slashes.
TOKEN = re.compile(r'^([A-G][#b]?(?:maj|Maj|M|m|sus|s|dim|aug|add|\+|-)*[0-9]*(?:(?:sus|s|add|maj|b|#|\+)[0-9]+)*\*?)(/[A-G][#b]?)?(?:-Z)?[/~.…]*$')
MARKS = ('N/C','Z','-Z','…Z','X')     # not chords, but styled like them
NOTES = 'C C# D Eb E F F# G Ab A Bb B'.split()

def tokens(inner):
    """Chord tokens in a bracket, or None if the bracket holds ordinary words."""
    inner=re.sub(r'sus (?=\d)','sus',inner.strip())
    toks=[x for x in re.split(r'[\s,]+',inner) if x]
    if toks and all(x.rstrip('/~') in MARKS or TOKEN.match(x) for x in toks): return toks
    return None

def canonical(name):
    """One spelling per chord for the chord boxes (CM7 -> Cmaj7); lyrics keep the book's spelling."""
    name=re.sub(r'(?<=[A-G#b])(?:Maj|M)(?=\d)','maj',name)
    name=re.sub(r'(?<!su)s(?=\d)','sus',name)
    name=re.sub(r'\+4$','add4',name)
    name=re.sub(r'\+$','aug',name)
    return name.rstrip('-')

def chord_file(c): return c.replace('#','sharp').replace('*','star').replace('+','plus')

def chord_svg(name, frets):
    W,H,x0,y0,dx,dy,nf = 64,92,12,26,13,13,5
    o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{html.escape(name)} ukulele chord">',
       f'<text x="{W/2}" y="14" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="13" fill="#222">{html.escape(name)}</text>']
    base = 1
    ff=[int(f) for f in frets if f.isdigit()]
    if ff and max(ff) > nf: base = min(f for f in ff if f>0)
    o.append(f'<rect x="{x0}" y="{y0-(2 if base==1 else 0)}" width="{3*dx}" height="{2 if base==1 else 1}" fill="#222"/>')
    for i in range(nf+1): o.append(f'<line x1="{x0}" y1="{y0+i*dy}" x2="{x0+3*dx}" y2="{y0+i*dy}" stroke="#222" stroke-width="1"/>')
    for i in range(4): o.append(f'<line x1="{x0+i*dx}" y1="{y0}" x2="{x0+i*dx}" y2="{y0+nf*dy}" stroke="#222" stroke-width="1"/>')
    if base>1: o.append(f'<text x="{x0-6}" y="{y0+dy-3}" text-anchor="end" font-size="9" font-family="Helvetica,Arial,sans-serif" fill="#222">{base}</text>')
    for i,f in enumerate(frets):
        cx=x0+i*dx
        if f=='x': o.append(f'<text x="{cx}" y="{y0-4}" text-anchor="middle" font-size="9" fill="#222">×</text>')
        elif f=='0': o.append(f'<circle cx="{cx}" cy="{y0-5}" r="3" fill="none" stroke="#222"/>')
        else: o.append(f'<circle cx="{cx}" cy="{y0+(int(f)-base+0.5)*dy}" r="4.6" fill="#222"/>')
    o.append('</svg>'); return '\n'.join(o)

def read_fingerings():
    out={}
    for n,line in enumerate(open('_data/chords.yml',encoding='utf-8'),1):
        line=line.strip()
        if not line or line.startswith('#'): continue
        m=re.match(r'^"?(.+?)"?\s*:\s*"([0-9x]{4})"$',line)
        if not m: sys.exit(f'::error file=_data/chords.yml,line={n}::Cannot read this line. Expected  Name: "0211"')
        out[m[1]]=m[2]
    return out

def main():
    fingerings=read_fingerings(); os.makedirs('assets/chords',exist_ok=True)
    errors=[]; numbers={}; songs={}; keys={}
    books=re.findall(r'^- id: (\w+)',open('_data/books.yml',encoding='utf-8').read(),re.M)
    for path in sorted(glob.glob('_songs/*.md')):
        def error(msg): errors.append(f'::error file={path}::{msg}')
        text=open(path,encoding='utf-8').read()
        m=re.match(r'^---\s*\n(.*?)\n---\s*\n(.*)$',text,re.S)
        if not m: error('The block between the two --- lines at the top is missing'); continue
        front=dict(re.findall(r'^(\w+):[ \t]*(.*?)[ \t]*$',m[1],re.M))
        name=re.match(r'^(\d+)-(.+)\.md$',os.path.basename(path))
        if not name: error('The file name must start with the song number, like 012-title-artist.md'); continue
        stem=name[2]
        if stem in keys: error(f'Same file name after the number as {keys[stem]}. Change one of them')
        keys[stem]=path
        listed=re.match(r'^\[(.*)\]$',front.get('books',''))
        listed=[b.strip() for b in listed[1].split(',') if b.strip()] if listed else []
        if not listed: error(f'"books:" is missing. For example  books: [main]  (choose from {", ".join(books)})')
        for b in listed:
            if b not in books: error(f'books: there is no songbook called {b}. Choose from {", ".join(books)}')
        if front.get('number','').isdigit() and int(front['number'])!=int(name[1]):
            error(f'number: is {front["number"]} but the file name starts {name[1]}')
        for key in ('number','title','artist','difficulty'):
            if not front.get(key): error(f'"{key}:" is missing from the top of the file')
        number=front.get('number','')
        if number:
            if not number.isdigit(): error(f'number: must be a whole number, not {number}')
            elif number in numbers: error(f'Song number {number} is also used by {numbers[number]}')
            numbers[number]=path
        if front.get('difficulty') and front['difficulty'] not in ('Easy','Medium','Hard'):
            error('difficulty: must be Easy, Medium or Hard')
        added=front.get('added','')
        if not added:
            print(f'::warning file={path}::"added:" is missing, so the date this song was added is not known. For example  added: {datetime.date.today()}')
        else:
            try:
                if not re.fullmatch(r'\d{4}-\d\d-\d\d',added): raise ValueError
                datetime.date.fromisoformat(added)
            except ValueError: error(f'added: must be a date like 2026-12-30 (year-month-day), not {added}')
        title=front.get('title','').strip('"')
        body=re.sub(r'<[^>]+>|\*\*|\\','',m[2])
        used=[]
        for inner in re.findall(r'\(([^()\n]*)\)',body):
            for tok in tokens(inner) or []:
                t=TOKEN.match(tok)
                if not t or tok.rstrip('/~')=='N/C': continue
                c=canonical(t[1])
                if c not in used: used.append(c)
        boxes=[]
        for c in sorted(used):
            special=fingerings.get(f'{c} @ {title}')
            frets=special or fingerings.get(c)
            if not frets:
                print(f'::warning file={path}::No chord box for {c}. Add it to _data/chords.yml'); continue
            name=f'{c}~{stem}' if special else c
            open(f'assets/chords/{chord_file(name)}.svg','w',encoding='utf-8').write(chord_svg(c,frets))
            boxes.append(name)
        songs[stem]=boxes
    # every key of every kind of chord in use, for changing key on screen
    kinds={re.sub(r'^[A-G][#b]?','',c.split('~')[0]).rstrip('*') for used in songs.values() for c in used}
    for kind in sorted({'sus4' if k=='sus' else k for k in kinds}):
        for note in NOTES:
            c=note+kind
            if c not in fingerings:
                print(f'::warning file=_data/chords.yml::No chord box for {c}, needed when changing key'); continue
            open(f'assets/chords/{chord_file(c)}.svg','w',encoding='utf-8').write(chord_svg(c,fingerings[c]))
    if errors:
        print('\n'.join(errors)); sys.exit(f'{len(errors)} problem(s) in the song files; nothing published.')
    json.dump(songs,open('_data/songchords.json','w',encoding='utf-8'),ensure_ascii=False)
    print(f'{len(songs)} songs checked')

main()
