/* Two tabs of the same app share one copy of the data.

   The planner keeps everything in localStorage. If the user opens the app
   in a second tab — which is easy to do, and easy to forget — both tabs
   write to the same place. Whichever tab wrote last simply replaced the
   other one, so a task added in one tab could vanish when the other tab
   saved something.

   These checks make sure that a change made in another tab is read
   before this tab writes, and that the user is told when the tabs do not
   agree.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — two tabs at once');

runner.test('a change from another tab is read before writing', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* Simulate what another tab did: it wrote a state that contains a
       task this tab has never seen. */
    evalApp(`(() => {
      const other = JSON.parse(JSON.stringify(S));
      other.tasks = [{ id: 'from-other-tab', t: 'کار تب دیگر', cat: 'study', date: TODAY, done: false }];
      localStorage.setItem(KEY, JSON.stringify(other));
      return true;
    })()`);

    /* This tab now saves something of its own. */
    evalApp(`(() => {
      S.tasks.push({ id: 'mine', t: 'کار من', cat: 'study', date: TODAY, done: false });
      save();
      return true;
    })()`);

    const ids = evalApp(`(S.tasks||[]).map(t=>t.id)`);
    assert.ok(ids.includes('from-other-tab'),
      'the change from the other tab was lost: ' + JSON.stringify(ids));
    assert.ok(ids.includes('mine'),
      'the change from this tab was lost: ' + JSON.stringify(ids));
  });
});

runner.test('the stored data keeps both tasks', async () => {
  await withApp(async ({ window, evalApp }) => {
    evalApp(`(() => {
      const other = JSON.parse(JSON.stringify(S));
      other.tasks = [{ id: 'from-other-tab', t: 'کار تب دیگر', cat: 'study', date: TODAY, done: false }];
      localStorage.setItem(KEY, JSON.stringify(other));
      S.tasks.push({ id: 'mine', t: 'کار من', cat: 'study', date: TODAY, done: false });
      save();
      return true;
    })()`);

    const ids = evalApp(`(JSON.parse(localStorage.getItem(KEY)).tasks||[]).map(t=>t.id)`);
    assert.ok(ids.includes('from-other-tab'),
      'the stored data lost the other tab: ' + JSON.stringify(ids));
    assert.ok(ids.includes('mine'),
      'the stored data lost this tab: ' + JSON.stringify(ids));
  });
});

runner.test('the app listens for a change made in another tab', async () => {
  await withApp(async ({ window, evalApp }) => {
    const listens = evalApp(
      "typeof PlannerStore!=='undefined' && !!PlannerStore && typeof PlannerStore.refreshFromStorage==='function'"
    );
    assert.ok(listens, 'the app cannot read a change made in another tab');

    /* A storage event is what the browser sends when another tab
       writes. The app has to react to it. */
    const reacted = await new Promise(resolve => {
      evalApp(`(() => {
        const other = JSON.parse(JSON.stringify(S));
        other.tasks = [{ id: 'event-task', t: 'کار رویداد', cat: 'study', date: TODAY, done: false }];
        localStorage.setItem(KEY, JSON.stringify(other));
        return true;
      })()`);
      window.dispatchEvent(new window.StorageEvent('storage', {
        key: evalApp('KEY'),
        newValue: evalApp('localStorage.getItem(KEY)'),
      }));
      setTimeout(() => resolve(true), 60);
    });

    const ids = evalApp(`(S.tasks||[]).map(t=>t.id)`);
    assert.ok(ids.includes('event-task'),
      'the app ignored the change made in another tab: ' + JSON.stringify(ids));
  });
});

runner.test('a broken stored state does not break the app', async () => {
  await withApp(async ({ window, evalApp, errors }) => {
    evalApp(`localStorage.setItem(KEY, '{not json at all')`);
    evalApp(`S.tasks.push({ id: 'mine', t: 'کار من', cat: 'study', date: TODAY, done: false }); save();`);
    await new Promise(resolve => setTimeout(resolve, 100));

    const tasks = evalApp(`(S.tasks||[]).length`);
    assert.ok(tasks >= 1, 'the app lost its own data after a broken read');
    assert.equal(
      errors.filter(e => /storage write failed|Quota/i.test(e)).length, 0,
      'the app complained about storage: ' + errors.slice(0, 2).join(' | ')
    );
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
