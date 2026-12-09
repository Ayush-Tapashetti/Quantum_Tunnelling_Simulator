// Step 7 runner, adapted to the client-only shape (no backend, DB, API contract, model).
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const na = (name, reason) => ({ name, na: reason });
// [name, command, cwd] or na(name, reason): not applicable here, reported as not_verified with the reason
const plan = {
  '07a': [['frontend types', 'npx tsc --noEmit', 'frontend']],
  '07b': [['lint', 'npm run lint', 'frontend'], ['format', 'npm run format:check', 'frontend']],
  '07c': [['unit tests, network blocked', 'npm test', 'frontend']],
  '07d': [na('schema and migrations', 'no database: domain.json persistence is none')],
  '07e': [na('API contract', 'no backend or OpenAPI: stages 5D and 6A were skipped')],
  '07f': [['build', 'npm run build', 'frontend'], ['bundle budget and no external assets', 'node scripts/check-bundle.mjs', '.']],
  '07g': [['tolerance eval (accuracy)', 'npm run eval', 'frontend'], ['offline and secrets', 'node scripts/check-offline.mjs', '.'], na('fallback and PII masking', 'nothing is model-backed and no PII is collected')],
  '07h': [['noindex default', 'node scripts/check-noindex.mjs', '.']],
};

mkdirSync('reports', { recursive: true });
for (const [id, steps] of Object.entries(plan)) {
  const results = steps.map((st) => {
    if (!Array.isArray(st)) return { name: st.name, status: 'not_verified', reason: st.na };
    const [name, cmd, cwd] = st;
    const r = spawnSync(cmd, { shell: true, cwd, stdio: 'inherit' });
    return { name, status: r.status === 0 ? 'pass' : 'fail' };
  });
  const ran = results.filter((r) => r.status !== 'not_verified');
  const status = results.some((r) => r.status === 'fail') ? 'fail' : ran.length === 0 ? 'not_verified' : 'pass';
  const reason = results.filter((r) => r.reason).map((r) => r.name + ': ' + r.reason).join('; ');
  writeFileSync('reports/verification-' + id + '.json', JSON.stringify({ stage: id, status, reason, results }, null, 2));
  console.log(`\n== ${id}: ${status}${reason ? ' (' + reason + ')' : ''}\n`);
}
