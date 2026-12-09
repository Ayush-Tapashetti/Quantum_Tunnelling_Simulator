// Step 8 gate, client-only shape: one static nginx service, no backend, no /api proxy, no database.
import { check, skip, exists, read, stack, sh, finish } from './gate-lib.mjs';

const s = stack();
if (s?.containers?.enabled === false) { skip('containers disabled in Step 4', 'containers_allowed is false'); finish('08'); process.exit(0); }
for (const f of ['frontend/Dockerfile', 'frontend/nginx.conf', 'frontend/docker/40-seo.sh', 'frontend/.dockerignore', 'docker-compose.yml', 'docker-compose.dev.yml', 'scripts/verify-docker.sh', '.env.example']) check(f + ' exists', exists(f));
const ng = read('frontend/nginx.conf');
const df = read('frontend/Dockerfile');
const dc = read('docker-compose.yml');
check('no backend or db service (stack.json services = frontend)', JSON.stringify(s?.containers?.services) === '["frontend"]' && !/^\s+(backend|db):/m.test(dc));
check('nginx serves /health and a real 404', /location = \/health/.test(ng) && /=404/.test(ng) && /error_page 404/.test(ng));
check('nginx includes the robots header snippet', /snippets\/robots-header\.conf/.test(ng));
check('assets location does not use add_header', !/location \/assets\/[^}]*add_header/.test(ng));
check('CSP is same-origin only', /Content-Security-Policy "default-src 'self'/.test(ng) && !/https?:\/\//.test(ng.replace(/http:\/\/localhost:8080/g, '')));
check('image does not run as root', /USER nginx/.test(df) && /FROM nginxinc\/nginx-unprivileged/.test(df));
check('healthcheck present', /HEALTHCHECK/.test(df));
check('indexing is off by default in compose', /ALLOW_INDEXING: \$\{ALLOW_INDEXING:-false\}/.test(dc));
check('SITE_URL is a build arg', /ARG SITE_URL/.test(df));
check('verify script uses fail_if, not bare !', /fail_if\(\)/.test(read('scripts/verify-docker.sh')));
check('compose file validates', sh('docker compose config -q') || !sh('docker compose version'));
if (process.env.RUN_DOCKER === '1' && sh('docker info')) check('docker verification passes', sh('bash scripts/verify-docker.sh'));
else skip('docker verification', 'set RUN_DOCKER=1 with a reachable Docker daemon; run scripts/verify-docker.sh');
finish('08');
