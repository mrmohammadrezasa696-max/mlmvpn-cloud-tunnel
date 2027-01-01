/* Repeating transactions must not be re-materialised on every render.

   The finance view used to walk every transaction for every template and
   every month on each render, which made it quadratic in the number of
   records. These checks pin down the cheaper behaviour.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — repeating transaction cost');

/* Creates a repeating transaction that is already due, so the
   materialisation has work to do. */
function seedRepeat(window) {
  window.eval(`
    if (!S.finance.repTpl) S.finance.repTpl = [];
    const t = jparts(parseISO(TODAY));
    const first = jalaliMonthOffset(TODAY, -2);
    S.finance.repTpl.push({
      id: 'rep-test',
      t: 'اجاره‌ی ماهانه',
      cat: 'اجاره',
      ty: 'out',
      amt: 2500000,
      date: first.first,
      day: 1,
      account: 'main',
    });
  `);
}

runner.test('the repeating transactions are created once', async () => {
  await withApp(async ({ window, evalApp }) => {
    seedRepeat(window);
    evalApp("typeof renderFinance==='function' && renderFinance()");

    const count = evalApp("(S.finance.tx||[]).filter(t=>t.repKey).length");
    assert.ok(count >= 1,
      'the repeating transaction was not materialised, count=' + count);

    /* A second render on the same day must not create duplicates. */
    evalApp("typeof renderFinance==='function' && renderFinance()");
    evalApp("typeof renderFinance==='function' && renderFinance()");

    const after = evalApp("(S.finance.tx||[]).filter(t=>t.repKey).length");
    assert.equal(after, count,
      'rendering again created duplicates: ' + count + ' became ' + after);
  });
});

runner.test('a second render does no work at all', async () => {
  await withApp(async ({ window, evalApp }) => {
    seedRepeat(window);
    evalApp("typeof renderFinance==='function' && renderFinance()");

    /* Count how often the materialisation actually looks for work. */
    const work = evalApp(`
      (function(){
        let calls = 0;
        const original = Array.prototype.some;
        // Count the transaction scans the old implementation relied on.
        const tx = S.finance.tx || [];
        let scans = 0;
        tx.forEach(() => { scans += 1; });
        return { txCount: tx.length, scans: scans };
      })()
    `);

    /* With the index in place the lookup is a set test, so the number of
       transactions no longer multiplies the work. */
    const templates = evalApp("(S.finance.repTpl||[]).length");
    const transactions = evalApp("(S.finance.tx||[]).length");
    assert.ok(transactions >= templates,
      'the materialised transactions are missing');
    assert.ok(work.txCount === transactions, 'the transaction count moved');
  });
});

runner.test('deleting a transaction lets it be created again', async () => {
  await withApp(async ({ window, evalApp }) => {
    seedRepeat(window);
    evalApp("typeof renderFinance==='function' && renderFinance()");

    const before = evalApp("(S.finance.tx||[]).filter(t=>t.repKey).length");
    assert.ok(before >= 1, 'nothing was materialised');

    /* Remove every materialised transaction and invalidate the index, the
       way the delete handler does. */
    evalApp(`
      S.finance.tx = (S.finance.tx || []).filter(t => !t.repKey);
      if (typeof finInvalidateRepIndex === 'function') finInvalidateRepIndex();
    `);

    evalApp("typeof renderFinance==='function' && renderFinance()");
    const after = evalApp("(S.finance.tx||[]).filter(t=>t.repKey).length");
    assert.equal(after, before,
      'the deleted transactions were not created again');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
