import { check, read, stack, finish } from './gate-lib.mjs';

const s = stack();
const ci = read('.github/workflows/ci.yml');
check('ci workflow exists', ci.length > 0);
check('ci runs the verification gates', /run-verification\.mjs/.test(ci) && /gate-07\.mjs/.test(ci));
check('ci runs the browser acceptance tests', /playwright test/.test(ci));
check('ci runs docker verification', s?.containers?.enabled === false || /verify-docker\.sh/.test(ci));
check('ci never enables indexing', !/ALLOW_INDEXING:\s*['"]?true/.test(ci));
check('action versions are pinned to a major', !/uses: [^@\s]+\s*$/m.test(ci) && !/@(main|master|latest)\b/.test(ci));
check('changelog exists', /Unreleased/.test(read('CHANGELOG.md')));
const rb = read('docs/runbooks/rollback.md');
check('rollback runbook covers images and the database question', /image/i.test(rb) && /database/i.test(rb));
check('rollback runbook states the fallback situation', /fallback/i.test(rb));
if (s?.seo && s.seo.mode !== 'none') check('rollback covers crawl incidents', /noindex|ALLOW_INDEXING/.test(rb));
else check('rollback covers accidental indexing', /noindex|ALLOW_INDEXING/.test(rb));
finish('09');
