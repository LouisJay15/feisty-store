"""Shared building blocks for the Winona Thompson + Feisty prototype."""
import html as _html
import json as _json
import os as _os
import re as _re

HERE = _os.path.dirname(_os.path.abspath(__file__))
# Where pages are written. Override with SITE_OUT=/path/to/site/
SITE_OUT = _os.path.join(_os.environ.get('SITE_OUT', _os.path.join(HERE, '..', 'site')), '')
# Public base URL used for canonical, Open Graph and JSON-LD. Change if Feisty moves to its own Shopify domain.
_os.makedirs(_os.path.join(SITE_OUT, 'feisty'), exist_ok=True)
BASE_URL = _os.environ.get('BASE_URL', 'https://winonathompson.com/')

MARK_D = open(_os.path.join(HERE, '..', 'logo_d.txt')).read()
# Numbers as the live winonathompson.com WhatsApp widget labels them (27 Nov 2026):
#   Winona Thompson / Financial Advice = 083 200 2648; FEISTY(TM) Products / Support = 083 740 6232.
#   Still to be confirmed by Winona (the live contact-information policy lists 083 740 6232 with winona@).
PHONE = '083 200 2648'
PHONE_TEL = '+27832002648'
WHATSAPP = 'https://wa.me/27832002648'
PHONE_FEISTY = '083 740 6232'
PHONE_FEISTY_TEL = '+27837406232'
WHATSAPP_FEISTY = 'https://wa.me/27837406232'
EMAIL_ADVICE = 'winona@winonathompson.com'
EMAIL_FEISTY = 'info@winonathompson.com'

# Fonts are self-hosted (brief F10): the same woff2 files Google Fonts serves, declared at the top of
# site.css with Google's own @font-face rules. Each page preloads the two files its first screen uses.
def fonts(root, feisty=False):
    files = ['geist-latin.woff2', 'cormorant-garamond-italic-latin.woff2' if feisty else 'cormorant-garamond-latin.woff2']
    return ''.join(f'<link rel="preload" href="{root}assets/fonts/{f}" as="font" type="font/woff2" crossorigin>' for f in files)


# Live-site settings. None of these is a secret: they all end up in public pages.
APPS_SCRIPT_URL = _os.environ.get('APPS_SCRIPT_URL', '')  # the forms/booking web app (/exec URL), booking-appscript/README.md
GA4_ID = _os.environ.get('GA4_ID', '')                    # the new GA4 measurement ID (Q13); empty = no analytics, no banner
SHOP_URL = _os.environ.get('SHOP_URL', 'https://shop.winonathompson.com/')
PRODUCTION = _os.environ.get('SITE_MODE') == 'production'  # set by dist.py: advice links point at the live shop

REACH = '<svg class="reach-arrow" viewBox="0 0 240 8" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 C80 3.4 160 1.4 240 0.6 L240 7.4 C160 6.6 80 4.6 0 4 Z"/></svg>'
REACH_LINE = '<svg class="reach-line" viewBox="0 0 240 8" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0.6 C80 1.4 160 3.4 240 4 C160 4.6 80 6.6 0 7.4 Z"/></svg>'
WA_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 9.5c.3 1.6 1.8 3.4 3.6 4.2l1.2-1.1 1.9.8-.3 1.6c-3.4.2-7-3.3-6.9-6.8l1.6-.3.8 1.9z" stroke-width="1.2"/></svg>'
WA_LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.7-5.7C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4z"/></svg>'


def wa_widget(first='advice'):
    """Floating WhatsApp button (bottom right, every page, both sites) that opens a short list
    with BOTH numbers, as on the live winonathompson.com. Built on <details>, so it works without JS;
    motion.js adds Esc, outside-click and focus handling."""
    advice = (f'<a class="wa-line" href="{WHATSAPP}?text=' + _quote('Hi Winona, I would like to ask about financial advice.') +
              f'" rel="noopener"><span class="wa-who">Financial advice</span><span class="wa-name">Winona Thompson</span><span class="wa-num">{PHONE}</span></a>')
    feisty = (f'<a class="wa-line" href="{WHATSAPP_FEISTY}?text=' + _quote('Hi Feisty, I have a question about a kit.') +
              f'" rel="noopener"><span class="wa-who">Feisty™ products and support</span><span class="wa-name">Feisty™</span><span class="wa-num">{PHONE_FEISTY}</span></a>')
    lines = advice + feisty if first == 'advice' else feisty + advice
    return (f'<details class="wa-fab" id="wa-fab"><summary aria-label="Chat on WhatsApp: choose a number">{WA_LOGO}</summary>'
            f'<div class="wa-panel" role="group" aria-label="WhatsApp numbers"><p class="wa-head">Chat on WhatsApp</p>{lines}'
            '</div></details>')


def _quote(t):
    from urllib.parse import quote
    return quote(t)


CART_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>'
CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'


def esc(s):
    return _html.escape(s, quote=True)


def mark(style='', draw=None, cls='mark-draw', extra=''):
    st = style
    if draw:
        st = (st + ';' if st else '') + f'--draw:{draw}'
    st_attr = f' style="{st}"' if st else ''
    return f'<svg class="{cls}" viewBox="0 0 830 1974" aria-hidden="true" focusable="false"{st_attr}{extra}><path d="{MARK_D}"/></svg>'


def dots(n=2, v=False):
    return f'<span class="dots{" v" if v else ""}" aria-hidden="true">' + '<i></i>' * n + '</span>'


def eyebrow(text):
    return f'<div class="eyebrow">{dots()}{text}</div>'


def rv(d=0, kind=None):
    """reveal attributes"""
    k = f'="{kind}"' if kind else ''
    return f' data-reveal{k} style="--d:{d}"'


def rail(end=False):
    tail = ''
    if end:
        tail = ('<span class="r-end"><svg class="r-spike" viewBox="0 0 6 90" aria-hidden="true"><path d="M1.6 0 L4.4 0 L3 90 Z"/></svg>'
                '<span class="r-dot"></span><span class="r-dot"></span></span>')
    cls = 'rail ends' if end else 'rail'
    return f'<div class="{cls}" aria-hidden="true"><span class="r-top"></span><span class="r-dot"></span><span class="r-dot"></span><span class="r-fill"></span>{tail}</div>'


def railed(content, cls='', id='', end=False, inner_cls=''):
    idattr = f' id="{id}"' if id else ''
    return (f'<section class="section {cls}"{idattr}><div class="container railed">{rail(end)}'
            f'<div class="content {inner_cls}">{content}</div></div></section>')


def head(eb, title, lead='', tag='h2', extra='', cls=''):
    lead_html = f'<p class="lead"{rv(2)}>{lead}</p>' if lead else ''
    return (f'<div class="head {cls}"><div{rv(0)}>{eyebrow(eb)}</div>'
            f'<{tag} class="{tag[0:1]}{tag[1:]}"{rv(1)}>{title}</{tag}>{lead_html}{extra}</div>')


def h(tag, text, cls=None, d=1):
    return f'<{tag} class="{cls or tag}"{rv(d)}>{text}</{tag}>'


def btn(text, href, kind='primary', arrow=False, extra=''):
    a = REACH if arrow else ''
    return f'<a class="btn btn-{kind}" href="{href}"{extra}>{text}{a}</a>'


def link(text, href, extra=''):
    return f'<a class="link" href="{href}"{extra}>{text}{REACH}</a>'


def faqs(items):
    out = []
    for i, (q, a) in enumerate(items):
        paras = a if isinstance(a, list) else [a]
        body = ''.join(f'<p>{p}</p>' for p in paras)
        out.append(f'<details class="faq"{rv(i)}><summary>{q}<span class="plus" aria-hidden="true"></span></summary><div class="answer stack" style="gap:12px">{body}</div></details>')
    return '<div class="faqs">' + ''.join(out) + '</div>'


def checks(items, d0=0):
    return '<ul class="checks">' + ''.join(f'<li{rv(d0 + i)}>{dots()}<span>{t}</span></li>' for i, t in enumerate(items)) + '</ul>'


def _merge_styles(html):
    """rv() adds style="--d:N" to tags that already have a style attribute.
    Browsers keep only the first style attribute, so either the reveal delay or the
    layout/colour style was being dropped (82 tags). Merge them into one."""
    def fix(m):
        tag = m.group(0)
        styles = _re.findall(r'\sstyle="([^"]*)"', tag)
        if len(styles) < 2:
            return tag
        merged = ';'.join(s.strip().rstrip(';') for s in styles if s.strip())
        tag = _re.sub(r'\sstyle="[^"]*"', '', tag)
        return tag[:-1].rstrip() + f' style="{merged}">' if not tag.endswith('/>') else tag[:-2] + f' style="{merged}"/>'
    return _re.sub(r'<[a-zA-Z][^<>]*>', fix, html)


IMG_DIMS = {  # measured from the prototype's real images (27 Nov 2026)
    'alarm-guide.jpg': (760, 760), 'winona-portrait.jpg': (720, 1080),
    'kit-feisty.jpg': (820, 820), 'kit-cam.jpg': (820, 820), 'kit-boujee.jpg': (820, 820),
    'kit-feisty-included.jpg': (820, 820), 'kit-cam-included.jpg': (820, 820), 'kit-boujee-included.jpg': (820, 820),
}


def _img_dims(html):
    """Give images their intrinsic width/height so the browser reserves space (stops layout shift).
    CSS keeps control of the displayed size (img { height: auto } in site.css)."""
    def fix(m):
        tag = m.group(0)
        if ' width=' in tag or ' height=' in tag:
            return tag
        name = m.group(1).rsplit('/', 1)[-1]
        if name in IMG_DIMS:
            w, h = IMG_DIMS[name]
        elif name.startswith('feisty-') and name.endswith('.jpg'):
            w, h = 560, 560
        elif name.startswith('wt-mark-') and name.endswith('.svg'):
            w, h = 830, 1974
        else:
            return tag
        return tag[:-1] + f' width="{w}" height="{h}">'
    return _re.sub(r'<img [^>]*?src="[^"]*?assets/img/([^"]+)"[^>]*>', fix, html)


IMG_SRC = _os.path.join(HERE, '..', 'site', 'assets', 'img')


def _webp_srcset(prefix, name):
    """'<prefix>assets/img/x-360.webp 360w, ...' for a photo that images.py has converted, else ''."""
    stem = name[:-4]
    w = IMG_DIMS.get(name, (560, 560) if name.startswith('feisty-') else (0, 0))[0]
    widths = [x for x in (360, 540, 720) if x < w] + [w]
    if not w or not all(_os.path.exists(_os.path.join(IMG_SRC, f'{stem}-{x}.webp')) for x in widths):
        return ''
    return ', '.join(f'{prefix}assets/img/{stem}-{x}.webp {x}w' for x in widths)


def _picture(html):
    """<img src=".../x.jpg" sizes="..."> becomes <picture> with a WebP srcset (360/540/720/full) and the
    JPG as fallback. picture { display: contents } in site.css keeps the layout exactly as it was.
    Buttons that swap the gallery photo (data-src) get the matching data-srcset."""
    def pic(m):
        tag, prefix, name = m.group(0), m.group(1), m.group(2)
        srcset = _webp_srcset(prefix, name)
        if not srcset:
            return tag
        sm = _re.search(r'\ssizes="([^"]*)"', tag)
        sizes = sm.group(1) if sm else '100vw'
        tag = _re.sub(r'\ssizes="[^"]*"', '', tag)
        return f'<picture><source type="image/webp" srcset="{srcset}" sizes="{sizes}">{tag}</picture>'

    def data(m):
        srcset = _webp_srcset(m.group(2), m.group(3))
        return m.group(0) + (f' data-srcset="{srcset}"' if srcset else '')
    html = _re.sub(r'<img [^>]*?src="([^"]*?)assets/img/([^"/]+\.jpg)"[^>]*>', pic, html)
    return _re.sub(r'(\sdata-src="([^"]*?)assets/img/([^"/]+\.jpg)")', data, html)


def _fix_amp(html):
    """Encode stray ' & ' in text (3 validator errors)."""
    return html.replace(' & ', ' &amp; ')


def _faq_jsonld(html):
    """Build FAQPage JSON-LD from the visible <details class="faq"> items, skipping unfinished placeholders."""
    items = []
    for q, a in _re.findall(r'<details class="faq"[^>]*><summary>(.*?)<span class="plus"[^>]*></span></summary><div class="answer[^"]*"[^>]*>(.*?)</div></details>', html, _re.S):
        if 'class="ph"' in q or 'class="ph"' in a:
            continue
        txt = lambda s: _html.unescape(_re.sub(r'<[^>]+>', ' ', s)).split()
        items.append({'@type': 'Question', 'name': ' '.join(txt(q)), 'acceptedAnswer': {'@type': 'Answer', 'text': ' '.join(txt(a))}})
    return {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': items} if items else None


def ld(obj):
    return '<script type="application/ld+json">' + _json.dumps(obj, ensure_ascii=False).replace('</', '<\\/') + '</script>'


def page(*, root, title, desc, body_class, header, main, footer, after='', path='', image='', jsonld=(), robots='', analytics=''):
    url = BASE_URL + path if path else ''
    blocks = [ld(j) for j in jsonld if j]
    faq = _faq_jsonld(main)
    if faq:
        blocks.append(ld(faq))
    meta = ''
    if url:
        meta += f'<link rel="canonical" href="{url}">\n<meta property="og:url" content="{url}">\n'
    meta += (f'<meta property="og:type" content="{"product" if "kit-" in path else "website"}">\n'
             f'<meta property="og:title" content="{esc(_html.unescape(title))}">\n<meta property="og:description" content="{esc(desc)}">\n'
             f'<meta property="og:site_name" content="{"Feisty™" if "feisty" in body_class else "Winona Thompson"}">\n<meta property="og:locale" content="en_ZA">\n'
             '<meta name="twitter:card" content="summary_large_image">\n')
    if image:
        meta += f'<meta property="og:image" content="{image}">\n'
    if robots:
        meta += f'<meta name="robots" content="{robots}">\n'
    html = _page(root=root, title=title, desc=desc, body_class=body_class, header=header, main=main, footer=footer, after=after, extra_head=meta + '\n'.join(blocks), analytics=analytics)
    return _picture(_img_dims(_fix_amp(_merge_styles(html))))


def _page(*, root, title, desc, body_class, header, main, footer, after='', extra_head='', analytics=''):
    return f'''<!DOCTYPE html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="{'#2A0D33' if 'feisty' in body_class else '#F5F1EA'}">
<link rel="icon" href="{root}assets/img/{'wt-mark-pink.svg' if 'feisty' in body_class else 'wt-mark-ink.svg'}" type="image/svg+xml">
{fonts(root, 'feisty' in body_class)}
<link rel="stylesheet" href="{root}assets/css/site.css">
{extra_head}
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="{body_class}">
<a class="skip" href="#main">Skip to content</a>
{header}
<main id="main">
{main}
</main>
{footer}
{after}
{'<script src="' + root + 'assets/js/consent.js" data-ga4="' + esc(analytics) + '" defer></script>' if analytics else ''}
<script src="{root}assets/js/motion.js" defer></script>
{'<script src="' + root + 'assets/js/feisty-bits.js" defer></script>' if 'feisty' in body_class else ''}
</body>
</html>
'''
