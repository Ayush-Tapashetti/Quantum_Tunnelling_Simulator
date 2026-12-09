// Step 6B gate (seo.mode none): shell, tokens, routing, index.html basics, no auth, reduced motion.
import { check, exists, read, stack, sh, grep, finish } from './gate-lib.mjs';

const s = stack();
const html = read('frontend/index.html');
check('type check', sh('npx tsc --noEmit', 'frontend'));
check('npm run build succeeds on shell routes', sh('npm run build', 'frontend'));
check('design tokens exist', exists('frontend/src/styles/tokens.css'));
check('layout file exists', exists('frontend/src/layouts/RootLayout.tsx') || exists('frontend/src/layouts/Shell.tsx'));
const authOn = s?.auth?.mode && s.auth.mode !== 'none';
check('AuthProvider exists iff auth is on', authOn === exists('frontend/src/providers/AuthProvider.tsx'));
check('no direct fetch in shell', grep(/\bfetch\(/, 'frontend/src/layouts', ['.tsx']).length === 0);
check('reduced motion honoured', grep(/prefers-reduced-motion|useReducedMotion/, 'frontend/src', ['.ts', '.tsx', '.css']).length > 0);
check('no hash routing', grep(/HashRouter|createHashRouter|href=["']#\//, 'frontend/src', ['.ts', '.tsx']).length === 0);
check('index.html has a real title, not the Vite default', /<title>[^<]{3,}<\/title>/.test(html) && !/<title>\s*(vite|react)[^<]*<\/title>/i.test(html));
check('index.html has lang, viewport and description', /<html[^>]*\blang=/.test(html) && /name="viewport"/.test(html) && /name="description"/.test(html));
check('noindex by default (seo.mode none)', s?.seo?.mode !== 'none' || /name="robots" content="noindex/.test(html));
finish('06b');
