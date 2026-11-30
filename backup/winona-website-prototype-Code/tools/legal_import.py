#!/usr/bin/env python3
"""Copy a live Shopify policy (from a backup made by backup_live.py) into improved/content/ as clean HTML.

Keeps the wording exactly. Only the markup changes: Shopify/editor classes and attributes are
dropped, <b>/<i> become <strong>/<em>, and links that point at a Google search for the site
(an AI copy-paste artefact in the live policies) point at the site itself.

    python3 tools/legal_import.py backups/2026-11-27/policies/privacy-policy.html improved/content/privacy-policy.html
"""
import sys
import urllib.parse

from bs4 import BeautifulSoup

KEEP = {'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td'}


def clean(html, source):
    soup = BeautifulSoup(html, 'html.parser')
    for t in soup.find_all(['b']):
        t.name = 'strong'
    for t in soup.find_all(['i']):
        t.name = 'em'
    for t in soup.find_all(True):
        if t.name not in KEEP:
            t.unwrap()
            continue
        href = t.get('href')
        t.attrs = {}
        if t.name == 'a' and href:
            u = urllib.parse.urlparse(href)
            if u.netloc.endswith('google.com') and u.path == '/search':
                q = urllib.parse.parse_qs(u.query).get('q', [''])[0]
                href = 'https://winonathompson.com/' if 'winonathompson.com' in q else q
            t['href'] = href
    body = str(soup).strip()
    return f'<!-- Copied from {source} on the live site. Wording unchanged; see tools/legal_import.py. -->\n{body}\n'


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    html = open(src).read()
    open(out, 'w').write(clean(html, 'https://winonathompson.com/policies/' + src.rsplit('/', 1)[-1].replace('.html', '')))
    print('wrote', out)
