// Leader screen: sign in, then tap a song to put it on everyone's screen.
import { watchSong, watchConnection, showSong, leaderAuth } from './live-db.js';

const $ = id => document.getElementById(id);
const items = [...document.querySelectorAll('#list li')];
let now = null, user = null;

function note(text) { $('note').textContent = text || ''; }
function send(slug) {
  if (!user) return note('Sign in first.');
  note('');
  showSong(slug).catch(e => note(/denied/i.test(e.message)
    ? `${user.email} is not allowed to lead.` : 'Could not change the song: ' + e.message));
}
const index = () => items.findIndex(li => li.dataset.slug === now);

watchSong(slug => {
  now = slug;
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
  });
  $('signin').addEventListener('click', () => auth.signIn().catch(e => note('Sign-in failed: ' + e.code)));
  $('signout').addEventListener('click', auth.signOut);
}).catch(() => note('Could not load sign-in. Check your connection and reload.'));
