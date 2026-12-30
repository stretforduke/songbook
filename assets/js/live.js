// Player screen: asks which song the leader has chosen and puts it on this page.
// Some players have old iPads, so this is deliberately old-style JavaScript (iOS 9):
// no modules, arrow functions, fetch or Firebase library. Keep it that way.
(function () {
  var DB = 'https://stretford-uke-songbook-default-rtdb.europe-west1.firebasedatabase.app/live.json';
  var EVERY = 2500;                      // how often to ask, in milliseconds
  var MAX_AGE = 4 * 60 * 60 * 1000;      // last week's song is not shown at this week's jam

  var body = document.body, base = body.getAttribute('data-base'),
      stage = document.getElementById('stage'), wait = document.getElementById('wait'),
      offline = document.getElementById('offline'), awake = document.getElementById('awake');
  var shown = null, want = null, shownKey = 0, wantKey = 0, loading = null, asking = 0, failures = 0, offset = 0;

  try { sessionStorage.setItem('jam', '1'); } catch (e) {}   // other pages offer the way back

  function request(method, url, done) {
    var x = new XMLHttpRequest();
    x.open(method, url);
    x.timeout = 8000;
    x.onreadystatechange = function () {
      if (x.readyState === 4) done(x.status === 200 ? x : null);
    };
    x.send();
  }

  function waiting() {
    shown = null;
    stage.innerHTML = '';
    body.className = 'live waiting';
    body.style.height = '';
    wait.hidden = false;
  }

  function place(slug, html) {
    var from = html.indexOf('<header class="song-bar">'), to = html.indexOf('<script', from);
    if (from < 0 || to < 0) return;                  // not a song page: try again next time
    stage.innerHTML = html.slice(from, to);
    shown = slug;
    wait.hidden = true;
    body.className = 'live song-view';
    window.scrollTo(0, 0);
    var images = stage.getElementsByTagName('img'), i;
    for (i = 0; i < images.length; i++) images[i].onload = window.fitSong;
    shownKey = wantKey;
    window.setKey(wantKey);                          // also fits the song to the screen
  }

  function render() {
    if (window.reporting) {                          // someone is reporting an issue: hold this song
      if (want !== shown) window.jamMoved();
      return;
    }
    if (!want) { loading = null; if (shown) waiting(); return; }
    if (want === shown) {
      if (shownKey !== wantKey) window.setKey(shownKey = wantKey);
      return;
    }
    if (want === loading) return;
    var slug = loading = want;
    request('GET', base + '/songs/' + slug + '/', function (x) {
      if (loading !== slug) return;                  // the leader has moved on
      loading = null;
      if (x && want === slug && !window.reporting) place(slug, x.responseText);
    });
  }

  function ask() {
    if (document.hidden || Date.now() - asking < 9000) return;
    asking = Date.now();
    request('GET', DB, function (x) {
      asking = 0;
      var v = null;
      try { if (x) v = JSON.parse(x.responseText); else throw 0; }
      catch (e) { if (++failures >= 3) offline.hidden = false; return; }
      failures = 0;
      offline.hidden = true;
      var current = v && /^[a-z0-9-]+$/.test(v.song) && Date.now() + offset - v.at < MAX_AGE;
      want = current ? v.song : null;
      wantKey = current && typeof v.shift === 'number' && Math.abs(v.shift) <= 6 ? v.shift | 0 : 0;
      render();
    });
  }
  function wake() { asking = 0; ask(); }

  // Use the web server's clock, so an iPad with the wrong time still follows
  request('HEAD', location.pathname, function (x) {
    var date = x && Date.parse(x.getResponseHeader('Date'));
    if (date) offset = date - Date.now();
    wake();
  });
  setInterval(ask, EVERY);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', wake);

  // Stop the screen sleeping, where the browser can (newer devices only)
  var lock = null;
  function keepAwake() {
    if (lock || !navigator.wakeLock || document.hidden) return;
    lock = true;
    navigator.wakeLock.request('screen').then(function (l) {
      lock = l;
      awake.hidden = true;
      l.addEventListener('release', function () { lock = null; });
    }, function () { lock = null; awake.hidden = false; });
  }
  document.addEventListener('click', keepAwake);
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();
})();
