/* A bad backup must not break the app.

   The planner lets the user restore a JSON file. That file could come
   from an old version, from a hand edit, or from a sync gone wrong. The
   state normaliser repairs the shape, but a record can also carry values
   that are the right type and still unusable — a date the calendar
   cannot read, an amount that is not a number.

   These checks make sure that restoring such a file leaves the app
   working, and that the finance view does not crash on it.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — restoring a bad backup');

/* Restores a backup the way the import button does, then renders
   everything and reports the render errors. */
async function restoreAndRender(window, evalApp, backup) {
  evalApp(`S=stripDemoData(normalizeState(${JSON.stringify(backup)}))`);
  const views = evalApp('TABS.map(t=>t.id)') || [];
  for (const id of views) {
    evalApp(`if(typeof CUR!=='undefined')CUR='${id}'`);
    evalApp(`typeof renderScope==='function' && renderScope('${id}')`);
  }
  await new Promise(resolve => setTimeout(resolve, 200));
  return evalApp("typeof renderErrors!=='undefined'?renderErrors:[]");
}

runner.test('a transaction with an unreadable date does not break the view', async () => {
  await withApp(async ({ window, evalApp }) => {
    const errors = await restoreAndRender(window, evalApp, {
      finance: {
        tx: [{
          id: 'x1', t: 'تراکنش', cat: 'خوراک', ty: 'out',
          amt: 1000, date: '31-12-2026', account: 'main',
        }],
      },
    });

    assert.equal(errors.length, 0,
      'the finance view crashed on an unreadable date: ' + errors.join(', '));

    const date = evalApp('(S.finance.tx||[])[0] ? S.finance.tx[0].date : null');
    assert.ok(date && /^\d{4}-\d{2}-\d{2}$/.test(date),
      'the date was not repaired: ' + date);
  });
});

runner.test('a transaction with an amount that is not a number is repaired', async () => {
  await withApp(async ({ window, evalApp }) => {
    const errors = await restoreAndRender(window, evalApp, {
      finance: {
        tx: [
          { id: 'x1', t: 'یک', cat: 'خوراک', ty: 'out', amt: 'NaN', date: '2026-12-01' },
          { id: 'x2', t: 'دو', cat: 'خوراک', ty: 'out', amt: undefined, date: '2026-12-02' },
        ],
      },
    });

    assert.equal(errors.length, 0,
      'the finance view crashed on a bad amount: ' + errors.join(', '));

    const amounts = evalApp('(S.finance.tx||[]).map(t=>t.amt)');
    amounts.forEach(amount => {
      assert.equal(typeof amount, 'number',
        'the amount was not repaired: ' + JSON.stringify(amount));
    });
  });
});

runner.test('a transaction with an unknown direction is repaired', async () => {
  await withApp(async ({ window, evalApp }) => {
    await restoreAndRender(window, evalApp, {
      finance: {
        tx: [{ id: 'x1', t: 'یک', cat: 'خوراک', ty: ' sideways ', amt: 100, date: '2026-12-01' }],
      },
    });

    const ty = evalApp('(S.finance.tx||[])[0] ? S.finance.tx[0].ty : null');
    assert.ok(ty === 'in' || ty === 'out', 'the direction was not repaired: ' + ty);
  });
});

runner.test('records that are not objects are dropped', async () => {
  await withApp(async ({ window, evalApp }) => {
    await restoreAndRender(window, evalApp, {
      finance: { tx: [null, 42, 'text', [], { id: 'ok', t: 'سالم', date: '2026-12-01', amt: 100 }] },
    });

    const count = evalApp('(S.finance.tx||[]).length');
    assert.equal(count, 1, 'the broken records were kept: ' + count);
    const title = evalApp('(S.finance.tx||[])[0] ? S.finance.tx[0].t : null');
    assert.equal(title, 'سالم', 'the good record was lost');
  });
});

runner.test('a task with an unreadable date does not break the today view', async () => {
  await withApp(async ({ window, evalApp }) => {
    const errors = await restoreAndRender(window, evalApp, {
      tasks: [{ id: 't1', t: 'کار', cat: 'study', rep: 'روزانه', date: '31-12-2026' }],
    });

    assert.equal(errors.length, 0,
      'a view crashed on an unreadable task date: ' + errors.join(', '));
  });
});

runner.test('a goal with a broken target does not break the goals view', async () => {
  await withApp(async ({ window, evalApp }) => {
    const errors = await restoreAndRender(window, evalApp, {
      goals: [
        { id: 'g1', t: 'هدف', type: 'ماهانه', target: 'خیلی زیاد' },
        { id: 'g2', t: null, type: 'نامعلوم' },
      ],
    });

    assert.equal(errors.length, 0,
      'the goals view crashed on a broken target: ' + errors.join(', '));
  });
});

runner.test('the user is told when a render fails', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* The render errors used to be collected in an array that nobody read,
       so a broken view looked like an empty view. The user has to be
       told instead — with a message on screen, not only in the console. */
    evalApp("window.renderFinance=function(){throw new Error('boom');}");
    evalApp("typeof renderAll==='function' && renderAll()");

    /* The message waits a moment so a burst of failures makes one
       message rather than many. */
    await new Promise(resolve => setTimeout(resolve, 4500));

    const toast = window.document.getElementById('toast');
    assert.ok(toast, 'the app has no message area');
    const text = (toast.textContent || '').trim();
    assert.ok(text.length > 0,
      'a broken view showed nothing to the user');
    assert.ok(toast.classList.contains('show'),
      'the message was not shown on screen');
  });
});

runner.test('a working app shows no failure message', async () => {
  await withApp(async ({ window, evalApp }) => {
    evalApp("typeof renderAll==='function' && renderAll()");
    await new Promise(resolve => setTimeout(resolve, 4500));

    const toast = window.document.getElementById('toast');
    assert.equal((toast.textContent || '').trim(), '',
      'the app warned about a failure even though everything rendered');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
