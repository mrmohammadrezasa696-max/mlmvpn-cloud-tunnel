/* Accessibility for dialogs and transient messages.

   The app opens its dialogs by adding an `open` class to a `.overlay`
   element. Rather than touching the thirty-odd call sites, a single
   MutationObserver watches the class attribute and keeps the accessibility
   state in sync:

     · the open overlay becomes a `role="dialog"` with `aria-modal="true"`
       and is pointed at its own title via `aria-labelledby`
     · every other overlay is hidden from assistive technology, so a screen
       reader only ever sees the dialog the user is actually working in
     · focus moves into the dialog and is trapped there while it is open
     · focus returns to whatever opened it when the dialog closes

   The toast region is a `role="status"` live region so messages are read
   out when they appear.
*/
(function () {
  'use strict';

  const OVERLAY_SELECTOR = '.overlay';
  const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  let observer = null;
  let openDialog = null;
  let restoreFocusTo = null;
  const labelIds = new WeakMap();

  /* Builds a readable label for a dialog that has no visible title. */
  function fallbackLabel(el) {
    const existing = el.getAttribute('aria-label');
    if (existing && existing.trim()) return existing.trim();
    return 'پنجره';
  }

  /* Finds the element that names the dialog: the `.mtitle` heading of the
     overlay, or an existing aria-label. The title element gets an id so
     `aria-labelledby` can point at it. */
  function resolveLabel(el) {
    const cached = labelIds.get(el);
    if (cached && cached.isConnected) return cached;

    let target = el.querySelector('.mtitle');
    if (!target) {
      /* Some dialogs build their title in JavaScript. Fall back to the first
         heading inside the dialog. */
      target = el.querySelector('h1, h2, h3, h4');
    }

    if (!target) {
      el.setAttribute('aria-label', fallbackLabel(el));
      return null;
    }

    if (!target.id) {
      const base = (el.id || 'dialog') + '-title';
      let id = base;
      let n = 2;
      while (document.getElementById(id)) { id = base + '-' + n; n += 1; }
      target.id = id;
    }

    labelIds.set(el, target);
    el.setAttribute('aria-labelledby', target.id);
    return target;
  }

  function focusableIn(el) {
    return Array.prototype.filter.call(
      el.querySelectorAll(FOCUSABLE),
      function (node) {
        if (node.hasAttribute('disabled')) return false;
        if (node.getAttribute('aria-hidden') === 'true') return false;
        if (node.closest('[aria-hidden="true"]')) return false;
        /* offsetParent is null for display:none; jsdom reports 0 for both
           so the check is skipped when layout is unavailable. */
        if (node.offsetParent === null && node.getClientRects().length === 0) {
          const style = window.getComputedStyle ? window.getComputedStyle(node) : null;
          if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
        }
        return true;
      }
    );
  }

  function markDialog(el) {
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    resolveLabel(el);
  }

  function unmarkDialog(el) {
    if (el.getAttribute('role') === 'dialog') el.removeAttribute('role');
    if (el.getAttribute('aria-modal') === 'true') el.removeAttribute('aria-modal');
    /* The label may be supplied by JavaScript, so only drop ours. */
    if (el.getAttribute('aria-labelledby')) el.removeAttribute('aria-labelledby');
    if (el.getAttribute('aria-label') === 'پنجره') el.removeAttribute('aria-label');
  }

  /* Hides every overlay that is not the open one. */
  function syncHiddenOverlays(open) {
    const overlays = document.querySelectorAll(OVERLAY_SELECTOR);
    for (let i = 0; i < overlays.length; i += 1) {
      const el = overlays[i];
      if (el === open) {
        el.removeAttribute('aria-hidden');
        continue;
      }
      if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'true');
    }
  }

  function onOpen(el) {
    if (openDialog === el) return;
    const previous = openDialog;

    if (previous && previous !== el) {
      unmarkDialog(previous);
      previous.removeAttribute('aria-hidden');
    }

    markDialog(el);
    syncHiddenOverlays(el);

    /* Remember where focus came from so it can go back on close. */
    if (previous !== el && !restoreFocusTo) {
      const active = document.activeElement;
      if (active && active !== document.body && !el.contains(active)) {
        restoreFocusTo = active;
      }
    }

    openDialog = el;

    /* Move focus in, preferring the first real control over the container. */
    setTimeout(function () {
      if (openDialog !== el) return;
      const items = focusableIn(el);
      const target = items.find(function (node) {
        return !node.hasAttribute('data-autofocus-skip');
      });
      if (target) {
        try { target.focus(); } catch (e) { /* ignore */ }
      } else if (typeof el.focus === 'function') {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        try { el.focus(); } catch (e) { /* ignore */ }
      }
    }, 0);
  }

  function onClose(el) {
    if (openDialog !== el) {
      /* Still make sure it is hidden from assistive technology. */
      if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'true');
      return;
    }
    unmarkDialog(el);
    openDialog = null;
    const back = restoreFocusTo;
    restoreFocusTo = null;
    if (back && typeof back.focus === 'function' && back.isConnected) {
      try { back.focus(); } catch (e) { /* ignore */ }
    }
    syncHiddenOverlays(null);
  }

  function handleMutations(records) {
    for (let i = 0; i < records.length; i += 1) {
      const record = records[i];
      if (record.type !== 'attributes' || record.attributeName !== 'class') continue;
      const el = record.target;
      if (!el || !el.classList || !el.classList.contains('overlay')) continue;
      if (el.classList.contains('open')) onOpen(el);
      else onClose(el);
    }
  }

  function ensureObserver() {
    if (observer) return observer;
    if (typeof MutationObserver !== 'function') return null;
    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
      subtree: true,
    });
    return observer;
  }

  /* Keeps Tab inside the open dialog. */
  function trapFocus(event) {
    if (event.key !== 'Tab') return;
    const dialog = openDialog;
    if (!dialog) return;
    const items = focusableIn(dialog);
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !dialog.contains(active)) {
        event.preventDefault();
        try { last.focus(); } catch (e) { /* ignore */ }
      }
    } else if (active === last || !dialog.contains(active)) {
      event.preventDefault();
      try { first.focus(); } catch (e) { /* ignore */ }
    }
  }

  function onKeyDown(event) {
    trapFocus(event);
  }

  /* Applies the initial state to overlays that are already in the markup. */
  function initOverlays() {
    const overlays = document.querySelectorAll(OVERLAY_SELECTOR);
    for (let i = 0; i < overlays.length; i += 1) {
      const el = overlays[i];
      if (el.classList.contains('open')) onOpen(el);
      else el.setAttribute('aria-hidden', 'true');
    }
  }

  function initToast() {
    const host = document.getElementById('toast');
    if (!host) return;
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    host.setAttribute('aria-atomic', 'true');
  }

  function init() {
    if (!document.body) return;
    initToast();
    initOverlays();
    ensureObserver();
    document.addEventListener('keydown', onKeyDown, true);
  }

  /* Exposed for the test harness and for any code that opens a dialog
     without going through the class toggle. */
  window.ypA11y = {
    init: init,
    openDialog: function () { return openDialog; },
    isDialog: function (el) { return !!el && el.getAttribute('role') === 'dialog'; },
    focusableIn: focusableIn,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
