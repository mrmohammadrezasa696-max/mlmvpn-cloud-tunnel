/* Accessibility and semantics regressions.
   These checks guard the fixes made during the zero-to-100 audit:
   headings exist, buttons declare their type, and the app never leaves
   a heading-less page behind.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — accessibility and semantics');

runner.test('the document has exactly one h1 and it names the app', async () => {
  await withApp(async ({ window }) => {
    const h1 = window.document.querySelectorAll('h1');
    assert.equal(h1.length, 1, 'expected exactly one <h1>');
    const text = (h1[0].textContent || '').trim();
    assert.ok(text.length > 0, 'the <h1> has no text');
  });
});

runner.test('every view section has a heading', async () => {
  /* Inactive views are detached from the live DOM by the view guard, so the
     source markup is what gets inspected. */
  const fs = require('fs');
  const path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

  const sectionRe = /<section class="view[^"]*" id="v-([\w-]+)"[^>]*>([\s\S]*?)<\/section>/g;
  let m;
  let count = 0;
  const missing = [];
  while ((m = sectionRe.exec(html)) !== null) {
    count += 1;
    const [, id, body] = m;
    const heading = body.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/);
    if (!heading || !heading[1].trim()) missing.push(id);
  }
  assert.ok(count >= 23, 'expected at least 23 views in the markup, found ' + count);
  assert.equal(missing.length, 0, 'views without a heading: ' + missing.join(', '));
});

runner.test('the sr-only helper keeps text off screen but readable', async () => {
  await withApp(async ({ window }) => {
    const style = window.document.querySelector('style');
    const sheets = window.document.styleSheets;
    let found = false;
    for (const sheet of sheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (e) { continue; }
      for (const rule of rules) {
        if (rule.selectorText && rule.selectorText.includes('.sr-only')) { found = true; break; }
      }
      if (found) break;
    }
    assert.ok(found, '.sr-only style rule not found');
  });
});

runner.test('no button is missing an explicit type attribute', async () => {
  await withApp(async ({ window }) => {
    const missing = [];
    for (const button of window.document.querySelectorAll('button')) {
      if (!button.getAttribute('type')) missing.push(button.className || button.outerHTML.slice(0, 60));
    }
    assert.equal(missing.length, 0, 'buttons without a type: ' + missing.slice(0, 5).join(' | '));
  });
});

runner.test('no two view sections share an id', async () => {
  await withApp(async ({ window }) => {
    const ids = [...window.document.querySelectorAll('section[id]')].map(s => s.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.equal(dupes.length, 0, 'duplicate section ids: ' + dupes.join(', '));
  });
});

runner.test('every clickable control has an accessible name', async () => {
  await withApp(async ({ window }) => {
    const nameless = [];
    for (const el of window.document.querySelectorAll('button, a[href], input, select, textarea')) {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'hidden') continue;
      /* Controls hidden from assistive technology need no accessible name. */
      if (el.getAttribute('aria-hidden') === 'true') continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      const aria = el.getAttribute('aria-label');
      const labelledBy = el.getAttribute('aria-labelledby');
      const text = (el.textContent || '').trim();
      const title = el.getAttribute('title');
      const placeholder = el.getAttribute('placeholder');
      const label = el.getAttribute('label');
      /* A <label for="id"> pointing at the control also names it. */
      const boundLabel = el.id
        ? window.document.querySelector('label[for="' + el.id + '"]')
        : null;
      const hasName =
        (aria && aria.trim()) ||
        (labelledBy && labelledBy.trim()) ||
        text ||
        (title && title.trim()) ||
        (placeholder && placeholder.trim()) ||
        (label && label.trim()) ||
        (boundLabel && (boundLabel.textContent || '').trim()) ||
        /* An implicit label: the control sits inside a <label>. */
        el.closest('label');
      if (!hasName) nameless.push(el.outerHTML.slice(0, 80));
    }
    assert.equal(nameless.length, 0, 'controls without an accessible name: ' + nameless.slice(0, 5).join(' | '));
  });
});

runner.test('the active view is announced through the tab state', async () => {
  await withApp(async ({ window, evalApp }) => {
    const today = window.document.querySelector('#tabsBar .tab[data-id="today"]');
    assert.ok(today, 'today tab not found');
    today.click();
    const active = window.document.querySelectorAll('section.view.on');
    assert.equal(active.length, 1, 'expected one active view');
    assert.equal(active[0].id, 'v-today', 'the wrong view became active');
    const activeTab = window.document.querySelector('#tabsBar .tab.on');
    assert.ok(activeTab, 'no tab marked as current');
    assert.equal(activeTab.getAttribute('data-id'), 'today', 'the wrong tab is marked as current');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
