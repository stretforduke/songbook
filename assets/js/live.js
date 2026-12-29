// Player screen: the songbook in a frame, turned to whatever the leader has chosen.
// The frame keeps the connection (and the screen) alive while songs change.
import { watchSong, watchConnection } from './live-db.js';
import songFrame from './frame.js';
import keepAwake from './awake.js';

window.started = true;
const root = document.getElementById('live'), frame = document.getElementById('frame'),
      wait = document.getElementById('wait'), follow = document.getElementById('follow'),
      offline = document.getElementById('offline'), awake = document.getElementById('awake');
const base = root.dataset.base;                       // "/songbook"
let leader = null, browsing = false;

const path = slug => `${base}/songs/${slug}/`;
const loader = songFrame(frame, hook);

function update() {
  if (!browsing) {
    frame.hidden = !leader;
    wait.hidden = !!leader;
    if (leader) loader.show(path(leader));
    else loader.stop();
  }
  follow.hidden = !browsing;
  follow.textContent = leader ? 'Follow the leader' : 'Back to waiting';
}
function wander() {
  browsing = true;
  loader.stop();
  update();
}
// Only the player's own taps on links mean "I am looking around for myself"
function hook(doc) {
  if (doc.hooked) return;
  doc.hooked = true;
  doc.addEventListener('click', e => { if (e.target.closest('a[href]')) wander(); }, true);
  doc.addEventListener('submit', wander, true);
}
frame.addEventListener('load', () => {
  let doc, at;
  try { doc = frame.contentDocument; at = frame.contentWindow.location.pathname; } catch (e) { return; }
  if (!doc) return;
  hook(doc);
  if (browsing && leader && at === path(leader)) { browsing = false; update(); }
});

watchSong(slug => {
  leader = slug;
  update();
}, () => { offline.hidden = false; offline.textContent = 'Cannot reach the leader'; });
watchConnection(ok => { offline.hidden = ok; });

follow.addEventListener('click', () => { browsing = false; update(); });
document.getElementById('browse').addEventListener('click', () => {
  wander();
  frame.hidden = false; wait.hidden = true;
  frame.contentWindow.location.replace(base + '/');
});

keepAwake(awake);
