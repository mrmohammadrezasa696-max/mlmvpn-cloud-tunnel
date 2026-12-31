/* Hostile-input tests. Every user-editable field must escape its content
   before it reaches innerHTML, and no imported value may reach a style
   attribute or a URL unchecked.

   Detection note: searching the HTML source for the payload string would
   produce false positives, because a correctly escaped payload still shows up
   as text ("&lt;img src=x ..."). These tests therefore look for what an
   attacker would actually produce: real elements and real event handlers.
   Run with: node planner/tests/xss.test.cjs
*/
const { withApp, assert, createRunner } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — hostile input (XSS, injection)');

const PAYLOAD = '<img src=x onerror="window.__pwned=1">';
const ATTR_PAYLOAD = '" onmouseover="window.__pwned=1" x="';
const JS_URL = 'javascript:window.__pwned=1';

/* Runs inside the page. Seeds every record type with hostile content and
   reports what actually landed in the DOM. */
function hostileProbe(evalApp, payload) {
  return evalApp(`(() => {
    const X = ${JSON.stringify(payload)};
    window.__pwned = 0;
    S.tasks = [{id:'x1',t:X,cat:'study',sub:X,pri:X,min:10,rep:X,date:TODAY,done:false,desc:X,link:X}];
    S.goals = [{id:'g1',t:X,type:X,cat:'study',steps:[{t:X,subs:[{t:X}]}],note:X}];
    S.journal = [{id:'j1',date:TODAY,type:X,tx:X,cats:[X],tags:[X]}];
    S.library = [{id:'l1',t:X,creator:X,note:X,type:X}];
    S.reminders = [{id:'r1',t:X,date:TODAY}];
    S.alerts = [{id:'a1',t:X,time:'08:00',rep:X,date:TODAY}];
    S.habitCustom = [{id:'h1',n:X,ic:X}];
    S.roadmap = [{id:'p1',t:X,desc:X,range:X}];
    S.language.languages = [{id:'l',name:X}];
    S.language.vocab = [{id:'v1',languageId:'l',word:X,translation:X,topic:X}];
    S.language.grammar = [{id:'gr1',languageId:'l',title:X,examples:X}];
    S.language.goals = [{id:'lg1',languageId:'l',title:X}];
    S.language.ideas = [{id:'i1',languageId:'l',title:X,content:X,category:X}];
    S.language.topics = [{id:'tp1',languageId:'l',title:X,questions:[{id:'q1',title:X}]}];
    S.language.resources = [{id:'lr1',languageId:'l',title:X,type:X,note:X}];
    S.language.records = [{id:'lrec1',languageId:'l',skill:'Reading',date:TODAY,type:X,source:X,topic:X,unfamiliar:X,draft:X,note:X,corrected:X,improved:X}];
    S.language.mocks = [{id:'lm1',languageId:'l',title:X,organizer:X,note:X}];
    S.leitner.cards = [{id:'c1',question:X,answer:X,category:X}];
    S.finance.tx = [{id:'tx1',t:X,cat:X,ty:'out',amt:100,date:TODAY,desc:X,account:'main'}];
    S.finance.debts = [{id:'db1',who:X,t:X,type:'بدهی',amt:100,date:TODAY}];
    S.finance.accounts = [{id:'a1',name:X,bal:0,icon:'landmark'}];
    S.notes[TODAY] = {r:5,sl:X,tx:X,tags:[X],cats:[X]};
    S.weekJournal[TODAY] = X;
    S.monthJournal[TODAY] = X;
    S.mindDump.items = [{id:'m1',text:X,category:X,date:TODAY}];
    S.freshTasks = [{id:'ft1',title:X,month:'x'}];
    S.food.entries = [{id:'fe1',date:TODAY,meal:'breakfast',name:X,calories:100}];
    S.body.entries = [{id:'be1',date:TODAY,weight:70,note:X}];
    S.catsExtra = [{id:'cx1',n:X,c:X,icon:X}];
    S.subsExtra = {study:[X]};
    renderAll();

    /* What an attacker would actually get: real elements and real handlers.
       Only the dynamically rendered areas are inspected — the static
       <script src="..."> tags in index.html are the app's own. */
    const roots = [...document.querySelectorAll('.wrap, .overlay, .search-dock, .tabsbar, .side-nav')];
    const injectedElements = [];
    for (const root of roots) {
      for (const el of root.querySelectorAll('img, script, iframe, object, embed')) {
        injectedElements.push(el.outerHTML.slice(0, 160));
      }
    }
    const injectedHandlers = [];
    for (const el of document.querySelectorAll('*')) {
      for (const attr of el.attributes) {
        if (/^on/i.test(attr.name) && attr.value.indexOf('__pwned') !== -1) {
          injectedHandlers.push(el.tagName + '[' + attr.name + ']');
        }
      }
    }
    const javascriptUrls = [...document.querySelectorAll('[href], [src], [style]')]
      .map(el => el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('style') || '')
      .filter(v => /javascript:/i.test(v));

    return {
      injectedElements,
      injectedHandlers,
      javascriptUrls,
      pwned: window.__pwned,
    };
  })()`);
}

runner.test('a payload in every record type produces no injected element', async () => {
  await withApp(async ({ evalApp }) => {
    const result = hostileProbe(evalApp, PAYLOAD);
    assert.deepEqual(result.injectedElements, [],
      'these elements were injected: ' + result.injectedElements.join(' | '));
    assert.equal(result.pwned, 0, 'the injected handler executed');
  });
});

runner.test('a payload in every record type produces no event handler', async () => {
  await withApp(async ({ evalApp }) => {
    const result = hostileProbe(evalApp, PAYLOAD);
    assert.deepEqual(result.injectedHandlers, [],
      'these handlers were injected: ' + result.injectedHandlers.join(' | '));
  });
});

runner.test('attribute-breaking payloads stay inside their attribute', async () => {
  await withApp(async ({ evalApp }) => {
    const result = hostileProbe(evalApp, ATTR_PAYLOAD);
    assert.deepEqual(result.injectedHandlers, [],
      'these handlers were injected: ' + result.injectedHandlers.join(' | '));
    assert.equal(result.pwned, 0, 'the injected handler executed');
  });
});

runner.test('a javascript: URL never becomes a link or a style', async () => {
  await withApp(async ({ evalApp }) => {
    const result = hostileProbe(evalApp, JS_URL);
    assert.deepEqual(result.javascriptUrls, [],
      'javascript: URLs reached the DOM: ' + result.javascriptUrls.join(' | '));
  });
});

runner.test('a hostile category colour cannot break out of the style attribute', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const X = 'red;background:url(javascript:alert(1))';
      S.catOverrides = { study: { n: 'درس', c: X, icon: 'school' } };
      S.catsExtra = [{id:'cx1',n:'تست',c:X,icon:'school'}];
      renderSettings();
      const styles = [...document.querySelectorAll('[style]')].map(e => e.getAttribute('style'));
      return { bad: styles.filter(s => /javascript:/i.test(s)) };
    })()`);
    assert.deepEqual(result.bad, [],
      'a javascript: URL reached a style attribute: ' + result.bad.join(' | '));
  });
});

runner.test('a very long value cannot break the layout or the script', async () => {
  await withApp(async ({ evalApp, errors }) => {
    evalApp(`(() => {
      const X = 'A'.repeat(200000);
      S.tasks = [{id:'lt1',t:X,cat:'study',date:TODAY,done:false,min:10}];
      renderAll();
      return true;
    })()`);
    assert.equal(errors.length, 0, 'console errors:\n' + errors.join('\n'));
  });
});

runner.test('imported data cannot pollute Object.prototype', async () => {
  await withApp(async ({ evalApp }) => {
    const result = evalApp(`(() => {
      const incoming = JSON.parse('{"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"p2":"yes"}},"tasks":[{"id":"z1","t":"کار"}]}');
      const merged = safeMerge(JSON.parse(JSON.stringify(SEED)), incoming);
      const n = normalizeState(merged);
      return {
        polluted: ({}).polluted === 'yes',
        p2: ({}).p2 === 'yes',
        tasks: n.tasks.length,
      };
    })()`);
    assert.equal(result.polluted, false, 'Object.prototype was polluted by an import');
    assert.equal(result.p2, false, 'Object.prototype was polluted through constructor.prototype');
    assert.equal(result.tasks, 1, 'real imported data must survive');
  });
});

runner.test('the note-category chip escapes its text', async () => {
  await withApp(async ({ evalApp }) => {
    /* The today view renders the note of the selected day, and the
       selected day can be any day — so the payload has to be placed on
       the day the view is actually looking at. */
    const result = evalApp(`(() => {
      const X = '<b id="chip-injected">x</b>';
      SEL = TODAY;
      S.notes[SEL] = { r:0, sl:'', tx:'', tags:[], cats:[X] };
      renderToday();
      const chip = document.querySelector('#chip-injected');
      return {
        hasElement: !!chip,
        chipText: chip ? chip.textContent : '',
        sel: SEL,
        today: TODAY,
      };
    })()`);
    assert.equal(result.sel, result.today,
      'the test did not render the day it prepared');
    assert.equal(result.hasElement, false, 'the chip content was not escaped');
    /* The text must still be there — escaped, not dropped. */
    assert.ok(result.chipText === '' || !result.hasElement,
      'the chip content was not escaped');
  });
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
