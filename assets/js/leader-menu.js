// The menu on every leader screen, with the number of requests and reports still waiting.
import { leaderAuth, watchFeedback } from './live-db.js';

const nav = document.querySelector('.leader-nav');
const button = nav.querySelector('.menu-button'), menu = nav.querySelector('nav');

function show(open) {
  menu.hidden = !open;
  button.setAttribute('aria-expanded', open);
}
button.addEventListener('click', () => show(menu.hidden));
document.addEventListener('click', e => { if (!nav.contains(e.target)) show(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
window.addEventListener('blur', () => show(false));        // a tap on the song, which is in a frame
window.addEventListener('pageshow', () => show(false));    // coming back with the Back button

function count(n) {
  for (const badge of nav.querySelectorAll('.waiting')) {
    badge.textContent = n;
    badge.hidden = !n;
  }
  button.setAttribute('aria-label', n ? `Leader menu, ${n} waiting` : 'Leader menu');
}
const account = nav.querySelector('.account');
let stop = null;
leaderAuth().then(auth => {
  nav.querySelector('.signout').addEventListener('click', () => { show(false); auth.signOut(); });
  auth.watch(user => {
    account.hidden = !user;
    account.querySelector('.who').textContent = user ? user.email : '';
    if (stop) { stop(); stop = null; }
    count(0);
    if (user) stop = watchFeedback(v => count(Object.values(v).filter(it => !it.done).length), () => {});
  });
}).catch(() => {});       // the menu's links still work without sign-in
