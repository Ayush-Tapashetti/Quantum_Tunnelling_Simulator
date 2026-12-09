// Step 5B gate, adapted for the client-only shape (stack.json): domain/ lives in frontend/src/domain,
// the "service" layer is frontend/src/engine (no HTTP, no DB, no ports.ts since 5D-contract is skipped).
import { check, skip, json, sh, grep, walk, finish } from './gate-lib.mjs';

const d = json('docs/pipeline/domain.json');
const notTest = (f) => !/__tests__|\.(spec|test)\./.test(f);
const dom = (re) => grep(re, 'frontend/src/domain', ['.ts']).filter(notTest);
const eng = (re) => grep(re, 'frontend/src/engine', ['.ts']).filter(notTest);
const engineFiles = walk('frontend/src/engine', ['.ts']).filter(notTest);
const engineSpecs = walk('frontend/src/engine', ['.ts']).filter((f) => /\.spec\.ts$/.test(f));
const unimplemented = (d?.functions ?? []).filter((x) => dom(new RegExp('function ' + x.name + '\\b')).length === 0).map((x) => x.name);

skip('service ports exist', 'no ports.ts: 5D-contract skipped (no HTTP API); engine/pipeline.ts is the service boundary');
check('purity check passes on domain/', sh('bash scripts/check_purity.sh frontend/src/domain'));
check('engine contains no HTTP or DOM vocabulary', eng(/from ['"](express|fastify|hono|react|react-dom)['"]|\bfetch\(|\bdocument\./).length === 0);
check('no plain Error thrown in domain or engine', dom(/throw new Error\(/).length === 0 && eng(/throw new Error\(/).length === 0);
check('every domain function contract is implemented', unimplemented.length === 0, unimplemented.join(', '));
check('every engine module has a test file', engineFiles.length > 0 && engineSpecs.length >= engineFiles.length);
skip('transactions', 'no persistence (domain.json persistence: none), so there are no multi-step writes');
check('type check', sh('npx tsc --noEmit', 'frontend'));
check('domain and engine tests pass', sh('npx vitest run src/domain src/engine', 'frontend'));
finish('05b');
