/* Dialog accessibility and live-region tests.

   The app opens its dialogs by toggling an `open` class on a `.overlay`.
   These checks make sure that every dialog is announced as a dialog, that
   the rest of the page is hidden from assistive technology while a dialog
   is open, that focus does not escape the dialog, and that transient
   messages are read out.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — dialog accessibility');

/* Opens a dialog the way the app does and lets the observer react. */
async function openDialog(window, id) {
  const el = window.document.getElementById(id);
  el.classList.add('open');
  await new Promise(resolve => setTimeout(resolve, 30));
  return el;
}

runner.test('every overlay is hidden from assistive technology while closed', async () => {
  await withApp(async ({ window }) => {
    const overlays = [...window.document.querySelectorAll('.overlay')];
    assert.ok(overlays.length >= 30, 'expected at least 30 overlays, found ' + overlays.length);
    const visible = overlays.filter(o => o.getAttribute('aria-hidden') !== 'true');
    assert.equal(visible.length, 0,
      'overlays not hidden: ' + visible.slice(0, 5).map(o => o.id).join(', '));
  });
});

runner.test('an open overlay becomes a modal dialog', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    assert.equal(el.getAttribute('role'), 'dialog', 'the overlay is not a dialog');
    assert.equal(el.getAttribute('aria-modal'), 'true', 'the dialog is not modal');
    assert.equal(el.getAttribute('aria-hidden'), null, 'the open dialog is still hidden');
  });
});

runner.test('the dialog is named by its own title', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    const labelledBy = el.getAttribute('aria-labelledby');
    assert.ok(labelledBy, 'the dialog has no aria-labelledby');
    const title = window.document.getElementById(labelledBy);
    assert.ok(title, 'aria-labelledby points at nothing: ' + labelledBy);
    const text = (title.textContent || '').trim();
    assert.ok(text.length > 0, 'the dialog title is empty');
  });
});

runner.test('the rest of the page is hidden while a dialog is open', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'taskModal');
    const others = [...window.document.querySelectorAll('.overlay')]
      .filter(o => o !== el);
    const stillVisible = others.filter(o => o.getAttribute('aria-hidden') !== 'true');
    assert.equal(stillVisible.length, 0,
      'other overlays are still exposed: ' + stillVisible.slice(0, 5).map(o => o.id).join(', '));
  });
});

runner.test('closing a dialog hides it again', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    el.classList.remove('open');
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.notEqual(el.getAttribute('role'), 'dialog', 'the closed dialog is still a dialog');
    assert.equal(el.getAttribute('aria-hidden'), 'true', 'the closed dialog is still exposed');
  });
});

runner.test('focus moves into the dialog and stays there', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    const active = window.document.activeElement;
    assert.ok(el.contains(active),
      'focus did not move into the dialog (it is on ' +
      (active && (active.id || active.tagName)) + ')');
  });
});

runner.test('Tab is trapped inside the open dialog', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    const focusable = window.ypA11y.focusableIn(el);
    assert.ok(focusable.length >= 2, 'the dialog needs at least two focusable controls');

    /* Focus the last control and press Tab: focus must wrap to the first. */
    focusable[focusable.length - 1].focus();
    const event = new window.KeyboardEvent('keydown', {
      key: 'Tab', bubbles: true, cancelable: true,
    });
    el.dispatchEvent(event);
    assert.ok(event.defaultPrevented, 'Tab was not intercepted at the end of the dialog');
    assert.ok(el.contains(window.document.activeElement),
      'focus escaped the dialog while tabbing');
  });
});

runner.test('Escape closes the open dialog', async () => {
  await withApp(async ({ window }) => {
    const el = await openDialog(window, 'goalModal');
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', {
      key: 'Escape', bubbles: true, cancelable: true,
    }));
    /* The close is animated, so the class is removed after the exit delay. */
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.ok(!el.classList.contains('open'), 'Escape did not close the dialog');
    assert.notEqual(el.getAttribute('role'), 'dialog', 'the closed dialog is still a dialog');
  });
});

runner.test('the toast is a live region so messages are read out', async () => {
  await withApp(async ({ window }) => {
    const toast = window.document.getElementById('toast');
    assert.ok(toast, 'the toast element is missing');
    assert.equal(toast.getAttribute('role'), 'status', 'the toast is not a status region');
    assert.equal(toast.getAttribute('aria-live'), 'polite', 'the toast is not a live region');
  });
});

runner.test('a dialog that is open at boot is still announced', async () => {
  await withApp(async ({ window }) => {
    const open = [...window.document.querySelectorAll('.overlay.open')];
    for (const el of open) {
      assert.equal(el.getAttribute('role'), 'dialog', el.id + ' is open but not a dialog');
      assert.equal(el.getAttribute('aria-modal'), 'true', el.id + ' is not modal');
    }
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
