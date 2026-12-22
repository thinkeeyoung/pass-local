const fs = require('node:fs');
const assert = require('node:assert/strict');
globalThis.hashwasm = require('../vendor/argon2.js');
require('node:vm').runInThisContext(fs.readFileSync('crypto.js','utf8'));
(async () => {
  const rows = JSON.parse(fs.readFileSync(0,'utf8'));
  for (const [m,s,a,b] of rows) {
    assert.equal(await derive(m,s,'V1'),a);
    if (b) assert.equal(await derive(m,s,'V2'),b);
  }
  assert.equal(await derive('demo','github.com|alice|1','V2'),'8C1WijdEv5RCAlgr6J/T');
  console.log(rows.length, 'vectors OK',rows[0].length === 4 ? 'V1 + V2' : 'V1');
})();
