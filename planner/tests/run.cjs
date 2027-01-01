/* Runs every *.test.cjs file in this folder and exits non-zero on failure. */
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const files = fs
  .readdirSync(DIR)
  .filter(f => f.endsWith('.test.cjs'))
  .sort();

(async () => {
  let failed = 0;
  for (const file of files) {
    const runner = require(path.join(DIR, file));
    const ok = await runner.run();
    if (!ok) failed += 1;
  }
  console.log('\n' + '='.repeat(60));
  if (failed) {
    console.log(`FAILED: ${failed} of ${files.length} test file(s) failed`);
    process.exit(1);
  }
  console.log(`ALL GREEN — ${files.length} test file(s) passed`);
  process.exit(0);
})();
