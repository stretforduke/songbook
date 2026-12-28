// Player screen: the songbook in a frame, turned to whatever the leader has chosen.
// The frame keeps the connection (and the screen) alive while songs change.
import { watchSong, watchConnection } from './live-db.js';
import keepAwake from './awake.js';

const root = document.getElementById('live'), frame = document.getElementById('frame'),
      wait = document.getElementById('wait'), follow = document.getElementById('follow'),
      offline = document.getElementById('offline'), awake = document.getElementById('awake');
const base = root.dataset.base;                       // "/songbook"
let leader = null, browsing = false;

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

keepAwake(awake);
