// Show a song page in a frame, and keep trying if it does not arrive
const WAITS = [8000, 15000, 30000];
export default function songFrame(frame, ready) {
  let target = null, timer = null;

  function page() {                                   // the wanted page, once it is readable
    try {
      const w = frame.contentWindow;
      return w.location.pathname === target && w.document.readyState !== 'loading'
        && w.document.getElementById('flow') ? w.document : null;
    } catch (e) { return null; }                      // the browser's own error page
  }
  function stop() { clearInterval(timer); timer = null; target = null; }
  function attempt(n) {
    clearInterval(timer);
    const started = Date.now();
    if (!page()) frame.contentWindow.location.replace(target);
    timer = setInterval(() => {
      const doc = page();
      if (doc) { clearInterval(timer); timer = null; ready(doc); }
      else if (Date.now() - started > WAITS[Math.min(n, WAITS.length - 1)]) attempt(n + 1);
    }, 100);
  }
  return {
    stop,
    show(url) {
      if (url === target && (timer || page())) return;
      target = url;
      attempt(0);
    }
  };
}
