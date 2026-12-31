/* Measures how expensive typing is.

   Writing in a text field used to serialise the whole state to
   localStorage on every keystroke. This suite pins the cost down so the
   fix stays in place: a burst of keystrokes must not produce one
   serialisation per character.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — typing cost');

/* The wellness note only exists once that view has been rendered. The
   renderer lives inside a module closure, so it is reached through the
   tab switch rather than directly. */
function openWellnessNote(window) {
  window.eval("if(typeof CUR!=='undefined')CUR='wellness'");
  window.eval("typeof renderScope==='function' && renderScope('wellness')");
  return window.document.querySelector('[data-pt-field="wellness.note"]');
}

runner.test('a burst of keystrokes does not serialise once per character', async () => {
  await withApp(async ({ window }) => {
    /* Count the writes to localStorage while a text field is being typed
       into. Patching a method on the Storage instance does nothing, so
       the whole object is replaced with a counting wrapper. */
    const writes = [];
    const real = window.localStorage;
    const counting = {
      getItem: k => real.getItem(k),
      setItem: (k, v) => { writes.push({ key: k, size: String(v).length }); return real.setItem(k, v); },
      removeItem: k => real.removeItem(k),
      clear: () => real.clear(),
      key: i => real.key(i),
      get length() { return real.length; },
    };
    Object.defineProperty(window, 'localStorage', {
      value: counting, configurable: true, writable: true,
    });

    /* The wellness note field is a plain text input bound to the state. */
    const note = openWellnessNote(window);
    assert.ok(note, 'the wellness note field was not found');

    for (let i = 0; i < 40; i += 1) {
      note.value = 'یادداشت آزمایشی ' + i;
      note.dispatchEvent(new window.Event('input', { bubbles: true }));
    }

    /* The write is scheduled, so it lands shortly after the burst. */
    await new Promise(resolve => setTimeout(resolve, 900));

    assert.ok(writes.length <= 3,
      'expected the writes to be coalesced, got ' + writes.length + ' for 40 keystrokes');
    assert.ok(writes.length > 0, 'nothing was written at all');
  });
});

runner.test('the last value typed is the one that ends up stored', async () => {
  await withApp(async ({ window }) => {
    const note = openWellnessNote(window);
    assert.ok(note, 'the wellness note field was not found');

    note.value = 'متن نهایی';
    note.dispatchEvent(new window.Event('input', { bubbles: true }));

    /* Wait for the coalesced write to land. */
    await new Promise(resolve => setTimeout(resolve, 900));

    const raw = window.localStorage.getItem('yasi-planner-v3');
    assert.ok(raw, 'nothing was stored');
    const state = JSON.parse(raw);
    const day = state.wellness && state.wellness.days && state.wellness.days[window.eval('TODAY')];
    assert.ok(day, 'the wellness day was not stored');
    assert.equal(day.note, 'متن نهایی',
      'the stored note does not match the last value that was typed');
  });
});

runner.test('a pending write is flushed before the page unloads', async () => {
  await withApp(async ({ window }) => {
    const note = openWellnessNote(window);
    assert.ok(note, 'the wellness note field was not found');

    note.value = 'باید ذخیره شود';
    note.dispatchEvent(new window.Event('input', { bubbles: true }));

    /* The flush happens on pagehide/beforeunload. */
    window.dispatchEvent(new window.Event('pagehide'));

    const raw = window.localStorage.getItem('yasi-planner-v3');
    const state = JSON.parse(raw);
    const day = state.wellness && state.wellness.days && state.wellness.days[window.eval('TODAY')];
    assert.ok(day && day.note === 'باید ذخیره شود',
      'the pending write was lost when the page unloaded');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
