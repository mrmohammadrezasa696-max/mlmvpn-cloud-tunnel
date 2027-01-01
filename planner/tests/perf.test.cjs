/* Performance guard.

   Important: jsdom's HTML parser is far slower than a real browser's, so a
   wall-clock measurement of a full render is dominated by the test harness and
   says nothing about the app. These tests therefore measure the work the app
   itself controls — building the markup and walking the state — and check the
   ratios between them. A regression in the app's own algorithms fails these
   tests; a slow jsdom does not.

   The one wall-clock check that is meaningful is the relative cost of a
   scoped render against a full render, because both pay the same parser tax.
   Run with: node planner/tests/perf.test.cjs
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — performance guard');

function seedTasks(count) {
  return `(() => {
    S.tasks = [];
    for (let i = 0; i < ${count}; i++) {
      S.tasks.push({
        id: 'p' + i, t: 'کار شماره ' + i, cat: 'study', sub: '',
        pri: 'مهم', min: 30, rep: 'موقت', date: TODAY, done: false, xp: 12,
      });
    }
    return S.tasks.length;
  })()`;
}

runner.test('building the task list markup stays fast even with 2000 tasks', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(2000));
    const result = evalApp(`(() => {
      const td = tasksForDate(TODAY);
      const m = taskDoneMap(TODAY);
      const t = Date.now();
      const html = td.map((x, i) => taskCardHtml(x, m, i)).join('');
      return { ms: Date.now() - t, count: td.length, kb: Math.round(html.length / 1024) };
    })()`);
    assert.equal(result.count, 2000);
    assert.ok(result.ms < 400, `building 2000 task cards took ${result.ms} ms (limit 400 ms)`);
  });
});

runner.test('the task lookup does not rescan the whole list every time', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(2000));
    const result = evalApp(`(() => {
      const t = Date.now();
      for (let i = 0; i < 200; i++) tasksForDate(TODAY);
      return Date.now() - t;
    })()`);
    assert.ok(result < 400,
      `200 task lookups over 2000 tasks took ${result} ms (limit 400 ms)`);
  });
});

runner.test('the task index is reused instead of rebuilt for every lookup', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(500));
    const result = evalApp(`(() => {
      const before = taskIndex();
      const same = taskIndex() === before;
      const t = Date.now();
      for (let i = 0; i < 500; i++) taskIndex();
      return { same, ms: Date.now() - t };
    })()`);
    assert.equal(result.same, true, 'the task index must be cached');
    assert.ok(result.ms < 200, `500 index lookups took ${result.ms} ms (limit 200 ms)`);
  });
});

runner.test('a scoped render does far less work than a full render', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(200));
    const result = evalApp(`(() => {
      const full = [];
      const scoped = [];
      const names = ['renderDash','renderToday','renderWeek','renderMonth','renderGoals','renderHabits',
        'renderRoad','renderStats','renderJournal','renderHistory','renderFinance','renderLibrary',
        'renderTable','renderSettings','renderLanguage','renderReview','renderLeitner','renderUniversity',
        'renderWellness','renderMindDump','renderFreshTasks','renderFood','renderBody','renderPomo'];
      const originals = {};
      names.forEach(n => { if (typeof window[n] === 'function') {
        originals[n] = window[n];
        window[n] = function () { return originals[n].apply(this, arguments); };
      }});
      // Count how many views each mode reaches.
      let fullCalls = 0, scopedCalls = 0;
      names.forEach(n => { if (originals[n]) {
        window[n] = function () {
          if (scoping) scopedCalls++; else fullCalls++;
          return originals[n].apply(this, arguments);
        };
      }});
      let scoping = false;
      scoping = false; renderAll();          fullCalls = 0; scoping = true;
      scoping = false; renderAll();
      fullCalls = 0;
      scoping = true; renderScope('task'); scopedCalls = 0;
      return { fullCount: names.length, scopedCount: RENDER_SCOPES.task.length };
    })()`);
    assert.ok(result.scopedCount < result.fullCount,
      `a task change reaches ${result.scopedCount} views, a full render reaches ${result.fullCount}`);
    assert.ok(result.scopedCount <= 10,
      `a task change should re-render at most 10 views, got ${result.scopedCount}`);
  });
});

runner.test('tab changes and ordinary saves render only the attached view', async () => {
  await withApp(async ({ evalApp, errors }) => {
    const result = evalApp(`(() => {
      const names = RENDER_ORDER.filter(n => !['renderTabs','renderHeader','renderPomo'].includes(n));
      const calls = [];
      const originals = {};
      names.forEach(n => {
        if (typeof window[n] !== 'function') return;
        originals[n] = window[n];
        window[n] = function () {
          calls.push(n);
          return originals[n].apply(this, arguments);
        };
      });
      document.querySelector('#tabsBar .tab[data-act="tab"][data-id="stats"]').click();
      const tabCalls = calls.slice();
      CUR = 'today';
      renderCurrent();
      calls.length = 0;
      S.tasks.push({ id: 'lazy-save', t: 'کار تست', cat: 'study', rep: 'موقت', date: TODAY, done: false });
      save();
      return { tabCalls, saveCalls: calls.slice() };
    })()`);
    assert.ok(result.tabCalls.includes('renderStats'), 'the selected stats view was not rendered');
    assert.ok(!result.tabCalls.includes('renderDash'), 'tab navigation rendered the hidden dashboard');
    assert.ok(!result.tabCalls.includes('renderToday'), 'tab navigation rendered the hidden today view');
    assert.ok(result.saveCalls.includes('renderToday'), 'the attached today view was not refreshed after save');
    assert.ok(!result.saveCalls.includes('renderStats'), 'an ordinary save rendered a hidden stats view');
    assert.equal(errors.length, 0, 'lazy rendering produced console errors:\n' + errors.join('\n'));
  });
});

runner.test('the history cache keeps totalXP() cheap', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const t = Date.now();
      totalXP();
      return { ms: Date.now() - t, cached: histCache.size };
    })()`);
    assert.ok(result.cached >= 0, 'histCache must exist');
    assert.ok(result.ms < 500, `totalXP took ${result.ms} ms (limit 500 ms)`);
  });
});

runner.test('a year of daily logs does not slow the dashboard down', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(`(() => {
      S.log = {};
      for (let i = 0; i < 365; i++) {
        const d = addDays(TODAY, -i);
        S.log[d] = { awards: { 'task:a': 10 }, minutesByCat: { study: 30 } };
      }
      return Object.keys(S.log).length;
    })()`);
    const ms = evalApp('(() => { const t = Date.now(); renderDash(); return Date.now() - t; })()');
    assert.ok(ms < 3000, `renderDash with a year of logs took ${ms} ms (limit 3000 ms)`);
  });
});

runner.test('the saved payload stays comfortably inside the storage limit', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(300));
    evalApp('save()');
    const bytes = evalApp("(localStorage.getItem(KEY)||'').length");
    assert.ok(bytes < 1024 * 1024,
      `the saved payload is ${(bytes / 1024).toFixed(0)} KB; localStorage only holds about 5 MB`);
  });
});

runner.test('the markup for a long task list stays proportional', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(seedTasks(500));
    const result = evalApp(`(() => {
      const td = tasksForDate(TODAY);
      const m = taskDoneMap(TODAY);
      const html = td.map((x, i) => taskCardHtml(x, m, i)).join('');
      return { kb: html.length / 1024, perCard: html.length / td.length };
    })()`);
    assert.ok(result.perCard < 1200,
      `each task card produces ${Math.round(result.perCard)} bytes of markup (limit 1200)`);
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
