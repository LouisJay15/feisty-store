import os
import re

from common import *
from advice_data import STEPS, PROBLEMS, SERVICES, ARTICLES

OUT = SITE_OUT
NAV = [('Individuals &amp; families', 'individuals.html'), ('Business', 'business.html'), ('About', 'about.html'), ('Insights', 'insights.html'), ('Contact', 'contact.html')]
SERVICE_FILES = {k: f'{k}.html' for k in SERVICES}
FEISTY_HOME = SHOP_URL if PRODUCTION else 'feisty/index.html'


def header(current=''):
    links = ''.join(f'<a href="{u}"{" aria-current=\"page\"" if u == current else ""}>{t}</a>' for t, u in NAV)
    return f'''<header class="site-header"><div class="container header-inner">
<a class="brand" href="index.html"><span class="brand-word">Winona</span><img src="assets/img/wt-mark-ink.svg" alt="" width="23" height="54"><span class="brand-word">Thompson</span></a>
<nav class="main-nav" id="site-nav" aria-label="Main">{links}</nav>
<div class="header-actions"><a class="btn btn-primary btn-sm header-cta" href="contact.html">Book a consultation</a>
<button class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu"><span class="bars"><span class="bar"></span><span class="bar"></span></span></button></div>
</div></header>'''


def footer():
    svc_ind = ''.join(f'<a href="{k}.html">{v["nav"].replace("&", "&amp;")}</a>' for k, v in SERVICES.items() if v['area'] == 'individuals')
    svc_bus = ''.join(f'<a href="{k}.html">{v["nav"]}</a>' for k, v in SERVICES.items() if v['area'] == 'business')
    return f'''<footer class="site-footer"><div class="container">
<div class="footer-top">
  <div class="footer-col"><a class="footer-brand" href="index.html"><span class="brand-word">Winona</span><img src="assets/img/wt-mark-white.svg" alt=""><span class="brand-word">Thompson</span></a><p style="max-width:280px">Financial planning for individuals, families and business owners.</p></div>
  <nav class="footer-col" aria-label="For you"><h2 class="footer-h">For you</h2>{svc_ind}</nav>
  <nav class="footer-col" aria-label="For business"><h2 class="footer-h">For business</h2>{svc_bus}<a href="business.html">All business solutions</a></nav>
  <div class="footer-col"><h2 class="footer-h">Contact</h2><a href="tel:{PHONE_TEL}">{PHONE}</a><a href="{WHATSAPP}">WhatsApp</a><a href="mailto:{EMAIL_ADVICE}">{EMAIL_ADVICE}</a><span class="ph">[Area served]</span></div>
  <a class="sister" href="{FEISTY_HOME}"><span class="thumb"><img src="assets/img/wt-mark-pink.svg" alt=""></span><span><strong>Feisty™</strong>Winona’s personal safety range for women</span></a>
</div>
<div class="footer-bottom"><p style="max-width:640px"><span class="ph">[FSP name]</span> is an authorised financial services provider, FSP <span class="ph">[number]</span>. <span class="ph">[Compliance officer details, as required]</span></p>
<div class="links"><a href="disclosures.html">Disclosures</a><a href="disclosures.html#complaints">Complaints</a><a href="privacy.html">Privacy</a><a href="paia-manual.html">PAIA manual</a><a href="terms.html">Terms</a>{'<button type="button" class="link-btn" data-consent-open hidden>Cookie settings</button>' if GA4_ID else ''}<span>© 2026 Winona Thompson</span></div></div>
</div></footer>'''


# r4: the round WhatsApp button moved into the floating WhatsApp widget (both numbers, every page)
ACTION = '<div class="action-bar"><a class="btn btn-primary" href="contact.html">Book a consultation</a></div>' + wa_widget('advice')


def write(name, title, desc, main, current='', robots=''):
    path = '' if name == 'index.html' else name
    org = {'@context': 'https://schema.org', '@type': 'FinancialService', 'name': 'Winona Thompson', 'url': BASE_URL,
           'telephone': PHONE_TEL, 'email': EMAIL_ADVICE, 'areaServed': 'ZA',
           'founder': {'@type': 'Person', 'name': 'Winona Thompson', 'jobTitle': 'Financial planner'}, 'sameAs': [SHOP_URL]} if name == 'index.html' else None
    site = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'Winona Thompson', 'url': BASE_URL} if name == 'index.html' else None
    html = page(root='', title=title, desc=desc, body_class='advice', header=header(current), main=main, footer=footer(), after=ACTION, path=path, jsonld=(org, site),
                robots=robots, analytics=GA4_ID)
    open(OUT + name, 'w').write(html)


def steps_block():
    items = ''
    for i, (t, d) in enumerate(STEPS):
        items += f'<div class="step"{rv(i + 1)}>{dots(i + 1)}<div class="label">Step {i + 1}</div><h3 class="h3" style="font-size:25px">{t}</h3><p>{d}</p></div>'
    return f'<div class="stack" style="gap:24px"><div style="color:var(--ink)">{REACH_LINE}</div><div class="steps">{items}</div></div>'


def cta_section(title, text, end=True, extra_btn=True):
    btns = btn('Book a consultation', 'contact.html')
    if extra_btn:
        btns += f'<a class="btn btn-ghost" href="{WHATSAPP}">{WA_ICON.replace("<svg", "<svg width=\"18\" height=\"18\"")}Message on WhatsApp</a>'
    return railed(f'''<div class="head" style="max-width:780px"><div{rv(0)}>{eyebrow("Ready when you are")}</div>
<h2 class="h2" style="font-size:clamp(40px,4.4vw,64px)"{rv(1)}>{title}</h2>
<p class="lead"{rv(2)}>{text} Book online, call <a href="tel:{PHONE_TEL}">{PHONE}</a> or send a WhatsApp message.</p></div>
<div class="btn-row"{rv(3)}>{btns}</div>''', end=end)


def testimonial_cards(n=3, kinds=('retirement planning client', 'family protection client', 'business owner')):
    cards = ''
    for i in range(n):
        cards += f'''<figure class="card quote"{rv(i)}><blockquote>“<span class="ph">[Short quote from a client about what changed for them. Approved by compliance.]</span>”</blockquote><figcaption>{dots()}<span class="ph">[First name], [{kinds[i % len(kinds)]}]</span></figcaption></figure>'''
    return f'<div class="grid">{cards}</div>'


# ---------------- forms (brief, section 7) ----------------
def form_open(kind, cls, done_id, source, attrs='', next_page=''):
    """Opening <form> plus the hidden fields every form needs. With APPS_SCRIPT_URL set it posts to the
    Apps Script backend (motion.js sends it with fetch; without JavaScript the browser posts it and
    gets a short HTML page back). Without it, the prototype's demo behaviour stays (data-demo), which
    the production check refuses."""
    hidden = (f'<input type="hidden" name="type" value="{kind}"><input type="hidden" name="source" value="{source}">'
              f'<div class="hp" inert><label for="{done_id}-website">Leave this field empty</label>'
              f'<input id="{done_id}-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>')
    if APPS_SCRIPT_URL:
        nxt = f' data-next="{next_page}"' if next_page else ''
        return (f'<form class="{cls}" action="{esc(APPS_SCRIPT_URL)}" method="post" data-form="{kind}" data-done="{done_id}"{nxt}{attrs}>'
                '<input type="hidden" name="mode" value="html">' + hidden)
    return f'<form class="{cls}" data-demo="{done_id}"{attrs}>' + hidden


def form_status():
    """Announced to screen readers (role=status); the visible success and error boxes sit next to it."""
    return '<p class="sr-only" role="status" data-form-status></p><div class="form-error" data-form-error></div>'


NEWS_CONSENT = '<input type="hidden" name="consent" value="yes">'  # the consent line next to the button, then the confirmation email (double opt-in)
DONE_NEWS = 'Thanks. Check your inbox and click the link in the email to confirm.'


# ---------------- home ----------------
def home():
    cards = ''
    for i, (t, d, u) in enumerate(PROBLEMS):
        cards += f'<a class="card min" href="{u}"{rv(i)}>{dots()}<h3 class="h3">{t}</h3><p>{d}</p><span class="card-foot">See how Winona helps{REACH}</span></a>'
    cards += f'<a class="card min solid" href="contact.html"{rv(5)}>{dots()}<h3 class="h3">I’m not sure where to start</h3><p>A full financial plan that brings everything together, starting with one conversation.</p><span class="card-foot">Book a consultation{REACH}</span></a>'

    arts = ''
    for i, (slug, a) in enumerate(ARTICLES.items()):
        bg = ['var(--sand)', 'var(--mist)'][i % 2]
        img = ['wt-mark-sand.svg', 'wt-mark-ink.svg'][i % 2]
        op = ['1', '.16'][i % 2]
        arts += f'''<a class="stack" style="gap:16px;text-decoration:none" href="{slug}.html"{rv(i)}><div class="media clip" style="height:220px;position:relative;background:{bg}"><img src="assets/img/{img}" alt="" style="position:absolute;right:26px;top:-40px;height:320px;width:auto;opacity:{op}"></div><div class="small">{a["tag"]} · {a["date"]}</div><h3 class="h3">{a["title"]}</h3><span class="link" style="min-height:0">Read the article{REACH}</span></a>'''
    arts += f'''<div class="stack" style="gap:16px"{rv(2)}><div class="media clip" style="height:220px;position:relative;background:var(--harbour)"><img src="assets/img/wt-mark-white.svg" alt="" style="position:absolute;right:-30px;bottom:-170px;height:430px;width:auto;opacity:.3"></div><div class="small">Women &amp; money · Coming soon</div><h3 class="h3"><span class="ph">[Next article: why women need a plan of their own]</span></h3></div>'''

    main = f'''
<section class="hero"><div class="container hero-grid">
  <div class="hero-copy">
    <div{rv(0)}>{eyebrow('Financial planning · Individuals, families and business owners')}</div>
    <h1 class="h1"{rv(1)}>Clear advice for every stage of your financial life.</h1>
    <p class="lead"{rv(2)}>Retirement, family protection, investments and estate planning, brought together in one plan you understand and can act on.</p>
    <div class="btn-row"{rv(3)}>{btn('Book a consultation', 'contact.html')}{link('See how it works', '#how')}</div>
    <div class="trust"{rv(4)}><span>{dots()}20+ years in financial services</span><span>{dots()}Postgraduate Diploma in Financial Planning Law</span><span>{dots()}Authorised FSP <span class="ph">[number]</span></span></div>
  </div>
  <div class="hero-art"><div class="arch"{rv(2, 'scale')}><img src="assets/img/winona-portrait.jpg" alt="Winona Thompson" width="1000" height="1500" sizes="(min-width: 901px) 380px, 270px"></div>{mark(draw='3s')}</div>
</div></section>

{railed(head('Where to start', 'What’s on your mind?', 'Pick what sounds most like you. Each route shows how Winona helps and what happens next.') + f'<div class="grid">{cards}</div>')}

{railed(head('How it works', 'One clear step at a time', 'No jargon and no pressure. You always know what happens next. <span class="ph">[Winona to confirm her steps]</span>') + steps_block(), cls='bg-white', id='how')}

<section class="section bg-accent on-dark clip">
  <img class="watermark" src="assets/img/wt-mark-white.svg" alt="" style="right:-60px;top:-80px;height:960px;width:auto;opacity:.08" data-parallax="-0.04">
  <div class="container railed">{rail()}<div class="content"><div class="split">
    <div class="media" style="aspect-ratio:4/5;max-width:420px;background:rgba(255,255,255,.08)"{rv(0, 'scale')}><img src="assets/img/winona-portrait.jpg" alt="Winona Thompson" style="object-position:50% 20%" loading="lazy" decoding="async" sizes="(min-width: 861px) 420px, min(420px, 100vw)"></div>
    <div class="stack" style="gap:20px;max-width:600px">
      <div{rv(0)}>{eyebrow('About Winona')}</div>
      <h2 class="h2"{rv(1)}>Hi, I’m Winona.</h2>
      <p class="body-l"{rv(2)}>For more than 20 years I’ve helped individuals, families and business owners make confident decisions about their money, and stayed with them as their lives changed.</p>
      <p class="body-l"{rv(3)}>I believe every woman deserves the knowledge and confidence to stand on her own feet. That belief is also why I started Feisty™, my personal safety range for women.</p>
      <div{rv(4)}>{checks(['Postgraduate Diploma in Financial Planning Law (NQF8)', '<span class="ph">[CFP® professional, only if confirmed]</span>', '<span class="ph">[Professional body membership]</span>', 'Authorised FSP <span class="ph">[number]</span>'])}</div>
      <div{rv(5)}>{link('Read Winona’s story', 'about.html')}</div>
    </div>
  </div></div></div>
</section>

{railed(head('Client stories', 'In their words') + testimonial_cards())}

{railed('<div class="head-row">' + head('Insights', 'Straight answers about money') + f'<div{rv(2)}>{link("All articles", "insights.html")}</div></div><div class="grid">{arts}</div>')}

{railed(f"""<div class="split"><div class="head" style="gap:12px">{"<div" + rv(0) + ">" + eyebrow("Free guide") + "</div>"}<h2 class="h2"{rv(1)}>Are you on track to retire?</h2><p class="lead"{rv(2)}>Get the retirement readiness checklist: a short list of questions to see where you stand and what to ask next. <span class="ph">[Checklist to write]</span></p></div>
{form_open('newsletter', 'stack', 'guide-done', 'retirement-checklist', ' style="gap:10px"' + rv(3))}{NEWS_CONSENT}<label for="guide-email" style="font-size:14px;font-weight:500">Email address</label><div class="inline-form"><input class="input pill-input" id="guide-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn btn-primary" type="submit">Send me the checklist</button></div><p class="small">We’ll email the checklist and an occasional update. Unsubscribe any time. <a href="privacy.html">Privacy policy</a></p>{form_status()}<div class="form-done" id="guide-done">{DONE_NEWS if APPS_SCRIPT_URL else 'Thanks. The checklist is on its way. <span class="ph">(Prototype: connect this form to her email tool.)</span>'}</div></form></div>""", cls='bg-mist')}

{cta_section('Let’s talk about your plan.', 'Your first step is one conversation.')}
'''
    write('index.html', 'Winona Thompson | Financial planning for every stage of life', 'Financial planning for individuals, families and business owners: retirement, protection, investments and estate planning.', main)


# ---------------- page hero ----------------
def page_hero(crumbs, eb, title, lead_paras, buttons=True, side=None):
    crumb_html = '<nav class="crumbs" aria-label="Breadcrumb"' + rv(0) + '><a href="index.html">Home</a>'
    for t, u in crumbs:
        crumb_html += '<span aria-hidden="true">/</span>' + (f'<a href="{u}">{t}</a>' if u else f'<span aria-current="page">{t}</span>')
    crumb_html += '</nav>'
    paras = ''.join(f'<p class="lead"{rv(3 + i)}>{p}</p>' for i, p in enumerate(lead_paras))
    b = f'<div class="btn-row"{rv(5)}>{btn("Book a consultation", "contact.html")}{link("Talk on WhatsApp", WHATSAPP)}</div>' if buttons else ''
    side_html = side if side is not None else f'<div class="side">{mark(draw="2.6s")}</div>'
    return f'''<section class="page-hero"><div class="container"><div class="copy">{crumb_html}<div{rv(1)}>{eyebrow(eb)}</div><h1 class="h1" style="font-size:clamp(44px,5vw,74px)"{rv(2)}>{title}</h1>{paras}{b}</div>{side_html}</div></section>'''


# ---------------- service pages ----------------
def service(slug):
    s = SERVICES[slug]
    hub = ('Individuals &amp; families', 'individuals.html') if s['area'] == 'individuals' else ('Business', 'business.html')
    nav_cur = hub[1]
    hero = page_hero([hub, (s['nav'].replace('&', '&amp;'), None)], s['eyebrow'].replace('&', '&amp;'), s['title'], s['intro'])

    why = ''.join(f'<p class="body-l"{rv(2 + i)}>{p}</p>' for i, p in enumerate(s['why']))
    if s.get('why_list'):
        why += f'<div>{checks(s["why_list"], 3)}</div>'
    if s.get('why_outro'):
        why += f'<p class="body-l"{rv(4)}>{s["why_outro"]}</p>'
    if s.get('quote'):
        why += f'<figure class="quote" style="margin-top:12px"{rv(4)}><blockquote>“{s["quote"]}”</blockquote><figcaption>{dots()}Winona Thompson</figcaption></figure>'
    why_sec = railed(f'<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow(s["why_eb"]) + "</div>"}<h2 class="h2"{rv(1)}>{s["why_title"]}</h2></div><div class="stack" style="gap:18px">{why}</div></div>')

    offer = ''
    for i, (t, d) in enumerate(s['offer']):
        offer += f'<div class="card"{rv(i)}>{dots(i + 1 if i < 6 else 2)}<h3 class="h3">{t}</h3><p>{d}</p></div>'
    omin = '240px' if len(s['offer']) == 4 else '300px'
    offer_sec = railed(head('What Winona offers', s['offer_title']) + f'<div class="grid" style="--min:{omin}">{offer}</div>', cls='bg-white')

    pers = f'<p class="body-l"{rv(2)}>{s["personal_intro"]}</p><div>{checks(s["personal_list"], 3)}</div>'
    if s.get('personal_outro'):
        pers += f'<p class="body-l"{rv(5)}>{s["personal_outro"]}</p>'
    pers_sec = railed(f'<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow("Built around you") + "</div>"}<h2 class="h2"{rv(1)}>{s["personal_title"]}</h2></div><div class="stack" style="gap:20px">{pers}</div></div>')

    steps_sec = railed(head('How it works', 'What happens after you book') + steps_block(), cls='bg-mist')
    faq_sec = railed(head('Questions', 'Frequently asked questions') + faqs(s['faqs']))
    quote_sec = railed(f'<figure class="quote" style="max-width:860px"{rv(0)}><blockquote style="font-size:clamp(28px,3vw,40px)">“<span class="ph">[A client quote about {s["nav"].lower().replace("&", "and")}, approved by compliance.]</span>”</blockquote><figcaption>{dots()}<span class="ph">[First name], [client type]</span></figcaption></figure>', cls='bg-white')

    related = [k for k, v in SERVICES.items() if v['area'] == s['area'] and k != slug][:3]
    rel_cards = ''.join(f'<a class="card" href="{k}.html"{rv(i)}>{dots()}<h3 class="h3">{SERVICES[k]["nav"].replace("&", "&amp;")}</h3><p>{SERVICES[k]["summary"]}</p><span class="card-foot">Learn more{REACH}</span></a>' for i, k in enumerate(related))
    rel_sec = railed(head('Related', 'Other ways Winona can help') + f'<div class="grid">{rel_cards}</div>') if related else ''

    main = hero + why_sec + offer_sec + pers_sec + steps_sec + faq_sec + quote_sec + rel_sec + cta_section(s['cta_title'], s['cta_text'])
    write(f'{slug}.html', f'{s["nav"].replace("&", "and")} | Winona Thompson', s['summary'], main, nav_cur)


# ---------------- hubs ----------------
def hub(area):
    if area == 'individuals':
        fn, cur = 'individuals.html', 'individuals.html'
        hero = page_hero([('Individuals &amp; families', None)], 'For you and your family', 'Your money, your family, your future.', ['Financial planning is about far more than managing money. It’s about a clear roadmap for the life you want to live, at every stage.'])
        q = railed(f'<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow("Questions you might be asking") + "</div>"}<h2 class="h2"{rv(1)}>Start with your questions</h2><p class="lead"{rv(2)}>Every plan starts with understanding your circumstances. These are the questions clients most often bring.</p></div><div>{checks(SERVICES["financial-planning"]["why_list"], 1)}</div></div>')
        title, desc = 'Individuals and families | Winona Thompson', 'Financial planning, investments, protection and estate planning for individuals and families.'
    else:
        fn, cur = 'business.html', 'business.html'
        hero = page_hero([('Business', None)], 'For business owners', 'Protect your business and the people who make it work.', ['Growth matters, but so does protecting what you’ve built. Winona helps owners safeguard the business, protect key people and look after their teams.'])
        q = railed(f'<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow("Why it matters") + "</div>"}<h2 class="h2"{rv(1)}>Plan for resilience, not just growth</h2><p class="lead"{rv(2)}>Effective business planning isn’t about preparing for failure. It’s about making sure the business can keep thriving whatever happens.</p></div><div>{checks(SERVICES["business-assurance"]["why_list"], 1)}</div></div>')
        title, desc = 'Business solutions | Winona Thompson', 'Business assurance and employee benefits for business owners.'
    cards = ''
    for i, (k, v) in enumerate([(k, v) for k, v in SERVICES.items() if v['area'] == area]):
        cards += f'<a class="card min" href="{k}.html"{rv(i)}>{dots(i + 1)}<h3 class="h3">{v["eyebrow"].replace("&", "&amp;")}</h3><p>{v["summary"]}</p><span class="card-foot">See what’s included{REACH}</span></a>'
    svc = railed(head('Services', 'How Winona helps') + f'<div class="grid" style="--min:{"260px" if area == "individuals" else "340px"}">{cards}</div>', cls='bg-white')
    steps = railed(head('How it works', 'One clear step at a time') + steps_block(), cls='bg-mist')
    main = hero + q + svc + steps + railed(head('Client stories', 'In their words') + testimonial_cards(2 if area == 'business' else 3, ('business owner', 'HR manager') if area == 'business' else ('retirement planning client', 'family protection client', 'investment client'))) + cta_section('Let’s talk about what you need.', 'Your first step is one conversation.')
    write(fn, title, desc, main, cur)


# ---------------- about ----------------
def about():
    side = f'<div class="side" style="height:auto;display:block"><div class="arch" style="width:100%"{rv(2, "scale")}><img src="assets/img/winona-portrait.jpg" alt="Winona Thompson" sizes="(min-width: 861px) 260px, 100vw"></div></div>'
    hero = page_hero([('About', None)], 'About Winona Thompson', 'Empowering women to build secure, independent futures.', ['For more than 20 years, Winona has helped individuals, families and business owners make confident financial decisions through expert advice, strategic planning and trusted relationships.'], side=side)
    hero = hero.replace('grid-template-columns: minmax(0, 1fr) 260px', '')
    story = railed(f'''<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow("Her story") + "</div>"}<h2 class="h2"{rv(1)}>Financial independence is only part of the journey</h2></div>
<div class="stack" style="gap:18px"><p class="body-l"{rv(2)}>With a Postgraduate Diploma in Financial Planning Law (NQF8) and decades of industry experience, Winona believes financial advice should give people more than wealth. It should give them confidence, freedom and peace of mind.</p>
<p class="body-l"{rv(3)}>Her vision is clear: to empower women to stand confidently on their own feet, financially, emotionally and physically. Every woman deserves the knowledge, resources and confidence to create her own future, protect herself and never feel powerless.</p>
<p class="body-l"{rv(4)}>Whether she’s helping clients plan for retirement, protect their families, grow their investments or prepare their estate, her approach stays the same: honest advice, practical strategies and long-term partnerships built on trust.</p></div></div>''')
    two = railed(f'''{head("Two kinds of confidence", "True empowerment comes from having both")}
<div class="grid" style="--min:340px"><div class="card"{rv(0)}>{dots(1)}<h3 class="h3">The financial knowledge to make independent decisions</h3><p>That’s the advisory practice: planning, protection, investments and estate planning for individuals, families and businesses.</p><span class="card-foot"><a class="link" style="min-height:0;color:inherit" href="individuals.html">Explore the services{REACH}</a></span></div>
<div class="card" style="background:var(--plum);border-color:var(--plum);color:#fff"{rv(1)}><span class="dots" aria-hidden="true" style="color:var(--pink)"><i></i><i></i></span><h3 class="h3">The confidence and tools to protect yourself</h3><p style="color:rgba(255,255,255,.84)">That’s Feisty™: thoughtfully designed personal safety kits that equip women with practical tools and a mindset of preparedness.</p><span class="card-foot" style="color:var(--pink)"><a class="link" style="min-height:0;color:inherit" href="{FEISTY_HOME}">Visit Feisty™{REACH}</a></span></div></div>''', cls='bg-white')
    vals = [('20+ years of experience', 'Extensive experience in financial services and financial planning.'), ('Qualified professional', 'Postgraduate Diploma in Financial Planning Law (NQF8).'), ('Personalised solutions', 'Recommendations built around your needs and objectives.'), ('People-focused', 'The people behind the policies are never forgotten.')]
    vcards = ''.join(f'<div class="card"{rv(i)}>{dots(i + 1)}<h3 class="h3">{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(vals))
    values = railed(head('How Winona works', 'Why clients choose Winona') + f'<div class="grid" style="--min:240px">{vcards}</div>' + f'<div{rv(2)}>{checks(["<span class=\"ph\">[CFP® professional, only if confirmed]</span>", "<span class=\"ph\">[Professional body membership]</span>", "Authorised FSP <span class=\"ph\">[number]</span>", "<span class=\"ph\">[Media, talks or awards, if any]</span>"])}</div>')
    quote = f'''<section class="section bg-accent on-dark clip"><img class="watermark" src="assets/img/wt-mark-white.svg" alt="" style="left:50%;top:-120px;height:900px;width:auto;opacity:.08;translate:-50% 0"><div class="container railed">{rail()}<div class="content"><figure class="quote" style="max-width:900px"{rv(0)}><blockquote style="font-size:clamp(30px,3.4vw,48px);line-height:1.2">“Empowerment isn’t just about having money. It’s about having choices. It’s about having confidence. It’s about knowing you can stand on your own.”</blockquote><figcaption style="color:rgba(255,255,255,.8)">{dots()}Winona Thompson</figcaption></figure></div></div></section>'''
    main = hero + story + two + values + quote + cta_section('Let’s start with a conversation.', 'Tell Winona where you are and where you want to be.')
    write('about.html', 'About Winona Thompson', 'Winona Thompson: 20+ years helping individuals, families and business owners make confident financial decisions.', main, 'about.html')


# ---------------- insights ----------------
def insights():
    hero = page_hero([('Insights', None)], 'Insights', 'Straight answers about money.', ['Practical articles on retirement, protection, investing and estate planning, written for real life.'], buttons=False)
    cards = ''
    for i, (slug, a) in enumerate(ARTICLES.items()):
        bg = ['var(--sand)', 'var(--mist)'][i % 2]
        img = ['wt-mark-sand.svg', 'wt-mark-ink.svg'][i % 2]
        op = ['1', '.16'][i % 2]
        cards += f'''<a class="card" style="padding:0;overflow:hidden" href="{slug}.html"{rv(i)}><div class="media clip" style="border-radius:0;height:240px;position:relative;background:{bg}"><img src="assets/img/{img}" alt="" style="position:absolute;right:26px;top:-40px;height:340px;width:auto;opacity:{op}"></div><div class="stack" style="gap:12px;padding:26px 28px 30px"><div class="small">{a["tag"]} · {a["date"]} · {a["read"]}</div><h2 class="h3">{a["title"]}</h2><p>{a["excerpt"]}</p><span class="card-foot">Read the article{REACH}</span></div></a>'''
    for i, t in enumerate(['[Why women need a plan of their own]', '[What to do with a retirement lump sum]', '[Key person cover, explained]', '[Two-pot retirement: should you withdraw?]']):
        cards += f'<div class="card" style="border-style:dashed"{rv(i + 2)}>{dots()}<div class="small">Coming soon</div><h2 class="h3"><span class="ph">{t}</span></h2><p>Suggested topic based on what clients search for.</p></div>'
    grid = railed(head('Latest', 'Articles') + f'<div class="grid">{cards}</div>', cls='bg-white')
    main = hero + grid + railed(f"""<div class="split"><div class="head" style="gap:12px"><div{rv(0)}>{eyebrow("Newsletter")}</div><h2 class="h2"{rv(1)}>One useful email a month</h2><p class="lead"{rv(2)}>New articles, deadlines worth knowing about and the odd practical tip. No spam.</p></div>{form_open('newsletter', 'stack', 'news-done', 'insights', ' style="gap:10px"' + rv(3))}{NEWS_CONSENT}<label for="news-email" style="font-size:14px;font-weight:500">Email address</label><div class="inline-form"><input class="input pill-input" id="news-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn btn-primary" type="submit">Subscribe</button></div><p class="small">Unsubscribe any time. <a href="privacy.html">Privacy policy</a></p>{form_status()}<div class="form-done" id="news-done">{DONE_NEWS if APPS_SCRIPT_URL else 'You’re subscribed. <span class="ph">(Prototype only.)</span>'}</div></form></div>""", cls='bg-mist', end=True)
    write('insights.html', 'Insights | Winona Thompson', 'Articles on retirement, protection, investing and estate planning.', main, 'insights.html')


# ---------------- articles ----------------
def article(slug):
    a = ARTICLES[slug]
    hero = f'''<section class="page-hero"><div class="container" style="grid-template-columns:1fr"><div class="copy narrow">
<nav class="crumbs" aria-label="Breadcrumb"{rv(0)}><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="insights.html">Insights</a><span aria-hidden="true">/</span><span aria-current="page">{a["tag"].replace("&", "&amp;")}</span></nav>
<div{rv(1)}>{eyebrow(a["tag"].replace("&", "&amp;"))}</div>
<h1 class="h1" style="font-size:clamp(42px,5vw,70px)"{rv(2)}>{a["title"]}</h1>
<div class="article-meta"{rv(3)}><span>By Winona Thompson</span><span>{a["date"]}</span><span>{a["read"]}</span></div></div></div></section>'''
    body = ''.join(f'<p>{p}</p>' for p in a['intro'])
    if a.get('takeaways'):
        body += '<div class="callout"><h2>Key takeaways</h2><ul>' + ''.join(f'<li>{t}</li>' for t in a['takeaways']) + '</ul></div>'
    for title, paras, bullets in a['sections']:
        if title:
            body += f'<h2>{title}</h2>'
        body += ''.join(f'<p>{p}</p>' for p in paras)
        if bullets:
            body += '<ul>' + ''.join(f'<li>{b}</li>' for b in bullets) + '</ul>'
    body += f'<div class="callout" style="background:var(--harbour);border-color:var(--harbour);color:#fff"><p style="font-family:var(--serif);font-size:26px;line-height:1.3;font-weight:600">{a["cta"]}</p><div>{btn("Book a consultation", "contact.html").replace("btn-primary", "btn-primary\" style=\"background:#fff;color:var(--harbour)")}</div></div>'
    if a.get('sources'):
        body += '<h2 style="font-size:24px">Sources</h2><ul>' + ''.join(f'<li>{s}</li>' for s in a['sources']) + '</ul>'
    art = railed(f'<article class="prose narrow" data-reveal style="--d:0">{body}</article>', cls='bg-white')
    faq = railed(head('Questions', 'Frequently asked questions') + faqs(a['faqs'])) if a.get('faqs') else ''
    other = [k for k in ARTICLES if k != slug][0]
    o = ARTICLES[other]
    more = railed(head('Keep reading', 'More from Insights') + f'<div class="grid"><a class="card" href="{other}.html"{rv(0)}>{dots()}<div class="small">{o["tag"].replace("&", "&amp;")} · {o["date"]}</div><h3 class="h3">{o["title"]}</h3><p>{o["excerpt"]}</p><span class="card-foot">Read the article{REACH}</span></a><a class="card solid" href="contact.html"{rv(1)}>{dots()}<h3 class="h3">Talk it through with Winona</h3><p>Articles are general information, not advice. For advice on your situation, book a consultation.</p><span class="card-foot">Book a consultation{REACH}</span></a></div>', end=True)
    write(f'{slug}.html', f'{a["title"]} | Winona Thompson', a['excerpt'], hero + art + faq + more, 'insights.html')


# ---------------- contact ----------------
def contact():
    hero = page_hero([('Contact', None)], 'Book a consultation', 'Let’s talk about your plan.', ['Choose a time that suits you, or reach Winona directly. Your first step is one conversation.'], buttons=False)
    label = 'class="small" style="font-weight:600;color:var(--ink)"'
    if APPS_SCRIPT_URL:
        # live booking (brief, section 6): Winona's real free times from the Apps Script backend
        widget = f"""<form class="booking" data-booking data-endpoint="{esc(APPS_SCRIPT_URL)}" novalidate{rv(0)}>
  <div class="stack" style="gap:6px"><h2 class="h3" style="font-size:30px">Book online</h2><p class="small">These are Winona’s free times, in South African time (SAST).</p></div>
  <noscript><p class="small">Online booking needs JavaScript. Call or WhatsApp <a href="{WHATSAPP}">{PHONE}</a>, or email <a href="mailto:{EMAIL_ADVICE}">{EMAIL_ADVICE}</a>.</p></noscript>
  <div class="hp" inert><label for="b-website">Leave this field empty</label><input id="b-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
  <p class="small booking-status" id="booking-status" role="status"></p>
  <div class="stack" style="gap:10px" data-step><span {label} id="topic-label">What would you like to talk about?</span><div class="choice" id="topic" data-choice role="group" aria-labelledby="topic-label"><button type="button" aria-pressed="false">My personal finances</button><button type="button" aria-pressed="false">My business</button><button type="button" aria-pressed="false">Not sure yet</button></div></div>
  <div class="stack" style="gap:10px" data-step><span {label} id="days-label">Pick a day</span><div class="choice days" id="days" data-choice role="group" aria-labelledby="days-label"></div></div>
  <div class="stack" style="gap:10px" data-step><span {label} id="slots-label">Pick a time</span><div class="choice" id="slots" data-choice role="group" aria-labelledby="slots-label" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr))"></div></div>
  <div class="form-grid" id="booking-details" hidden>
    <div class="field"><label for="b-name">Name</label><input class="input" id="b-name" name="name" type="text" autocomplete="name" required></div>
    <div class="field"><label for="b-email">Email</label><input class="input" id="b-email" name="email" type="email" autocomplete="email" required></div>
    <div class="field full"><label for="b-phone">Phone <span class="small">(optional)</span></label><input class="input" id="b-phone" name="phone" type="tel" autocomplete="tel"></div>
    <div class="field full"><label for="b-msg">Anything Winona should know? <span class="small">(optional)</span></label><textarea class="textarea" id="b-msg" name="message" rows="3"></textarea></div>
    <label class="check full"><input type="checkbox" name="consent" value="yes" required> <span>I agree that Winona may use these details to arrange and hold this consultation. <a href="privacy.html">Privacy policy</a></span></label>
  </div>
  {form_status()}
  <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;border-top:1px solid var(--sand);padding-top:18px" data-step><span class="small" id="booking-summary" aria-live="polite">Choose a topic, a day and a time.</span><button class="btn btn-primary" type="submit" id="booking-confirm" disabled>Confirm booking</button></div>
  <div class="form-done" id="booking-done" tabindex="-1"></div>
</form>"""
    else:
        widget = f"""<div class="booking"{rv(0)}>
  <div class="stack" style="gap:6px"><h2 class="h3" style="font-size:30px">Book online</h2><p class="small">Example times shown. The live site uses Winona’s booking tool <span class="ph">[e.g. Calendly or Microsoft Bookings]</span>.</p></div>
  <div class="stack" style="gap:10px"><span {label}>What would you like to talk about?</span><div class="choice" id="topic" data-choice><button type="button" aria-pressed="false">My personal finances</button><button type="button" aria-pressed="false">My business</button><button type="button" aria-pressed="false">Not sure yet</button></div></div>
  <div class="stack" style="gap:10px"><span {label}>Pick a day</span><div class="choice days" id="days" data-choice></div></div>
  <div class="stack" style="gap:10px"><span {label}>Pick a time</span><div class="choice" id="slots" data-choice style="grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr))"><button type="button" aria-pressed="false">09:00</button><button type="button" aria-pressed="false">10:30</button><button type="button" aria-pressed="false">13:00</button><button type="button" aria-pressed="false">15:30</button></div></div>
  <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;border-top:1px solid var(--sand);padding-top:18px"><span class="small" id="booking-summary" aria-live="polite">Choose a topic, a day and a time.</span><button class="btn btn-primary" type="button" id="booking-confirm" disabled>Confirm booking</button></div>
  <div class="form-done" id="booking-done">Booked. You’d now get a confirmation email and calendar invite. <span class="ph">(Prototype only.)</span></div>
</div>"""
    booking = f'''<div class="split top">
{widget}
<div class="stack" style="gap:26px">
  <div class="head" style="gap:12px"><div{rv(0)}>{eyebrow("Prefer to talk first?")}</div><h2 class="h2"{rv(1)}>Reach Winona directly</h2></div>
  <div class="stack" style="gap:14px"{rv(2)}>
    <a class="card" href="tel:{PHONE_TEL}" style="flex-direction:row;align-items:center;gap:18px;padding:22px">{dots()}<span class="stack" style="gap:2px"><strong>Call</strong><span class="small">{PHONE}</span></span></a>
    <a class="card" href="{WHATSAPP}" style="flex-direction:row;align-items:center;gap:18px;padding:22px">{dots()}<span class="stack" style="gap:2px"><strong>WhatsApp</strong><span class="small">Usually the quickest reply</span></span></a>
    <a class="card" href="mailto:{EMAIL_ADVICE}" style="flex-direction:row;align-items:center;gap:18px;padding:22px">{dots()}<span class="stack" style="gap:2px"><strong>Email</strong><span class="small">{EMAIL_ADVICE}</span></span></a>
  </div>
  <p class="small"{rv(3)}>Where we meet: <span class="ph">[In person in your area, online, or both. Winona to confirm.]</span></p>
</div></div>'''
    form = f'''<div class="split top"><div class="head">{"<div" + rv(0) + ">" + eyebrow("Send a message") + "</div>"}<h2 class="h2"{rv(1)}>Tell Winona a little about you</h2><p class="lead"{rv(2)}>She’ll come back to you within <span class="ph">[one working day]</span>.</p></div>
{form_open('contact', 'form-grid', 'msg-done', 'contact', rv(1), next_page='thank-you.html')}
<div class="field"><label for="f-name">Name</label><input class="input" id="f-name" type="text" name="name" autocomplete="name" required></div>
<div class="field"><label for="f-email">Email</label><input class="input" id="f-email" name="email" type="email" autocomplete="email" required></div>
<div class="field"><label for="f-phone">Phone</label><input class="input" id="f-phone" name="phone" type="tel" autocomplete="tel"></div>
<div class="field"><label for="f-help">I’d like help with</label><select class="select input" id="f-help" name="topic"><option>Financial planning</option><option>Retirement and investments</option><option>Protection and risk cover</option><option>Legacy and estate planning</option><option>Business assurance</option><option>Employee benefits</option><option>Something else</option></select></div>
<div class="field full"><label for="f-msg">Message</label><textarea class="textarea" id="f-msg" name="message" placeholder="A few words about what you need"></textarea></div>
<label class="check full"><input type="checkbox" name="consent" value="yes" required> <span>I agree that Winona may use these details to contact me about my enquiry. <a href="privacy.html">Privacy policy</a></span></label>
<div class="full"><button class="btn btn-primary" type="submit">Send message</button></div>
{form_status().replace('class="form-error"', 'class="form-error full"')}
<div class="form-done full" id="msg-done">Thanks, your message has been sent.{'' if APPS_SCRIPT_URL else ' <span class="ph">(Prototype only.)</span>'}</div>
</form></div>'''
    q = faqs([('What happens in the first consultation?', '<span class="ph">[Winona to describe: how long it is, what to bring, what you’ll leave with.]</span>'),
              ('Is the first consultation free?', '<span class="ph">[Winona to confirm.]</span>'),
              ('How is Winona paid?', '<span class="ph">[Winona to explain in plain words: fees, commission or both. Her compliance officer should check this answer.]</span>')])
    main = hero + railed(booking, cls='bg-white') + railed(form) + railed(head('Before you book', 'Good to know') + q, cls='bg-mist', end=True)
    write('contact.html', 'Book a consultation | Winona Thompson', 'Book a consultation with Winona Thompson, or reach her by phone, WhatsApp or email.', main, 'contact.html')


# ---------------- disclosures ----------------
def disclosures():
    hero = page_hero([('Disclosures', None)], 'Regulatory information', 'Disclosures', ['Everything below must be supplied or checked by Winona’s compliance officer before the site goes live.'], buttons=False, side='')
    hero = hero.replace('<div class="container">', '<div class="container" style="grid-template-columns:1fr">', 1)
    blocks = [('fsp', 'Financial services provider', ['<span class="ph">[FSP name]</span> is an authorised financial services provider, FSP number <span class="ph">[number]</span>.', '<span class="ph">[Whether Winona is the FSP or a representative of it, and the categories of products she is authorised to advise on.]</span>']),
              ('compliance', 'Compliance officer', ['<span class="ph">[Name, company and contact details of the compliance officer.]</span>']),
              ('insurance', 'Professional indemnity and fidelity cover', ['<span class="ph">[Details as required.]</span>']),
              ('conflicts', 'Conflict of interest policy', ['<span class="ph">[Summary and link to the full policy.]</span>']),
              ('complaints', 'Complaints', ['<span class="ph">[How to lodge a complaint, response times, and the FAIS Ombud’s details.]</span>']),
              ('privacy', 'Privacy (POPIA)', [f'How personal information is collected, used and protected is set out in the <a href="privacy.html">privacy policy</a>. How to ask for records is in the <a href="paia-manual.html">PAIA manual</a>.', f'Information Officer: Winona Thompson, <a href="mailto:{EMAIL_FEISTY}">{EMAIL_FEISTY}</a>, {PHONE}.'])]
    body = ''.join(f'<div class="stack" id="{i}" style="gap:10px;padding:26px 0;border-top:1px solid var(--sand);scroll-margin-top:100px"{rv(n)}><h2 class="h3">{t}</h2>' + ''.join(f'<p class="body-l">{p}</p>' for p in ps) + '</div>' for n, (i, t, ps) in enumerate(blocks))
    write('disclosures.html', 'Disclosures | Winona Thompson', 'Regulatory disclosures, complaints and privacy information.', hero + railed(f'<div class="narrow">{body}</div>', cls='bg-white', end=True))


# ---------------- r4: equivalents for live URLs that had none ----------------
def services():
    """/pages/services on the live site -> services.html (all 6 services in one place)."""
    hero = page_hero([('Services', None)], 'My services', 'Comprehensive financial solutions.', ['Planning, protection, investments and estate planning for individuals and families, and assurance and employee benefits for business owners.'])
    groups = ''
    for area, label in (('individuals', 'For you and your family'), ('business', 'For business owners')):
        cards = ''.join(f'<a class="card min" href="{k}.html"{rv(i)}>{dots(i + 1)}<h3 class="h3">{v["eyebrow"].replace("&", "&amp;")}</h3><p>{v["summary"]}</p><span class="card-foot">See what’s included{REACH}</span></a>'
                        for i, (k, v) in enumerate([(k, v) for k, v in SERVICES.items() if v['area'] == area]))
        groups += railed(head(label, 'How Winona helps') + f'<div class="grid" style="--min:260px">{cards}</div>', cls='bg-white' if area == 'individuals' else 'bg-mist')
    main = hero + groups + cta_section('Let’s talk about what you need.', 'Your first step is one conversation.')
    write('services.html', 'Services | Winona Thompson', 'Financial planning, protection, investments, estate planning, business assurance and employee benefits.', main, 'services.html')


def thank_you():
    """/pages/thank-you on the live site -> thank-you.html (also the success page for the contact form)."""
    hero = page_hero([('Thank you', None)], 'Message sent', 'Thank you.', ['Thank you for your message. I will contact you shortly to discuss your query.'], buttons=False)
    write('thank-you.html', 'Thank you | Winona Thompson', 'Thank you for your message.', hero + cta_section('In the meantime', 'Read the latest insights, or message Winona on WhatsApp.'), robots='noindex')


# ---------------- legal pages (brief, section 8) ----------------
CONTENT = os.path.join(HERE, '..', 'content')


def todo(text):
    """A visible TODO for Winona or her compliance officer. The production check refuses pages that still have one."""
    return f'<span class="ph">TODO({text}</span>'


def legal_li(html):
    """.prose list items are flex rows: wrap each item's content so its inline text stays together."""
    return re.sub(r'<li>\s*(.*?)\s*</li>', lambda m: f'<li><span>{re.sub(r"</?p>", "", m.group(1)).strip()}</span></li>', html, flags=re.S)


def legal_page(name, title, eyebrow_text, lead, body, desc):
    hero = page_hero([(title, None)], eyebrow_text, title, [lead], buttons=False, side='')
    hero = hero.replace('<div class="container">', '<div class="container" style="grid-template-columns:1fr">', 1)
    write(name, f'{title} | Winona Thompson', desc, hero + railed(f'<article class="prose narrow">{body}</article>', cls='bg-white', end=True))


def legal_html(name):
    """A legal text from improved/content/legal/ (imported word for word by tools/docx_legal.py), styled for .prose."""
    html = open(os.path.join(CONTENT, 'legal', name)).read()
    html = re.sub(r'<!--.*?-->\s*', '', html, flags=re.S)
    return html.replace('<table>', '<table class="kv">')


def terms():
    """/terms.html: the attorneys' General Terms and Conditions, the whole document (Parts A, B, C and the Schedule)."""
    # The three email typos (Part A 17.1, Part B 2.2 and 5.1) were corrected in the Word document on 29 Nov 2026,
    # confirmed by Winona Thompson. The points still open are in TODO.md.
    note = ('<div class="callout">' + todo('Winona/attorneys): the points listed in TODO.md. '
            'The Product Disclaimer this document refers to is not published yet (C7).') + '</div>')
    legal_page('terms.html', 'General terms and conditions', 'Terms', 'The terms for this website and every purchase made through it, including the Returns Policy and the Privacy Policy.',
               note + legal_html('general-terms.html'), 'General terms and conditions of Winona Thompson Dot Com (Pty) Limited, including the Returns Policy and the Privacy Policy.')


def privacy():
    """/privacy.html: Part C (Privacy Policy) of the attorneys' General Terms and Conditions, word for word,
    with the additions the advice site still needs marked as a TODO. Nothing here is new legal wording."""
    note = ('<div class="callout">' + todo('Winona/attorneys): this is Part C of the General Terms and Conditions, written for the shop. '
            'Before launch, have it adapted for the advice site and approve the wording: (1) what the contact form, the booking tool and the '
            'newsletter collect (name, email, phone, topic, message, the chosen time); (2) Google (Apps Script, Sheets, Gmail, Calendar) as an '
            'operator under section 21; (3) the transfer of that data to Google’s servers outside South Africa (section 72); (4) how long '
            'enquiries, bookings and newsletter sign-ups that never become clients are kept (O9).') + '</div>')
    body = legal_html('privacy-policy.html')
    body = body.replace('<h2>PART C: PRIVACY POLICY</h2>', '<p>Part C of our <a href="terms.html">General Terms and Conditions</a>.</p>', 1)
    legal_page('privacy.html', 'Privacy policy', 'POPIA', 'How Winona Thompson Dot Com (Pty) Limited collects, uses and protects your personal information.',
               note + body, 'Privacy policy: how personal information is collected, used and protected (POPIA).')


def paia():
    """/paia-manual.html: a PAIA section 51 manual in the order of the Information Regulator's template for
    private bodies. Facts come from the live Terms and privacy policy; everything else is a TODO."""
    rows = [('Name of the private body', 'WINONA THOMPSON DOT COM (PTY) LIMITED (as in the live Terms, Schedule) ' + todo('Louis): confirm with Winona (C4).')),
            ('Registration number', '2026/741301/07'),
            ('Information Officer', 'Winona Thompson (registered with the Information Regulator, as stated in the Privacy Policy, Part C 1.3)'),
            ('Deputy Information Officer', todo('Winona): name one, or say there is none.')),
            ('Email', f'<a href="mailto:{EMAIL_FEISTY}">{EMAIL_FEISTY}</a>'),
            ('Telephone', PHONE),
            ('Physical address', '63 Willson Street, Fairland, 2030 (as in the General Terms and Conditions, Schedule) ' + todo('Winona): the Shopify contact information still says “63 Willson Street, Fairlands, Johannesburg, Gauteng, 2170”; correct it (C3).')),
            ('Postal address', todo('Winona).')),
            ('Website', '<a href="https://winonathompson.com/">winonathompson.com</a>')]
    table = '<table class="kv"><tbody>' + ''.join(f'<tr><th scope="row">{k}</th><td>{v}</td></tr>' for k, v in rows) + '</tbody></table>'
    sections = [
        ('1. About this manual', [f'This manual explains which records WINONA THOMPSON DOT COM (PTY) LIMITED holds and how to ask for access to them under the Promotion of Access to Information Act 2 of 2000 (PAIA), section 51.',
                                  todo('Winona/compliance): check this draft against the Information Regulator’s current template for private bodies and approve it before it is published.')]),
        ('2. Contact details', [table]),
        ('3. The PAIA Guide', ['The Information Regulator publishes a guide on how to use PAIA (section 10). It is available from the Information Regulator: <a href="https://inforegulator.org.za">inforegulator.org.za</a>.',
                               todo('compliance): add where and in which languages the guide can be inspected, as the template asks.')]),
        ('4. Records available without a request (section 52)', [todo('Winona): list the categories of records anyone can get without a PAIA request (for example, what is published on this website), or say there are none.')]),
        ('5. Records available under other laws', [todo('Winona/compliance): list the laws under which the company keeps records, and which records.')]),
        ('6. Subjects and categories of records held', [todo('Winona): the records list, by subject (for example company, financial, client, supplier and staff records).')]),
        ('7. Processing of personal information (POPIA, section 18)', [
            'The purposes of processing, the categories of people and of personal information, the recipients, the cross-border transfers and the security measures are set out in clauses 2 to 9 of the <a href="privacy.html">Privacy Policy</a> (Part C of the <a href="terms.html">General Terms and Conditions</a>).',
            todo('Winona/compliance): the privacy policy covers the shop. Add the advisory practice: client records kept under the FAIS Act, enquiries, bookings and the newsletter.')]),
        ('8. How to request access', [f'Send a request on the form prescribed in the PAIA Regulations to the Information Officer at <a href="mailto:{EMAIL_FEISTY}">{EMAIL_FEISTY}</a>.',
                                      todo('compliance): confirm the form number, the fees payable and the response times to state here.')]),
        ('9. Availability and updates', ['This manual is available on this website and from the Information Officer.', 'Last updated: ' + todo('Winona): date of approval.')]),
    ]
    body = ''.join(f'<h2>{t}</h2>' + ''.join(p if p.startswith('<table') else f'<p>{p}</p>' for p in ps) for t, ps in sections)
    legal_page('paia-manual.html', 'PAIA manual', 'Promotion of Access to Information Act', 'How to ask for access to records held by WINONA THOMPSON DOT COM (PTY) LIMITED.',
               body, 'PAIA manual (section 51): how to request access to records held by Winona Thompson Dot Com (Pty) Limited.')


def not_found():
    """404 page (the .htaccess sends unknown URLs here with a real 404 status)."""
    hero = page_hero([('Page not found', None)], 'Error 404', 'This page isn’t here.', ['It may have moved when the site changed. Try one of these instead.'], buttons=False)
    links = ''.join(f'<a class="card" href="{u}">{dots()}<h2 class="h3">{t}</h2><span class="card-foot">Go{REACH}</span></a>' for t, u in
                    [('Home', 'index.html'), ('Services', 'services.html'), ('Book a consultation', 'contact.html'), ('Feisty™ shop', FEISTY_HOME)])
    write('404.html', 'Page not found | Winona Thompson', 'This page could not be found.', hero + railed(f'<div class="grid" style="--min:220px">{links}</div>', cls='bg-white', end=True), robots='noindex')


if __name__ == '__main__':
    home()
    for k in SERVICES:
        service(k)
    hub('individuals'); hub('business')
    about(); insights()
    for k in ARTICLES:
        article(k)
    contact(); disclosures()
    services(); thank_you()
    terms(); privacy(); paia(); not_found()
    print('advice pages built')
