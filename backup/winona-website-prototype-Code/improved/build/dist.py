"""Production build of the advice site for Webway (brief, section 10).

    APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec GA4_ID=G-XXXXXXX python3 dist.py
    python3 dist.py --draft          # same build, but placeholders only warn (for the temporary URL)

Steps:
  1. Runs build_advice.py in production mode (links to the live shop, real forms) into ../dist/advice/.
  2. Copies only the assets the pages use, and gives each a content hash in its name
     (site.3f9c1a2b7e.css), so the .htaccess can cache them for a year (immutable).
  3. Writes sitemap.xml, robots.txt, llms.txt and the .htaccess (redirects, headers, CSP with the
     hash of the one inline script).
  4. Production check: fails if any page still has a [placeholder] (class="ph"), a TODO( or a
     demo form (data-demo), or if APPS_SCRIPT_URL is missing.
Upload the contents of ../dist/advice/ (including .htaccess) to public_html on Webway.
"""
import argparse
import base64
import datetime as dt
import hashlib
import html
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_ASSETS = os.path.join(HERE, '..', 'site', 'assets')
HTACCESS = os.path.join(HERE, '..', 'deploy', 'webway', '.htaccess')
TEXT = ('.html', '.css', '.js', '.txt', '.xml')


def build_pages(out, base_url):
    env = dict(os.environ, SITE_OUT=out, SITE_MODE='production', BASE_URL=base_url)
    subprocess.run([sys.executable, os.path.join(HERE, 'build_advice.py')], cwd=HERE, env=env, check=True)
    shutil.rmtree(os.path.join(out, 'feisty'), ignore_errors=True)  # the shop lives on Shopify


def referenced_assets(out):
    """assets/... paths used by the HTML, plus the fonts the CSS uses"""
    refs = set()
    for f in os.listdir(out):
        if f.endswith('.html'):
            refs |= set(re.findall(r'assets/((?:css|js|img|fonts)/[A-Za-z0-9._-]+)', open(os.path.join(out, f)).read()))
    for r in list(refs):
        if r.endswith('.css'):
            refs |= {'fonts/' + x for x in re.findall(r'\.\./fonts/([A-Za-z0-9._-]+)', open(os.path.join(SRC_ASSETS, r)).read())}
    return sorted(refs)


def copy_and_hash(out, refs):
    """copy each asset as name.<hash>.ext and rewrite every reference to it"""
    mapping = {}
    for r in refs:
        src = os.path.join(SRC_ASSETS, r)
        if not os.path.exists(src):
            raise SystemExit(f'missing asset: {r}')
        digest = hashlib.sha256(open(src, 'rb').read()).hexdigest()[:10]
        folder, name = os.path.split(r)
        stem, ext = os.path.splitext(name)
        new = f'{folder}/{stem}.{digest}{ext}'
        os.makedirs(os.path.join(out, 'assets', folder), exist_ok=True)
        shutil.copyfile(src, os.path.join(out, 'assets', new))
        mapping[r] = new
    for lic in ('OFL-Geist.txt', 'OFL-CormorantGaramond.txt'):
        shutil.copyfile(os.path.join(SRC_ASSETS, 'fonts', lic), os.path.join(out, 'assets', 'fonts', lic))
    pattern = re.compile(r'(assets/|\.\./)(' + '|'.join(re.escape(r) for r in sorted(mapping, key=len, reverse=True)) + r')(?![A-Za-z0-9._-])')
    for root, _, files in os.walk(out):
        for f in files:
            if f.endswith(TEXT):
                p = os.path.join(root, f)
                s = open(p).read()
                open(p, 'w').write(pattern.sub(lambda m: m.group(1) + mapping[m.group(2)], s))
    return mapping


def pages(out):
    found = []
    for f in sorted(os.listdir(out)):
        if f.endswith('.html'):
            s = open(os.path.join(out, f)).read()
            title = html.unescape(re.search(r'<title>(.*?)</title>', s).group(1))
            desc = html.unescape((re.search(r'<meta name="description" content="([^"]*)"', s) or [None, ''])[1])
            noindex = 'name="robots" content="noindex"' in s
            found.append((f, title, desc, noindex, s))
    return found


def write_seo(out, base_url, found):
    today = dt.date.today().isoformat()
    urls = [(base_url + ('' if f == 'index.html' else f)) for f, _, _, noindex, _ in found if not noindex]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>' for u in urls]
    sm.append('</urlset>')
    open(os.path.join(out, 'sitemap.xml'), 'w').write('\n'.join(sm) + '\n')
    open(os.path.join(out, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {base_url}sitemap.xml\n')
    # llms.txt (llmstxt.org): a plain summary for AI assistants, built only from the pages' own titles and descriptions
    home = next(x for x in found if x[0] == 'index.html')
    lines = [f'# Winona Thompson', '', f'> {home[2]}', '',
             'Financial planning for individuals, families and business owners in South Africa.',
             f'Feisty™, Winona’s personal safety range for women, is sold at {os.environ.get("SHOP_URL", "https://shop.winonathompson.com/")}.', '',
             '## Pages', '']
    lines += [f'- [{t.split(" | ")[0]}]({base_url + ("" if f == "index.html" else f)}): {d}' for f, t, d, noindex, _ in found if not noindex]
    open(os.path.join(out, 'llms.txt'), 'w').write('\n'.join(lines) + '\n')
    return urls


def write_htaccess(out, found):
    scripts = set()
    for *_, s in found:
        for body in re.findall(r'<script(?![^>]*\bsrc=)(?![^>]*application/ld\+json)[^>]*>(.*?)</script>', s, re.S):
            scripts.add(body)
    hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(b.encode()).digest()).decode() + "'" for b in sorted(scripts))
    ht = open(HTACCESS).read()
    if '{{INLINE_SCRIPT_HASHES}}' not in ht:
        raise SystemExit('.htaccess has no {{INLINE_SCRIPT_HASHES}} token')
    open(os.path.join(out, '.htaccess'), 'w').write(ht.replace('{{INLINE_SCRIPT_HASHES}}', hashes))
    return hashes


def check(found, draft):
    problems = []
    for f, _, _, _, s in found:
        n_ph = len(re.findall(r'class="ph"', s))
        n_todo = s.count('TODO(')
        n_demo = len(re.findall(r'\sdata-demo\b', s))
        if n_ph or n_todo or n_demo:
            problems.append(f'  {f:34} {n_ph:3} placeholders  {n_todo:3} TODO  {n_demo:2} demo forms')
    if not os.environ.get('APPS_SCRIPT_URL'):
        problems.append('  APPS_SCRIPT_URL is not set: the forms and booking are not connected')
    if problems:
        print(('WARNING' if draft else 'PRODUCTION CHECK FAILED') + ': these must be fixed before launch:')
        print('\n'.join(problems))
    return not problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--draft', action='store_true', help='build even if placeholders remain (for testing on the temporary URL)')
    ap.add_argument('--out', default=os.path.join(HERE, '..', 'dist', 'advice'))
    args = ap.parse_args()
    base_url = os.environ.get('BASE_URL', 'https://winonathompson.com/')
    out = os.path.abspath(args.out)
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    build_pages(out + os.sep, base_url)
    mapping = copy_and_hash(out, referenced_assets(out))
    found = pages(out)
    urls = write_seo(out, base_url, found)
    hashes = write_htaccess(out, found)
    size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs)
    print(f'{len(found)} pages, {len(mapping)} assets, {len(urls)} URLs in sitemap.xml, {size // 1024} KB in {out}')
    print(f'CSP inline script hashes: {hashes}')
    ok = check(found, args.draft)
    return 0 if ok or args.draft else 1


if __name__ == '__main__':
    sys.exit(main())
