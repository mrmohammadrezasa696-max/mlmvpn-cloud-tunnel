/* Motion for content that comes and goes.

   The soft-glass layer gives controls their press and release. This
   gives the lists the same treatment: a record that was just added
   settles into place, and one that was just removed fades out instead
   of vanishing between two frames.

   The lists are rendered in fifteen places, each with its own markup.
   Rather than touch all of them, this module watches for the moment a
   list is replaced and works out what changed by comparing the record
   ids it had with the ones it has now. What is new gets an entrance
   animation, what is gone gets an exit, and what stayed is left alone.

   The ids are read from the `data-id` attribute the markup already
   carries, so nothing new has to be stored.
*/
(function () {
  'use strict';

  /* The durations live in the stylesheet, so the motion and the look of
     the app cannot drift apart. They are read once, when the app starts,
     and used as a fallback if the stylesheet cannot be read at all. */
  const FALLBACK = { content: 260, stagger: 34, leave: 240 };
  const DUR = { content: FALLBACK.content, stagger: FALLBACK.stagger, leave: FALLBACK.leave };

  /* Reads a duration token, in milliseconds, from the document. */
  function readDuration(name, fallback) {
    try {
      if (typeof getComputedStyle !== 'function' || typeof document === 'undefined') return fallback;
      const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
      const value = parseFloat(raw);
      if (!isFinite(value) || value <= 0) return fallback;
      return raw.indexOf('ms') !== -1 ? value : value * 1000;
    } catch (e) {
      return fallback;
    }
  }

  function readDurations() {
    DUR.content = readDuration('--dur-content', FALLBACK.content);
    DUR.stagger = readDuration('--dur-stagger', FALLBACK.stagger);
    DUR.leave = readDuration('--dur-content', FALLBACK.leave);
  }

  /* The ids each list had the last time it was rendered. */
  const seen = new Map();

  /* Lists that are re-rendered very often, where an entrance animation
     on every row would be noise rather than a welcome. */
  const QUIET = new Set([
    'dashBoxToday', 'dashBoxWeek', 'weekRangePill', 'todayListIcon',
  ]);

  /* Containers that turned out to be lists of records. Only these are
     watched; anything else that has its markup replaced is left alone.
     A container earns its place the first time it is seen holding rows
     that carry a record id. */
  const isList = new WeakSet();

  /* The attribute a row carries its record id in. The views are not
     uniform: a task card uses data-tid, a goal row uses data-id, a
     transaction row uses data-tx and so on. Any of these identifies a
     record, so the first one that is present is used. */
  const ID_ATTRS = ['data-tid', 'data-id', 'data-tx', 'data-goal', 'data-item',
                    'data-card', 'data-row', 'data-entry', 'data-lib'];

  /* Reads the record ids out of a rendered list, one per top-level row.
     Only the outermost element carrying an id counts, so a row is not
     counted twice because of a button inside it. */
  function idsOf(container) {
    const out = [];
    const rows = container.children;
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      let found = null;
      for (let a = 0; a < ID_ATTRS.length; a += 1) {
        const value = row.getAttribute(ID_ATTRS[a]);
        if (value) { found = value; break; }
      }
      if (found) out.push({ id: found, row: row });
    }
    return out;
  }

  /* True when the container holds rows that carry a record id, which is
     what makes it a list the motion can work on. */
  function holdsRecords(container) {
    const rows = container.children;
    for (let i = 0; i < rows.length; i += 1) {
      for (let a = 0; a < ID_ATTRS.length; a += 1) {
        if (rows[i].getAttribute(ID_ATTRS[a])) return true;
      }
    }
    return false;
  }

  /* Plays the entrance on the rows that are new.

     When several rows arrive together they come in one after another,
     a few milliseconds apart. The gap is short enough that the group
     still reads as one movement, and long enough that the eye can
     follow which row is which. */
  function markEntering(rows, fresh) {
    let step = 0;
    for (let i = 0; i < rows.length; i += 1) {
      if (fresh.indexOf(rows[i].id) === -1) continue;
      const row = rows[i].row;
      row.classList.add('motion-enter');
      /* The delay is set inline, because the number of steps varies with
         how many rows arrived. */
      row.style.animationDelay = (step * DUR.stagger) + 'ms';
      step += 1;
      /* The class is removed once the animation has run so a later
         render does not replay it. */
      const done = function () {
        row.classList.remove('motion-enter');
        row.style.animationDelay = '';
        row.removeEventListener('animationend', done);
      };
      row.addEventListener('animationend', done);
      /* If the animation never runs — which happens when the visitor
         asked for less movement — the class is still cleared, so the row
         is not left half-faded. */
      setTimeout(function () {
        if (row.classList.contains('motion-enter')) {
          row.classList.remove('motion-enter');
          row.style.animationDelay = '';
        }
      }, DUR.content + step * DUR.stagger + 120);
    }
  }

  /* Takes the rows out of the list before the markup is replaced.

     The rows are moved to a holder beside the list, which keeps them in
     the document so they can fade out. Which rows are going is worked
     out afterwards, once the new markup is in place and the ids that are
     still there are known. */
  function detachRows(container) {
    if (!container || container.nodeType !== 1) return null;
    if (QUIET.has(container.id)) return null;

    /* A container that has never held a record row is not a list. The
       first render that fills it with rows proves that it is one. */
    if (!isList.has(container) && !holdsRecords(container)) return null;

    const rows = idsOf(container);
    if (!rows.length) return null;

    const holder = document.createElement('div');
    holder.className = 'motion-leaving';
    holder.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < rows.length; i += 1) {
      holder.appendChild(rows[i].row);
    }
    return { holder: holder, rows: rows };
  }

  /* Puts the fading rows back where they came from and lets them go. */
  function reattachLeaving(container, detached) {
    if (!detached || !detached.holder) return;

    const current = idsOf(container);
    const currentIds = current.map(function (r) { return r.id; });

    /* Only the rows that are really gone are faded. The rest go back
       untouched — they are still part of the list. */
    const going = [];
    for (let i = 0; i < detached.rows.length; i += 1) {
      if (currentIds.indexOf(detached.rows[i].id) === -1) going.push(detached.rows[i]);
    }
    if (!going.length) {
      /* Nothing left behind. The new markup already holds every row, so
         the old copies are thrown away rather than put back, which would
         show each record twice. */
      detached.holder.textContent = '';
      if (detached.holder.parentNode) detached.holder.parentNode.removeChild(detached.holder);
      return;
    }

    /* The rows that are still in the list have already been written
       into it by the new markup, so the old copies are dropped. */
    for (let i = 0; i < detached.rows.length; i += 1) {
      const row = detached.rows[i].row;
      if (going.indexOf(detached.rows[i]) === -1 && row.parentNode === detached.holder) {
        detached.holder.removeChild(row);
      }
    }

    if (container.parentNode) container.parentNode.insertBefore(detached.holder, container.nextSibling);
    else if (container.ownerDocument && container.ownerDocument.body) {
      container.ownerDocument.body.appendChild(detached.holder);
    }

    for (let i = 0; i < going.length; i += 1) {
      const row = going[i].row;
      /* Any entrance animation still running on this row is not part of
         the exit, so it is taken off first — otherwise its ending would
         be mistaken for the exit finishing. */
      row.classList.remove('motion-enter');
      row.classList.add('motion-leave');

      let dropped = false;
      const drop = function (ev) {
        /* Only the exit animation counts. Another animation on the same
           row finishing early must not cut the fade short. */
        if (ev && ev.animationName && ev.animationName !== 'motionLeave') return;
        if (dropped) return;
        dropped = true;
        if (row.parentNode) row.parentNode.removeChild(row);
        if (detached.holder.parentNode && !detached.holder.children.length) {
          detached.holder.parentNode.removeChild(detached.holder);
        }
      };
      row.addEventListener('animationend', drop);
      /* A safety net, in case the animation never fires — for instance
         when the visitor asked for less movement. */
      setTimeout(drop, DUR.leave + 80);
    }
  }

  /* Called after a list has been replaced.

     A row that was removed is already gone from the document — the whole
     markup was replaced — so there is nothing left to fade out. To give
     the removal a moment, the row that is going away is taken out of the
     list first and put back as a fading copy, then the new markup
     arrives. The copy fades and removes itself. */
  function afterRender(container) {
    if (!container || container.nodeType !== 1) return;
    if (QUIET.has(container.id)) return;

    const previous = seen.get(container) || [];
    const current = idsOf(container);
    const currentIds = current.map(function (r) { return r.id; });

    /* Nothing that identifies records — nothing to animate. */
    if (!currentIds.length) {
      if (!isList.has(container)) return;
    } else {
      isList.add(container);
    }

    /* A list that was empty before is not an entrance — it is the first
       time it is being shown, and animating every row at once would be
       noise. */
    if (!previous.length) {
      seen.set(container, currentIds);
      return;
    }

    const fresh = [];
    for (let i = 0; i < currentIds.length; i += 1) {
      if (previous.indexOf(currentIds[i]) === -1) fresh.push(currentIds[i]);
    }

    seen.set(container, currentIds);
    markEntering(current, fresh);
  }

  /* The lists are replaced by assigning to innerHTML, so the only place
     that can be watched is the setter itself. Replacing it with a
     function that calls the original keeps every existing call site
     working and adds the motion without touching them. */
  function install() {
    if (typeof Element === 'undefined') return;
    const proto = Element.prototype;
    const original = Object.getOwnPropertyDescriptor(proto, 'innerHTML');
    if (!original || !original.set || original.set.__motionInstalled) return;

    function patched() {
      /* The rows as they are right now. A row that this call removes is
         taken out of the list and kept beside it, so it can fade out
         instead of simply vanishing with the rest of the markup. */
      let detached = null;
      try {
        detached = detachRows(this);
      } catch (e) { /* never break a render for a decoration */ }
      original.set.call(this, arguments[0]);
      try {
        /* The new markup is in place, so the ids that are still there are
           known and the rows that are left over can be faded out. */
        afterRender(this);
        if (detached) reattachLeaving(this, detached);
      } catch (e) { /* never break a render for a decoration */ }
    }

    Object.defineProperty(proto, 'innerHTML', {
      get: original.get,
      set: patched,
      configurable: true,
      enumerable: original.enumerable,
    });
    original.set.__motionInstalled = true;
  }

  /* Forgets what was seen, so the next render of a list is treated as
     new. Used when the whole state is replaced, for instance after a
     restore from a backup. */
  function reset() {
    seen.clear();
  }

  if (typeof window !== 'undefined') {
    window.ContentMotion = { reset: reset, afterRender: afterRender };
    readDurations();
    install();
  }
})();
