/* The app is local-first: it must work with no network at all.

   The planner keeps everything in localStorage and never talks to a
   server. That is the whole point of the design, and it is also the
   promise the README makes. These checks make sure that promise stays
   true: no request leaves the page, and the app still works when the
   network is gone.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — offline and local-first');

runner.test('the app never reaches for the network', async () => {
  await withApp(async ({ window, errors }) => {
    /* Every way a page can make a request. */
    const calls = [];
    const record = (kind) => (...args) => { calls.push({ kind, args: args.map(String) }); };

    window.fetch = record('fetch');
    window.XMLHttpRequest = function () {
      calls.push({ kind: 'xhr' });
      throw new Error('the app must not use XMLHttpRequest');
    };
    window.navigator.sendBeacon = record('beacon');
    window.WebSocket = function () {
      calls.push({ kind: 'websocket' });
      throw new Error('the app must not open a WebSocket');
    };
    window.EventSource = function () {
      calls.push({ kind: 'eventsource' });
      throw new Error('the app must not open an EventSource');
    };
    window.Worker = function () {
      calls.push({ kind: 'worker' });
      throw new Error('the app must not start a Worker');
    };

    /* Exercise the whole app. */
    const views = window.eval("TABS.map(t=>t.id)") || [];
    for (const id of views) {
      window.eval(`if(typeof CUR!=='undefined')CUR='${id}'`);
      window.eval(`typeof renderScope==='function' && renderScope('${id}')`);
    }
    window.eval("typeof renderAll==='function' && renderAll()");

    /* Open every dialog, since some of them load content lazily. */
    const overlays = [...window.document.querySelectorAll('.overlay')];
    for (const overlay of overlays) {
      overlay.classList.add('open');
      await new Promise(resolve => setTimeout(resolve, 5));
      overlay.classList.remove('open');
    }

    await new Promise(resolve => setTimeout(resolve, 300));

    assert.equal(calls.length, 0,
      'the app made these requests: ' +
      calls.slice(0, 5).map(c => c.kind).join(', '));
  });
});

runner.test('no script or stylesheet points at another origin', async () => {
  const fs = require('fs');
  const path = require('path');

  const html = fs.readFileSync(
    path.join(__dirname, '..', 'index.html'), 'utf8'
  );

  const remote = [];
  /* A src or href that starts with a protocol is a remote dependency. */
  const re = /(?:src|href)\s*=\s*["'](https?:)?\/\/[^"']+["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) remote.push(m[0]);

  assert.equal(remote.length, 0,
    'the page loads these from elsewhere: ' + remote.slice(0, 5).join(' | '));
});

runner.test('the fonts and styles all live in the project', async () => {
  const fs = require('fs');
  const path = require('path');

  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  const refs = [];
  const re = /(?:src|href)\s*=\s*["']([^"':#?]+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const ref = m[1];
    if (!ref || ref.startsWith('data:') || ref.startsWith('http')) continue;
    refs.push(ref);
  }

  const missing = refs.filter(ref => !fs.existsSync(path.join(root, ref)));
  assert.equal(missing.length, 0,
    'these files are referenced but do not exist: ' + missing.join(', '));
});

runner.test('the app still works when localStorage is unavailable', async () => {
  await withApp(async ({ window, evalApp, errors }) => {
    /* Some browsers block storage in private mode or when cookies are
       off. The app has to stay usable rather than showing a blank page. */
    const real = window.localStorage;
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: () => { throw new Error('storage is blocked'); },
        setItem: () => { throw new Error('storage is blocked'); },
        removeItem: () => { throw new Error('storage is blocked'); },
        clear: () => { throw new Error('storage is blocked'); },
        key: () => null,
        length: 0,
      },
      configurable: true,
      writable: true,
    });

    /* Only the active view stays in the document — the shell moves the
       others out — so each view is checked on its own. */
    const views = window.eval("TABS.map(t=>t.id)") || [];
    for (const id of views) {
      window.eval(`if(typeof CUR!=='undefined')CUR='${id}'`);
      window.eval(`typeof renderScope==='function' && renderScope('${id}')`);
      await new Promise(resolve => setTimeout(resolve, 20));
      const section = window.document.getElementById('v-' + id);
      assert.ok(section,
        'the ' + id + ' view is missing from the document when storage is blocked');
      assert.ok(section.querySelectorAll('*').length > 10,
        'the ' + id + ' view rendered nothing when storage was blocked');
    }

    /* The page still has its shell and its heading. */
    const heading = window.document.querySelector('h1');
    assert.ok(heading && (heading.textContent || '').trim(),
      'the app rendered nothing when storage was blocked');

    /* And a write attempt must not throw. */
    let threw = false;
    try {
      window.eval("typeof save==='function' && save()");
    } catch (e) {
      threw = true;
    }
    assert.equal(threw, false, 'save() threw when storage was blocked');

    Object.defineProperty(window, 'localStorage', {
      value: real, configurable: true, writable: true,
    });
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
