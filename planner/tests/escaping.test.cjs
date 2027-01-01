/* Every piece of user data that reaches the page must be escaped.

   The app writes its markup with template literals, so the rule is
   simple: anything that comes from the user goes through esc() before it
   is interpolated. This suite checks that rule against the source, so a
   future change cannot quietly introduce an unescaped interpolation.
*/
const fs = require('fs');
const path = require('path');
const { createRunner, assert } = require('./harness.cjs');

const runner = createRunner('YasiPlanner — escaping discipline');

const JS_DIR = path.join(__dirname, '..', 'js');

/* Helpers that turn their argument into safe text. */
const SAFE_CALLS = new Set([
  'esc', 'escAttr', 'fa', 'faNum', 'faDur', 'fmtHM', 'fmtDM', 'fmtMoney',
  'ic', 'dayStatusBadge', 'icMonth', 'jparts', 'jalaliMonthOffset',
  /* symIcon only ever returns a markup constant from the icon table. */
  'symIcon',
  /* These return a number, never text. */
  'Number', 'parseInt', 'parseFloat',
]);

/* Expressions that hold data the user typed. */
const USER_DATA = /\b(S|UI)\.[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*|\bitem\.|\btask\.|\bc\.(n|id|sub|title)\b|\bu\.|\bentry\.|\brow\.|\bday\./;

function findTemplateHoles(template) {
  const holes = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < template.length; i += 1) {
    const ch = template[i];
    if (ch === '\\') { i += 1; continue; }
    if (ch === '$' && template[i + 1] === '{') {
      if (depth === 0) start = i + 2;
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === '{' && depth > 0) depth += 1;
    if (ch === '}') {
      if (depth > 0) {
        depth -= 1;
        if (depth === 0) { holes.push(template.slice(start, i)); start = -1; }
      }
    }
  }
  return holes;
}

function isSafe(expr) {
  const e = expr.trim();
  if (!e) return true;
  if (/^[A-Za-z_$][\w$]*\s*\(/.test(e)) {
    const name = e.match(/^([A-Za-z_$][\w$]*)\s*\(/)[1];
    return SAFE_CALLS.has(name);
  }
  if (/^-?\d+(\.\d+)?$/.test(e)) return true;
  if (/^['"`]/.test(e)) return true;
  if (e.includes('+')) return e.split('+').every(part => isSafe(part));
  if (e.includes('?')) {
    const parts = e.split('?');
    if (parts.length >= 2) {
      return parts.slice(1).join('?').split(':').every(b => isSafe(b));
    }
  }
  /* A comparison against a number produces a boolean, never text. */
  if (/^(Number|parseInt|parseFloat)\([^)]*\)\s*[=!<>]/.test(e)) return true;
  if (e.startsWith('`') && e.endsWith('`')) return true;
  if (/^\w[\w$]*(\.\w[\w$]*)*\.join\(/.test(e)) {
    const base = e.match(/^([\w$.]+)\.join\(/)[1];
    return isSafe(base + '.map(x=>x)');
  }
  return false;
}

function listJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { out.push(...listJsFiles(full)); continue; }
    if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

runner.test('no user data reaches innerHTML without escaping', () => {
  const offenders = [];
  for (const file of listJsFiles(JS_DIR)) {
    const src = fs.readFileSync(file, 'utf8');
    const lines = src.split('\n');
    lines.forEach((line, i) => {
      if (!line.includes('innerHTML')) return;
      let block = line;
      let end = i;
      const ticks = (line.match(/`/g) || []).length;
      if (ticks % 2 === 1) {
        for (let j = i + 1; j < Math.min(i + 40, lines.length); j += 1) {
          block += '\n' + lines[j];
          end = j;
          if (((lines[j].match(/`/g) || []).length % 2) === 1) break;
        }
      }
      const templates = block.match(/`[\s\S]*?`/g) || [];
      for (const t of templates) {
        for (const hole of findTemplateHoles(t)) {
          if (isSafe(hole)) continue;
          if (!USER_DATA.test(hole)) continue;
          offenders.push(
            path.relative(path.join(__dirname, '..', '..'), file) + ':' + (i + 1) +
            '  ' + hole.trim().slice(0, 80)
          );
        }
      }
    });
  }
  assert.equal(offenders.length, 0,
    'unescaped user data:\n    ' + offenders.join('\n    '));
});

module.exports = runner;
if (require.main === module) {
  runner.run().then(ok => process.exit(ok ? 0 : 1));
}
