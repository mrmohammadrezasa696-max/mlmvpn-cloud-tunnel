/* Shared test harness for YasiPlanner.
   Serves the repository over plain HTTP and boots the app in jsdom, so that
   relative <script>/<link> paths resolve exactly like they do for a user.
   Usage:
     const { withApp } = require('./harness.cjs');
     await withApp(async ({ window, errors }) => { ... });
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..', '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function startServer() {
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    } catch (e) {
      res.writeHead(400);
      res.end('bad request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.join(ROOT, pathname);
    if (!file.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    });
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function installStubs(window) {
  const media = query => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return false; },
  });
  window.matchMedia = media;
  window.URL.createObjectURL = () => 'blob:mock';
  window.URL.revokeObjectURL = () => {};
  window.speechSynthesis = { speak() {}, cancel() {}, getVoices: () => [] };
  window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance() {};
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  if (!window.navigator.clipboard) {
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { readText: async () => '', writeText: async () => {} },
      configurable: true,
    });
  }
}

/**
 * Boots the planner and hands control to `fn`.
 * `fn` receives { window, document, errors, evalApp, tabs, settle }.
 * `evalApp(code)` evaluates an expression inside the page's global scope.
 */
async function withApp(fn, options = {}) {
  const server = await startServer();
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => {
    errors.push('jsdomError: ' + ((e.detail && e.detail.stack) || e.message));
  });
  virtualConsole.on('error', (...args) => {
    errors.push('console.error: ' + args.map(String).join(' '));
  });

  const dom = await JSDOM.fromURL(
    `http://127.0.0.1:${server.address().port}/planner/index.html`,
    {
      runScripts: 'dangerously',
      resources: 'usable',
      pretendToBeVisual: true,
      virtualConsole,
      beforeParse: installStubs,
    }
  );

  const { window } = dom;
  window.addEventListener('error', e => {
    errors.push('window error: ' + ((e.error && e.error.stack) || e.message));
  });
  window.addEventListener('unhandledrejection', e => {
    errors.push('unhandledrejection: ' + ((e.reason && e.reason.stack) || e.reason));
  });

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  // Let every classic script execute and the first render settle.
  await wait(options.settleMs || 1200);

  const evalApp = code => {
    try {
      return window.eval(code);
    } catch (e) {
      errors.push('eval error: ' + (e.stack || e.message));
      return undefined;
    }
  };

  const tabs = evalApp(
    "typeof TABS!=='undefined' ? TABS.map(t=>t.id) : []"
  ) || [];

  /* A write that is still waiting would land after the page is gone, so
     it is written out or dropped before the window is closed. */
  const flush = () => {
    try {
      evalApp("typeof PlannerStore!=='undefined' && PlannerStore && typeof PlannerStore.flush==='function' && PlannerStore.flush()");
    } catch (e) { /* ignore */ }
  };

  try {
    return await fn({ window, document: window.document, errors, evalApp, tabs, wait, flush });
  } finally {
    flush();
    window.close();
    server.close();
  }
}

/** Minimal assertion helpers (no test framework dependency). */
const assert = {
  ok(value, message) {
    if (!value) throw new Error('expected truthy: ' + (message || ''));
  },
  equal(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        `expected ${JSON.stringify(expected)} but got ${JSON.stringify(actual)}` +
          (message ? ' — ' + message : '')
      );
    }
  },
  deepEqual(actual, expected, message) {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b) {
      throw new Error(`expected ${b} but got ${a}` + (message ? ' — ' + message : ''));
    }
  },
  notEqual(actual, unexpected, message) {
    if (actual === unexpected) {
      throw new Error('expected value to differ from ' + JSON.stringify(unexpected) +
        (message ? ' — ' + message : ''));
    }
  },
  includes(haystack, needle, message) {
    if (String(haystack).indexOf(needle) === -1) {
      throw new Error(
        `expected to find ${JSON.stringify(needle)} in ${JSON.stringify(String(haystack).slice(0, 400))}` +
          (message ? ' — ' + message : '')
      );
    }
  },
  notIncludes(haystack, needle, message) {
    if (String(haystack).indexOf(needle) !== -1) {
      throw new Error(
        `did not expect ${JSON.stringify(needle)} in ${JSON.stringify(String(haystack).slice(0, 400))}` +
          (message ? ' — ' + message : '')
      );
    }
  },
  throws(fn, message) {
    let threw = false;
    try {
      fn();
    } catch (e) {
      threw = true;
    }
    if (!threw) throw new Error('expected a thrown error' + (message ? ' — ' + message : ''));
  },
};

/** Tiny test runner: collects results and prints a summary. */
function createRunner(title) {
  const cases = [];
  const runner = {
    test(name, fn) {
      cases.push({ name, fn });
    },
    async run() {
      console.log(`\n${title}`);
      console.log('='.repeat(title.length));
      let passed = 0;
      const failures = [];
      for (const c of cases) {
        try {
          await c.fn();
          passed += 1;
          console.log(`  ✓ ${c.name}`);
        } catch (e) {
          failures.push({ name: c.name, error: e });
          console.log(`  ✗ ${c.name}`);
          console.log(`      ${String(e.message).split('\n')[0]}`);
        }
      }
      console.log(`\n  ${passed}/${cases.length} passed`);
      if (failures.length) {
        console.log('\nFAILURES:');
        for (const f of failures) {
          console.log(`\n  ✗ ${f.name}`);
          console.log('    ' + String(f.error.stack || f.error.message).split('\n').join('\n    '));
        }
      }
      return failures.length === 0;
    },
  };
  return runner;
}

module.exports = { withApp, assert, createRunner, ROOT };
