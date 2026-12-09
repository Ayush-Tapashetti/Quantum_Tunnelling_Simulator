// Step 6C gate (seo.mode none, no API): features, manifests, lint, vendor audit, no any, no clickable div/span.
import { check, skip, exists, json, sh, grep, finish } from './gate-lib.mjs';
import { execSync } from 'node:child_process';

function e2e() {
  if (!process.env.PW_CHROMIUM && !process.env.RUN_E2E) return { pass: true, detail: 'skipped: set PW_CHROMIUM to run' };
  try {
    execSync('npx playwright test --reporter=line', { cwd: 'frontend', stdio: 'pipe', env: process.env });
    return { pass: true, detail: '' };
  } catch (err) {
    return { pass: false, detail: String(err.stdout ?? '').split('\n').slice(-6).join(' | ') };
  }
}

const f = json('docs/pipeline/features.json');
const feats = (f?.features ?? []).filter((x) => x.priority === 'P0' && x.kind !== 'infrastructure');
const src = (re, exts = ['.ts', '.tsx']) => grep(re, 'frontend/src', exts);
check('type check', sh('npx tsc --noEmit', 'frontend'));
check('lint passes (includes jsx-a11y)', sh('npm run lint', 'frontend'));
check('no any', src(/:\s*any\b|\bas any\b/).length === 0);
check('no fetch in features or components', grep(/\bfetch\(/, 'frontend/src/features', ['.tsx']).length === 0 && grep(/\bfetch\(/, 'frontend/src/components', ['.tsx']).length === 0);
check('every P0 feature has a manifest', feats.every((x) => exists('frontend/src/features/' + x.id + '.manifest.json')));
check('every differentiator has a manifest', (f?.differentiators ?? []).every((x) => exists('frontend/src/features/' + x.id + '.manifest.json')));
check('vendor audit passes', sh('npm run audit:vendor', 'frontend'));
check('vendor lock and component catalog exist', exists('frontend/vendor.lock.json') && exists('frontend/components.manifest.json'));
check('no placeholder copy', src(/lorem ipsum|dolor sit amet|your text here/i, ['.ts', '.tsx', '.json']).length === 0);
check('no clickable div or span', src(/<(div|span)[^>]*onClick/, ['.tsx']).length === 0);
check('unit tests pass', sh('npx vitest run', 'frontend'));
const e = e2e();
if (e.detail.startsWith('skipped')) skip('e2e acceptance tests', 'set PW_CHROMIUM (or RUN_E2E=1) to run Playwright');
else check('e2e acceptance tests pass', e.pass, e.detail);
finish('06c');
