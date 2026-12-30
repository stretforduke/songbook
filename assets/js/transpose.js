// Change the key of the song on screen. Old-style JavaScript on purpose (old iPads).
(function () {
  var NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var PITCH = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  var shift = 0;

  function move(note, by) { return PITCH[note] === undefined ? note : NOTES[(PITCH[note] + by + 24) % 12]; }

  // every chord letter in a piece of chord text, leaving "N/C" (no chord) alone
  function moveText(text, by) {
    if (!by) return text;
    return text.replace(/\*/g, '').replace(/N\/C|[A-G][#b]?/g, function (m) { return m === 'N/C' ? m : move(m, by); });
  }

  function chords(by) {
    var strong = document.querySelectorAll('.song strong'), i, walker, node;
    for (i = 0; i < strong.length; i++) {
      walker = document.createTreeWalker(strong[i], NodeFilter.SHOW_TEXT, null, false);
      while ((node = walker.nextNode())) {
        if (node.original === undefined) node.original = node.nodeValue;
        node.nodeValue = moveText(node.original, by);
      }
    }
  }

  // the chord boxes: swap each picture, and hide any that end up the same as another
  function boxes(by) {
    var sets = document.querySelectorAll('.chords-side, .chords-end'), s, i, img, name, parts, seen;
    for (s = 0; s < sets.length; s++) {
      seen = {};
      var images = sets[s].getElementsByTagName('img');
      for (i = 0; i < images.length; i++) {
        img = images[i];
        if (!img.getAttribute('data-chord')) {
          img.setAttribute('data-chord', img.getAttribute('alt'));
          img.setAttribute('data-src', img.getAttribute('src'));
        }
        name = img.getAttribute('data-chord');
        parts = /^([A-G][#b]?)(.*?)\*?$/.exec(name);
        if (by && parts) {
          name = move(parts[1], by) + (parts[2] === 'sus' ? 'sus4' : parts[2]);
          img.setAttribute('src', img.getAttribute('data-src').replace(/[^\/]*$/, '') +
            name.replace(/#/g, 'sharp').replace(/\+/g, 'plus') + '.svg');
        } else {
          img.setAttribute('src', img.getAttribute('data-src'));
        }
        img.setAttribute('alt', name);
        img.hidden = !!by && !!seen[name];
        seen[name] = true;
      }
      order(sets[s], !!by);
    }
  }

  // alphabetical in a new key; otherwise as the page first had them
  function order(set, changed) {
    var list = [].slice.call(set.getElementsByTagName('img')), i;
    for (i = 0; i < list.length; i++) {
      if (!list[i].getAttribute('data-place')) list[i].setAttribute('data-place', i);
    }
    list.sort(function (a, b) {
      var x = a.alt, y = b.alt;
      if (!changed || x === y) return a.getAttribute('data-place') - b.getAttribute('data-place');
      return x < y ? -1 : 1;
    });
    for (i = 0; i < list.length; i++) set.appendChild(list[i]);
  }

  function label() {
    var box = document.querySelector('.key-change'), badge = document.querySelector('.key-badge');
    if (!box) return;
    var text = shift ? 'Key ' + (shift > 0 ? '+' : '\u2212') + Math.abs(shift) : '';
    if (badge) badge.textContent = text;                 // phones show the key beside the title
    box.querySelector('.key-now').textContent = text || 'Key';
    box.classList.toggle('shifted', !!shift);
  }

  window.keyShift = function () { return shift; };

  // by: semitones from the song as written, from -5 to 6
  window.setKey = function (by) {
    shift = ((by % 12) + 12) % 12;
    if (shift > 6) shift -= 12;
    chords(shift);
    boxes(shift);
    label();
    if (window.fitSong) window.fitSong();
  };

  document.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('.key-change button');
    if (!button) return;
    var step = Number(button.getAttribute('data-step'));
    window.setKey(step ? shift + step : 0);
  });
})();
