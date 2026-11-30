from common import *

OUT = SITE_OUT + 'feisty/'
R = '../'
NAV = [('Shop the kits', 'index.html#kits'), ('What’s inside', 'whats-inside.html'), ('Safety tips', 'safety-tips.html'), ('Our story', 'our-story.html')]

COLOURS = [('Teal', '#1E9A9A', 'feisty-teal.jpg'), ('Blue', '#2F6FDB', 'feisty-blue.jpg'), ('Pink', '#F06BAA', 'feisty-pink.jpg'),
           ('Black', '#17191A', 'feisty-black.jpg'), ('Red', '#D7263D', 'feisty-red.jpg'), ('Shocking Green', '#39D353', 'feisty-green.jpg')]

KITS = [
    dict(slug='kit-feisty-edition', name='Feisty™ Edition', short='Feisty Edition', items='12+', price=699, was=None,
         tagline='Everyday confidence, wherever you go', blurb='The everyday essentials. A practical start to the Feisty range.',
         img='kit-feisty.jpg', inc='kit-feisty-included.jpg', colours=True, fixed=None, tile='#F3D6E8',
         list=['Custom-made bag', 'FEISTY™ keychain', 'Safety alarm', 'Pom-pom', 'Lip balm holder', 'Extra key chain', '2-in-1 seatbelt cutter and window breaker', 'Touchless door opener and stylus', 'Can opener', 'Medicine holder', 'Whistle', 'Sanitiser bottle', 'Plus freebies']),
    dict(slug='kit-cam-edition', name='Feisty™ Cam Edition', short='Cam Edition', items='17+', price=1299, was=1650,
         tagline='Personal safety with a little Feisty flair', blurb='More safety essentials, plus fun and practical extras.',
         img='kit-cam.jpg', inc='kit-cam-included.jpg', colours=False, fixed=('Purple', '#7B1E8F', 'feisty-purple.jpg'), tile='#E6D2F0',
         memorial='In loving memory of Cameron Waldeck-Cooks, and the fight against GBV for all.',
         list=['Custom sleeve', 'FEISTY™ keychain', 'Plushie bunny', 'Safety alarm', 'Pom-pom', 'Phone strap', 'Lip balm holder', 'Lip balm', 'Bling key chain', '2-in-1 seatbelt cutter and window breaker', 'Touchless door opener and stylus', 'Can opener', 'Medicine bottle', 'Whistle', 'Sanitiser bottle', 'Hair accessory', 'Macaroon pen', 'Diamante self-defence taser', 'Pepper spray (60ml)', 'Plus freebies']),
    dict(slug='kit-boujee-edition', name='Feisty™ Boujee Edition', short='Boujee Edition', items='25+', price=1999, was=2499,
         tagline='The ultimate Feisty collection', blurb='For the woman who wants it all: the most safety products, with stylish extras.',
         img='kit-boujee.jpg', inc='kit-boujee-included.jpg', colours=True, fixed=None, tile='#2A0D33', dark=True,
         list=['Custom sleeve', 'FEISTY™ keychain', 'Plushie bunny', 'Cherry bag chain', 'Heart pom-pom', 'Rechargeable alarm', 'Bling phone strap', 'Fidget', 'Lip balm holder', 'Lip balm', '2-in-1 seatbelt cutter', 'Touchless door opener and stylus', 'Can opener', 'Blingy medicine holder', 'Standard medicine holder', 'Flat whistle', 'Round whistle', 'Hair accessories', 'Handbag holder', 'Glam item', 'Sanitiser bottle', 'Glam pen', 'Macaroon pen', 'Glam mirror and pouch', 'Pepper spray (60ml)', 'Diamante self-defence taser', 'Plus extra glam items and freebies']),
]

TIPS = [
    ('Be aware of your surroundings', 'Stay alert, especially in unfamiliar places. Keep your phone down and be present.'),
    ('Trust your instincts', 'If something feels wrong, it probably is. Remove yourself from the situation.'),
    ('Plan your route', 'Know where you’re going before you leave, and let someone know which way you’re heading.'),
    ('Keep your phone ready', 'Keep it charged, with important numbers easy to reach. Share your location with someone you trust.'),
    ('Travel smart', 'Use well-lit, busy routes. Avoid isolated areas, especially at night. Use reputable transport services.'),
    ('Set boundaries', 'Be confident saying no. You don’t owe anyone your time, attention or personal space.'),
    ('Learn basic self-defence', 'Simple techniques can give you the confidence and time to get to safety.'),
    ('Keep essential safety tools', 'Carry a personal safety kit with tools like a personal alarm, whistle or other legal self-defence devices.'),
    ('Stay connected', 'Keep in touch with family or friends. Share your location and let someone know when you arrive safely.'),
    ('Look out for other women', 'Support and empower each other. A safer world is built when women look out for women.'),
]

ALARM = [('Pull out the pin', 'Hold the alarm in one hand and pull out the pin firmly.'),
         ('The siren sounds', 'A loud 130dB siren draws attention and deters danger, buying you precious seconds.'),
         ('Switch it off', 'Push the pin back in until it clicks.'),
         ('Use the light', 'Press the button for a bright LED light in low light or at night.')]

GROUPS = [('For your car keys', 'Small tools that live on your keys, so they’re in your hand when you need them.'),
          ('For your preparedness', 'The practical things you’ll be glad you packed.'),
          ('For your back-up', 'Extra cover for the moments that don’t go to plan.'),
          ('A few freebies', 'Little extras in every kit.')]


def money(n):
    return f'R{n:,}'


def header(current=''):
    links = ''.join(f'<a href="{u}"{" aria-current=\"page\"" if u == current else ""}>{t}</a>' for t, u in NAV)
    return f'''<header class="site-header"><div class="container header-inner">
<a class="brand" href="index.html"><img src="{R}assets/img/wt-mark-white.svg" alt="" width="19" height="46"><span class="brand-feisty"><b>FEISTY™</b><small>by Winona Thompson</small></span></a>
<nav class="main-nav" id="site-nav" aria-label="Main">{links}</nav>
<div class="header-actions"><a class="icon-btn" href="#cart" data-open-cart aria-label="Open cart">{CART_ICON}<span class="cart-count" aria-hidden="true">0</span></a><a class="btn btn-primary btn-sm header-cta" href="index.html#kits">Shop now</a>
<button class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span class="bars"><span class="bar"></span><span class="bar"></span></span></button></div>
</div></header>'''


def footer():
    kits = ''.join(f'<a href="{k["slug"]}.html">{k["short"]}</a>' for k in KITS)
    return f'''<footer class="site-footer"><div class="container">
<div class="footer-top">
  <div class="footer-col"><a class="footer-brand" href="index.html" style="gap:10px"><img src="{R}assets/img/wt-mark-pink.svg" alt="" style="height:46px"><span class="brand-feisty"><b>FEISTY™</b></span></a><p style="max-width:300px">Personal safety kits for women. Created by <a href="{R}about.html">Winona Thompson</a>.</p></div>
  <nav class="footer-col" aria-label="Shop"><h2 class="footer-h">Shop</h2>{kits}<a href="whats-inside.html">Compare kits</a></nav>
  <nav class="footer-col" aria-label="Help"><h2 class="footer-h">Help</h2><a href="#">Delivery and returns <span class="ph">[to write]</span></a><a href="safety-tips.html">Safety tips</a><a href="mailto:{EMAIL_FEISTY}">{EMAIL_FEISTY}</a><a href="{WHATSAPP_FEISTY}">WhatsApp</a></nav>
  <div class="footer-col"><h2 class="footer-h">Safety tips by email</h2><form class="stack" style="gap:10px" data-demo data-msg="You’re signed up. (Prototype only.)"><label class="sr-only" for="ft-email">Email address</label><div class="inline-form"><input class="input pill-input" id="ft-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.35);min-height:48px"><button class="btn btn-primary btn-sm" type="submit">Sign up</button></div></form>
  <a class="sister" href="{R}index.html" style="margin-top:14px"><span class="thumb"><img src="{R}assets/img/wt-mark-ink.svg" alt=""></span><span><strong>Winona Thompson</strong>Financial planning for women, families and business owners</span></a></div>
</div>
<div class="footer-bottom"><div class="links"><a href="{SHOP_URL}policies/privacy-policy">Privacy</a><a href="{SHOP_URL}policies/refund-policy">Refunds</a><a href="{SHOP_URL}policies/shipping-policy">Shipping</a><a href="{SHOP_URL}policies/terms-of-service">Terms</a></div><span>© 2026 Feisty™ by Winona Thompson</span></div>
</div></footer>'''


DRAWER = f'''<div class="drawer-scrim" data-close-cart></div>
<aside class="drawer" id="cart" aria-hidden="true" inert role="dialog" aria-modal="true" aria-label="Your cart"><header><h2>Your cart</h2><button class="icon-btn" type="button" data-close-cart aria-label="Close cart">{CLOSE_ICON}</button></header>
<div class="lines" id="cart-lines"></div>
<footer><div class="total"><span>Subtotal</span><span id="cart-total">R0</span></div><p class="note">Delivery is worked out at checkout. <span class="ph">[Delivery details to confirm]</span></p><button class="btn btn-dark" type="button" id="checkout">Checkout</button><button class="btn btn-ghost" type="button" data-close-cart>Keep shopping</button></footer></aside>'''

# r4: the round WhatsApp button moved into the floating WhatsApp widget (both numbers, every page)
ACTION = f'<div class="action-bar"><a class="btn btn-primary" href="index.html#kits">Choose your kit{REACH}</a></div>' + wa_widget('feisty')


def _action_for(name):
    """Kit pages get a sticky Add to cart on mobile (same cart, quantity and colour as the main button)."""
    k = next((k for k in KITS if k['slug'] + '.html' == name), None)
    if not k:
        return ACTION
    price = f"R{int(k['price']):,}"
    return (f'<div class="action-bar"><button class="btn btn-primary" type="button" data-use-qty data-add="{k['name']}" '
            f'data-price="{k['price']}" data-img="{R}assets/img/{k['img']}">Add to cart · {price}</button></div>' + wa_widget('feisty'))


def write(name, title, desc, main, current=''):
    path = 'feisty/' + ('' if name == 'index.html' else name)
    html = page(root=R, title=title, desc=desc, body_class='feisty', header=header(current), main=main, footer=footer(), after=DRAWER + _action_for(name),
                path=path, image=_img_for(name), jsonld=_jsonld_for(name))
    open(OUT + name, 'w').write(html)


def _img_for(name):
    k = next((k for k in KITS if k['slug'] + '.html' == name), None)
    return BASE_URL + 'assets/img/' + (k['img'] if k else 'kit-feisty.jpg')


def _jsonld_for(name):
    """Structured data from the same data the page shows. No stock status, ratings or
    shipping are invented: Shopify fills those from the live product."""
    shop = BASE_URL + 'feisty/'
    brand = {'@type': 'Brand', 'name': 'FEISTY'}
    if name == 'index.html':
        return ({'@context': 'https://schema.org', '@type': 'Organization', 'name': 'Feisty™ by Winona Thompson', 'url': shop,
                 'logo': BASE_URL + 'assets/img/wt-mark-pink.svg', 'email': EMAIL_FEISTY, 'telephone': PHONE_FEISTY_TEL,
                 'founder': {'@type': 'Person', 'name': 'Winona Thompson'}},
                {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Feisty personal safety kits',
                 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': shop + k['slug'] + '.html', 'name': k['name']} for i, k in enumerate(KITS)]})
    k = next((k for k in KITS if k['slug'] + '.html' == name), None)
    if not k:
        return ()
    product = {'@context': 'https://schema.org', '@type': 'Product', 'name': k['name'], 'brand': brand,
               'description': k['blurb'], 'image': [BASE_URL + 'assets/img/' + k['img'], BASE_URL + 'assets/img/' + k['inc']],
               'url': shop + k['slug'] + '.html',
               'offers': {'@type': 'Offer', 'price': str(k['price']), 'priceCurrency': 'ZAR', 'url': shop + k['slug'] + '.html'}}
    crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Feisty™', 'item': shop},
        {'@type': 'ListItem', 'position': 2, 'name': 'Kits', 'item': shop + '#kits'},
        {'@type': 'ListItem', 'position': 3, 'name': k['short']}]}
    return (product, crumbs)


def em(w):
    return f'<em class="serif">{w}</em>'


def swatch_row(k):
    if not k['colours']:
        return ''
    sw = ''.join(f'<span class="swatch" style="background:{c}" title="{n}"></span>' for n, c, _ in COLOURS)
    return f'<div class="swatches" role="img" aria-label="Available in teal, blue, pink, black, red and shocking green">{sw}</div>'


def kit_card(k, i, sizes='(min-width: 1048px) 390px, (min-width: 688px) 50vw, 100vw'):
    dark = k.get('dark')
    sale = f'<span class="badge r">On sale</span>' if k['was'] else ''
    was = f'<s>{money(k["was"])}</s>' if k['was'] else ''
    btn_cls = 'btn-primary' if dark else 'btn-dark'
    extra = '' if k['colours'] else f'<p class="small" style="color:inherit;opacity:.8">Comes in {k["fixed"][0].lower()}, the GBV awareness colour.</p>'
    return f'''<article class="kit-card{' dark' if dark else ''}"{rv(i)}>
<a class="media" href="{k['slug']}.html"><span class="badge l">{k['items']} items</span>{sale}<img src="{R}assets/img/{k['img']}" alt="{k['name']} kit, view details" loading="lazy" decoding="async" sizes="{sizes}"></a>
<div class="body"><h3 class="h3" style="font-size:26px">{k['name']}</h3><p>{k['blurb']}</p>{swatch_row(k)}{extra}
<div class="price"><b>{money(k['price'])}</b>{was}</div>
<div class="buy-row" style="gap:10px"><button class="btn {btn_cls}" type="button" data-add="{k['name']}" data-price="{k['price']}" data-img="{R}assets/img/{k['img']}">Add to cart</button><a class="btn btn-ghost" href="{k['slug']}.html">Details</a></div></div></article>'''


def kits_grid(exclude=None):
    sizes = '(min-width: 688px) 50vw, 100vw' if exclude else '(min-width: 1048px) 390px, (min-width: 688px) 50vw, 100vw'
    return '<div class="grid" style="--min:320px">' + ''.join(kit_card(k, i, sizes) for i, k in enumerate(KITS) if k['slug'] != exclude) + '</div>'


def alarm_steps(on_light=True):
    out = ''
    for i, (t, d) in enumerate(ALARM):
        out += f'<div class="step"{rv(i + 1)}><div class="num">{i + 1:02d}</div><h3 class="h3" style="font-size:21px">{t}</h3><p>{d}</p></div>'
    colour = 'var(--plum)' if on_light else 'var(--pink)'
    return f'<div class="stack" style="gap:24px"><div style="color:{colour}">{REACH_LINE}</div><div class="steps" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))">{out}</div></div>'


def tips_grid(n=10, feature=(1, 7)):
    out = ''
    for i, (t, d) in enumerate(TIPS[:n]):
        cls = 'tip feature' if i + 1 in feature else 'tip'
        out += f'<div class="{cls}"{rv(i % 4)}><div class="num">{i + 1:02d}</div><h3 class="h3" style="font-size:21px">{t}</h3><p>{d}</p></div>'
    return f'<div class="grid" style="--min:240px">{out}</div>'


def marquee():
    words = ['Be prepared', 'Be confident', 'Be <em>Feisty</em>', 'Protect', 'Prepare', 'Empower']
    item = ''.join(f'<span class="marquee-item">{w}<span class="dots" aria-hidden="true" style="color:var(--pink)"><i></i><i></i></span></span>' for w in words)
    return f'<div class="marquee" aria-hidden="true"><div class="marquee-track">{item}{item}</div></div>'


def section(content, cls='', id='', style=''):
    idattr = f' id="{id}"' if id else ''
    st = f' style="{style}"' if style else ''
    return f'<section class="section pad {cls}"{idattr}{st}><div class="container stack" style="gap:40px">{content}</div></section>'


def fhead(eb, title, lead='', extra=''):
    lead_html = f'<p class="lead"{rv(2)}>{lead}</p>' if lead else ''
    return f'<div class="head"><div{rv(0)}>{eyebrow(eb)}</div><h2 class="h2"{rv(1)}>{title}</h2>{lead_html}{extra}</div>'


def colour_picker():
    btns = ''.join(f'<button class="swatch" type="button" style="background:{c}" aria-pressed="{"true" if i == 2 else "false"}" aria-label="{n}" data-name="{n}" data-src="{R}assets/img/{img}"></button>' for i, (n, c, img) in enumerate(COLOURS))
    return btns


# ---------------- home ----------------
def home():
    groups = ''.join(f'<div class="group-card{" hot" if i == 3 else ""}"{rv(i)}>{dots(i + 1)}<h3 class="h3">{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(GROUPS))
    main = f'''
<section class="hero feisty-hero">
  {mark(draw='3.4s', extra=' data-parallax="0.12"')}
  <div class="container"><div class="copy">
    <div{rv(0)}>{eyebrow('Personal safety kits for women')}</div>
    <h1 class="h1"{rv(1)}>Confidence you can {em('carry.')}</h1>
    <p class="lead"{rv(2)} style="color:rgba(255,255,255,.86)">Three ready-to-go kits with practical safety essentials for your keys, your bag and your car. For walking to your car, travelling for work or studying late.</p>
    <div class="btn-row"{rv(3)}>{btn('Choose your kit', '#kits', arrow=True)}<a class="btn btn-ghost" href="whats-inside.html">What’s inside each kit</a></div>
    <div class="trust"{rv(4)}><span>{dots()}Kits from R699</span><span>{dots()}Six colours</span><span>{dots()}Created by a woman, for women</span></div>
  </div></div>
</section>
{marquee()}

{section(fhead('Choose your kit', 'Three kits. Pick how ' + em('prepared') + ' you want to be.', 'Every kit is split into the same four groups: for your car keys, for your preparedness, for your back-up, plus a few freebies.') + kits_grid(), cls='bg-blush on-light', id='kits')}

{section(f"""<div class="split"><div class="stack" style="gap:24px">{fhead('Meet FEISTY™', 'The keychain in ' + em('every') + ' kit.', 'Your FEISTY™ keychain comes in six colours. Pick one to see it.')}<div class="stack" style="gap:12px"{rv(3)}><span class="opt-label">Colour: <span id="colour-name" style="color:#fff">Pink</span></span><div class="swatches" id="colours" data-choice style="gap:12px">{colour_picker()}</div></div><div{rv(4)}>{link('Compare all three kits', 'whats-inside.html')}</div></div>
<div class="gallery-main" style="aspect-ratio:1/1;max-width:520px;justify-self:end;width:100%"{rv(1, 'scale')}><img id="gallery-main" src="{R}assets/img/feisty-pink.jpg" alt="FEISTY keychain in pink" loading="lazy" decoding="async" sizes="(min-width: 861px) 520px, 100vw"></div></div>""")}

{section(f"""<div class="head-row">{fhead('What’s inside', 'Four groups. ' + em('Zero') + ' guesswork.', 'Each kit is organised so the right thing is in reach when you need it.')}<div{rv(2)}>{link('See every item, kit by kit', 'whats-inside.html')}</div></div><div class="grid" style="--min:240px">{groups}</div>""", style='border-top:1px solid rgba(255,255,255,.12)')}

<section class="section pad bg-white on-light clip"><img class="watermark" src="{R}assets/img/wt-mark-purple.svg" alt="" style="right:40px;top:-120px;height:920px;width:auto;opacity:.08" data-parallax="-0.05"><div class="container split" style="position:relative">
<div class="stack" style="gap:36px">{fhead('Included in every kit', 'Your 130dB alarm, in ' + em('four') + ' moves.', 'No training and no strength needed. One pull of the pin and help is on its way.')}{alarm_steps()}</div>
<div class="media" style="aspect-ratio:1/1;border-radius:24px"{rv(2, 'scale')}><img src="{R}assets/img/alarm-guide.jpg" alt="How to use the personal safety alarm, in four steps" loading="lazy" decoding="async" sizes="(min-width: 861px) 600px, 100vw"></div></div></section>

{section(f"""<div class="head-row">{fhead('Be aware. Be prepared. Be confident.', '10 safety tips for ' + em('everyday') + ' confidence')}<div{rv(2)}>{link('Read all 10 tips', 'safety-tips.html')}</div></div>{tips_grid(4, feature=(2,))}""")}

<section class="section pad bg-purple on-dark purple clip"><div class="container split">
<div style="display:flex;justify-content:center">{mark(style='height:560px;width:auto;color:#fff', draw='3s')}</div>
<div class="stack" style="gap:22px;max-width:620px"><div{rv(0)}>{eyebrow('Our story')}</div><h2 class="h2"{rv(1)}>Made by a woman who {em('believes')} in women.</h2>
<p class="body-l"{rv(2)}>Feisty™ was born from Winona Thompson’s passion for helping women become stronger, more confident and more independent.</p>
<p class="body-l"{rv(3)}>As a financial planner, Winona helps women take charge of their money. Feisty™ helps them feel safe while they get on with their lives. The line in the logo is hers too.</p>
<div class="btn-row"{rv(4)}>{link('Read our story', 'our-story.html')}{link('Meet Winona, financial planner', R + 'about.html')}</div></div></div></section>

<section class="section band-pink bg-pink clip" style="padding:88px 0"><img class="watermark" src="{R}assets/img/wt-mark-purple.svg" alt="" style="right:6%;top:-260px;height:900px;width:auto" data-parallax="0.06"><div class="container stack" style="gap:20px;position:relative">
<h2 class="h2" style="max-width:760px;font-size:clamp(40px,5vw,74px)"{rv(0)}>A gift that says {em('“I’ve got you.”')}</h2>
<p class="lead" style="color:var(--plum);max-width:520px"{rv(1)}>For a daughter heading off to study, a friend who travels for work, or for yourself.</p>
<div{rv(2)}>{btn('Shop the kits', '#kits', kind='dark', arrow=True)}</div></div></section>
'''
    write('index.html', 'Feisty™ | Personal safety kits for women', 'Feisty personal safety kits for women: the essentials for your keys, your bag and your car. From R699.', main, 'index.html#kits')


# ---------------- kit pages ----------------
def kit(k):
    thumbs = [(k['img'], f'{k["name"]} kit'), (k['inc'], f'Everything included in the {k["short"]}')]
    if k['colours']:
        thumbs.append(('feisty-pink.jpg', 'FEISTY keychain in pink'))
    else:
        thumbs.append((k['fixed'][2], f'FEISTY keychain in {k["fixed"][0].lower()}'))
    tb = ''.join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}" data-src="{R}assets/img/{s}" data-alt="{a}" aria-label="Show image {i + 1}"><img src="{R}assets/img/{s}" alt="" sizes="(min-width: 1248px) 192px, (min-width: 901px) 17vw, 33vw"></button>' for i, (s, a) in enumerate(thumbs))
    was = f'<s>{money(k["was"])}</s>' if k['was'] else ''
    sale = f'<span class="badge r" style="position:static">On sale</span>' if k['was'] else ''
    if k['colours']:
        colour = f'<div class="stack" style="gap:10px"><span class="opt-label">Colour: <span id="colour-name" style="color:#fff">Pink</span></span><div class="swatches" id="colours" data-choice style="gap:12px">{colour_picker()}</div></div>'
    else:
        colour = f'<div class="stack" style="gap:10px"><span class="opt-label">Colour: <span style="color:#fff">{k["fixed"][0]}</span></span><div class="swatches"><span class="swatch" style="width:40px;height:40px;background:{k["fixed"][1]};box-shadow:0 0 0 3px var(--plum),0 0 0 5px #fff"></span></div></div>'
    memorial = f'<p class="memorial">{k["memorial"]}</p>' if k.get('memorial') else ''
    items = ''.join(f'<li>{x}</li>' for x in k['list'])
    main = f'''
<div class="container"><nav class="crumbs" aria-label="Breadcrumb" style="padding-top:28px;color:rgba(255,255,255,.7)"><a href="index.html">Feisty™</a><span aria-hidden="true">/</span><a href="index.html#kits">Kits</a><span aria-hidden="true">/</span><span aria-current="page">{k['short']}</span></nav>
<div class="product">
  <div class="gallery"{rv(0, 'scale')}><div class="gallery-main"><img id="gallery-main" src="{R}assets/img/{k['img']}" alt="{k['name']} kit" fetchpriority="high" sizes="(min-width: 1248px) 600px, (min-width: 901px) 52vw, 100vw"></div><div class="thumbs" id="thumbs" data-choice>{tb}</div></div>
  <div class="buy">
    <div{rv(0)}>{eyebrow(k['tagline'])}</div>
    <h1 class="h1" style="font-size:clamp(44px,5vw,72px)"{rv(1)}>{k['name']}</h1>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"{rv(2)}><span class="badge l" style="position:static;background:#fff;color:var(--plum)">{k['items']} items</span>{sale}</div>
    <div class="price"{rv(2)}><b>{money(k['price'])}</b>{was}</div>
    <p class="lead" style="color:rgba(255,255,255,.86)"{rv(3)}>{k['blurb']}</p>
    {memorial}
    <div{rv(3)}>{colour}</div>
    <div class="stack" style="gap:10px"{rv(4)}><span class="opt-label">Option <span class="ph" style="text-transform:none;letter-spacing:0">[what each option adds: to confirm]</span></span><div class="opts" id="gift" data-choice><button type="button" aria-pressed="true">Colour only</button><button type="button" aria-pressed="false">Colour + White</button><button type="button" aria-pressed="false">Colour + Black</button></div></div>
    <div class="buy-row"{rv(5)}><div class="qty"><button type="button" data-qty="-1" aria-label="One fewer">−</button><output id="qty" aria-live="polite">1</output><button type="button" data-qty="1" aria-label="One more">+</button></div><button class="btn btn-primary" type="button" data-use-qty data-add="{k['name']}" data-price="{k['price']}" data-img="{R}assets/img/{k['img']}">Add to cart{REACH}</button></div>
    <p class="small" style="color:rgba(255,255,255,.7)"{rv(5)}>Secure checkout. Delivery calculated at checkout. <span class="ph">[Delivery areas and times to confirm]</span></p>
  </div>
</div></div>

{section(f"""{fhead('Everything in the box', f'{len(k["list"])} things, ' + em('one') + ' kit.')}<ul class="items"{rv(2)}>{items}</ul>""", cls='bg-blush on-light', style='--pink:#7B1E8F')}

{section(fhead('Included in every kit', 'How to use your ' + em('alarm')) + alarm_steps(False))}

{section(fhead('Not quite right?', 'The other ' + em('kits')) + kits_grid(exclude=k['slug']) + f'<div{rv(2)}>{link("Compare all three kits, item by item", "whats-inside.html")}</div>', cls='bg-blush on-light')}
'''
    write(f'{k["slug"]}.html', f'{k["name"]} | Feisty™', f'{k["name"]}: {k["items"]} personal safety items. {k["blurb"]}', main, 'index.html#kits')


# ---------------- what's inside ----------------
ROWS = [
    ('Safety tools', None),
    ('FEISTY™ keychain', ['y', 'y', 'y']),
    ('Personal alarm', ['Safety alarm', 'Safety alarm', 'Rechargeable alarm']),
    ('Seatbelt cutter', ['2-in-1 cutter and window breaker', '2-in-1 cutter and window breaker', '2-in-1 seatbelt cutter']),
    ('Touchless door opener and stylus', ['y', 'y', 'y']),
    ('Whistle', ['y', 'y', 'Flat and round whistles']),
    ('Pepper spray (60ml)', ['n', 'y', 'y']),
    ('Diamante self-defence taser', ['n', 'y', 'y']),
    ('Everyday extras', None),
    ('Bag or sleeve', ['Custom-made bag', 'Custom sleeve', 'Custom sleeve']),
    ('Pom-pom', ['y', 'y', 'Heart pom-pom']),
    ('Key or bag chain', ['Extra key chain', 'Bling key chain', 'Cherry bag chain']),
    ('Lip balm holder', ['y', 'y', 'y']),
    ('Lip balm', ['n', 'y', 'y']),
    ('Can opener', ['y', 'y', 'y']),
    ('Medicine holder', ['y', 'Medicine bottle', 'Blingy and standard holders']),
    ('Sanitiser bottle', ['y', 'y', 'y']),
    ('Plushie bunny', ['n', 'y', 'y']),
    ('Phone strap', ['n', 'y', 'Bling phone strap']),
    ('Hair accessories', ['n', 'y', 'y']),
    ('Macaroon pen', ['n', 'y', 'y']),
    ('Fidget', ['n', 'n', 'y']),
    ('Handbag holder', ['n', 'n', 'y']),
    ('Glam pen, glam item, mirror and pouch', ['n', 'n', 'y']),
    ('Freebies', ['y', 'y', 'Extra glam items and freebies']),
]


def cell(v):
    if v == 'y':
        return '<td><span class="yes" role="img" aria-label="Included"><i></i><i></i></span></td>'
    if v == 'n':
        return '<td><span class="no" role="img" aria-label="Not included">–</span></td>'
    return f'<td><span class="yes" aria-hidden="true"><i></i><i></i></span><small>{v}</small></td>'


def whats_inside():
    head_cells = ''.join(f'<th scope="col">{k["short"]}<small>{k["items"]} items · {money(k["price"])}</small></th>' for k in KITS)
    rows = ''
    for name, vals in ROWS:
        if vals is None:
            rows += f'<tr class="grp"><td colspan="4">{name}</td></tr>'
        else:
            rows += f'<tr><th scope="row">{name}</th>' + ''.join(cell(v) for v in vals) + '</tr>'
    buy = '<tr><th scope="row"></th>' + ''.join(f'<td><button class="btn btn-dark btn-sm" type="button" data-add="{k["name"]}" data-price="{k["price"]}" data-img="{R}assets/img/{k["img"]}">Add to cart</button></td>' for k in KITS) + '</tr>'
    table = f'<div class="compare-wrap"{rv(2)}><table class="compare"><caption class="sr-only">What’s in each Feisty kit</caption><thead><tr><th scope="col">Item</th>{head_cells}</tr></thead><tbody>{rows}{buy}</tbody></table></div>'
    main = f'''<section class="hero"><div class="container"><div class="copy stack" style="gap:24px;padding-block:72px 40px;max-width:760px"><div{rv(0)}>{eyebrow('What’s inside')}</div><h1 class="h1" style="font-size:clamp(48px,6.4vw,96px)"{rv(1)}>Every item, {em('kit by kit.')}</h1><p class="lead" style="color:rgba(255,255,255,.86)"{rv(2)}>Compare all three kits side by side. Each one is organised into four groups: for your car keys, for your preparedness, for your back-up, plus freebies. <span class="ph">[Grouping below is by type until Winona confirms which items sit in which group.]</span></p></div></div></section>
<section class="section" style="padding-bottom:96px"><div class="container">{table}</div></section>
{section(fhead('Ready to choose?', 'Pick your ' + em('kit')) + kits_grid(), cls='bg-blush on-light')}'''
    write('whats-inside.html', 'What’s inside | Feisty™', 'Compare the three Feisty personal safety kits item by item.', main, 'whats-inside.html')


# ---------------- safety tips ----------------
def safety_tips():
    main = f'''<section class="hero clip"><div class="container"><div class="copy stack" style="gap:24px;padding-block:72px 56px;max-width:820px;position:relative"><div{rv(0)}>{eyebrow('Be aware. Be prepared. Be confident.')}</div><h1 class="h1" style="font-size:clamp(48px,6.4vw,96px)"{rv(1)}>10 safety tips for {em('everyday')} confidence.</h1><p class="lead" style="color:rgba(255,255,255,.86)"{rv(2)}>Personal safety is about awareness, preparation and confidence. These ten tips help you stay alert, plan ahead and feel in control, whether you’re walking to your car, travelling for work, studying late or out with friends.</p></div></div></section>
{marquee()}
{section(tips_grid(10, feature=(1, 7)))}
<section class="section pad bg-white on-light"><div class="container split"><div class="stack" style="gap:36px">{fhead('Included in every kit', 'How to use a personal ' + em('safety alarm'), 'One pull of the pin sets off a loud 130dB siren to attract attention and deter an attacker. Keep it on your car keys or handbag strap so it’s ready the moment you need it.')}{alarm_steps()}</div><div class="media" style="aspect-ratio:1/1;border-radius:24px"{rv(2, 'scale')}><img src="{R}assets/img/alarm-guide.jpg" alt="How to use the personal safety alarm, in four steps" loading="lazy" decoding="async" sizes="(min-width: 861px) 600px, 100vw"></div></div></section>
{section(fhead('Carry the essentials', 'Pick your ' + em('kit')) + kits_grid(), cls='bg-blush on-light')}'''
    write('safety-tips.html', '10 safety tips for women | Feisty™', 'Ten practical safety tips for women, plus how to use a personal safety alarm.', main, 'safety-tips.html')


# ---------------- our story ----------------
def our_story():
    vals = [('Protect', 'Practical tools within reach, so you can act when it matters.'), ('Prepare', 'Simple habits and the right kit, so you feel ready wherever you go.'), ('Empower', 'Confidence that carries into every part of your life, money included.')]
    vc = ''.join(f'<div class="group-card{" hot" if i == 2 else ""}"{rv(i)}>{dots(i + 1)}<h3 class="h3" style="font-size:30px">{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(vals))
    main = f'''<section class="hero bg-purple on-dark purple clip"><div class="container split" style="padding-block:56px 72px">
<div class="stack" style="gap:24px"><div{rv(0)}>{eyebrow('Our story')}</div><h1 class="h1" style="font-size:clamp(48px,6.4vw,96px)"{rv(1)}>Made by a woman who {em('believes')} in women.</h1><p class="lead" style="color:rgba(255,255,255,.9)"{rv(2)}>Feisty™ was born from Winona Thompson’s passion for helping women become stronger, more confident and more independent.</p></div>
<div style="display:flex;justify-content:center">{mark(style='height:620px;width:auto;color:#fff', draw='3.2s')}</div></div></section>
{section(f"""<div class="split top"><div class="head"><div{rv(0)}>{eyebrow('Why Feisty exists')}</div><h2 class="h2"{rv(1)}>Standing on your own feet, in {em('every')} sense.</h2></div>
<div class="stack" style="gap:18px"><p class="body-l"{rv(2)}>Winona’s vision is to empower women to stand confidently on their own feet: financially, emotionally and physically. She believes every woman deserves the knowledge, resources and confidence to create her own future, protect herself and never feel powerless.</p>
<p class="body-l"{rv(3)}>That passion led to Feisty™, a range of thoughtfully designed personal safety kits that equip women with practical tools while encouraging a mindset of confidence and preparedness.</p>
<p class="body-l"{rv(4)}>True empowerment comes from having both: the financial knowledge to make independent decisions, and the confidence and tools to protect yourself when it matters most.</p></div></div>""")}
{section(fhead('What we stand for', 'Protect. Prepare. ' + em('Empower.')) + f'<div class="grid" style="--min:260px">{vc}</div>', style='border-top:1px solid rgba(255,255,255,.12)')}
<section class="section pad bg-blush on-light"><div class="container split">
<div class="arch" style="width:100%;max-width:400px;justify-self:center"{rv(0, 'scale')}><img src="{R}assets/img/winona-portrait.jpg" alt="Winona Thompson" loading="lazy" decoding="async" sizes="(min-width: 861px) 400px, min(400px, 100vw)"></div>
<div class="stack" style="gap:22px">{fhead('Meet the founder', 'Winona ' + em('Thompson'), 'For more than 20 years Winona has helped individuals, families and business owners make confident financial decisions. Through her advisory practice and Feisty™, she’s building a community where women are equipped to build wealth, embrace independence and live with confidence.')}
<figure class="quote"{rv(3)}><blockquote>“Empowerment isn’t just about having money. It’s about having choices.”</blockquote><figcaption>{dots()}Winona Thompson</figcaption></figure>
<div class="btn-row"{rv(4)}>{btn('Meet Winona, financial planner', R + 'about.html', kind='dark', arrow=True)}</div></div></div></section>
{section(fhead('Start here', 'Pick your ' + em('kit')) + kits_grid())}'''
    write('our-story.html', 'Our story | Feisty™', 'Feisty was born from Winona Thompson’s passion for helping women become stronger, more confident and more independent.', main, 'our-story.html')


if __name__ == '__main__':
    import os
    os.makedirs(OUT, exist_ok=True)
    home()
    for k in KITS:
        kit(k)
    whats_inside(); safety_tips(); our_story()
    print('feisty pages built')
