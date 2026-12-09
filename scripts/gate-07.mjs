import { check, skip, json, read, finish } from './gate-lib.mjs';

const ids = ['07a', '07b', '07c', '07d', '07e', '07f', '07g', '07h'];
for (const id of ids) {
  const r = json('reports/verification-' + id + '.json');
  if (!r) { check(id + ' report exists', false); continue; }
  if (r.status === 'not_verified') skip(id + ' not applicable/not verified', r.reason);
  else check(id + ' passed' + (r.reason ? ' (parts n/a: ' + r.reason + ')' : ''), r.status === 'pass');
}
const m = read('docs/pipeline/07-verification.md');
check('traceability matrix exists', m.length > 200);
check('matrix has no TODO rows', !/\|\s*TODO\s*\|/i.test(m));
finish('07');
