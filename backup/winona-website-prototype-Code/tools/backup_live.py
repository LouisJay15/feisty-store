#!/usr/bin/env python3
"""Read-only snapshot of the live Shopify site (winonathompson.com) for the site-backups branch.

What it saves (brief, section 12):
  - every URL in the live sitemaps (urls.txt)
  - products.json, collections.json and one JSON file per product
  - the 5 policies as Markdown (plus the raw policy body HTML)
  - every page, the home page and the blog articles as Markdown (text of <main>)
  - meta.json: fetch time, HTTP status per URL, theme name, and the tracking IDs seen in the HTML

It only sends GET requests to the public storefront. It needs no login, token or secret,
and it never writes to the store. A Shopify theme pull (`shopify theme pull`) needs a staff or
collaborator login and is a separate, manual step (brief, section 2).

Usage:
  pip install beautifulsoup4 markdownify
  python3 tools/backup_live.py --out backups/2026-11-27
"""
import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from bs4 import BeautifulSoup
from markdownify import markdownify

BASE = 'https://winonathompson.com'
UA = 'winona-site-backup/1.0 (agent-initiated, read-only)'
POLICIES = ['privacy-policy', 'refund-policy', 'terms-of-service', 'shipping-policy', 'contact-information']
STRIP = ['script', 'style', 'noscript', 'svg', 'template', 'iframe', 'input', 'select', 'button', 'dialog']


def get(url, status):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read()
                status[url] = r.status
                return body
        except urllib.error.HTTPError as e:
            status[url] = e.code
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(2 ** attempt * 2)
                continue
            return None
        except urllib.error.URLError as e:
            status[url] = f'error: {e.reason}'
            if attempt < 3:
                time.sleep(2 ** attempt)
                continue
            return None
    return None


def to_md(html_fragment):
    soup = BeautifulSoup(html_fragment, 'html.parser')
    for t in soup(STRIP):
        t.decompose()
    for t in soup.select('[aria-hidden="true"], .visually-hidden, .shopify-section-group-header-group, .shopify-section-group-footer-group'):
        t.decompose()
    md = markdownify(str(soup), heading_style='ATX', bullets='-', strip=['img'])
    md = re.sub(r'[ \t]+\n', '\n', md)
    md = re.sub(r'\n{3,}', '\n\n', md)
    return md.strip() + '\n'


def write(path, data, mode='w'):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, mode) as f:
        f.write(data)


def sitemap_urls(status):
    urls = []
    index = get(BASE + '/sitemap.xml', status)
    if not index:
        return urls
    for child in re.findall(r'<loc>([^<]+)</loc>', index.decode('utf-8')):
        child = child.replace('&amp;', '&')
        body = get(child, status)
        if body:
            urls += [u.replace('&amp;', '&') for u in re.findall(r'<loc>([^<]+)</loc>', body.decode('utf-8'))]
    return sorted(set(urls))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join('backups', dt.date.today().isoformat()))
    args = ap.parse_args()
    out = args.out
    status = {}
    meta = {'base': BASE, 'fetched_at': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'user_agent': UA}

    urls = sitemap_urls(status)
    write(os.path.join(out, 'urls.txt'), '\n'.join(urls) + '\n')

    # products and collections (public storefront JSON)
    for name, path in (('products.json', '/products.json?limit=250'), ('collections.json', '/collections.json?limit=250')):
        body = get(BASE + path, status)
        if body:
            write(os.path.join(out, name), json.dumps(json.loads(body), indent=2, ensure_ascii=False) + '\n')
    try:
        products = json.load(open(os.path.join(out, 'products.json')))['products']
    except (OSError, KeyError, ValueError):
        products = []
    for p in products:
        handle = p['handle']
        body = get(BASE + '/products/' + urllib.parse.quote(handle) + '.json', status)
        if body:
            safe = re.sub(r'[^a-z0-9-]+', '_', handle.lower())
            write(os.path.join(out, 'products', safe + '.json'), json.dumps(json.loads(body), indent=2, ensure_ascii=False) + '\n')

    # policies
    for pol in POLICIES:
        body = get(f'{BASE}/policies/{pol}', status)
        if not body:
            continue
        soup = BeautifulSoup(body, 'html.parser')
        title = soup.select_one('.shopify-policy__title')
        main_body = soup.select_one('.shopify-policy__body')
        if not main_body:
            continue
        t = title.get_text(' ', strip=True) if title else pol
        write(os.path.join(out, 'policies', pol + '.html'), str(main_body) + '\n')
        write(os.path.join(out, 'policies', pol + '.md'), f'# {t}\n\nSource: {BASE}/policies/{pol} (fetched {meta["fetched_at"]})\n\n' + to_md(str(main_body)))

    # pages, home, blogs and articles: the text of <main>
    trackers = set()
    theme = None
    for u in [BASE + '/'] + [u for u in urls if '/pages/' in u or '/blogs/' in u or '/collections/' in u or '/products/' in u]:
        body = get(u, status)
        if not body:
            continue
        html = body.decode('utf-8', 'replace')
        trackers |= set(re.findall(r'\b(G-[A-Z0-9]{6,12}|GTM-[A-Z0-9]{5,9}|AW-\d{6,12})\b', html))
        m = re.search(r'Shopify\.theme\s*=\s*(\{.*?\});', html)
        if m and not theme:
            try:
                th = json.loads(m.group(1))
                theme = {k: th.get(k) for k in ('name', 'schema_name', 'schema_version', 'theme_store_id', 'role')}
            except ValueError:
                pass
        soup = BeautifulSoup(html, 'html.parser')
        main_el = soup.find('main') or soup.body
        path = urllib.parse.urlparse(u).path.strip('/') or 'home'
        name = urllib.parse.unquote(path).replace('/', '__')
        name = re.sub(r'[^A-Za-z0-9_-]+', '_', name)
        title = soup.title.get_text(strip=True) if soup.title else name
        write(os.path.join(out, 'pages', name + '.md'), f'# {title}\n\nSource: {u} (fetched {meta["fetched_at"]})\n\n' + to_md(str(main_el)))

    body = get(BASE + '/agents.md', status)
    if body:
        write(os.path.join(out, 'agents.md'), body.decode('utf-8', 'replace'))

    meta['theme'] = theme
    meta['tracking_ids_seen'] = sorted(trackers)
    meta['status'] = status
    meta['counts'] = {'urls': len(urls), 'products': len(products)}
    write(os.path.join(out, 'meta.json'), json.dumps(meta, indent=2, ensure_ascii=False) + '\n')
    bad = {u: s for u, s in status.items() if s != 200}
    print(f'saved {len(urls)} sitemap URLs, {len(products)} products, {len(POLICIES)} policies to {out}')
    if bad:
        print('non-200:', json.dumps(bad, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
