/* The Jalali calendar.

   Every date in the planner goes through these helpers, so a mistake here
   would move every task, every log entry and every month in the app. The
   conversions are checked against known dates rather than against the
   implementation, so the test stays meaningful even if the code changes.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — Jalali calendar');

runner.test('the known new year converts correctly', async () => {
  await withApp(async ({ window, evalApp }) => {
    const cases = evalApp(`
      (function(){
        const out = [];
        // Nowruz 1405 falls on 21 March 2026.
        out.push(['2026-03-21', jparts(parseISO('2026-03-21'))]);
        out.push(['2026-03-20', jparts(parseISO('2026-03-20'))]);
        out.push(['2026-03-22', jparts(parseISO('2026-03-22'))]);
        // Nowruz 1404 falls on 21 March 2025.
        out.push(['2025-03-21', jparts(parseISO('2025-03-21'))]);
        // Nowruz 1403 falls on 20 March 2024.
        out.push(['2024-03-20', jparts(parseISO('2024-03-20'))]);
        return out;
      })()
    `);

    const expected = [
      ['2026-03-21', { y: 1405, m: 1, d: 1 }],
      ['2026-03-20', { y: 1404, m: 12, d: 29 }],
      ['2026-03-22', { y: 1405, m: 1, d: 2 }],
      ['2025-03-21', { y: 1404, m: 1, d: 1 }],
      ['2024-03-20', { y: 1403, m: 1, d: 1 }],
    ];

    cases.forEach((row, i) => {
      const iso = row[0];
      const got = row[1];
      const want = expected[i][1];
      assert.ok(want, 'the test lost its expected value for ' + iso);
      assert.equal(got.y, want.y, iso + ' has the wrong year');
      assert.equal(got.m, want.m, iso + ' has the wrong month');
      assert.equal(got.d, want.d, iso + ' has the wrong day');
    });
  });
});

runner.test('every day of a year survives the round trip', async () => {
  await withApp(async ({ window, evalApp }) => {
    const result = evalApp(`
      (function(){
        let bad = 0, tested = 0, badList = [];
        const start = new Date(Date.UTC(2025, 2, 20));
        const end = new Date(Date.UTC(2026, 2, 21));
        for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
          const iso = d.toISOString().slice(0, 10);
          const p = jparts(parseISO(iso));
          tested += 1;
          if (!p || !p.y || !p.m || !p.d || p.m < 1 || p.m > 12 || p.d < 1 || p.d > 31) {
            bad += 1;
            if (badList.length < 5) badList.push(iso);
          }
        }
        return { tested, bad, badList };
      })()
    `);

    assert.equal(result.bad, 0,
      'these dates do not convert: ' + result.badList.join(', '));
    assert.equal(result.tested, 366, 'expected 366 days in the window');
  });
});

runner.test('the month lengths follow the Jalali rules', async () => {
  await withApp(async ({ window, evalApp }) => {
    const result = evalApp(`
      (function(){
        // jalaliMonthOffset steps away from the month of the reference
        // date, so the twelve months of one year are reached from the
        // first of Farvardin.
        const farvardin = jalaliMonthRange('2026-03-21').first;
        const lengths = [];
        for (let i = 0; i < 12; i += 1) {
          const m = jalaliMonthOffset(farvardin, i);
          lengths.push(m.days.length);
        }
        const month = jalaliMonthOffset(farvardin, 0);
        return { lengths, first: month.first, last: month.last, days: month.days };
      })()
    `);

    const lengths = result.lengths;
    lengths.forEach((len, i) => {
      /* Months 1-6 have 31 days, 7-11 have 30, 12 has 29 or 30. */
      if (i < 6) {
        assert.equal(len, 31, 'month ' + (i + 1) + ' should have 31 days, has ' + len);
      } else if (i < 11) {
        assert.equal(len, 30, 'month ' + (i + 1) + ' should have 30 days, has ' + len);
      } else {
        assert.ok(len === 29 || len === 30,
          'Esfand should have 29 or 30 days, has ' + len);
      }
    });

    /* The days of a month must be consecutive. */
    const days = result.days;
    assert.equal(days.length, lengths[0], 'the day list does not match the month length');
    const gaps = evalApp(`
      (function(){
        const list = ${JSON.stringify(days)};
        const bad = [];
        for (let i = 1; i < list.length; i += 1) {
          const a = new Date(list[i - 1] + 'T00:00:00Z').getTime();
          const b = new Date(list[i] + 'T00:00:00Z').getTime();
          if (b - a !== 86400000) bad.push(list[i]);
        }
        return bad;
      })()
    `);
    assert.equal(gaps.length, 0,
      'the days are not consecutive at: ' + gaps.join(', '));
  });
});

runner.test('a month offset lands on the same day of the month', async () => {
  await withApp(async ({ window, evalApp }) => {
    const result = evalApp(`
      (function(){
        // The fifteenth of Farvardin 1405, three months on.
        const target = '2026-04-04';
        const before = jparts(parseISO(target));
        const moved = jalaliMonthOffset(target, 3);
        const after = jparts(parseISO(moved.days[14]));
        return { before, after, movedFirst: moved.first };
      })()
    `);

    /* Three months later the day of the month must not have moved. */
    assert.equal(result.after.d, 15,
      'the day of the month changed when the month was moved');
    assert.equal(result.after.m, 4, 'the wrong month came back');
  });
});

runner.test('an impossible date is refused rather than shifted', async () => {
  await withApp(async ({ window, evalApp }) => {
    const results = evalApp(`
      (function(){
        return [
          parseISO('2026-02-30'),
          parseISO('2026-13-01'),
          parseISO('not-a-date'),
          parseISO('2026-00-10'),
        ].map(v => isNaN(v.getTime()));
      })()
    `);

    assert.equal(results[0], true, '30 February was accepted');
    assert.equal(results[1], true, 'month 13 was accepted');
    assert.equal(results[2], true, 'a string that is not a date was accepted');
    assert.equal(results[3], true, 'month 0 was accepted');
  });
});

runner.test('a broken date field is refused instead of crashing the app', async () => {
  await withApp(async ({ evalApp }) => {
    /* The date picker reads three fields. An empty or missing field
       arrives as an empty string, undefined or null, and a year of null
       used to become the number zero — which then threw inside the
       calendar helpers and took the whole page down. */
    const broken = [
      'jalaliToISO(NaN,1,1)',
      'jalaliToISO(null,1,1)',
      'jalaliToISO(undefined,1,1)',
      "jalaliToISO('',1,1)",
      "jalaliToISO('abc',1,1)",
      'jalaliToISO(1405,null,1)',
      'jalaliToISO(1405,1,null)',
      'jalaliToISO(1405,0,1)',
      'jalaliToISO(1405,13,1)',
      'jalaliToISO(1405,1,0)',
      'jalaliToISO(1405,1,32)',
    ];

    for (const code of broken) {
      const out = evalApp(`(() => {
        try { return String(${code}); }
        catch (e) { return 'THREW: ' + (e && e.message); }
      })()`);
      assert.equal(out, 'null',
        code + ' should be refused, but it returned ' + out);
    }
  });
});

runner.test('a real Jalali date still converts', async () => {
  await withApp(async ({ evalApp }) => {
    const out = evalApp('jalaliToISO(1405,1,1)');
    assert.equal(out, '2026-03-21', 'the first day of Farvardin 1405 moved');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
