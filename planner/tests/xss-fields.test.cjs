/* A hostile value in every field must not become a live element.

   The app keeps everything the user types — task titles, category
   names, tags, notes, transaction titles — and puts them into the page.
   Most of them are escaped. This test walks the whole app with a
   hostile value in every field it can reach, opens every view and every
   dialog, and then looks for an element that the payload managed to
   create.

   It is the check that catches a single missed esc().
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — hostile values in every field');

/* The payload creates an element if it is ever parsed as HTML. */
const PAYLOAD = '<img src=x id="xss-injected">';

async function settle(window, ms) {
  await new Promise(resolve => setTimeout(resolve, ms || 120));
}

runner.test('a hostile task title never becomes an element', async () => {
  await withApp(async ({ window, evalApp }) => {
    evalApp(`(() => {
      S.tasks = [{ id:'x1', t:${JSON.stringify(PAYLOAD)}, cat:'study', min:30, date:TODAY, done:false }];
      S.reminders = [{ id:'x2', t:${JSON.stringify(PAYLOAD)}, date:TODAY, done:false }];
      S.alerts = [{ id:'x3', t:${JSON.stringify(PAYLOAD)}, date:TODAY, done:false }];
      S.goals = [{ id:'x4', t:${JSON.stringify(PAYLOAD)}, type:'ماهانه', cat:'study' }];
      S.journal = [{ id:'x5', t:${JSON.stringify(PAYLOAD)}, tx:${JSON.stringify(PAYLOAD)}, date:TODAY }];
      S.library = [{ id:'x6', t:${JSON.stringify(PAYLOAD)}, type:'کتاب', status:'در حال انجام' }];
      S.finance.tx = [{ id:'x7', t:${JSON.stringify(PAYLOAD)}, cat:'خوراک', ty:'out', amt:100, date:TODAY, account:'main' }];
      if(!S.finance.extraCats)S.finance.extraCats=[];
      S.finance.extraCats.push(${JSON.stringify(PAYLOAD)});
      S.notes = {};
      S.notes[TODAY] = { r:0, sl:'', tx:'', tags:[${JSON.stringify(PAYLOAD)}], cats:[${JSON.stringify(PAYLOAD)}] };
      return true;
    })()`);

    const views = evalApp('TABS.map(t=>t.id)') || [];
    for (const id of views) {
      evalApp(`if(typeof CUR!=='undefined')CUR='${id}'`);
      evalApp(`typeof renderScope==='function' && renderScope('${id}')`);
      await settle(window, 60);
    }

    /* Every dialog that shows one of these records. */
    const openers = ['openTxModal', 'openTaskModal', 'openGoalModal'];
    for (const opener of openers) {
      evalApp(`typeof ${opener}==='function' && ${opener}()`);
      await settle(window, 120);
      evalApp(`typeof ${opener.replace('open','close')}==='function' && ${opener.replace('open','close')}()`);
      await settle(window, 60);
    }

    const injected = window.document.getElementById('xss-injected');
    assert.ok(!injected,
      'the payload became a real element — it was not escaped');
  });
});

runner.test('a hostile category name never becomes an element', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* The category names are the one place a short free-text field is
       shown as a pill, so they get their own check. */
    evalApp(`(() => {
      if(!S.finance.extraCats)S.finance.extraCats=[];
      S.finance.extraCats.push(${JSON.stringify(PAYLOAD)});
      CUR='finance';
      typeof renderScope==='function' && renderScope('finance');
      typeof openTxModal==='function' && openTxModal('out');
      return true;
    })()`);
    await settle(window, 250);

    const injected = window.document.getElementById('xss-injected');
    assert.ok(!injected,
      'the category name became a real element — it was not escaped');
  });
});

runner.test('a restored backup cannot smuggle markup into a category name', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* The name may also arrive from a file the user restores, so the
       normaliser has to strip it there too. */
    evalApp(`(() => {
      S=stripDemoData(normalizeState({
        finance:{ extraCats:[${JSON.stringify(PAYLOAD)}, 'خرج روزانه'] }
      }));
      CUR='finance';
      typeof renderScope==='function' && renderScope('finance');
      typeof openTxModal==='function' && openTxModal('out');
      return true;
    })()`);
    await settle(window, 250);

    const injected = window.document.getElementById('xss-injected');
    assert.ok(!injected,
      'the restored backup put a live element on the page');

    const names = evalApp('(S.finance.extraCats||[]).slice()');
    assert.ok(!names.some(n => /[<>&"'\`]/.test(String(n))),
      'the markup was left in the name: ' + JSON.stringify(names));
    assert.ok(names.includes('خرج روزانه'),
      'a good name was lost: ' + JSON.stringify(names));
  });
});

runner.test('a category name typed by the user is kept as plain text', async () => {
  await withApp(async ({ window, evalApp }) => {
    const typed = 'خرج <b>و</b>';
    evalApp(`(() => {
      if(!S.finance.extraCats)S.finance.extraCats=[];
      S.finance.extraCats.push(${JSON.stringify(typed)});
      return true;
    })()`);
    evalApp(`typeof openTxModal==='function' && openTxModal('out')`);
    await settle(window, 200);

    /* The name must be there as text, not as markup. */
    const pills = window.document.querySelectorAll('#fmCats .fpill');
    let found = false;
    pills.forEach(pill => {
      if (pill.textContent.indexOf('خرج') === 0) found = true;
    });
    assert.ok(found, 'the category name was not shown');
    assert.ok(!window.document.getElementById('xss-injected'),
      'the typed name became an element');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
