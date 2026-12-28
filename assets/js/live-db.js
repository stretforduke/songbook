// The only file that talks to Firebase. These settings are public by design:
// who may change the song is controlled by the database rules in the Firebase console.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getDatabase, ref, onValue, set, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const app = initializeApp({
  apiKey: 'AIzaSyAcSHfdtLraxKkIS0gnyN3-2Gpx_2n1iII',
  authDomain: 'stretford-uke-songbook.firebaseapp.com',
  databaseURL: 'https://stretford-uke-songbook-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'stretford-uke-songbook',
  appId: '1:138298028107:web:69ba152ce2dc2ba7601dce'
});
const db = getDatabase(app);
const MAX_AGE = 4 * 60 * 60 * 1000;   // last week's song is not shown at this week's jam

// done(slug or null) on every change; fail() if the database refuses
export function watchSong(done, fail) {
  onValue(ref(db, 'live'), snap => {
    const v = snap.val();
    const ok = v && /^[a-z0-9-]+$/.test(v.song) && Date.now() - v.at < MAX_AGE;
    done(ok ? v.song : null);
  }, fail);
}
export function watchConnection(done) {
  onValue(ref(db, '.info/connected'), snap => done(snap.val() === true));
}
export function showSong(slug) {
  return set(ref(db, 'live'), slug ? { song: slug, at: serverTimestamp() } : null);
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
