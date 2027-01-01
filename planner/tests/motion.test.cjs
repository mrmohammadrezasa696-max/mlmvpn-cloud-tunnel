/* Motion for content that comes and goes.

   When a list is replaced, the rows that were added should settle into
   place and the rows that were removed should fade out instead of
   simply vanishing between two frames. These checks pin down that
   behaviour, and also that the rows are never shown twice.
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — content motion');

/* Puts a set of tasks in the state and draws the today view. */
function seed(evalApp, ids) {
  const rows = ids
    .map(id => `{id:'${id}',t:'کار ${id}',cat:'study',min:30,rep:'موقت',date:TODAY,done:false}`)
    .join(',');
  evalApp(`(() => {
    S.tasks=[${rows}];
    CUR='today';
    renderScope('today');
    return true;
  })()`);
}

/* The ids the today list is showing right now. */
function listIds(window) {
  const list = window.document.getElementById('todayList');
  return Array.from(list.children).map(c => c.getAttribute('data-tid'));
}

runner.test('a row that was added gets an entrance', async () => {
  await withApp(async ({ window, evalApp }) => {
    seed(evalApp, ['m1']);
    await new Promise(r => setTimeout(r, 200));

    evalApp(`(() => {
      S.tasks.push({id:'m2',t:'کار دوم',cat:'study',min:30,rep:'موقت',date:TODAY,done:false});
      renderScope('today');
      return true;
    })()`);

    const entering = window.document.querySelectorAll('#todayList .motion-enter');
    assert.equal(entering.length, 1, 'the new row did not get an entrance');
    assert.equal(entering[0].getAttribute('data-tid'), 'm2',
      'the wrong row got the entrance');
  });
});

runner.test('a row that was removed gets an exit', async () => {
  await withApp(async ({ window, evalApp }) => {
    seed(evalApp, ['m1', 'm2']);
    await new Promise(r => setTimeout(r, 200));

    evalApp(`(() => {
      S.tasks=S.tasks.filter(t=>t.id!=='m1');
      renderScope('today');
      return true;
    })()`);

    const leaving = window.document.querySelectorAll('.motion-leave');
    assert.equal(leaving.length, 1, 'the removed row did not get an exit');
    assert.equal(leaving[0].getAttribute('data-tid'), 'm1',
      'the wrong row got the exit');

    /* The row that is still there must be in the list, and the row that
       is leaving must be out of it. */
    const ids = listIds(window);
    assert.ok(ids.indexOf('m2') !== -1, 'the remaining row went missing');
    assert.ok(ids.indexOf('m1') === -1, 'the removed row is still in the list');
  });
});

runner.test('a row is never shown twice', async () => {
  await withApp(async ({ window, evalApp }) => {
    seed(evalApp, ['m1', 'm2']);
    await new Promise(r => setTimeout(r, 200));

    evalApp(`(() => {
      S.tasks=S.tasks.filter(t=>t.id!=='m1');
      renderScope('today');
      return true;
    })()`);

    const ids = listIds(window);
    assert.equal(ids.length, 1, 'the list holds ' + ids.length + ' rows, expected 1');
    assert.equal(ids[0], 'm2', 'the list holds the wrong row');

    /* And once the exit has run its course, nothing is left behind. */
    await new Promise(r => setTimeout(r, 600));
    assert.equal(window.document.querySelectorAll('.motion-leaving').length, 0,
      'the holder for the fading row was left behind');
    assert.equal(window.document.querySelectorAll('.motion-leave').length, 0,
      'the fading row was left behind');
  });
});

runner.test('a row that stays put is left alone', async () => {
  await withApp(async ({ window, evalApp }) => {
    seed(evalApp, ['m1', 'm2']);
    await new Promise(r => setTimeout(r, 200));

    /* Changing a row in place and drawing the view again must not make
       it look as though it arrived or was removed. */
    evalApp(`(() => {
      S.tasks[0].t='عنوان تازه';
      renderScope('today');
      return true;
    })()`);

    assert.equal(window.document.querySelectorAll('#todayList .motion-enter').length, 0,
      'an unchanged row was given an entrance');
    assert.equal(window.document.querySelectorAll('.motion-leave').length, 0,
      'an unchanged row was given an exit');
    assert.equal(listIds(window).length, 2, 'the list lost a row');
  });
});

runner.test('the list is emptied without leaving rows behind', async () => {
  await withApp(async ({ window, evalApp }) => {
    seed(evalApp, ['m1', 'm2']);
    await new Promise(r => setTimeout(r, 200));

    evalApp(`(() => {
      S.tasks=[];
      renderScope('today');
      return true;
    })()`);

    assert.equal(window.document.querySelectorAll('.motion-leave').length, 2,
      'the removed rows did not get an exit');
    assert.equal(listIds(window).length, 1,
      'the list should hold only the empty notice');

    await new Promise(r => setTimeout(r, 600));
    assert.equal(window.document.querySelectorAll('.motion-leaving').length, 0,
      'the holder for the fading rows was left behind');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
