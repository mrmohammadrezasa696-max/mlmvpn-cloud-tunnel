/* Smoke test: the app boots, every tab renders, and nothing throws.
   Run with: node planner/tests/smoke.test.cjs
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — smoke (boot, tabs, console)');

runner.test('app boots without console errors', async () => {
  await withApp(async ({ errors }) => {
    assert.equal(errors.length, 0, 'console errors on boot:\n' + errors.join('\n'));
  });
});

runner.test('all 23 tabs are registered and rendered', async () => {
  await withApp(async ({ window, evalApp, errors, tabs }) => {
    assert.equal(tabs.length, 23, 'expected 23 tabs, got ' + tabs.length);

    /* Only the active view stays in the document; the others are detached,
       so the section list is read from the app itself. */
    const sections = evalApp('(toggleViews._s || []).map(s => s.id)');
    assert.equal(sections.length, 23, 'expected 23 sections, got ' + sections.length);
    for (const id of tabs) {
      assert.ok(sections.includes('v-' + id), 'missing section #v-' + id);
    }
    assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  });
});

runner.test('clicking every tab activates exactly that section', async () => {
  await withApp(async ({ window, errors }) => {
    const ids = [...window.document.querySelectorAll('#tabsBar .tab[data-act="tab"]')]
      .map(b => b.getAttribute('data-id'));
    assert.equal(ids.length, 23, 'expected 23 tab buttons');

    for (const id of ids) {
      /* The tab bar is rebuilt on every render, so the button is looked up
         again for each click. */
      const button = window.document.querySelector(
        '#tabsBar .tab[data-act="tab"][data-id="' + id + '"]'
      );
      assert.ok(button, 'missing tab button for ' + id);
      button.click();
      const active = window.document.querySelectorAll('section.view.on');
      assert.equal(active.length, 1, 'expected exactly 1 active view after clicking ' + id);
      assert.equal(active[0].id, 'v-' + id, 'wrong view activated when clicking ' + id);
    }
    assert.equal(errors.length, 0, 'console errors while switching tabs:\n' + errors.join('\n'));
  });
});

runner.test('a tab tap does not capture the strip pointer', async () => {
  await withApp(async ({ window, errors }) => {
    const bar = window.document.querySelector('#tabsBar');
    const button = bar.querySelector('.tab[data-act="tab"][data-id="today"]');
    let captures = 0;
    bar.setPointerCapture = () => { captures += 1; };
    const pointerdown = new window.Event('pointerdown', { bubbles: true });
    Object.assign(pointerdown, { pointerId: 1, button: 0, clientX: 100, clientY: 20 });
    button.dispatchEvent(pointerdown);
    assert.equal(captures, 0, 'a simple tap must not retarget its click through pointer capture');
    button.click();
    assert.equal(window.eval('CUR'), 'today', 'the tap did not activate the tab');
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

runner.test('sidebar navigation renders all tabs', async () => {
  await withApp(async ({ window, tabs }) => {
    const nav = window.document.querySelectorAll('#sideNav .tab[data-act="tab"]');
    assert.equal(nav.length, 23, 'expected 23 sidebar entries, got ' + nav.length);
  });
});

runner.test('renderAll() can be called repeatedly without throwing', async () => {
  await withApp(async ({ evalApp, errors }) => {
    evalApp('renderAll(); renderAll(); renderAll();');
    assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  });
});

runner.test('every render function exists and runs standalone', async () => {
  await withApp(async ({ evalApp, errors }) => {
    const names = evalApp(
      "['renderDash','renderToday','renderWeek','renderMonth','renderGoals','renderHabits'," +
      "'renderRoad','renderStats','renderJournal','renderHistory','renderFinance','renderLibrary'," +
      "'renderTable','renderSettings','renderLanguage','renderReview','renderLeitner','renderUniversity'," +
      "'renderWellness','renderMindDump','renderFreshTasks','renderFood','renderBody','renderPomo']" +
      ".filter(n=>typeof window[n]==='function')"
    );
    assert.equal(names.length, 24, 'expected 24 render functions, got ' + names.length);
    evalApp(names.map(n => n + '();').join(''));
    assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  });
});

runner.test('no element is missing its label for screen readers', async () => {
  await withApp(async ({ window }) => {
    const buttons = [...window.document.querySelectorAll('button')];
    const unlabeled = buttons.filter(b => {
      const text = (b.textContent || '').trim();
      const label = b.getAttribute('aria-label');
      const title = b.getAttribute('title');
      return !text && !label && !title;
    });
    assert.equal(unlabeled.length, 0,
      'buttons without any accessible name: ' + unlabeled.map(b => b.outerHTML.slice(0, 90)).join(' | '));
  });
});

runner.test('every form control has an accessible name', async () => {
  await withApp(async ({ window }) => {
    const controls = [...window.document.querySelectorAll('input, select, textarea')];
    const bad = controls.filter(c => {
      if (c.getAttribute('id') || c.getAttribute('aria-label')) return false;
      /* A control wrapped in a <label> is labelled by that label. */
      if (c.closest('label')) return false;
      /* A label pointing at the control is equally valid. */
      if (c.id && window.document.querySelector('label[for="' + c.id + '"]')) return false;
      return true;
    });
    assert.equal(bad.length, 0,
      'controls without an accessible name: ' + bad.map(c => c.outerHTML.slice(0, 90)).join(' | '));
  });
});

runner.test('no duplicate element ids in the document', async () => {
  await withApp(async ({ window }) => {
    const seen = new Map();
    const dupes = [];
    for (const el of window.document.querySelectorAll('[id]')) {
      const id = el.id;
      if (!id) continue;
      if (seen.has(id)) dupes.push(id);
      else seen.set(id, el);
    }
    assert.equal(dupes.length, 0, 'duplicate ids: ' + [...new Set(dupes)].join(', '));
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
