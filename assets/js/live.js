// Player screen: the songbook in a frame, turned to whatever the leader has chosen.
// The frame keeps the connection (and the screen) alive while songs change.
import { watchSong, watchConnection } from './live-db.js';

const root = document.getElementById('live'), frame = document.getElementById('frame'),
      wait = document.getElementById('wait'), follow = document.getElementById('follow'),
      offline = document.getElementById('offline'), awake = document.getElementById('awake');
const base = root.dataset.base;                       // "/songbook"
let leader = null, browsing = false, lock = null;

const path = slug => `${base}/songs/${slug}/`;
const current = () => { try { return frame.contentWindow.location.pathname; } catch (e) { return ''; } };

function show(url) {
  frame.hidden = false; wait.hidden = true;
  if (current() !== url) frame.contentWindow.location.replace(url);
}
function update() {
  if (!browsing) {
    if (leader) show(path(leader));
    else { frame.hidden = true; wait.hidden = false; }
  }
  follow.hidden = !browsing;
  follow.textContent = leader ? 'Follow the leader' : 'Back to waiting';
}

watchSong(slug => {
  const changed = slug !== leader;
  leader = slug;
  if (changed || !browsing) update();
}, () => { offline.hidden = false; offline.textContent = 'Cannot reach the leader'; });
watchConnection(ok => { offline.hidden = ok; });

// Using the songbook's own links means "I am looking around for myself"
frame.addEventListener('load', () => {
  const at = current();
  if (!at || at === 'blank') return;
  if (leader && at === path(leader)) browsing = false;
  else if (!frame.hidden) browsing = true;
  follow.hidden = !browsing;
});
follow.addEventListener('click', () => { browsing = false; update(); });
document.getElementById('browse').addEventListener('click', () => {
  browsing = true; show(base + '/'); update();
});

// Stop the iPad going to sleep mid-song
async function keepAwake() {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    lock = await navigator.wakeLock.request('screen');
    awake.hidden = true;
    lock.addEventListener('release', () => { lock = null; });
  } catch (e) { awake.hidden = false; }          // some browsers want a tap first
}
awake.addEventListener('click', keepAwake);
wait.addEventListener('click', keepAwake);
document.addEventListener('visibilitychange', () => { if (!lock) keepAwake(); });
keepAwake();
