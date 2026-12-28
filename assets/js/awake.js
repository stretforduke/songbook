// Stop the iPad going to sleep mid-song. `button` is shown if the browser wants a tap first.
let lock = null;
export default function keepAwake(button) {
  async function request() {
    if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      button.hidden = true;
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { button.hidden = false; }
  }
  document.addEventListener('click', request);
  document.addEventListener('visibilitychange', request);
  request();
}
