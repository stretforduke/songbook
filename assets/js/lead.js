// Leader screen: sign in, then tap a song to put it on everyone's screen.
import { watchSong, watchConnection, showSong, leaderAuth } from './live-db.js';
import keepAwake from './awake.js';

const $ = id => document.getElementById(id);
const items = [...document.querySelectorAll('#list li')];
const frame = $('frame'), picker = $('picker'), base = document.body.dataset.base;
let now = null, user = null, picking = true;

// The song list covers the leader's own view of the song; it is open whenever there is no song
function layout() {
  const open = picking || !now || !user;
  picker.hidden = !open;
  $('songs').textContent = open && now && user ? 'Back to song' : 'Songs';
  $('songs').disabled = !now || !user;
}
function mirror() {
  const url = now ? `${base}/songs/${now}/` : 'about:blank';
  if (frame.contentWindow.location.href !== new URL(url, location).href) frame.contentWindow.location.replace(url);
}
// The song's own arrows and number box would move only this screen, so hide them
frame.addEventListener('load', () => {
  const body = frame.contentDocument && frame.contentDocument.body;
  if (!body || !body.classList.contains('song-view')) return;
  body.classList.add('led');
  frame.contentWindow.dispatchEvent(new Event('resize'));
});
$('songs').addEventListener('click', () => { picking = !picking; layout(); });
keepAwake($('awake'));

function note(text) { $('note').textContent = text || ''; }
function send(slug) {
  if (!user) return note('Sign in first.');
  note('');
  picking = !slug; layout();
  showSong(slug).catch(e => note(/denied/i.test(e.message)
    ? `${user.email} is not allowed to lead.` : 'Could not change the song: ' + e.message));
}
const index = () => items.findIndex(li => li.dataset.slug === now);

watchSong(slug => {
  if (slug !== now) picking = !slug;
  now = slug;
  mirror(); layout();
  const i = index();
  items.forEach((li, n) => li.classList.toggle('on', n === i));
  $('now').textContent = i < 0 ? 'Nothing: players see the waiting screen' : items[i].dataset.label;
  $('prev').disabled = i <= 0;
  $('next').disabled = i < 0 || i >= items.length - 1;
}, () => note('Cannot read the current song. Check the database rules.'));
watchConnection(ok => { $('offline').hidden = ok; });

items.forEach(li => li.querySelector('button').addEventListener('click', () => send(li.dataset.slug)));
$('prev').addEventListener('click', () => send(items[index() - 1].dataset.slug));
$('next').addEventListener('click', () => send(items[index() + 1].dataset.slug));
$('clear').addEventListener('click', () => send(null));

$('q').addEventListener('input', () => {
  const t = $('q').value.trim().toLowerCase();
  items.forEach(li => {
    li.hidden = /^\d+$/.test(t) ? li.dataset.n !== String(Number(t)) : !li.dataset.text.includes(t);
  });
});
$('q').addEventListener('keydown', e => {          // number, then Enter, shows it
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const shown = items.filter(li => !li.hidden);
  if ($('q').value.trim() && shown.length) { send(shown[0].dataset.slug); $('q').select(); }
});

leaderAuth().then(auth => {
  auth.watch(u => {
    user = u;
    $('who').textContent = u ? `Signed in as ${u.email}` : '';
    $('signin').hidden = !!u; $('signout').hidden = !u; $('controls').hidden = !u;
    for (const id of ['prev', 'next', 'clear']) $(id).hidden = !u;
    layout();
  });
  $('signin').addEventListener('click', () => auth.signIn().catch(e => note('Sign-in failed: ' + e.code)));
  $('signout').addEventListener('click', auth.signOut);
}).catch(() => note('Could not load sign-in. Check your connection and reload.'));
