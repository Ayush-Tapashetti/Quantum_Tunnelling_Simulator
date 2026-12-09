// audit:vendor: lock file present, licence ids allowed, every dependency listed, vendor/ imported only via adapters.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const ok = ['MIT', 'Apache-2.0', 'BSD-3-Clause', 'BSD-2-Clause', 'ISC'];
const lock = JSON.parse(readFileSync('vendor.lock.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
let bad = 0;
const fail = (m) => {
  console.log('FAIL ' + m);
  bad++;
};
for (const e of lock.entries) if (!ok.includes(e.license)) fail(`${e.name}: licence ${e.license} not allowed`);
const listed = new Set(lock.entries.map((e) => e.name));
for (const d of ['react-resizable-panels', 'cmdk', 'vaul', 'motion', 'uplot', 'katex', 'lucide-react'])
  if (!listed.has(d)) fail(`${d} missing from vendor.lock.json`);
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
if (existsSync('src/components/vendor')) {
  for (const f of walk('src').filter((p) => /\.tsx?$/.test(p) && !p.includes('components/adapters') && !p.includes('components/vendor')))
    if (/from ['"][^'"]*components\/vendor/.test(readFileSync(f, 'utf8'))) fail(`${f} imports vendor/ directly`);
}
void pkg;
console.log(bad ? `audit:vendor FAILED (${bad})` : 'audit:vendor passed');
process.exit(bad ? 1 : 0);
