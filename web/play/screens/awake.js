/* Keeps the phone's screen on while a game is open. Silent where the phone cannot or will not. */
const kept = new WeakSet();

export function keepAwake(shell, doc = document, nav = globalThis.navigator) {
  const api = nav?.wakeLock;
  if (!api?.request || kept.has(shell)) return;
  kept.add(shell);
  let lock = null, pending = false, done = false;
  const release = held => { try { held?.release()?.catch?.(() => {}); } catch { /* already gone */ } };
  /* The phone drops the lock when the page is hidden, so it is asked for again on return. */
  async function take() {
    if (done || pending || doc.visibilityState === 'hidden' || (lock && !lock.released)) return;
    pending = true;
    try {
      const next = await api.request('screen');
      if (done) release(next);
      else lock = next;
    } catch { /* refused, for example on low battery */ }
    pending = false;
  }
  doc.addEventListener?.('visibilitychange', take);
  shell.onCleanup(() => {
    done = true;
    doc.removeEventListener?.('visibilitychange', take);
    release(lock);
    lock = null;
  });
  take();
}
