'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs'); const path = require('path');
let failed = 0;
for (const dir of ['.', 'tests']) {
  for (const f of fs.readdirSync(path.join(__dirname, dir))) {
    if (!f.endsWith('.js')) continue;
    try { execFileSync(process.execPath, ['--check', path.join(__dirname, dir, f)]); console.log('OK', path.join(dir, f)); }
    catch { failed++; console.error('FAIL', f); }
  }
}
process.exit(failed ? 1 : 0);
