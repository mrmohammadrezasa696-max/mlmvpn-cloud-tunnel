/* Regenerates docs/ from planner/ (or the other way round).
   The repository used to carry two byte-identical copies of the app, which
   meant every bug fix had to be applied twice. A forgotten second copy put an
   old build on the live GitHub Pages site. `planner/` is the single source of
   truth; `docs/` is what GitHub Pages serves, so it is generated.

   Usage:
     node scripts/sync-docs.cjs          # planner/ -> docs/
     node scripts/sync-docs.cjs --check  # fail if docs/ is out of date
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'planner');
const TARGET = path.join(ROOT, 'docs');
const CHECK_ONLY = process.argv.includes('--check');

/* Files that are part of the app. `planner/tests` is not shipped. */
const INCLUDE = new Set(['index.html', 'js', 'css', 'fonts', 'assets']);

function listFiles(dir, base = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, rel));
    else out.push(rel);
  }
  return out;
}

const sourceFiles = listFiles(SOURCE).filter(f => {
  const top = f.split('/')[0];
  return INCLUDE.has(top);
});

/* Compare the two trees. */
const differences = [];
for (const rel of sourceFiles) {
  const a = path.join(SOURCE, rel);
  const b = path.join(TARGET, rel);
  if (!fs.existsSync(b)) {
    differences.push({ rel, kind: 'missing in docs/' });
    continue;
  }
  if (!fs.readFileSync(a).equals(fs.readFileSync(b))) {
    differences.push({ rel, kind: 'differs' });
  }
}
/* Files in docs/ that no longer exist in planner/. */
const targetFiles = listFiles(TARGET);
for (const rel of targetFiles) {
  if (!sourceFiles.includes(rel)) {
    differences.push({ rel, kind: 'only in docs/' });
  }
}

if (CHECK_ONLY) {
  if (differences.length) {
    console.error(`docs/ is out of date with planner/ (${differences.length} difference(s)):`);
    for (const d of differences) console.error(`  ${d.kind}: ${d.rel}`);
    console.error('\nRun: node scripts/sync-docs.cjs');
    process.exit(1);
  }
  console.log('docs/ is in sync with planner/');
  process.exit(0);
}

if (!differences.length) {
  console.log('docs/ is already in sync with planner/');
  process.exit(0);
}

/* Copy the source over the target. */
for (const rel of sourceFiles) {
  const a = path.join(SOURCE, rel);
  const b = path.join(TARGET, rel);
  fs.mkdirSync(path.dirname(b), { recursive: true });
  fs.copyFileSync(a, b);
}
/* Remove files in docs/ that are no longer part of the app. */
for (const rel of targetFiles) {
  if (sourceFiles.includes(rel)) continue;
  fs.rmSync(path.join(TARGET, rel), { force: true });
}
/* Remove empty directories. */
(function prune(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    prune(full);
    if (!fs.readdirSync(full).length) fs.rmdirSync(full);
  }
})(TARGET);

console.log(`Synced ${sourceFiles.length} file(s) from planner/ to docs/`);
