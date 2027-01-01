/* Finds innerHTML writes that interpolate a value without escaping it.

   A crude grep is not enough: a template literal that only contains markup,
   icons or numbers is safe. This parses the template holes and checks
   whether each one is wrapped in esc(), fa(), faNum(), fmtDM() or another
   known-safe formatter, or is a literal.

   Run: node scripts/audit-innerhtml.cjs [directory]
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.resolve(ROOT, process.argv[2] || 'planner/js');

/* Helpers that turn their argument into safe text. */
const SAFE_CALLS = new Set([
  'esc', 'escAttr', 'fa', 'faNum', 'faDur', 'fmtHM', 'fmtDM', 'fmtMoney',
  'ic', 'dayStatusBadge', 'icMonth', 'jparts', 'jalaliMonthOffset',
  /* symIcon only ever returns a markup constant from the icon table. */
  'symIcon',
  /* These return a number, never text. */
  'Number', 'parseInt', 'parseFloat',
]);

/* Names that hold data the user typed. */
const USER_DATA = /\b(S|UI)\.[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*|\bitem\.|\btask\.|\bc\.(n|id|sub|title)\b|\bu\.|\bentry\.|\brow\./;

function findTemplateHoles(template) {
  /* Returns the expressions inside ${...}. */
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
  /* A call to a known-safe formatter is safe. */
  if (/^[A-Za-z_$][\w$]*\s*\(/.test(e)) {
    const name = e.match(/^([A-Za-z_$][\w$]*)\s*\(/)[1];
    if (SAFE_CALLS.has(name)) return true;
    /* An unknown call is not provably safe. */
    return false;
  }
  /* A bare number or a simple literal. */
  if (/^-?\d+(\.\d+)?$/.test(e)) return true;
  if (/^['"`]/.test(e)) return true;
  /* A concatenation of safe pieces. */
  if (e.includes('+')) {
    return e.split('+').every(part => isSafe(part));
  }
  /* A ternary whose branches are both safe. */
  if (e.includes('?')) {
    const parts = e.split('?');
    if (parts.length >= 2) {
      const branches = parts.slice(1).join('?').split(':');
      return branches.every(b => isSafe(b));
    }
  }
  /* A comparison against a number produces a boolean, never text. */
  if (/^(Number|parseInt|parseFloat)\([^)]*\)\s*[=!<>]/.test(e)) return true;
  /* A template literal with no holes. */
  if (e.startsWith('`') && e.endsWith('`')) return true;
  /* An array join over safe items. */
  if (/^\w[\w$]*(\.\w[\w$]*)*\.join\(/.test(e)) {
    const base = e.match(/^([\w$.]+)\.join\(/)[1];
    return isSafe(base + '.map(x=>x)');
  }
  return false;
}

function looksLikeUserData(expr) {
  return USER_DATA.test(expr);
}

const findings = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(full); continue; }
    if (!entry.name.endsWith('.js')) continue;

    const src = fs.readFileSync(full, 'utf8');
    const lines = src.split('\n');

    lines.forEach((line, i) => {
      if (!line.includes('innerHTML')) return;
      /* Collect the whole assignment, which may span several lines. */
      let block = line;
      let end = i;
      const open = (line.match(/`/g) || []).length;
      if (open % 2 === 1) {
        for (let j = i + 1; j < Math.min(i + 40, lines.length); j += 1) {
          block += '\n' + lines[j];
          end = j;
          if (((lines[j].match(/`/g) || []).length % 2) === 1) break;
        }
      }

      /* Only template literals carry interpolation risk. */
      const templates = block.match(/`[\s\S]*?`/g) || [];
      for (const t of templates) {
        for (const hole of findTemplateHoles(t)) {
          if (isSafe(hole)) continue;
          if (!looksLikeUserData(hole)) continue;
          findings.push({
            file: path.relative(ROOT, full),
            line: i + 1,
            expr: hole.trim().slice(0, 90),
          });
        }
      }
    });
  }
}

walk(DIR);

/* Group by file so the report is readable. */
const byFile = new Map();
for (const f of findings) {
  if (!byFile.has(f.file)) byFile.set(f.file, []);
  byFile.get(f.file).push(f);
}

console.log('Unescaped user data in template literals:\n');
let total = 0;
for (const [file, list] of [...byFile].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  ${file}  (${list.length})`);
  for (const f of list) console.log(`    L${f.line}: ${f.expr}`);
  total += list.length;
}
console.log(`\n${total} finding(s) across ${byFile.size} file(s).`);
