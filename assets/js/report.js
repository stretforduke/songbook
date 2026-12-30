// "Report an issue" on a song: tap the lines that are wrong, say what is wrong, send.
// Used on song pages and on the live page. Old-style JavaScript on purpose (old iPads).
(function () {
  var KINDS = ['Wrong chord', 'Wrong words', 'Chord in wrong place', 'Layout', 'Something else'];
  var IDLE = 3 * 60 * 1000;     // a report left open is dropped, so a jam screen is not held for ever
  var small = window.matchMedia('(max-width:699px),(max-height:499px)');
  var bar = null, panel = null, pop = null, song = null, timer, moved = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(text, cls, click) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', function (e) { e.stopPropagation(); click(b); });
    return b;
  }
  function remove(e) { if (e && e.parentNode) e.parentNode.removeChild(e); }
  function text(selector) {
    var e = document.querySelector(selector);
    return e ? e.textContent : '';
  }

  // Give each line of the song its own element, once, so that it can be tapped.
  // The pieces are moved rather than copied, so changing key still works afterwards.
  function mark() {
    var blocks = document.querySelectorAll('.song p, .song li, .song h2, .song h3, .song tr'), i;
    for (i = 0; i < blocks.length; i++) wrap(blocks[i]);
  }
  function wrap(block) {
    if (block.getAttribute('data-marked')) return;
    block.setAttribute('data-marked', '1');
    if (block.tagName === 'TR') { block.className += ' ln'; return; }
    var lines = [[]], nodes = [].slice.call(block.childNodes);
    nodes.forEach(function (node) {
      if (node.nodeType !== 3) { lines[lines.length - 1].push(node); return; }
      node.nodeValue.split('\n').forEach(function (part, i) {
        if (i) lines.push([]);
        if (part) lines[lines.length - 1].push(document.createTextNode(part));
      });
    });
    block.textContent = '';
    lines.forEach(function (line, i) {
      if (i) block.appendChild(document.createTextNode('\n'));
      var span = el('span', 'ln');
      line.forEach(function (node) { span.appendChild(node); });
      if (span.textContent.trim()) block.appendChild(span);
    });
  }
  function picked() { return [].slice.call(document.querySelectorAll('.song .ln.on')); }
  function quoted() {
    return picked().map(function (line) { return line.textContent.trim(); }).join('\n').slice(0, 800);
  }

  function rest() { clearTimeout(timer); timer = setTimeout(close, IDLE); }

  function close() {
    clearTimeout(timer);
    remove(bar); remove(panel);
    bar = panel = song = null;
    moved = false;
    picked().forEach(function (line) { line.classList.remove('on'); });
    document.body.classList.remove('reporting');
    document.body.classList.remove('picking');
    window.reporting = false;
  }

  function start(slug) {
    close();
    song = {
      slug: slug,
      number: Number(text('.song-bar .num')),
      title: text('.song-bar .line.first').replace(text('.song-bar .num'), '').trim()
    };
    window.reporting = true;           // the live page waits while this is open
    document.body.classList.add('reporting');
    mark();
    pickLines();
    rest();
  }

  // Step 1: which lines?
  function pickLines() {
    remove(panel); panel = null;
    document.body.classList.add('picking');
    drawBar();
  }
  function drawBar() {
    remove(bar);
    var n = picked().length;
    bar = el('div', 'report-bar');
    bar.appendChild(el('span', '', moved ? 'The leader has moved on. Finish or cancel to follow.'
      : n ? n + (n === 1 ? ' line' : ' lines') + ' picked' : 'Tap the line that’s wrong'));
    if (!n) bar.appendChild(button('Whole song', '', details));
    bar.appendChild(button('Cancel', '', close));
    if (n) bar.appendChild(button('Next', 'go', details));
    document.body.appendChild(bar);
  }

  // Step 2: what is wrong with them?
  function details() {
    var kind = '', lines = quoted();
    remove(bar); bar = null;
    document.body.classList.remove('picking');
    panel = el('div', 'report-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Report an issue');
    panel.appendChild(el('h2', '', 'Report an issue · ' + song.number + ' ' + song.title));
    panel.appendChild(el('p', 'quote', lines || 'The whole song'));
    var chips = el('div', 'chips'), note = el('textarea'), name = el('input'),
        status = el('p', 'status', moved ? 'The leader has moved on. Send or cancel to follow.' : ''),
        acts = el('div', 'acts'), send;
    KINDS.forEach(function (label) {
      chips.appendChild(button(label, '', function (b) {
        var all = chips.getElementsByTagName('button'), i;
        for (i = 0; i < all.length; i++) all[i].classList.remove('on');
        b.classList.add('on');
        kind = label;
        send.disabled = false;
      }));
    });
    note.rows = 2; note.maxLength = 500; note.placeholder = 'What should it be? (optional)';
    name.maxLength = 60; name.placeholder = 'Your name (optional)';
    send = button('Send report', 'send', function () {
      var item = { type: 'report', song: song.slug, number: song.number, title: song.title.slice(0, 100), kind: kind };
      if (lines) item.lines = lines;
      if (note.value.trim()) item.note = note.value.trim();
      if (name.value.trim()) item.name = name.value.trim();
      if (lines && window.keyShift && window.keyShift()) item.shift = window.keyShift();
      send.disabled = true;
      status.textContent = 'Sending…';
      var mine = panel;
      window.sendFeedback(item, function (ok) {
        if (panel !== mine) return;          // cancelled meanwhile
        if (!ok) {
          send.disabled = false;
          status.textContent = 'Not sent. Check your connection and try again.';
          return;
        }
        panel.textContent = '';
        panel.appendChild(el('h2', '', 'Thanks, report sent.'));
        var done = el('div', 'acts');
        done.appendChild(button('OK', 'send', close));
        panel.appendChild(done);
        clearTimeout(timer);
        timer = setTimeout(close, 4000);
      });
    });
    send.disabled = true;
    acts.appendChild(button('Cancel', '', close));
    acts.appendChild(send);
    [chips, note, name, status, acts].forEach(function (part) { panel.appendChild(part); });
    panel.addEventListener('input', rest);
    document.body.appendChild(panel);
    rest();
  }

  // The live page calls this when the leader changes song during a report
  window.jamMoved = function () {
    if (moved) return;
    moved = true;
    if (bar) drawBar();
    else if (panel && panel.querySelector('.status')) panel.querySelector('.status').textContent = 'The leader has moved on. Send or cancel to follow.';
  };

  // On tablets the "?" offers instructions or a report. On phones the report is in the "⋯" menu.
  function choose(help) {
    var report = document.querySelector('.song-menu .report'), box = help.getBoundingClientRect(),
        link = el('a', '', 'Instructions');
    link.href = help.getAttribute('href');
    pop = el('div', 'help-pop');
    pop.appendChild(link);
    pop.appendChild(button('Report an issue', '', function () {
      remove(pop); pop = null;
      start(report.getAttribute('data-song'));
    }));
    pop.style.top = (box.bottom + (window.pageYOffset || 0) + 6) + 'px';
    pop.style.right = Math.max(6, document.documentElement.clientWidth - box.right) + 'px';
    document.body.appendChild(pop);
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var help = e.target.closest('.song-bar .help'), report = e.target.closest('.song-menu .report'),
        line = e.target.closest('.song .ln'), open = pop;
    if (open && !e.target.closest('.help-pop')) { remove(open); pop = null; }
    if (help && !small.matches) {
      e.preventDefault();
      if (!open) choose(help);
    } else if (report) {
      var header = document.querySelector('.song-bar');
      header.classList.remove('open');
      start(report.getAttribute('data-song'));
    } else if (line && document.body.classList.contains('picking')) {
      line.classList.toggle('on');
      drawBar();
      rest();
    }
  });
})();
