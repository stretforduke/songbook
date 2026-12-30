// Someone who left the jam page to look around gets a button back to it. Old-style JavaScript on purpose.
(function () {
  var me = document.querySelector('script[data-live]');
  if (document.querySelector('.jam-banner')) return;   // the song list has its own
  try {
    if (window.top !== window || !sessionStorage.getItem('jam')) return;
  } catch (e) { return; }
  var a = document.createElement('a');
  a.className = 'back-to-jam';
  a.href = me.getAttribute('data-live');
  a.textContent = 'Join the jam';
  document.body.appendChild(a);
})();
