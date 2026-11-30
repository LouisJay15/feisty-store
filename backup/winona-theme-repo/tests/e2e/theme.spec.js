// Critical paths: pages load cleanly, one H1 each, the menu works, the booking request
// steps through, product options update the price, and checkout needs the 18+ tick.
const { test, expect } = require('@playwright/test');

const PREVIEW = !!process.env.PREVIEW;            // the local static preview uses .html files
const THEME = process.env.PREVIEW_THEME_ID;        // optional: test an unpublished Shopify theme
const PATHS = {
  home: PREVIEW ? '/index.html' : '/',
  about: PREVIEW ? '/about.html' : '/pages/about',
  contact: PREVIEW ? '/contact.html' : '/pages/contact',
  planning: PREVIEW ? '/financial-planning.html' : '/pages/financial-planning',
  insights: PREVIEW ? '/insights.html' : '/blogs/news',
  feisty: PREVIEW ? '/feisty.html' : '/pages/feisty',
  compare: PREVIEW ? '/feisty-whats-inside.html' : '/pages/feisty-whats-inside',
  boujee: PREVIEW ? '/product-boujee.html' : '/products/feisty-boojee-box',
  cart: PREVIEW ? '/cart.html' : '/cart',
};
const url = (p) => (THEME ? p + (p.includes('?') ? '&' : '?') + 'preview_theme_id=' + THEME : p);

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // the local preview has no Shopify back end, and fonts may be blocked offline
    if (PREVIEW && /cart\.js|404|fonts\.g/.test(t)) return;
    errors.push(t);
  });
  return errors;
}

for (const [name, path] of Object.entries(PATHS)) {
  test(`${name} loads with one h1 and no console errors`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(url(path), { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('html')).toHaveClass(/js/);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('mobile menu opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto(url(PATHS.home));
  const toggle = page.locator('.menu-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.main-nav a').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('booking request needs a topic, day and time before the details step', async ({ page }) => {
  await page.goto(url(PATHS.contact));
  const next = page.locator('[data-next]');
  await expect(next).toBeDisabled();
  await page.locator('[data-group="topic"] button').first().click();
  await page.locator('[data-group="day"] button').first().click();
  await expect(next).toBeDisabled();
  await page.locator('[data-group="time"] button').first().click();
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.locator('.booking-details input[name="contact[name]"]')).toBeVisible();
  await expect(page.locator('input[data-fill="day"]')).not.toHaveValue('');
});

test('choosing a product option updates the variant and price', async ({ page }) => {
  await page.goto(url(PATHS.boujee));
  const id = page.locator('product-form input[name="id"]');
  const before = await id.inputValue();
  await page.locator('[data-option-index="0"] button').nth(2).click();
  await expect(id).not.toHaveValue(before);
  await expect(page.locator('[data-price]').first()).toHaveText(/R\s?1,?999/);
  expect(page.url()).toContain('variant=');
});

test('checkout is blocked until the 18+ declaration is ticked', async ({ page }) => {
  await page.goto(url(PATHS.cart));
  const box = page.locator('main form[data-age-form] input[data-age-box]');
  test.skip(await box.count() === 0, 'cart is empty on this store');
  const startUrl = page.url();
  await page.locator('main form[data-age-form] button[name="checkout"]').click();
  await expect(page).toHaveURL(startUrl);           // still here: the form did not submit
  await expect(box).not.toBeChecked();
  await expect(box).toHaveAttribute('required', '');
});

test('motion is switched off for reduced-motion visitors', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(url(PATHS.feisty));
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((e) => getComputedStyle(e).opacity === '0').length);
  expect(hidden).toBe(0);
  await expect(page.locator('.fx-word')).toHaveCount(0);
  await ctx.close();
});
