// 07h (seo.mode none): the app must be noindex everywhere by default.
import { readFileSync } from 'node:fs';
const html = readFileSync('frontend/dist/index.html', 'utf8');
const robots = readFileSync('frontend/dist/robots.txt', 'utf8');
const fails = [];
if (!/name="robots" content="noindex/.test(html)) fails.push('index.html is missing meta robots noindex');
if (!/User-agent: \*\s*\nDisallow: \//.test(robots)) fails.push('robots.txt does not disallow everything');
if (/rel="canonical"|application\/ld\+json/.test(html)) fails.push('canonical/JSON-LD present while SEO is off');
console.log(fails.length ? fails.map((f) => 'FAIL ' + f).join('\n') : 'noindex default verified (meta robots + robots.txt)');
process.exit(fails.length ? 1 : 0);
