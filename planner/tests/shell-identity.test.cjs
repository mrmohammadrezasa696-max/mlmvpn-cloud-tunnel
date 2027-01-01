/* Shell identity, navigation stability, and optional image settings. */
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — shell identity and navigation');

runner.test('the brand and search share one card while tabs stay independent', async () => {
  await withApp(async ({ window, errors }) => {
    const document = window.document;
    const masthead = document.querySelector('#shellMasthead');
    assert.ok(masthead.querySelector('header.top'), 'brand header must be in the card');
    assert.ok(masthead.querySelector('.search-dock'), 'search must be in the card');
    assert.equal(masthead.querySelector('#tabsBar'), null, 'tab strip must not resize with the card');
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

runner.test('identity text is editable, persisted, and rendered as plain text', async () => {
  await withApp(async ({ window, evalApp, flush, errors }) => {
    evalApp("CUR='settings';renderAll()");
    const document = window.document;
    const title = document.querySelector('#identityTitle');
    const text = document.querySelector('#identityText');
    assert.ok(title && text, 'identity controls must render in appearance settings');
    title.value = 'پلنر آرام';
    title.dispatchEvent(new window.Event('input', { bubbles: true }));
    text.value = '<b>متن ساده</b>';
    text.dispatchEvent(new window.Event('input', { bubbles: true }));
    flush();
    const result = evalApp(`({
      header: document.querySelector('#headerBrandText').textContent,
      custom: document.querySelector('#identityCustomText').textContent,
      injected: !!document.querySelector('#identityCustomText b'),
      saved: JSON.parse(localStorage.getItem(KEY)).settings.identity,
    })`);
    assert.equal(result.header, 'پلنر آرام');
    assert.equal(result.custom, '<b>متن ساده</b>');
    assert.equal(result.injected, false);
    assert.equal(result.saved.title, 'پلنر آرام');
    assert.equal(result.saved.text, '<b>متن ساده</b>');
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

runner.test('moving from the identity title to its subtitle keeps the field mounted', async () => {
  await withApp(async ({ window, evalApp, flush, errors }) => {
    evalApp("CUR='settings';renderAll()");
    const document = window.document;
    const title = document.querySelector('#identityTitle');
    const text = document.querySelector('#identityText');
    title.value = 'پلنر اتصال';
    title.dispatchEvent(new window.Event('input', { bubbles: true }));
    title.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.ok(document.querySelector('#identityText') === text, 'the subtitle was replaced on title change');
    text.value = 'متن اتصال';
    text.dispatchEvent(new window.Event('input', { bubbles: true }));
    flush();
    assert.equal(evalApp("JSON.parse(localStorage.getItem(KEY)).settings.identity.text"), 'متن اتصال');
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

runner.test('image settings accept local image data and reject unsafe values', async () => {
  await withApp(async ({ evalApp, errors }) => {
    const result = evalApp(`(() => {
      const valid = 'data:image/png;base64,AA==';
      const accepted = normalizeIdentitySettings({ title: 'من', text: 'خوب', image: valid });
      const rejected = normalizeIdentitySettings({ image: 'javascript:alert(1)' });
      S.settings.identity = accepted;
      applyIdentityPreferences();
      return {
        accepted: accepted.image === valid,
        rejected: rejected.image === '',
        custom: document.querySelector('#shellMasthead').classList.contains('has-identity-image'),
      };
    })()`);
    assert.equal(result.accepted, true);
    assert.equal(result.rejected, true);
    assert.equal(result.custom, true);
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

runner.test('collapse keeps tab scroll position and drag suppresses accidental clicks', async () => {
  await withApp(async ({ window, evalApp, errors }) => {
    const result = evalApp(`(() => {
      document.body.dataset.layoutOrientation = 'horizontal';
      S.shellCollapsed = true;
      syncShellCollapsed();
      const bar = document.querySelector('#tabsBar');
      bar.scrollLeft = 100;
      renderTabs();
      const preserved = bar.scrollLeft;
      const fire = (type, x, y) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, { pointerId: 7, button: 0, clientX: x, clientY: y });
        bar.dispatchEvent(event);
        return event;
      };
      fire('pointerdown', 200, 20);
      fire('pointermove', 150, 22);
      const draggedTo = bar.scrollLeft;
      fire('pointerup', 150, 22);
      const click = fire('click', 150, 22);
      return {
        collapsed: document.body.classList.contains('sb-collapsed'),
        preserved,
        draggedTo,
        suppressed: click.defaultPrevented,
      };
    })()`);
    assert.equal(result.collapsed, true);
    assert.equal(result.preserved, 100);
    assert.equal(result.draggedTo, 150);
    assert.equal(result.suppressed, true);
    assert.equal(errors.length, 0, errors.join('\n'));
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
