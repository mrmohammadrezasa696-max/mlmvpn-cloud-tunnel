/* Storage, import/export and state-normalisation tests.
   Run with: node planner/tests/state.test.cjs
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — state, storage, import/export');

runner.test('storage key and seed shape are stable', async () => {
  await withApp(async ({ evalApp }) => {
    assert.equal(evalApp('KEY'), 'yasi-planner-v3', 'storage key must not change');
    assert.equal(evalApp('Object.keys(SEED).length > 30'), true);
    assert.equal(evalApp('Array.isArray(SEED.tasks)'), true);
    assert.equal(evalApp('SEED.tasks.length'), 0, 'seed must not contain demo tasks');
  });
});

runner.test('normalizeState repairs wrong types without losing good data', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const n = normalizeState({ tasks: 'bad', goals: 42, log: [], settings: 7 });
      return { tasks: n.tasks.length, goals: n.goals.length, logType: typeof n.log, settings: typeof n.settings };
    })()`);
    assert.deepEqual(result, { tasks: 0, goals: 0, logType: 'object', settings: 'object' });
  });
});

runner.test('normalizeState rejects prototype-polluting keys', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const incoming = JSON.parse('{"settings":{"__proto__":{"polluted":1}},"tasks":[{"id":"t1","t":"ok"}]}');
      const merged = Object.assign(JSON.parse(JSON.stringify(SEED)), incoming);
      const n = normalizeState(merged);
      return {
        globalPolluted: ({}).polluted === 1,
        ownPolluted: n.settings && n.settings.polluted === 1,
        tasks: n.tasks.length,
      };
    })()`);
    assert.equal(result.globalPolluted, false, 'Object.prototype must not be polluted');
    assert.equal(result.ownPolluted, false, 'settings must not inherit a polluted prototype');
    assert.equal(result.tasks, 1, 'real data must survive');
  });
});

runner.test('importing a backup with a broken finance.accounts keeps the app usable', async () => {
  await withApp(async ({ evalApp, errors }) => {
    const result = evalApp(`(() => {
      const n = normalizeState({ finance: { accounts: { main: 5 } } });
      return { isArray: Array.isArray(n.finance.accounts), type: typeof n.finance.accounts };
    })()`);
    assert.equal(result.isArray, true,
      'finance.accounts must always be an array (a number here would wipe the user\'s balances)');
  });
});

runner.test('importing a non-object backup does not corrupt the state', async () => {
  await withApp(async ({ evalApp }) => {
    const cases = evalApp(`(() => {
      const out = [];
      for (const raw of ['null', '[]', '"text"', '42', 'true']) {
        try {
          const parsed = JSON.parse(raw);
          const n = normalizeState(parsed);
          out.push({ raw, ok: Array.isArray(n.tasks) && typeof n.log === 'object' });
        } catch (e) {
          out.push({ raw, ok: false, error: e.message });
        }
      }
      return out;
    })()`);
    for (const c of cases) {
      assert.equal(c.ok, true, `normalizeState failed for ${c.raw}: ${c.error || ''}`);
    }
  });
});

runner.test('stripDemoData removes only the exact demo records', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const data = {
        tasks: [{ id: 'd1', t: 'کلاس‌های دانشگاه' }, { id: 'u1', t: 'کار من' }],
        goals: [{ id: 'g1', t: 'قبولی ترم ۱ هوشبری' }, { id: 'u2', t: 'هدف من' }],
      };
      stripDemoData(data);
      return { tasks: data.tasks.map(t => t.id), goals: data.goals.map(g => g.id) };
    })()`);
    assert.deepEqual(result.tasks, ['u1'], 'demo task must go, user task must stay');
    assert.deepEqual(result.goals, ['u2'], 'demo goal must go, user goal must stay');
  });
});

runner.test('export → import round trip keeps the data', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      S.tasks = [{ id: 'rt1', t: 'کار تست', cat: 'study', sub: '', pri: 'مهم', min: 30, rep: 'موقت', date: TODAY, done: false }];
      S.goals = [{ id: 'rg1', t: 'هدف تست', type: 'manual', cat: 'study' }];
      save();
      const json = JSON.stringify(S);
      const restored = stripDemoData(normalizeState(Object.assign(JSON.parse(JSON.stringify(SEED)), JSON.parse(json))));
      return {
        tasks: restored.tasks.length,
        goals: restored.goals.length,
        title: restored.tasks[0] && restored.tasks[0].t,
      };
    })()`);
    assert.deepEqual(result, { tasks: 1, goals: 1, title: 'کار تست' });
  });
});

runner.test('save() reports a storage failure instead of failing silently', async () => {
  await withApp(async ({ evalApp, window }) => {
    /* jsdom's Storage is a proxy: patching `setItem` on the instance is
       ignored, so the whole localStorage object is replaced instead. */
    const result = evalApp(`(() => {
      const original = window.localStorage;
      const failing = {
        getItem: k => original.getItem(k),
        removeItem: k => original.removeItem(k),
        setItem: () => { throw new Error('QuotaExceededError'); },
        clear: () => original.clear(),
        key: i => original.key(i),
        length: 0,
      };
      Object.defineProperty(window, 'localStorage', { value: failing, configurable: true, writable: true });
      let threw = false;
      let returned;
      try { returned = save(); } catch (e) { threw = true; }
      Object.defineProperty(window, 'localStorage', { value: original, configurable: true, writable: true });
      return { threw, returned };
    })()`);
    assert.equal(result.threw, false, 'save() must not throw when the quota is full');
    assert.equal(result.returned, false, 'save() must report failure to the caller');
  });
});

runner.test('data survives a page reload (persistence round trip)', async () => {
  await withApp(async ({ evalApp }) => {
    evalApp(`S.tasks = [{ id: 'persist1', t: 'ماندگار', cat: 'study', date: TODAY, done: false }]; save();`);
    const raw = evalApp(`localStorage.getItem(KEY)`);
    assert.includes(raw, 'persist1', 'task must be written to localStorage');
    const reparsed = evalApp(`(() => { const d = JSON.parse(localStorage.getItem(KEY)); return d.tasks.length; })()`);
    assert.equal(reparsed, 1);
  });
});

runner.test('parseISO rejects impossible dates instead of silently shifting them', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const check = v => { const d = parseISO(v); return isNaN(d.getTime()) ? 'invalid' : d.toISOString().slice(0, 10); };
      return { bad: check('2024-13-45'), empty: check(''), ok: check('2024-03-31') };
    })()`);
    assert.equal(result.bad, 'invalid', '2024-13-45 is not a real date');
    assert.equal(result.empty, 'invalid', 'empty string is not a date');
    assert.equal(result.ok, '2024-03-31', 'a valid date must still parse');
  });
});

runner.test('generated ids are unique even inside the same millisecond', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const ids = [];
      for (let i = 0; i < 500; i++) ids.push(uid('t'));
      return { total: ids.length, unique: new Set(ids).size };
    })()`);
    assert.equal(result.unique, result.total, 'uid() must never repeat');
  });
});

runner.test('toggling a task twice leaves no leftover XP award', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      /* Any write that is still waiting from an earlier step is flushed
         first, so it cannot land after this test has changed the state. */
      if (typeof PlannerStore !== 'undefined' && PlannerStore && typeof PlannerStore.flush === 'function') {
        PlannerStore.flush();
      }
      S.tasks = []; S.log = {};
      const t = { id: 'q1', t: 'x', cat: 'study', min: 30, date: TODAY, done: false };
      S.tasks.push(t);
      toggleTask(t, TODAY);
      const after = JSON.stringify((S.log[TODAY].awards || {}));
      toggleTask(t, TODAY);
      const back = JSON.stringify((S.log[TODAY].awards || {}));
      return { after, back };
    })()`);
    assert.equal(result.after, '{"task:q1":4}', 'first toggle awards XP');
    assert.equal(result.back, '{}', 'second toggle must remove the award');
  });
});

runner.test('layout settings are clamped to sane ranges', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const l = normalizeLayoutSettings({ fontScale: 9999, tabFontSize: -5, boxScale: 0, orientation: 'weird' });
      return { fontScale: l.fontScale, tabFontSize: l.tabFontSize, boxScale: l.boxScale, orientation: l.orientation };
    })()`);
    assert.equal(result.fontScale, 120, 'fontScale must be clamped to max 120');
    assert.equal(result.tabFontSize, 0, 'negative tab font size must fall back to 0');
    assert.equal(result.boxScale, 100, 'invalid boxScale must use the default');
    assert.equal(result.orientation, 'auto', 'unknown orientation must fall back');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
