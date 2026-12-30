// Leaders' list of song requests, issue reports and messages from stretforduke.co.uk. Everything in it was typed by the public,
// so it is only ever put on the page as text.
import { leaderAuth, watchFeedback, markDone } from './live-db.js';

const $ = id => document.getElementById(id);
const list = $('items'), base = list.dataset.base;
let items = {}, showDone = false, stop = null;

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function row(id, it) {
  const li = el('li', '', it.done ? 'finished' : ''), what = el('div', '', 'what');
  const report = it.type === 'report', contact = it.type === 'contact';
  what.append(el('span', contact ? 'Message' : report ? 'Report' : 'Request', 'tag ' + it.type));
  if (contact) {
    what.append(el('strong', it.name || 'No name'));
    if (/^[^\s@?&#%]+@[^\s@?&#%]+$/.test(it.email)) {
      const a = el('a', it.email, 'sub');
      a.href = 'mailto:' + it.email;
      what.append(a);
    } else if (it.email) what.append(el('span', it.email, 'sub'));
    what.append(el('span', it.message, 'sub message'));
  } else if (report && /^[a-z0-9-]+$/.test(it.song)) {
    const a = el('a', `${it.number} ${it.title} ›`);
    a.href = `${base}/songs/${it.song}/`;
    what.append(a);
  } else what.append(el('strong', it.title));
  const day = new Date(it.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  if (report) {
    const key = it.shift ? ` (in key ${it.shift > 0 ? '+' : '−'}${Math.abs(it.shift)})` : '';
    what.append(el('span', `${it.kind || 'Issue'}${key}`, 'sub'));
    what.append(el('span', it.lines || 'The whole song', 'sub'));
    if (it.note) what.append(el('span', `“${it.note}”`, 'sub'));
  }
  what.append(el('span', (contact ? [day] : [report ? '' : it.artist, it.name, day]).filter(Boolean).join(' · '), 'sub'));
  const button = el('button', it.done ? 'Undo' : 'Done', 'btn');
  button.addEventListener('click', () => {
    button.disabled = true;
    markDone(id, !it.done).catch(e => { button.disabled = false; $('note').textContent = 'Not saved: ' + e.message; });
  });
  li.append(what, button);
  return li;
}
function draw() {
  const all = Object.entries(items).sort((a, b) => b[1].at - a[1].at);
  const done = all.filter(([, it]) => it.done).length;
  const shown = all.filter(([, it]) => showDone || !it.done);
  list.textContent = '';
  for (const [id, it] of shown) list.append(row(id, it));
  $('note').textContent = shown.length ? '' : 'Nothing waiting.';
  $('older').hidden = !done;
  $('older').textContent = showDone ? 'Hide done' : `Show done (${done})`;
}
$('older').addEventListener('click', () => { showDone = !showDone; draw(); });

leaderAuth().then(auth => {
  auth.watch(user => {
    if (stop) { stop(); stop = null; }
    list.textContent = '';
    $('older').hidden = true;
    $('signin').hidden = !!user;
    $('who').textContent = user ? `Signed in as ${user.email}` : '';
    $('note').textContent = user ? 'Loading…' : 'Only leaders can see this list.';
    if (user) stop = watchFeedback(v => { items = v; draw(); },
      () => { $('note').textContent = `Cannot read the list: check ${user.email} is a leader and the database rules include "feedback".`; });
  });
  $('signin').addEventListener('click', () => auth.signIn().catch(e => { $('note').textContent = 'Sign-in failed: ' + e.code; }));
}).catch(() => { $('note').textContent = 'Could not load sign-in. Check your connection and reload.'; });
