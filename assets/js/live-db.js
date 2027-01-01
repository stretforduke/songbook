// The only file that talks to Firebase. These settings are public by design:
// who may change the song is controlled by the database rules in the Firebase console.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getDatabase, ref, onValue, get, set, update, serverTimestamp, goOffline, goOnline } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const DB_URL = 'https://stretford-uke-songbook-default-rtdb.europe-west1.firebasedatabase.app';
const app = initializeApp({
  apiKey: 'AIzaSyAcSHfdtLraxKkIS0gnyN3-2Gpx_2n1iII',
  authDomain: 'stretford-uke-songbook.firebaseapp.com',
  databaseURL: DB_URL,
  projectId: 'stretford-uke-songbook',
  appId: '1:138298028107:web:69ba152ce2dc2ba7601dce'
});
const db = getDatabase(app);
const MAX_AGE = 4 * 60 * 60 * 1000;   // last week's song is not shown at this week's jam
const CHECK_EVERY = 15000;            // how often to check that nothing has been missed

// The database's clock, so a device with the wrong time still follows
let offset = 0;
export const serverNow = () => Date.now() + offset;

let latest = null, heard = 0, pending = 0, listener = null;
const key = v => v ? `${v.song}@${v.at}:${v.shift || 0}` : '';
const semitones = v => Number.isInteger(v.shift) && Math.abs(v.shift) <= 6 ? v.shift : 0;
function apply(v) {
  latest = v;
  const ok = v && /^[a-z0-9-]+$/.test(v.song) && serverNow() - v.at < MAX_AGE;
  if (listener) listener(ok ? v.song : null, ok ? v.at : null, ok ? semitones(v) : 0);
}

// The library can wait up to 5 minutes between tries, and a sleeping iPad can leave a
// connection that looks alive but is dead. This drops it and connects again straight away.
let reconnected = 0;
function reconnect() {
  if (Date.now() - reconnected < 10000) return;   // give the last attempt a chance
  reconnected = Date.now();
  goOffline(db);
  goOnline(db);
}

// Safety net: ask for the current song with an ordinary web request
async function check() {
  if (!listener || pending || document.visibilityState !== 'visible') return;
  const before = heard;
  try {
    const res = await fetch(`${DB_URL}/live.json`,
      { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
    if (!res.ok) return;
    const v = await res.json();
    if (heard !== before || pending || key(v) === key(latest)) return;
    apply(v);          // the live connection missed this change
    reconnect();
  } catch (e) { /* no network: try again next time */ }
}
function wake() {
  if (document.visibilityState !== 'visible') return;
  reconnect();
  check();
}

// done(slug or null, time it was chosen, key change in semitones) on every change; fail() if the database refuses
export function watchSong(done, fail) {
  listener = done;
  onValue(ref(db, 'live'), snap => { heard++; apply(snap.val()); }, fail);
  onValue(ref(db, '.info/serverTimeOffset'), snap => {
    offset = snap.val() || 0;
    if (heard) apply(latest);
  });
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', e => { if (e.persisted) wake(); });
  setInterval(check, CHECK_EVERY);
}
// done(false) only if the connection stays down, so a quick reconnect is not announced
export function watchConnection(done) {
  let timer;
  onValue(ref(db, '.info/connected'), snap => {
    clearTimeout(timer);
    if (snap.val() === true) done(true);
    else timer = setTimeout(() => done(false), 4000);
  });
}

export const sending = () => pending > 0;
// slow() is called if the change has not reached the database after a few seconds.
// It is kept and sent when the connection returns.
function write(value, slow) {
  pending++;
  const timer = setTimeout(() => { reconnect(); if (slow) slow(); }, 4000);
  return set(ref(db, 'live'), value)
    .finally(() => { pending--; clearTimeout(timer); });
}

export function showSong(slug, slow) {
  return write(slug ? { song: slug, at: serverTimestamp() } : null, slow);
}
// Change key for everyone. The time the song was chosen stays the same, so it is not a new play.
export function showKey(song, at, shift, slow) {
  return write(shift ? { song, at, shift } : { song, at }, slow);
}

// The play log: one entry per song played, named by the time it was chosen
export function watchPlays(done, fail) {
  return onValue(ref(db, 'plays'), snap => done(snap.val() || {}), fail);
}
export function recordPlay(song, at) {
  return set(ref(db, `plays/${at}`), { song, at });
}

// Song requests and issue reports, sent by anyone (send.js) and read only by leaders
export function watchFeedback(done, fail) {
  return onValue(ref(db, 'feedback'), snap => done(snap.val() || {}), fail);
}
export function markDone(id, done) {
  return update(ref(db, `feedback/${id}`), { done });
}

// Sign-in code is only downloaded on the leader page
export async function leaderAuth() {
  const a = await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js');
  const auth = a.getAuth(app);
  return {
    watch: done => a.onAuthStateChanged(auth, done),
    signIn: () => a.signInWithPopup(auth, new a.GoogleAuthProvider()),
    signOut: () => a.signOut(auth)
  };
}

// Gig set lists: anyone may read them (the PDF action does), only leaders may change them
export function watchGigs(done, fail) {
  return onValue(ref(db, 'gigs'), snap => done(snap.val() || {}), fail);
}
export function saveGig(id, gig) {
  return set(ref(db, `gigs/${id}`), { ...gig, at: serverTimestamp() });
}
export function deleteGig(id) {
  return set(ref(db, `gigs/${id}`), null);
}

// The token that starts the publish actions. It is typed into the Firebase console and only leaders can read it.
export async function githubToken() {
  return (await get(ref(db, 'secrets/github'))).val();
}
