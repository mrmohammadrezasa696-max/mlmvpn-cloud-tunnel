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

  /* The last value this tab wrote. Used to notice that another tab has
     changed the stored state in the meantime. */
  let lastWritten = null;

  /* Merges two versions of the state.

     `stored` is what the other tab wrote and `local` is what this tab is
     holding. Every list of records is merged by id: a record that only
     one side knows about is kept, and a record that both sides have keeps
     the local copy, because that is the one the user just changed. */
  function mergeStates(stored, local) {
    const out = {};
    Object.keys(stored || {}).forEach(function (key) { out[key] = stored[key]; });
    Object.keys(local || {}).forEach(function (key) {
      const mine = local[key];
      const theirs = out[key];
      if (!Array.isArray(mine) || !Array.isArray(theirs)) {
        out[key] = mine;
        return;
      }
      const seen = new Set();
      const merged = [];
      mine.forEach(function (row) {
        const id = row && typeof row === 'object' ? row.id : null;
        if (id !== null && id !== undefined) seen.add(String(id));
        merged.push(row);
      });
      theirs.forEach(function (row) {
        const id = row && typeof row === 'object' ? row.id : null;
        if (id === null || id === undefined) { merged.push(row); return; }
        if (seen.has(String(id))) return;
        seen.add(String(id));
        merged.push(row);
      });
      out[key] = merged;
    });
    return out;
  }

  /* Reloads the stored state when another tab has changed it.

     The planner keeps everything in localStorage, so two tabs of the same
     app share one copy of the data. Without this, whichever tab wrote
     last simply replaced the other one, and a task added in one tab could
     disappear. The stored state is read again and the in-memory state is
     refreshed from it before anything is written back. */
  function refreshFromStorage() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null || raw === lastWritten) return false;
      const stored = JSON.parse(raw);
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return false;
      if (typeof normalizeState === 'function' && typeof stripDemoData === 'function') {
        const fresh = stripDemoData(normalizeState(stored));
        if (typeof S !== 'undefined') {
          /* The records of this tab that the other tab has never seen are
             merged in, so a change made here is not lost. A record that
             exists in both places keeps the newer copy — the one this tab
             is holding, because that is the one the user just changed. */
          const before = S;
          const merged = mergeStates(fresh, before);
          Object.keys(S).forEach(function (key) { delete S[key]; });
          Object.keys(merged).forEach(function (key) { S[key] = merged[key]; });
        }
      }
      lastWritten = raw;
      try { if (typeof invalidateTaskIndex === 'function') invalidateTaskIndex(); } catch (e) { /* ignore */ }
      try { if (typeof invalidateHist === 'function') invalidateHist(); } catch (e) { /* ignore */ }
      return true;
    } catch (e) {
      return false;
    }
  }

  /* The actual write. Returns true when the browser accepted it. */
  function writeNow() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    pending = false;
    try {
      /* Another tab may have written since the last save. Reading the
         stored state first keeps that change instead of overwriting it. */
      refreshFromStorage();
      const payload = JSON.stringify(S);
      lastWritten = payload;
      localStorage.setItem(KEY, payload);
      lastError = null;
      return true;
    } catch (e) {
      onQuotaFailure(e);
      return false;
    }
  }

  /* Another tab wrote to the same storage. The state in this tab is
     brought up to date so the two tabs do not fight over the data. */
  function onStorageChange(event) {
    if (!event || event.key !== KEY) return;
    if (!refreshFromStorage()) return;
    /* The rows the other tab wrote are new to this one, so what the
       motion layer remembers is forgotten. Otherwise every row would
       look as though it had just arrived. */
    try { if (window.ContentMotion) window.ContentMotion.reset(); } catch (e) { /* ignore */ }
    try {
      if (typeof renderCurrent === 'function') renderCurrent();
      else if (typeof renderAll === 'function') renderAll();
    } catch (e) { /* ignore */ }
  }
  try {
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('storage', onStorageChange);
    }
  } catch (e) { /* ignore */ }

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
    refreshFromStorage: refreshFromStorage,
    flush: flush,
    hasPending: hasPending,
    lastError: function () { return lastError; },
    delay: DELAY,
  };
})();
