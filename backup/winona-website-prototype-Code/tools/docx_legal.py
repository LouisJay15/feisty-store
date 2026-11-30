#!/usr/bin/env python3
"""Import the attorneys' "General Terms and Conditions" (.docx) into the website.

    python3 tools/docx_legal.py [terms.docx]
    (default: improved/content/legal/Waldeck_Attorneys_-_General_Terms_and_Conditions.docx)

Needs pandoc and beautifulsoup4. Writes:
  improved/content/legal/general-terms.html   the whole document (advice site /terms.html)
  improved/content/legal/privacy-policy.html  Part C (advice site /privacy.html)
  improved/content/legal/checkout-acceptance.html  the text of the mandatory checkout checkbox
  improved/shopify-theme-pieces/snippets/feisty-terms-text.liquid  the checkbox text, with links, for the theme
  docs/legal/shopify-policies/*.html          paste-ready for Shopify: Settings > Policies
      terms-of-service.html (title, Part A and the Schedule), refund-policy.html (Part B),
      privacy-policy.html (Part C)

The wording is kept exactly. Markup only: clause titles become headings, sub-clauses become
paragraphs (class "sub" on the website), emails become mailto links.

The Word document in the repo already contains the three email corrections listed in CORRECTIONS:
they were made in the .docx on 29 Nov 2026 and confirmed by Winona Thompson (WhatsApp, 29 Nov 2026).
The record stays in every output file. If an uncorrected copy is imported, the same fixes are applied.
"""
import os
import re
import subprocess
import sys

from bs4 import BeautifulSoup

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CONTENT = os.path.join(ROOT, 'improved', 'content', 'legal')
SHOPIFY = os.path.join(ROOT, 'docs', 'legal', 'shopify-policies')

DOCX = os.path.join(CONTENT, 'Waldeck_Attorneys_-_General_Terms_and_Conditions.docx')
# Email typos in the attorneys' first version (they would bounce). Corrected in the Word document on
# 29 Nov 2026, confirmed by Winona Thompson the same day.
CORRECTIONS = [
    ('infor@winonathimpson.com', 'info@winonathompson.com', 'Part A clause 17.1'),
    ('infor@winonathompson.com', 'info@winonathompson.com', 'Part B clauses 2.2 and 5.1'),
]
EMAIL = re.compile(r'\b(info|winona)@winonathompson\.com\b')


def text(el):
    return ' '.join(el.get_text(' ', strip=True).split())


def convert(docx):
    html = subprocess.run(['pandoc', docx, '-t', 'html', '--wrap=none'], capture_output=True, text=True, check=True).stdout
    for wrong, right, _ in CORRECTIONS:
        html = html.replace(wrong, right)
    soup = BeautifulSoup(html, 'html.parser')
    for t in soup.find_all(['u', 'colgroup']):
        t.unwrap() if t.name == 'u' else t.decompose()
    for t in soup.find_all(True):
        t.attrs = {}
    for bq in soup.find_all('blockquote'):  # indented sub-clauses
        for p in bq.find_all('p'):
            p['class'] = 'sub'
        bq.unwrap()
    for p in soup.find_all('p'):  # clause titles and part titles become headings
        t = text(p)
        only_strong = len(p.find_all('strong')) == 1 and p.strong and text(p.strong) == t
        if not only_strong:
            continue
        if re.match(r'^(PART [ABC]:|SCHEDULE:|CHECKOUT ACCEPTANCE)', t):
            p.name = 'h2'
        elif re.match(r'^\d+\.\s+[A-Z][A-Z ,&/:\-–]+$', t):
            p.name = 'h3'
        if p.name in ('h2', 'h3'):
            p.strong.unwrap()
    for node in soup.find_all(string=EMAIL):  # mailto links (not inside an existing link)
        if node.parent.name == 'a':
            continue
        parts = re.split(r'((?:info|winona)@winonathompson\.com)', str(node))
        new = []
        for part in parts:
            if EMAIL.fullmatch(part):
                a = soup.new_tag('a', href='mailto:' + part)
                a.string = part
                new.append(a)
            elif part:
                new.append(part)
        node.replace_with(*new)
    for node in soup.find_all(string=re.compile(r'https://inforegulator\.org\.za')):
        before, after = str(node).split('https://inforegulator.org.za', 1)
        a = soup.new_tag('a', href='https://inforegulator.org.za')
        a.string = 'https://inforegulator.org.za'
        node.replace_with(before, a, after)
    return soup


def split(soup):
    blocks = [b for b in soup.contents if getattr(b, 'name', None)]
    marks = {}
    for i, b in enumerate(blocks):
        t = text(b)
        for key, pat in (('A', 'PART A:'), ('B', 'PART B:'), ('C', 'PART C:'), ('S', 'SCHEDULE:'), ('X', 'CHECKOUT ACCEPTANCE')):
            if b.name == 'h2' and t.startswith(pat):
                marks[key] = i
    order = ['A', 'B', 'C', 'S', 'X']
    if [k for k in order if k in marks] != order:
        raise SystemExit(f'could not find all parts, found {sorted(marks)}')
    s = lambda a, b: blocks[marks[a]:marks[b]] if b else blocks[marks[a]:]
    return {'title': blocks[:marks['A']], 'A': s('A', 'B'), 'B': s('B', 'C'), 'C': s('C', 'S'), 'S': s('S', 'X'), 'X': s('X', None)}


def render(blocks, classes=True):
    html = '\n'.join(str(b) for b in blocks)
    if not classes:
        html = html.replace(' class="sub"', '')
    return html


def header(what, source):
    fixes = '; '.join(f'"{w}" -> "{r}" ({where})' for w, r, where in CORRECTIONS)
    return (f'<!-- {what}\n     From the attorneys\' "General Terms and Conditions" ({source}), imported with tools/docx_legal.py.\n'
            f'     Wording unchanged except these email-address typos, corrected in the Word document on 29 Nov 2026 and\n'
            f'     confirmed by Winona Thompson (WhatsApp, 29 Nov 2026): {fixes}. -->\n')


def main():
    docx = sys.argv[1] if len(sys.argv) > 1 else DOCX
    source = os.path.basename(docx)
    raw = subprocess.run(['pandoc', docx, '-t', 'plain', '--wrap=none'], capture_output=True, text=True, check=True).stdout
    soup = convert(docx)
    parts = split(soup)
    os.makedirs(CONTENT, exist_ok=True)
    os.makedirs(SHOPIFY, exist_ok=True)
    whole = parts['title'] + parts['A'] + parts['B'] + parts['C'] + parts['S']
    files = {
        os.path.join(CONTENT, 'general-terms.html'): ('Whole document: title, Parts A, B, C and the Schedule.', render(whole)),
        os.path.join(CONTENT, 'privacy-policy.html'): ('Part C: Privacy Policy.', render(parts['C'])),
        os.path.join(CONTENT, 'checkout-acceptance.html'): ('Text of the mandatory, unticked checkout checkbox (without its heading and box).',
                                                           re.sub(r'^\s*<p>\s*☐\s*', '<p>', render(parts['X'][1:]))),
        os.path.join(SHOPIFY, 'terms-of-service.html'): ('Shopify > Settings > Policies > Terms of service. Paste with the editor\'s Show HTML button.',
                                                         render(parts['title'] + parts['A'] + parts['S'], classes=False)),
        os.path.join(SHOPIFY, 'refund-policy.html'): ('Shopify > Settings > Policies > Refund policy. Paste with the editor\'s Show HTML button.', render(parts['B'], classes=False)),
        os.path.join(SHOPIFY, 'privacy-policy.html'): ('Shopify > Settings > Policies > Privacy policy. Paste with the editor\'s Show HTML button.', render(parts['C'], classes=False)),
    }
    for path, (what, html) in files.items():
        open(path, 'w').write(header(what, source) + html + '\n')
        print('wrote', os.path.relpath(path, ROOT))
    # the checkout checkbox's text for the Shopify theme, with links to the policies (wording unchanged)
    box = re.sub(r'^<p>|</p>$', '', files[os.path.join(CONTENT, 'checkout-acceptance.html')][1].strip())
    links = [
        ('<strong>General Terms and Conditions</strong>', "{{ shop.terms_of_service.url | default: '/policies/terms-of-service' }}"),
        ('the Returns Policy', "{{ shop.refund_policy.url | default: '/policies/refund-policy' }}"),
        ('the Privacy Policy', "{{ shop.privacy_policy.url | default: '/policies/privacy-policy' }}"),
        ('<strong>Warning, Disclaimer, Limitation of Liability and Indemnity</strong>', "{{ pages['product-disclaimer'].url | default: '/pages/product-disclaimer' }}"),
    ]
    for phrase, url in links:
        assert box.count(phrase) == 1, phrase
        inner = phrase[4:] if phrase.startswith('the ') else phrase
        lead = 'the ' if phrase.startswith('the ') else ''
        box = box.replace(phrase, f'{lead}<a href="{url}" target="_blank" rel="noopener">{inner}</a>')
    snippet = os.path.join(ROOT, 'improved', 'shopify-theme-pieces', 'snippets', 'feisty-terms-text.liquid')
    open(snippet, 'w').write('{%- comment -%} GENERATED by tools/docx_legal.py from the attorneys\' "CHECKOUT ACCEPTANCE" text. '
                             'Do not edit: change the source document and run the script again. {%- endcomment -%}\n' + box + '\n')
    print('wrote', os.path.relpath(snippet, ROOT))
    for w, r, where in CORRECTIONS:
        print(f'{w} -> {r} ({where}): ' + ('fixed in this import' if w in raw else 'already corrected in the Word document'))


if __name__ == '__main__':
    main()
