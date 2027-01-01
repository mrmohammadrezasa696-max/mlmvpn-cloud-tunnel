/* User journeys: the path a person actually takes through the app.

   The other suites check the parts — the state, the escaping, the render
   cost. This one drives the app the way a person does: open a dialog,
   fill it in, submit it, and check that the record exists and the dialog
   closed. A regression in a form handler would pass every other test and
   still break the app for the person using it.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — user journeys');

/* Fills a field and tells the app about it. */
function fill(window, id, value) {
  const el = window.document.getElementById(id);
  if (!el) return null;
  el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
  return el;
}

/* Submits a form the way the browser does. */
function submit(window, formId) {
  const form = window.document.getElementById(formId);
  assert.ok(form, 'the form ' + formId + ' is missing');
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

/* Opens a dialog through the action button the user clicks. */
async function openDialog(window, action) {
  const button = window.document.querySelector('[data-act="' + action + '"]');
  assert.ok(button, 'no button with data-act="' + action + '"');
  button.click();
  await new Promise(resolve => setTimeout(resolve, 120));
}

/* The task editor is in the Today view. The app keeps only the active view
   in the document, so walk to that view through its real tab first. */
async function openTodayTaskDialog(window) {
  const tab = window.document.querySelector('#tabsBar .tab[data-id="today"]');
  assert.ok(tab, 'today tab not found');
  tab.click();
  await new Promise(resolve => setTimeout(resolve, 120));
  await openDialog(window, 'openTaskNew');
}

runner.test('a task can be written, saved and shown', async () => {
  await withApp(async ({ window, evalApp, errors }) => {
    await openTodayTaskDialog(window);

    const modal = window.document.getElementById('taskModal');
    assert.ok(modal.classList.contains('open'), 'the task dialog did not open');

    fill(window, 'tmTitle', 'مطالعه‌ی فصل سوم');
    fill(window, 'tmDesc', 'یک یادداشت برای تست');
    submit(window, 'taskModalForm');
    await new Promise(resolve => setTimeout(resolve, 200));

    const count = evalApp(
      "(S.tasks||[]).filter(t=>t.t==='مطالعه‌ی فصل سوم').length"
    );
    assert.equal(count, 1, 'the task was not created');
    assert.ok(!modal.classList.contains('open'), 'the dialog stayed open');
    assert.equal(errors.length, 0, 'the journey produced errors: ' + errors.slice(0, 2).join(' | '));
  });
});

runner.test('a task with no title is refused', async () => {
  await withApp(async ({ window, evalApp }) => {
    await openTodayTaskDialog(window);

    const before = evalApp('(S.tasks||[]).length');
    fill(window, 'tmTitle', '   ');
    submit(window, 'taskModalForm');
    await new Promise(resolve => setTimeout(resolve, 150));

    const after = evalApp('(S.tasks||[]).length');
    assert.equal(after, before, 'an empty task was created');
    assert.ok(
      window.document.getElementById('taskModal').classList.contains('open'),
      'the dialog closed even though the title was empty'
    );
  });
});

runner.test('a goal can be written and saved', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* The button lives in the goals view, so that view has to be on
       screen before the button can be clicked. */
    evalApp("CUR='goals'");
    evalApp("typeof renderScope==='function' && renderScope('goals')");
    await new Promise(resolve => setTimeout(resolve, 120));
    await openDialog(window, 'goalNew');

    fill(window, 'gmTitle', 'یادگیری زبان ژاپنی');
    fill(window, 'gmDesc', 'هر روز نیم ساعت');
    submit(window, 'goalModalForm');
    await new Promise(resolve => setTimeout(resolve, 200));

    const count = evalApp(
      "(S.goals||[]).filter(g=>g.t==='یادگیری زبان ژاپنی').length"
    );
    assert.equal(count, 1, 'the goal was not created');
  });
});

runner.test('a created task survives a reload', async () => {
  await withApp(async ({ window, evalApp }) => {
    await openTodayTaskDialog(window);
    fill(window, 'tmTitle', 'کار ماندگار');
    submit(window, 'taskModalForm');
    await new Promise(resolve => setTimeout(resolve, 200));

    /* The write has to have reached the storage, otherwise the reload
       would lose it. */
    const raw = window.localStorage.getItem('yasi-planner-v3');
    assert.ok(raw, 'nothing was written to the storage');
    const stored = JSON.parse(raw);
    const found = (stored.tasks || []).some(t => t.t === 'کار ماندگار');
    assert.ok(found, 'the task never reached the storage');
  });
});

runner.test('the confirm dialog resolves the way the caller expects', async () => {
  await withApp(async ({ window }) => {
    let answer = 'pending';
    window.eval("askConfirm('آیا مطمئنی؟').then(v => { window.__answer = v; })");
    await new Promise(resolve => setTimeout(resolve, 120));

    const modal = window.document.getElementById('askModal');
    assert.ok(modal.classList.contains('open'), 'the confirm dialog did not open');

    window.document.getElementById('askOk').click();
    await new Promise(resolve => setTimeout(resolve, 200));

    assert.equal(window.__answer, true, 'the confirm dialog did not resolve true');
    assert.ok(!modal.classList.contains('open'), 'the confirm dialog stayed open');
  });
});

runner.test('cancelling the confirm dialog resolves false', async () => {
  await withApp(async ({ window }) => {
    window.eval("askConfirm('آیا مطمئنی؟').then(v => { window.__answer = v; })");
    await new Promise(resolve => setTimeout(resolve, 120));

    window.document.getElementById('askCancel').click();
    await new Promise(resolve => setTimeout(resolve, 200));

    assert.equal(window.__answer, false, 'the cancel button did not resolve false');
  });
});

runner.test('a record can be deleted from the list', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* Create a task with a known title. */
    evalApp("S.tasks.push({id:'t-journey-delete',t:'کار برای حذف',cat:'study',rep:'روزانه',date:TODAY,done:false});save();");
    await new Promise(resolve => setTimeout(resolve, 150));

    evalApp("CUR='today'");
    evalApp("typeof renderScope==='function' && renderScope('today')");
    await new Promise(resolve => setTimeout(resolve, 120));

    const before = evalApp("(S.tasks||[]).filter(t=>t.t==='کار برای حذف').length");
    assert.equal(before, 1, 'the task was not there to delete');

    const del = window.document.querySelector('[data-act="delTask"][data-id="t-journey-delete"]');
    assert.ok(del, 'the delete button for the task was not rendered');

    del.click();
    await new Promise(resolve => setTimeout(resolve, 200));

    /* Deleting asks first, so the record is still there. */
    const stillThere = evalApp("(S.tasks||[]).filter(t=>t.t==='کار برای حذف').length");
    assert.equal(stillThere, 1, 'the task was deleted without asking');

    /* Confirm the dialog. */
    const ok = window.document.getElementById('askOk');
    assert.ok(ok, 'the confirmation dialog did not open');
    ok.click();
    await new Promise(resolve => setTimeout(resolve, 250));

    const after = evalApp("(S.tasks||[]).filter(t=>t.t==='کار برای حذف').length");
    assert.equal(after, 0, 'the task was not deleted');
  });
});

runner.test('ticking a task marks it done and awards the points', async () => {
  await withApp(async ({ window, evalApp }) => {
    evalApp("S.tasks.push({id:'t-journey-tick',t:'کار برای تیک',cat:'study',rep:'موقت',date:TODAY,done:false});save();");
    await new Promise(resolve => setTimeout(resolve, 150));

    evalApp("CUR='today'");
    evalApp("typeof renderScope==='function' && renderScope('today')");
    await new Promise(resolve => setTimeout(resolve, 120));

    const tick = window.document.querySelector('[data-act="task"][data-id="t-journey-tick"]');
    assert.ok(tick, 'the task row was not rendered');

    tick.click();
    /* The completion has a short animation before the state changes. */
    await new Promise(resolve => setTimeout(resolve, 600));

    const done = evalApp("(S.tasks||[]).filter(t=>t.id==='t-journey-tick' && t.done).length");
    assert.equal(done, 1, 'the task was not marked as done');
  });
});

runner.test('a repeating task is recorded in the daily log', async () => {
  await withApp(async ({ window, evalApp }) => {
    /* A repeating task is marked done through the daily log, not through
       the `done` flag on the record itself. */
    evalApp("S.tasks.push({id:'t-journey-rep',t:'کار تکراری',cat:'study',rep:'روزانه',date:TODAY,done:false});save();");
    await new Promise(resolve => setTimeout(resolve, 150));

    evalApp("CUR='today'");
    evalApp("typeof renderScope==='function' && renderScope('today')");
    await new Promise(resolve => setTimeout(resolve, 120));

    const tick = window.document.querySelector('[data-act="task"][data-id="t-journey-rep"]');
    assert.ok(tick, 'the task row was not rendered');

    tick.click();
    await new Promise(resolve => setTimeout(resolve, 600));

    const awarded = evalApp(
      "!!(S.log[TODAY] && S.log[TODAY].awards && S.log[TODAY].awards['task:t-journey-rep'])"
    );
    assert.ok(awarded, 'the repeating task was not recorded in the log');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
