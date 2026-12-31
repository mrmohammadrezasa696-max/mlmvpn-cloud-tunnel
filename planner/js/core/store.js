/* Writing the planner to localStorage.

   The state is one object, so serialising it is not cheap: with a few
   hundred records the JSON string is hundreds of kilobytes. Typing in a
   text field used to pay that price on every single keystroke, which made
   the app feel sluggish while the user was writing.

   This module separates the two kinds of write:

     writeNow()  — the state changed in a way the user expects to be
                    durable right away (a task was ticked, a modal was
                    saved). It writes at once and reports failures, so the
                    quota warning still reaches the user.

     writeSoon() — the state changed while the user was still typing. It
                    schedules one write and collapses a burst of changes
                    into it. The pending write is flushed when the page is
                    hidden or closed, so nothing is ever lost.

   The module also owns the failure reporting, so every caller behaves the
   same way when the browser storage is full.
*/
(function () {
  'use strict';

  const KEY = 'yasi-planner-v3';
  const DELAY = 400;

  let timer = null;
  let pending = false;
  let lastError = null;

  function onQuotaFailure(error) {
    lastError = error;
    try { console.error('storage write failed', error); } catch (e) { /* ignore */ }
    try {
      if (typeof toast === 'function') {
        toast('ذخیره نشد — حافظه‌ی مرورگر پر است؛ یک بکاپ JSON بگیر');
      }
    } catch (e) { /* ignore */ }
  }

  /* The actual write. Returns true when the browser accepted it. */
  function writeNow() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    pending = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      lastError = null;
      return true;
    } catch (e) {
      onQuotaFailure(e);
      return false;
    }
  }

  /* Schedules a write. A burst of calls results in a single write. */
  function writeSoon() {
    pending = true;
    if (timer !== null) return;
    timer = setTimeout(function () {
      timer = null;
      if (!pending) return;
      pending = false;
      writeNow();
    }, DELAY);
  }

  /* Writes any pending change straight away. */
  function flush() {
    if (!pending) return false;
    return writeNow();
  }

  function hasPending() { return pending; }

  /* The page is going away: make sure the last keystroke is not lost. */
  function installFlushHooks() {
    if (typeof window === 'undefined') return;
    const handler = function () { flush(); };
    /* pagehide fires on mobile Safari and on tab close; beforeunload is the
       desktop fallback. visibilitychange covers the "switched to another
       tab" case, where the page is frozen rather than unloaded. */
    window.addEventListener('pagehide', handler);
    window.addEventListener('beforeunload', handler);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flush();
    });
  }

  installFlushHooks();

  window.PlannerStore = {
    writeNow: writeNow,
    writeSoon: writeSoon,
    flush: flush,
    hasPending: hasPending,
    lastError: function () { return lastError; },
    delay: DELAY,
  };
})();
