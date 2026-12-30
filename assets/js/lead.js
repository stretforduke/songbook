// Leader screen: sign in, then tap a song to put it on everyone's screen.
import { watchSong, watchConnection, showSong, showKey, sending, serverNow, watchPlays, recordPlay, watchFeedback, leaderAuth } from './live-db.js';
import songFrame from './frame.js';
import keepAwake from './awake.js';

window.started = true;
const $ = id => document.getElementById(id);
const list = $('list');
const items = [...list.children];                      // always in A to Z order
const bySlug = new Map(items.map(li => [li.dataset.slug, li]));
const frame = $('frame'), picker = $('picker'), stage = $('stage'), base = document.body.dataset.base;
const PLAYED_AFTER = 60000;       // a song counts once it has been up this long, so skipping past does not
const TONIGHT = 12 * 60 * 60 * 1000;
let now = null, nowAt = null, shift = 0, user = null, picking = true, plays = null, stopPlays = null, stopInbox = null, choice = null;

function note(text) { $('note').textContent = text || ''; }
// Songs added in the last three months are marked as new, as on the song list
const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const since = new Date();
since.setMonth(since.getMonth() - 3);
for (const li of items) {
  if (!li.dataset.added || li.dataset.added < day(since)) continue;
  const tag = document.createElement('span');
  tag.className = 'tag-new';
  tag.textContent = 'New';
  li.querySelector('strong').after(tag);
}
// "Newest" is listed under the date each batch was added
function headings() {
  list.querySelectorAll('.head').forEach(h => h.remove());
  if ($('sort').value !== 'newest') return;
  let last = null;
  for (const li of [...list.children]) {
    const added = li.dataset.added;
    if (li.hidden || added === last) continue;
    last = added;
    const h = document.createElement('li');
    h.className = 'head';
    h.textContent = added
      ? `Added ${new Date(`${added}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
      : 'Date not known';
    li.before(h);
  }
}
// Remembered on this device so the song list can offer a way here. Only a convenience:
// who may lead is still decided by the database rules.
function rememberLeader(yes) {
  try { if (yes) localStorage.setItem('leader', '1'); else localStorage.removeItem('leader'); } catch (e) {}
}

// The song list covers the leader's own view of the song; it is open whenever there is no song
function layout() {
  const open = picking || !now || !user;
  picker.hidden = !open;
  $('songs').classList.toggle('open', !!(open && now && user));   // tap again to go back to the song
  $('songs').disabled = !now || !user;
}

// ---- The leader's own view of the song ----
function loading(on) { stage.classList.toggle('loading', on); }
const loader = songFrame(frame, doc => {
  doc.body.classList.add('led');     // the song's own arrows would move only this screen
  frame.contentWindow.onfit = two => $('cols').setAttribute('aria-pressed', two);
  frame.contentWindow.setKey(shift);
  setTimeout(() => loading(false), 150);
});
let mirrored = null;
function mirror() {
  if (now === mirrored) {                              // same song: perhaps only the key changed
    const win = frame.contentWindow;
    if (now && !stage.classList.contains('loading') && win.setKey) win.setKey(shift);
    return;
  }
  mirrored = now;
  loading(!!now);
  if (now) loader.show(`${base}/songs/${now}/`);
  else { loader.stop(); frame.contentWindow.location.replace('about:blank'); }
}
keepAwake($('awake'));

// ---- Choosing songs ----
function send(slug) {
  if (!user) return note('Sign in first.');
  note('');
  $('dice').hidden = true;
  picking = !slug; layout();
  if (slug && slug === now) return;
  showSong(slug, () => note('Not sent yet: players will get it when the connection returns.'))
    .then(() => note(''))
    .catch(e => note(/denied/i.test(e.message)
      ? `${user.email} is not allowed to lead.` : 'Could not change the song: ' + e.message));
}
// The chosen songbook limits the list, Random and the arrows. A song number finds any song.
const inBook = li => $('book').value === 'all' || li.dataset.books.split(' ').includes($('book').value);
function filter() {
  const t = $('q').value.trim().toLowerCase();
  items.forEach(li => {
    li.hidden = /^\d+$/.test(t) ? li.dataset.n !== String(Number(t)) : !(inBook(li) && li.dataset.text.includes(t));
  });
  headings();
}
function neighbour(step) {          // the previous or next song, A to Z
  const all = items.filter(inBook);
  const list = all.some(li => li.dataset.slug === now) ? all : items;
  const i = list.findIndex(li => li.dataset.slug === now);
  return i < 0 ? null : list[i + step] || null;
}
function arrows() {
  $('prev').disabled = !neighbour(-1);
  $('next').disabled = !neighbour(1);
}

// ---- Key, for everyone ----
function keyLabel() {
  $('keynow').textContent = shift ? `Key ${shift > 0 ? '+' : '−'}${Math.abs(shift)}` : 'Key';
  $('key').classList.toggle('shifted', !!shift);
  for (const id of ['keydown', 'keynow', 'keyup', 'cols']) $(id).disabled = !now;
}
function changeKey(to) {
  if (!user || !now || to === shift) return;
  if (sending()) return note('Still sending the last change.');
  note('');
  to = ((to % 12) + 12) % 12;
  if (to > 6) to -= 12;
  showKey(now, nowAt, to, () => note('Not sent yet: players will get it when the connection returns.'))
    .then(() => note(''))
    .catch(e => note(/denied/i.test(e.message)
      ? 'Could not change key. The database rules need updating.' : 'Could not change key: ' + e.message));
}
$('keydown').addEventListener('click', () => changeKey(shift - 1));
$('keyup').addEventListener('click', () => changeKey(shift + 1));
$('keynow').addEventListener('click', () => changeKey(0));

// ---- Play log ----
let shown = null, timer;
function logPlay(p) {
  if (!user || !plays || plays[p.at]) return;
  recordPlay(p.song, p.at).catch(() => {});   // the other leader may have logged it already
}
function schedule(delay) {
  clearTimeout(timer);
  if (!shown) return;
  if (delay === undefined) delay = Math.max(0, PLAYED_AFTER - (serverNow() - shown.at));
  timer = setTimeout(() => { if (sending()) schedule(5000); else logPlay(shown); }, delay);
}
function track(song, at) {
  const next = song ? { song, at } : null;
  // our own change comes back a moment later with the database's exact time
  const same = shown && next && shown.song === song && Math.abs(at - shown.at) < 10000;
  if (shown && !same && (next ? next.at : serverNow()) - shown.at >= PLAYED_AFTER) logPlay(shown);
  shown = next;
  schedule();
}

function counts() {
  const tally = new Map();
  for (const p of Object.values(plays || {})) {
    const t = tally.get(p.song) || { n: 0, last: 0 };
    t.n++; t.last = Math.max(t.last, p.at);
    tally.set(p.song, t);
  }
  return tally;
}
function arrange() {
  const tally = counts(), n = li => (tally.get(li.dataset.slug) || { n: 0 }).n, by = $('sort').value;
  for (const li of items) {
    const t = tally.get(li.dataset.slug);
    li.querySelector('.count').textContent = t
      ? `${t.n}× · last ${new Date(t.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : '';
  }
  const sorted = [...items];
  if (by === 'most') sorted.sort((a, b) => n(b) - n(a));
  if (by === 'least') sorted.sort((a, b) => n(a) - n(b));
  if (by === 'number') sorted.sort((a, b) => a.dataset.n - b.dataset.n);
  if (by === 'newest') sorted.sort((a, b) => b.dataset.added.localeCompare(a.dataset.added));
  list.append(...sorted);
  headings();
}
$('sort').addEventListener('change', arrange);

// ---- Random song: suggested to the leader first, so it can be re-rolled ----
function suggest() {
  const recent = new Set(Object.values(plays || {}).filter(p => serverNow() - p.at < TONIGHT).map(p => p.song));
  const others = items.filter(li => inBook(li) && li.dataset.slug !== now && li !== choice);
  const fresh = others.filter(li => !recent.has(li.dataset.slug));
  const pool = fresh.length ? fresh : others;
  choice = pool[Math.floor(Math.random() * pool.length)];
  $('pick').textContent = choice.dataset.label;
  $('level').textContent = choice.dataset.level;
  $('dice').hidden = false;
}
$('random').addEventListener('click', suggest);
$('again').addEventListener('click', suggest);
$('take').addEventListener('click', () => send(choice.dataset.slug));
$('nope').addEventListener('click', () => { $('dice').hidden = true; });

// Number and name of the song on everyone's screen, with the artist and level underneath
function title(li) {
  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const top = el('span', li ? li.querySelector('strong').textContent : 'Nothing on screen', 'l1');
  const under = el('span', li ? li.querySelector('.artist').textContent : 'Players see the waiting screen', 'l2');
  if (li) { top.prepend(el('i', li.dataset.n)); under.append(el('b', li.dataset.level)); }
  $('now').textContent = '';
  $('now').append(top, under);
}

watchSong((slug, at, key) => {
  if (slug !== now) picking = !slug;
  now = slug; nowAt = at; shift = key;
  mirror(); layout(); track(slug, at); keyLabel();
  const current = bySlug.get(slug);
  items.forEach(li => li.classList.toggle('on', li === current));
  title(current);
  arrows();
}, () => note('Cannot read the current song. Check the database rules.'));
watchConnection(ok => { $('offline').hidden = ok; });

$('songs').addEventListener('click', () => { picking = !picking; layout(); });
items.forEach(li => li.querySelector('button').addEventListener('click', () => send(li.dataset.slug)));
$('prev').addEventListener('click', () => send(neighbour(-1).dataset.slug));
$('next').addEventListener('click', () => send(neighbour(1).dataset.slug));
$('clear').addEventListener('click', () => send(null));
// only this screen: players choose their own
$('cols').addEventListener('click', () => { if (frame.contentWindow.toggleColumns) frame.contentWindow.toggleColumns(); });

$('q').addEventListener('input', filter);
try { $('book').value = sessionStorage.getItem('leadBook') || 'main'; } catch (e) {}
$('book').addEventListener('change', () => {
  try { sessionStorage.setItem('leadBook', $('book').value); } catch (e) {}
  choice = null; $('dice').hidden = true;
  filter(); arrows();
});
filter();
$('q').addEventListener('keydown', e => {          // number, then Enter, shows it
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const first = [...list.children].find(li => li.dataset.slug && !li.hidden);
  if ($('q').value.trim() && first) { send(first.dataset.slug); $('q').select(); }
});

leaderAuth().then(auth => {
  auth.watch(u => {
    user = u;
    $('who').textContent = u ? `Signed in as ${u.email}` : '';
    $('signin').hidden = !!u; $('signout').hidden = !u; $('controls').hidden = !u;
    for (const id of ['prev', 'next', 'random', 'key', 'cols', 'clear']) $(id).hidden = !u;
    if (stopPlays) { stopPlays(); stopPlays = null; }
    plays = null;
    if (stopInbox) { stopInbox(); stopInbox = null; }
    $('inbox').textContent = 'Requests and reports';
    if (u) stopInbox = watchFeedback(v => {
      const waiting = Object.values(v).filter(it => !it.done).length;
      $('inbox').textContent = 'Requests and reports' + (waiting ? ` (${waiting})` : '');
    }, () => {});
    // only leaders may read the play log, so reading it shows this account is one
    if (u) stopPlays = watchPlays(p => { rememberLeader(true); plays = p; arrange(); schedule(); },
      () => { rememberLeader(false); note(`No play log: check ${u.email} is a leader and the database rules include "plays".`); });
    else { rememberLeader(false); $('dice').hidden = true; arrange(); }
    layout();
  });
  $('signin').addEventListener('click', () => auth.signIn().catch(e => note('Sign-in failed: ' + e.code)));
  $('signout').addEventListener('click', auth.signOut);
}).catch(() => note('Could not load sign-in. Check your connection and reload.'));
