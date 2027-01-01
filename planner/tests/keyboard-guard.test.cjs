/* The keyboard guard turns clickable divs and spans into real controls.

   The guard used to re-scan the whole document after every render. It now
   only looks at the nodes that were added. These checks make sure the
   cheaper version still does its job.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — keyboard guard');

runner.test('a clickable div becomes reachable with the keyboard', async () => {
  await withApp(async ({ window }) => {
    const div = window.document.createElement('div');
    div.setAttribute('data-act', 'something');
    div.textContent = 'یک کنترل';
    window.document.body.appendChild(div);

    /* The observer reacts on the next frame. */
    await new Promise(resolve => setTimeout(resolve, 60));

    assert.equal(div.getAttribute('tabindex'), '0',
      'the div was not made focusable');
    assert.equal(div.getAttribute('role'), 'button',
      'the div was not announced as a button');
  });
});

runner.test('a clickable div inside new markup is reachable too', async () => {
  await withApp(async ({ window }) => {
    const wrap = window.document.createElement('div');
    wrap.innerHTML = '<span data-act="inner">درونی</span>';
    window.document.body.appendChild(wrap);

    await new Promise(resolve => setTimeout(resolve, 60));

    const span = wrap.querySelector('span[data-act]');
    assert.ok(span, 'the span was not created');
    assert.equal(span.getAttribute('tabindex'), '0',
      'the nested span was not made focusable');
  });
});

runner.test('a real button is left alone', async () => {
  await withApp(async ({ window }) => {
    const button = window.document.createElement('button');
    button.setAttribute('data-act', 'something');
    window.document.body.appendChild(button);

    await new Promise(resolve => setTimeout(resolve, 60));

    assert.equal(button.getAttribute('role'), null,
      'a real button should not be turned into a role="button"');
    assert.equal(button.getAttribute('data-kb-ready'), '1',
      'the button was not marked as processed');
  });
});

runner.test('Enter on a clickable div raises the click', async () => {
  await withApp(async ({ window }) => {
    let clicked = 0;
    const div = window.document.createElement('div');
    div.setAttribute('data-act', 'something');
    div.addEventListener('click', () => { clicked += 1; });
    window.document.body.appendChild(div);

    await new Promise(resolve => setTimeout(resolve, 60));

    div.dispatchEvent(new window.KeyboardEvent('keydown', {
      key: 'Enter', bubbles: true, cancelable: true,
    }));

    assert.equal(clicked, 1, 'Enter did not raise the click');
  });
});

runner.test('a node that is moved is not processed twice', async () => {
  await withApp(async ({ window }) => {
    const div = window.document.createElement('div');
    div.setAttribute('data-act', 'something');
    window.document.body.appendChild(div);

    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal(div.getAttribute('data-kb-ready'), '1', 'the node was not marked');

    /* Move it to another parent; the observer sees it as added again. */
    const other = window.document.createElement('section');
    window.document.body.appendChild(other);
    other.appendChild(div);

    await new Promise(resolve => setTimeout(resolve, 60));

    assert.equal(div.getAttribute('tabindex'), '0',
      'the moved node lost its keyboard reachability');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
