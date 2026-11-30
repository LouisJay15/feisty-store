#!/usr/bin/env node
/* Renders the Feisty theme sections OUTSIDE Shopify, with liquidjs and mock data, so they can be looked
   at in a browser and compared with the static prototype. Not a Shopify emulator: filters like image_url,
   money and t are simplified, Fabric's header/footer/cart are absent. Use it to check markup and CSS;
   test the real thing with `shopify theme dev`.

   NODE_PATH=/path/to/node_modules node tools/qa/render-shopify.js <outDir> [template ...]
   (needs the liquidjs package; templates default to index, page.whats-inside, page.safety-tips, page.our-story) */
const fs = require('fs');
const path = require('path');
const { Liquid, Tag, Value } = require('liquidjs');

const ROOT = path.resolve(__dirname, '..', '..');
const THEME = path.join(ROOT, 'improved', 'shopify-theme-pieces');
const IMG = path.join(ROOT, 'improved', 'site', 'assets', 'img');
const out = path.resolve(process.argv[2] || 'shopify-render');
const templates = process.argv.slice(3).length ? process.argv.slice(3) : ['index', 'page.whats-inside', 'page.safety-tips', 'page.our-story'];
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const f of fs.readdirSync(path.join(THEME, 'assets'))) fs.copyFileSync(path.join(THEME, 'assets', f), path.join(out, 'assets', f));
for (const f of fs.readdirSync(IMG)) fs.copyFileSync(path.join(IMG, f), path.join(out, 'assets', f));

const locale = JSON.parse(fs.readFileSync(path.join(THEME, 'locales', 'en.default.json'), 'utf8'));
const engine = new Liquid({ root: [path.join(THEME, 'snippets'), path.join(THEME, 'sections')], extname: '.liquid', strictFilters: true, jsTruthy: false });

/* Shopify tags */
engine.registerTag('schema', class extends Tag { constructor(t, r, l) { super(t, r, l); this.tokens = []; while (r.length) { const x = r.shift(); if (x.name === 'endschema') return; } } * render() { return ''; } });
engine.registerTag('form', class extends Tag {
  constructor(t, r, l) { super(t, r, l); this.tpls = []; const s = l.parser.parseStream(r).on('tag:endform', () => s.stop()).on('template', (x) => this.tpls.push(x)).on('end', () => { throw new Error('form not closed'); }); s.start(); }
  * render(ctx, emitter) { emitter.write('<form method="post" action="/cart/add" accept-charset="UTF-8">'); yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter); emitter.write('</form>'); }
});
engine.registerTag('sections', class extends Tag { * render() { return ''; } });

/* Shopify filters (simplified) */
const img = (v) => (v && typeof v === 'object' ? v.src : v);
engine.registerFilter('asset_url', (v) => 'assets/' + v);
engine.registerFilter('stylesheet_tag', (v) => `<link rel="stylesheet" href="${v}">`);
engine.registerFilter('preload_tag', (v, ...args) => `<link rel="preload" href="${v}" as="font" type="font/woff2" crossorigin>`);
engine.registerFilter('image_url', (v, ...args) => { const s = img(v); if (!s) return ''; const w = (args.find((a) => Array.isArray(a) && a[0] === 'width') || [])[1]; const stem = s.replace(/\.jpg$/, ''); return w && fs.existsSync(path.join(out, 'assets', `${stem}-${w}.webp`)) ? `assets/${stem}-${w}.webp` : `assets/${s}`; });
engine.registerFilter('image_tag', (src, ...args) => {
  const o = Object.fromEntries(args.filter(Array.isArray));
  const stem = src.replace(/^assets\//, '').replace(/-\d+\.webp$|\.jpg$/, '');
  const srcset = String(o.widths || '').split(',').map((w) => w.trim()).filter((w) => fs.existsSync(path.join(out, 'assets', `${stem}-${w}.webp`))).map((w) => `assets/${stem}-${w}.webp ${w}w`).join(', ');
  const esc = (s) => String(s).replace(/"/g, '&quot;');
  return `<img src="${src}"${srcset ? ` srcset="${srcset}"` : ''}${o.sizes ? ` sizes="${esc(o.sizes)}"` : ''} alt="${esc(o.alt || '')}"${o.loading ? ` loading="${o.loading}"` : ''} width="820" height="820">`;
});
engine.registerFilter('money_without_trailing_zeros', (cents) => 'R' + (cents / 100).toLocaleString('en-ZA').replace(/\s/g, ','));
engine.registerFilter('t', (key, ...args) => {
  let s = key.split('.').reduce((o, k) => (o ? o[k] : undefined), locale) || key;
  for (const a of args.filter(Array.isArray)) s = s.replace(new RegExp(`{{\\s*${a[0]}\\s*}}`, 'g'), a[1]);
  return s;
});
engine.registerFilter('handleize', (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
engine.registerFilter('url_encode', (s) => encodeURIComponent(s));
engine.registerFilter('json', (v) => JSON.stringify(v));
engine.registerFilter('modulo', (a, b) => a % b);

/* mock store data: the live products (backup of 27 Nov 2026) with the prototype's photos and copy */
const colour = (n, hex) => ({ value: n, toString: () => n, swatch: { color: hex } });
const colours = [colour('Teal', '#1E9A9A'), colour('Blue', '#2F6FDB'), colour('Pink', '#F06BAA'), colour('Black', '#17191A'), colour('Red', '#D7263D'), colour('Shocking Green', '#39D353')];
const product = (id, title, price, compare, imgName, items, tagline, opts, note) => ({
  id, title, price: price * 100, compare_at_price: compare ? compare * 100 : null, url: '#', featured_image: { src: imgName, alt: `${title} kit, view details` },
  description: '', options_with_values: opts, metafields: { custom: { items_count: items, tagline, colour_note: note } },
  selected_or_first_available_variant: { id: id * 10, available: true }
});
const kits = [
  product(1, 'Feisty™ Edition', 699, null, 'kit-feisty.jpg', '12+', 'The everyday essentials. A practical start to the Feisty range.', [{ name: 'Feisty™ Colour', values: colours }]),
  product(2, 'Feisty™ Cam Edition', 1299, 1650, 'kit-cam.jpg', '17+', 'More safety essentials, plus fun and practical extras.', [], 'Comes in purple, the GBV awareness colour.'),
  product(3, 'Feisty™ Boujee Edition', 1999, 2499, 'kit-boujee.jpg', '25+', 'For the woman who wants it all: the most safety products, with stylish extras.', [{ name: 'Colour', values: colours }])
];
const collection = { products: kits };

async function renderSection(id, conf) {
  const file = path.join(THEME, 'sections', conf.type + '.liquid');
  const src = fs.readFileSync(file, 'utf8');
  const schema = JSON.parse(src.match(/{%\s*schema\s*%}([\s\S]*?){%\s*endschema\s*%}/)[1]);
  const settings = {};
  for (const s of schema.settings || []) if ('default' in s) settings[s.id] = s.default;
  Object.assign(settings, conf.settings || {});
  if (settings.collection !== undefined) settings.collection = collection;
  for (const k of ['kit_1', 'kit_2', 'kit_3']) if ((schema.settings || []).some((s) => s.id === k)) settings[k] = kits[+k.slice(-1) - 1];
  for (const s of schema.settings || []) if (s.type === 'image_picker') settings[s.id] = { src: s.id === 'image' && conf.type === 'feisty-alarm-steps' ? 'alarm-guide.jpg' : 'winona-portrait.jpg', alt: '' };
  let blocks = [];
  if (conf.blocks) blocks = (conf.block_order || Object.keys(conf.blocks)).map((b) => conf.blocks[b]);
  else if (schema.presets && schema.presets[0].blocks) blocks = schema.presets[0].blocks;
  blocks = blocks.map((b) => {
    const def = (schema.blocks || []).find((x) => x.type === b.type) || { settings: [] };
    const st = {};
    for (const s of def.settings) if ('default' in s) st[s.id] = s.default;
    Object.assign(st, b.settings || {});
    if (conf.type === 'feisty-colour-picker') st.image = { src: `feisty-${String(st.name).toLowerCase().replace('shocking ', '')}.jpg` };
    return { type: b.type, settings: st, shopify_attributes: '' };
  });
  return engine.parseAndRender(src, { section: { id, settings, blocks }, shop: { metaobjects: { safety_tip: { values: [] }, kit_compare_row: { values: [] } } }, request: { page_type: 'index' } });
}

(async () => {
  const head = await engine.parseAndRender(fs.readFileSync(path.join(THEME, 'snippets', 'feisty-head.liquid'), 'utf8'), { request: { page_type: 'page' } });
  const wa = await renderSection('wa', { type: 'feisty-whatsapp' });
  for (const t of templates) {
    const tpl = JSON.parse(fs.readFileSync(path.join(THEME, 'templates', t + '.json'), 'utf8'));
    let body = '';
    for (const id of tpl.order) body += await renderSection(id, tpl.sections[id]);
    const html = `<!DOCTYPE html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t}</title>${head}<style>body{margin:0;background:#2A0D33}</style></head><body><main>${body}</main>${wa}</body></html>`;
    fs.writeFileSync(path.join(out, t + '.html'), html);
    console.log('rendered', t + '.html');
  }
})().catch((e) => { console.error(e); process.exit(1); });
