// Leaders build the set list for a gig here. The "Publish gig songbooks" action turns it into PDFs.
import { leaderAuth, watchGigs, saveGig, deleteGig } from './live-db.js';

const $ = id => document.getElementById(id);
const songs = JSON.parse($('songdata').textContent).map(([n, title, artist]) => ({ n, title, artist, text: `${title} ${artist}`.toLowerCase() }));
const byNumber = new Map(songs.map(s => [s.n, s]));
const ACTION = 'https://github.com/stretforduke/songbook/actions/workflows/gigs.yml';
let gigs = {}, id = null, draft = null, changed = false, stop = null;

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function button(text, label, action, disabled) {
  const b = el('button', text, 'b');
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.disabled = !!disabled;
  b.addEventListener('click', action);
  return b;
}
const pretty = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'no date';
const blank = () => ({ name: '', date: '', parts: [{ title: 'Set 1', songs: [] }, { title: 'Encore', songs: [] }] });
// the database drops empty lists, so put them back
const copyOf = g => ({ name: g.name || '', date: g.date || '', parts: Object.values(g.parts || {}).map(p => ({ title: p.title || '', songs: Object.values(p.songs || {}) })) });

function dirty() { changed = true; $('saved').hidden = true; }
const leave = () => !changed || confirm('Lose the changes you have not saved?');

function open(which, from) {
  id = which;
  draft = from ? copyOf(from) : gigs[which] ? copyOf(gigs[which]) : blank();
  changed = false;
  $('saved').hidden = true;
  drawAll();
}
function drawList() {
  const select = $('gig');
  select.textContent = '';
  if (!gigs[id]) select.append(new Option('New gig', ''));
  for (const [key, g] of Object.entries(gigs).sort((a, b) => b[1].date.localeCompare(a[1].date)))
    select.append(new Option(`${g.name} – ${pretty(g.date)}`, key));
  select.value = gigs[id] ? id : '';
  $('delete').hidden = !gigs[id];
  $('copy').disabled = !gigs[id];
}
function drawAll() {
  drawList();
  $('name').value = draft.name;
  $('date').value = draft.date;
  drawParts();
}
function move(p, i, by) {
  const list = draft.parts[p].songs, [n] = list.splice(i, 1), to = i + by;
  // past the end of a section, carry on into the next one
  if (to < 0) draft.parts[p - 1].songs.push(n);
  else if (to > list.length) draft.parts[p + 1].songs.unshift(n);
  else list.splice(to, 0, n);
  dirty();
  drawParts();
}
function results(box, input, p) {
  box.textContent = '';
  const q = input.value.trim().toLowerCase();
  if (!q) return;
  const words = q.split(/\s+/);
  const found = /^\d+$/.test(q) ? [byNumber.get(Number(q))].filter(Boolean)
    : songs.filter(s => words.every(w => s.text.includes(w))).slice(0, 8);
  for (const s of found) {
    const b = button('', `Add ${s.title}`, () => {
      draft.parts[p].songs.push(s.n);
      dirty();
      drawParts();
      $('parts').querySelectorAll('input[type=search]')[p].focus();
    });
    const used = draft.parts.some(part => part.songs.includes(s.n));
    b.append(el('span', String(s.n), 'num'), el('strong', s.title), el('span', s.artist + (used ? ' · already added' : ''), 'artist'));
    box.append(b);
  }
  if (!found.length) box.append(el('p', 'No song matches. It needs adding to the songbook first.'));
}
function drawParts() {
  const holder = $('parts');
  holder.textContent = '';
  draft.parts.forEach((part, p) => {
    const section = el('section'), head = el('div', '', 'sh'), title = el('input'), list = el('ol');
    title.value = part.title;
    title.maxLength = 40;
    title.placeholder = 'Section heading';
    title.setAttribute('aria-label', 'Section heading');
    title.addEventListener('input', () => { part.title = title.value; dirty(); });
    head.append(title, el('span', `${part.songs.length} song${part.songs.length === 1 ? '' : 's'}`));
    if (draft.parts.length > 1) head.append(button('Remove', 'Remove this section', () => {
      if (part.songs.length && !confirm(`Remove this section and its ${part.songs.length} songs?`)) return;
      draft.parts.splice(p, 1);
      dirty();
      drawParts();
    }));
    part.songs.forEach((n, i) => {
      const li = el('li'), text = el('span', '', 't'), s = byNumber.get(n);
      text.append(el('span', String(n), 'num'), el('strong', s ? s.title : 'Song not found'), el('span', s ? s.artist : '', 'artist'));
      li.append(text,
        button('↑', 'Move up', () => move(p, i, -1), !p && !i),
        button('↓', 'Move down', () => move(p, i, 1), p === draft.parts.length - 1 && i === part.songs.length - 1),
        button('✕', 'Remove', () => { part.songs.splice(i, 1); dirty(); drawParts(); }));
      list.append(li);
    });
    const search = el('input'), found = el('div', '', 'found');
    search.type = 'search';
    search.placeholder = `Add a song to ${part.title || 'this section'}: number, title or artist…`;
    search.setAttribute('aria-label', 'Add a song');
    search.addEventListener('input', () => results(found, search, p));
    search.addEventListener('keydown', e => { if (e.key === 'Enter') { const first = found.querySelector('button'); if (first) first.click(); } });
    section.append(head, list, search, found);
    holder.append(section);
  });
}
function say(text, link) {
  const p = $('saved');
  p.textContent = text;
  if (link) {
    const a = el('a', 'Publish gig songbooks');
    a.href = ACTION;
    p.append(a, ' on GitHub.');
  }
  p.hidden = false;
}

$('gig').addEventListener('change', () => { const to = $('gig').value; if (leave()) open(to || null); else drawList(); });
$('new').addEventListener('click', () => { if (leave()) open(null); });
$('copy').addEventListener('click', () => {
  if (!leave()) return;
  open(null, { ...gigs[id], name: `${gigs[id].name} (copy)`.slice(0, 60), date: '' });
  changed = true;
});
$('name').addEventListener('input', () => { draft.name = $('name').value; dirty(); });
$('date').addEventListener('input', () => { draft.date = $('date').value; dirty(); });
$('addpart').addEventListener('click', () => { draft.parts.push({ title: '', songs: [] }); dirty(); drawParts(); });
$('save').addEventListener('click', () => {
  const gig = { ...draft, name: draft.name.trim() };
  if (!gig.name || !/^\d{4}-\d{2}-\d{2}$/.test(gig.date)) return say('Give the gig a name and a date first.');
  if (!gig.parts.some(p => p.songs.length)) return say('Add at least one song first.');
  id = id || 'g' + Date.now().toString(36);
  say('Saving…');
  saveGig(id, gig).then(() => { changed = false; drawList(); say('Saved. To make the PDFs, run ', true); })
    .catch(e => say('Not saved: ' + e.message));
});
$('delete').addEventListener('click', () => {
  const g = gigs[id];
  if (!g || !confirm(`Delete “${g.name}”? Its download goes at the next publish.`)) return;
  deleteGig(id).then(() => { changed = false; open(null); say('Deleted. To take it off the Downloads page, run ', true); })
    .catch(e => say('Not deleted: ' + e.message));
});
window.addEventListener('beforeunload', e => { if (changed) e.preventDefault(); });

leaderAuth().then(auth => {
  auth.watch(user => {
    if (stop) { stop(); stop = null; }
    $('editor').hidden = true;
    $('signin').hidden = !!user;
    $('who').textContent = user ? `Signed in as ${user.email}` : '';
    $('note').textContent = user ? 'Loading…' : 'Only leaders can build gig songbooks.';
    if (user) stop = watchGigs(v => {
      gigs = v;
      $('note').textContent = '';
      $('editor').hidden = false;
      // never overwrite what is being edited
      if (!draft) open(null); else drawList();
    }, () => { $('note').textContent = 'Cannot read the gigs: check the database rules include "gigs".'; });
  });
  $('signin').addEventListener('click', () => auth.signIn().catch(e => { $('note').textContent = 'Sign-in failed: ' + e.code; }));
}).catch(() => { $('note').textContent = 'Could not load sign-in. Check your connection and reload.'; });
