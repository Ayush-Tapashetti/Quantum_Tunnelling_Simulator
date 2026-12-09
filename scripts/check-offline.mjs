// 07g security/offline: no network calls in source, no external URLs in the built bundle's loaded assets.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
const fail = (m) => { console.log('FAIL ' + m); bad++; };
for (const f of walk('frontend/src').filter((p) => /\.tsx?$/.test(p) && !/\.spec\./.test(p))) {
  const s = readFileSync(f, 'utf8');
  if (/\bfetch\(|XMLHttpRequest|navigator\.sendBeacon|WebSocket\(|EventSource\(/.test(s)) fail(f + ': network API used');
}
for (const f of walk('frontend/dist').filter((p) => /\.(html|css)$/.test(p))) {
  const s = readFileSync(f, 'utf8').replace(/xmlns="[^"]+"/g, '');
  const urls = [...s.matchAll(/(?:src=|href=|url\()["']?(https?:\/\/[^"')\s]+)/g)].map((m) => m[1]);
  if (urls.length) fail(f + ': external resources ' + urls.slice(0, 3).join(', '));
}
const env = readFileSync('.env.example', 'utf8');
if (/(SECRET|PASSWORD|API_KEY|TOKEN)=\S+/i.test(env)) fail('.env.example contains something that looks like a secret');
console.log(bad ? `offline/security check FAILED (${bad})` : 'offline/security check passed: no network APIs, no external assets, no secrets');
process.exit(bad ? 1 : 0);
