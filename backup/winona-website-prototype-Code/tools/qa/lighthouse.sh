#!/usr/bin/env bash
# Lighthouse (mobile, default throttling) on the production build served by the local Apache as
# https://winonathompson.com (see tools/qa/test-htaccess.sh). Prints one line per page.
#   LIGHTHOUSE=/path/to/node_modules/.bin/lighthouse bash tools/qa/lighthouse.sh [page.html ...]
set -u
LH=${LIGHTHOUSE:-lighthouse}
OUT=${LH_OUT:-/tmp/lighthouse}
mkdir -p "$OUT"
pages=("$@")
[[ ${#pages[@]} -eq 0 ]] && pages=(index.html contact.html services.html about.html financial-planning.html insights.html privacy.html)
printf '%-28s %5s %5s %5s %5s %7s %6s %6s %8s\n' page perf a11y bp seo LCP CLS TBT weightKB
for p in "${pages[@]}"; do
  env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy CHROME_PATH=/opt/pw-browsers/chromium "$LH" "https://winonathompson.com/$p" \
    --quiet --output=json --output-path="$OUT/${p%.html}.json" \
    --chrome-flags="--headless=new --no-sandbox --host-resolver-rules='MAP winonathompson.com 127.0.0.1' --no-proxy-server --ignore-certificate-errors" >/dev/null 2>&1
  python3 - "$OUT/${p%.html}.json" "$p" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
c, a = r['categories'], r['audits']
s = lambda k: round(c[k]['score'] * 100)
print(f"{sys.argv[2]:28} {s('performance'):5} {s('accessibility'):5} {s('best-practices'):5} {s('seo'):5} "
      f"{a['largest-contentful-paint']['numericValue']/1000:6.2f}s {a['cumulative-layout-shift']['numericValue']:6.3f} "
      f"{a['total-blocking-time']['numericValue']:5.0f}ms {a['total-byte-weight']['numericValue']/1024:8.0f}")
fails = [k for k, v in a.items() if v.get('score') is not None and v['score'] < 0.9 and v.get('scoreDisplayMode') in ('binary', 'numeric')
         and k in {x['id'] for g in ('accessibility', 'best-practices', 'seo') for x in c[g]['auditRefs']}]
if fails: print('   below 0.9:', ', '.join(fails))
PY
done
