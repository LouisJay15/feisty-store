#!/usr/bin/env bash
# Tests the Webway .htaccess on a real Apache that serves improved/dist/advice as winonathompson.com
# (HTTPS with a self-signed certificate; curl --resolve points the domain at this machine).
#   bash tools/qa/test-htaccess.sh            (Apache must already be serving the build on :80 and :443)
# Checks: every live URL redirects 1:1 (brief, section 5), HTTP/www -> https://winonathompson.com,
# a real 404, dotfiles blocked, /.well-known/acme-challenge still reachable, headers, caching, gzip.
set -u
H=winonathompson.com
C=(curl -sk --noproxy '*' --resolve "$H:443:127.0.0.1" --resolve "www.$H:443:127.0.0.1" --resolve "$H:80:127.0.0.1" --resolve "www.$H:80:127.0.0.1" -o /dev/null)
pass=0; fail=0
check() { # url expected-status expected-location
  local got loc
  read -r got loc < <("${C[@]}" -w '%{http_code} %{redirect_url}\n' "$1")
  if [[ "$got" == "$2" && "${3:-}" == "${loc:-}" ]]; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $1 -> $got $loc (expected $2 ${3:-})"; fi
}
S=https://$H
SHOP=https://shop.$H

# HTTPS and bare domain
check "http://$H/about.html" 301 "$S/about.html"
check "http://www.$H/about.html" 301 "$S/about.html"
check "https://www.$H/contact.html" 301 "$S/contact.html"
check "$S/index.html" 301 "$S/"
check "$S/" 200
# advice pages, 1:1
check "$S/pages/about" 301 "$S/about.html"
check "$S/pages/contact" 301 "$S/contact.html"
check "$S/pages/services" 301 "$S/services.html"
check "$S/pages/financial-planning" 301 "$S/financial-planning.html"
check "$S/pages/wealth-investment-management" 301 "$S/investments.html"
check "$S/pages/protection-risk-management" 301 "$S/protection.html"
check "$S/pages/legacy-estate-planning" 301 "$S/estate-planning.html"
check "$S/pages/business-assurance-solutions" 301 "$S/business-assurance.html"
check "$S/pages/employee-benefit-solutions" 301 "$S/employee-benefits.html"
check "$S/pages/thank-you" 301 "$S/thank-you.html"
check "$S/pages/About/" 301 "$S/about.html"
check "$S/blogs/news" 301 "$S/insights.html"
check "$S/blogs/news-1" 301 "$S/insights.html"
check "$S/blogs/news/five-financial-planning-mistakes-to-avoid" 301 "$S/article-planning-mistakes.html"
check "$S/blogs/news/six-financial-mistakes-to-avoid-in-retirement" 301 "$S/article-retirement-mistakes.html"
# shop
check "$S/pages/feisty" 301 "$SHOP/"
check "$S/collections/frontpage" 301 "$SHOP/collections/frontpage"
check "$S/collections/feisty-boxes" 301 "$SHOP/collections/feisty-boxes"
check "$S/collections/all" 301 "$SHOP/collections/all"
check "$S/products/feisty-standard-box" 301 "$SHOP/products/feisty-edition"
check "$S/products/feisty%E2%84%A2-cam-box" 301 "$SHOP/products/feisty-cam-edition"
check "$S/products/feisty-boojee-box" 301 "$SHOP/products/feisty-boojee-edition"
check "$S/policies/privacy-policy" 301 "$SHOP/policies/privacy-policy"
check "$S/policies/terms-of-service" 301 "$SHOP/policies/terms-of-service"
check "$S/cart" 301 "$SHOP/cart"
check "$S/checkout" 301 "$SHOP/checkout"
check "$S/account/login" 301 "$SHOP/account/login"
check "$S/search" 301 "$SHOP/search"
check "$S/agents.md" 301 "$SHOP/agents.md"
check "$S/.well-known/ucp" 301 "$SHOP/.well-known/ucp"
check "$S/api/ucp/mcp" 301 "$SHOP/api/ucp/mcp"
check "$S/sitemap_products_1.xml?from=1&to=2" 301 "$SHOP/sitemap_products_1.xml?from=1&to=2"
# the new site's own files
check "$S/sitemap.xml" 200
check "$S/robots.txt" 200
check "$S/llms.txt" 200
check "$S/privacy.html" 200
check "$S/paia-manual.html" 200
# errors and hidden files
check "$S/no-such-page" 404
check "$S/.htaccess" 403
check "$S/.git/config" 403
check "$S/.well-known/acme-challenge/test-token" 404

# headers
hdr() { curl -sk --noproxy '*' --resolve "$H:443:127.0.0.1" -D - -o /dev/null -H 'Accept-Encoding: gzip' "$1"; }
need() { # url header-regex
  if hdr "$1" | grep -qiE "$2"; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL header $2 on $1"; fi
}
need "$S/" '^strict-transport-security: max-age=31536000'
need "$S/" '^x-content-type-options: nosniff'
need "$S/" '^referrer-policy: strict-origin-when-cross-origin'
need "$S/" '^x-frame-options: DENY'
need "$S/" "^content-security-policy: default-src 'self'; script-src 'self' 'sha256-"
need "$S/" '^cache-control: public, max-age=300'
need "$S/" '^content-encoding: gzip'
need "$S/no-such-page" '^content-type: text/html'
css=$(grep -o 'assets/css/site\.[0-9a-f]*\.css' /var/www/advice/index.html | head -1)
font=$(ls /var/www/advice/assets/fonts | grep woff2 | head -1)
need "$S/$css" '^cache-control: public, max-age=31536000, immutable'
need "$S/$css" '^content-encoding: gzip'
need "$S/assets/fonts/$font" '^content-type: font/woff2'
if curl -sk --noproxy '*' --resolve "$H:443:127.0.0.1" "$S/no-such-page" | grep -q 'This page isn'; then pass=$((pass+1)); else fail=$((fail+1)); echo 'FAIL 404 body is not 404.html'; fi
echo "$pass passed, $fail failed"
[[ $fail -eq 0 ]]
