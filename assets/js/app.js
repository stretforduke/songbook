// The song menu on phones, and home screen behaviour. Old-style JavaScript on purpose (old iPads).
(function () {
  function within(el, selector) { return el && el.closest ? el.closest(selector) : null; }

  function setMenu(bar, open) {
    bar.classList.toggle('open', open);
    bar.querySelector('.more').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  // the ⋯ button opens the menu; a tap anywhere outside it closes it again
  document.addEventListener('click', function (e) {
    var bar = document.querySelector('.song-bar');
    if (!bar || !bar.querySelector('.more')) return;
    if (within(e.target, '.more')) setMenu(bar, !bar.classList.contains('open'));
    else if (!within(e.target, '.song-menu')) setMenu(bar, false);
  });

  // Opened from an older iPhone's home screen, links would otherwise jump out into Safari
  if (window.navigator.standalone) {
    document.addEventListener('click', function (e) {
      var a = within(e.target, 'a[href]');
      if (!a || e.defaultPrevented || a.host !== location.host || a.hasAttribute('download')) return;
      e.preventDefault();
      location.href = a.href;
    });
  }
})();
