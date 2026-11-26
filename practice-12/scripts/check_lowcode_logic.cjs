// Offline sanity check of the Appsmith JS object (lowcode/Checker.js) against docs/contract-tests.json.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'lowcode/Checker.js'), 'utf8').replace('export default', 'return');
const obj = new Function('appsmith', src)({ URL: { queryParams: { now: '08:00' } } });
const spec = JSON.parse(fs.readFileSync(path.join(root, 'smart-campus/docs/contract-tests.json'), 'utf8'));
let ok = 0;
for (const c of spec.cases) {
  const r = obj.evaluate(c.start, c.duration, c.blocked, obj.now());
  const pass = r.available === c.available && r.reasonCode === c.reasonCode && r.message === c.message;
  ok += pass; console.log(c.id, pass ? 'PASS' : 'FAIL', r.reasonCode, '|', r.message);
}
console.log(`${ok}/${spec.cases.length} (T1-T7) offline`);
