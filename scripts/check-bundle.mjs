// 07f: initial JS (gzip) of the built app must stay inside experience.json bundle_budget_kb.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const budget = JSON.parse(readFileSync('docs/pipeline/experience.json', 'utf8')).bundle_budget_kb;
const dist = 'frontend/dist';
if (!existsSync(join(dist, 'index.html'))) { console.log('FAIL: frontend/dist missing, run the build first'); process.exit(1); }
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
const kb = files.reduce((n, f) => n + gzipSync(readFileSync(join(dist, f))).length / 1024, 0);
console.log(`initial JS: ${kb.toFixed(1)} kB gzip across ${files.length} file(s), budget ${budget} kB`);
const ext = readFileSync(join(dist, 'index.html'), 'utf8').match(/(?:src|href)="https?:\/\/[^"]+"/g);
if (ext) { console.log('FAIL: index.html loads external resources:', ext.join(', ')); process.exit(1); }
process.exit(kb <= budget ? 0 : 1);
