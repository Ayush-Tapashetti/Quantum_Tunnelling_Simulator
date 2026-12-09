#!/bin/sh
# Crawl hygiene at container start (seo.mode = none): the simulator is shared by link and stays
# unindexable everywhere unless ALLOW_INDEXING=true is set explicitly (never done for this app).
set -eu
SN=/etc/nginx/snippets
HTML=/usr/share/nginx/html
if [ "${ALLOW_INDEXING:-false}" = "true" ]; then
  : > "$SN/robots-header.conf"
  if [ -f /usr/share/nginx/seo/robots.allow.txt ]; then cp /usr/share/nginx/seo/robots.allow.txt "$HTML/robots.txt"; fi
else
  echo 'add_header X-Robots-Tag "noindex, nofollow" always;' > "$SN/robots-header.conf"
  printf 'User-agent: *\nDisallow: /\n' > "$HTML/robots.txt"
fi
