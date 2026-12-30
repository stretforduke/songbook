// The song request form. Old-style JavaScript on purpose (old iPads).
(function () {
  function $(id) { return document.getElementById(id); }
  var title = $('r-title'), artist = $('r-artist'), name = $('r-name'), have = $('have'), button = $('r-send');

  function plain(t) { return t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, ''); }

  // point out songs that are already in the book
  function check() {
    var t = plain(title.value), found = [];
    if (t.length > 1) window.SONGS.forEach(function (s) {
      var n = plain(s[1]);
      if (found.length < 3 && (n === t || (t.length > 3 && n.indexOf(t) === 0))) found.push(s);
    });
    have.textContent = '';
    found.forEach(function (s) {
      var a = document.createElement('a');
      a.className = 'have';
      a.href = s[3];
      a.textContent = 'Already in the book: ' + s[0] + ' ' + s[1] + ' – ' + s[2] + ' ›';
      have.appendChild(a);
    });
  }
  title.addEventListener('input', check);

  $('ask').addEventListener('submit', function (e) {
    e.preventDefault();
    var item = { type: 'request', title: title.value.trim(), artist: artist.value.trim() };
    if (!item.title || !item.artist) { $('r-status').textContent = 'Please give the song title and the artist.'; return; }
    if (name.value.trim()) item.name = name.value.trim();
    button.disabled = true;
    $('r-status').textContent = 'Sending…';
    window.sendFeedback(item, function (ok) {
      button.disabled = false;
      $('r-status').textContent = ok ? '' : 'Not sent. Check your connection and try again.';
      if (!ok) return;
      $('r-what').textContent = item.title + ' – ' + item.artist;
      $('ask').hidden = true;
      $('sent').hidden = false;
    });
  });

  // a search that found nothing sends what was typed
  var from = /[?&]title=([^&]*)/.exec(location.search);
  if (from) { title.value = decodeURIComponent(from[1].replace(/\+/g, ' ')).slice(0, 100); check(); }
})();
