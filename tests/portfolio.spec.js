const { test, expect } = require('@playwright/test');

const projects = ['ai-ticket-desk', 'rankrush', 'splitkaro', 'quicknews'];
const canonical = 'https://samarjeet.vercel.app/';

test('each project URL selects the right panel, including reload and history', async ({ page }) => {
  for (const slug of projects) {
    await page.goto('/#work-' + slug);
    await expect(page.locator('article:visible')).toHaveId('work-' + slug);
  }
  await page.reload();
  await expect(page.locator('article:visible')).toHaveId('work-quicknews');
  await page.getByRole('tab', { name: /RankRush/ }).click();
  await expect(page).toHaveURL(/#work-rankrush$/);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('article:visible')).toHaveId('work-splitkaro');
  await page.goBack();
  await expect(page.locator('article:visible')).toHaveId('work-rankrush');
  await page.goForward();
  await expect(page.locator('article:visible')).toHaveId('work-splitkaro');
});

test('project links and the homepage link copy independently', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  for (const slug of projects) {
    await page.locator('#select-work-' + slug).click();
    await page.locator('article:visible .copy-project').click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(canonical + '#work-' + slug);
  }
  await page.locator('#copy').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(canonical);
});

test('all four case studies and twelve walkthrough steps work offline', async ({ context, page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  for (const family of ['Stack Sans Notch', 'Pacifico', 'Inter']) {
    expect(await page.evaluate(name => Array.from(document.fonts).some(
      face => face.family.replaceAll('"', '') === name && face.status === 'loaded'
    ), family)).toBe(true);
  }
  await expect(page.locator('#enquiry .cta')).toBeDisabled();
  await expect(page.locator('.handoff')).toContainText('offline');
  await expect(page.locator('article:visible')).toHaveId('work-ai-ticket-desk');
  const dialog = page.locator('#walkthrough');
  for (const slug of projects) {
    await page.locator('#select-work-' + slug).click();
    const article = page.locator('article:visible');
    await article.locator('summary').click();
    await expect(article.locator('.build .inline[href*="/blob/"][href*="#L"]')).toHaveAttribute('href', /github.com\/SamarjeetRay\/.+\/blob\//);
    if (slug === 'quicknews') {
      await expect(article.getByRole('link', { name: 'View the API route' })).toHaveAttribute('href',
        /^https:\/\/github\.com\/SamarjeetRay\/QuickNews\/blob\/[a-f0-9]+\/api\/news\.js$/);
    }
    await article.locator('.start-tour').click();
    await expect(dialog).toBeVisible();
    for (let step = 1; step <= 3; step++) {
      await expect(dialog.locator('.position')).toHaveText(step + ' of 3');
      await dialog.locator('img').evaluate(img => img.decode());
      await expect(dialog.locator('.tour-text p')).not.toBeEmpty();
      await dialog.locator('.next').click();
    }
    await expect(dialog).toBeHidden();
  }
});

test('walkthrough supports keyboard navigation and restores focus', async ({ page }) => {
  await page.goto('/#work-rankrush');
  const start = page.locator('article:visible .start-tour');
  await start.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.tour-text')).toContainText('100');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.tour-text')).toContainText('95');
  await page.keyboard.press('Escape');
  await expect(start).toBeFocused();
});

test('project controls fit small phones, tablets and desktop in both themes', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 820, 1366]) {
    await page.setViewportSize({width, height: 844});
    await page.locator('#theme').click();
    for (const slug of projects) {
      await page.locator('#select-work-' + slug).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.locator('article:visible .start-tour').click();
    expect(await page.locator('#walkthrough').evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
  }
});

test('the cat starts on interaction and honours reduced motion', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.resting-cat')).toBeVisible();
  await expect(page.locator('script[src="cat.js"]')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const box = await page.locator('.sculpture').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.sculpture')).toHaveClass(/ready|has-poses/, {timeout:15000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.resting-cat')).toBeVisible();
});

test('metadata, project URLs and sitemap agree with the page', async ({ page, request }) => {
  await page.goto('/');
  const data = await page.locator('script[type="application/ld+json"]').evaluateAll(
    scripts => scripts.map(s => JSON.parse(s.textContent))
  );
  const profile = data.find(item => item['@type'] === 'ProfilePage');
  expect(profile.hasPart).toHaveLength(projects.length);
  for (const [i, entry] of profile.hasPart.entries()) {
    const article = page.locator('article').nth(i);
    await expect(article.locator('h3')).toHaveText(entry.name);
    await expect(article.locator('.links a:not([href*="github.com"])')).toHaveAttribute('href', entry.url);
    await expect(article.locator('.links a[href*="github.com"]')).toHaveAttribute('href', entry.codeRepository);
    expect(entry['@id']).toBe(canonical + '#' + await article.getAttribute('id'));
  }
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  expect(await (await request.get('/robots.txt')).text()).toContain(canonical + 'sitemap.xml');
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>' + canonical + '</loc>');
});

test('hero uses the chosen fonts, two lines and theme colors', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const role = page.getByRole('heading', { name: 'Full-Stack Developer' });
  await expect(role).toHaveCSS('font-family', /Stack Sans Notch/);
  await expect(role.locator('span')).toHaveText('Stack');
  await expect(role.locator('span')).toHaveCSS('font-family', /Pacifico/);
  await expect(page.locator('.lead')).toHaveCSS('font-family', /Inter/);
  await expect(role.locator('span')).toHaveCSS('color', 'rgb(244, 81, 19)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 250, 245)');
  await page.locator('#theme').click();
  await page.reload();
  await expect(role.locator('span')).toHaveCSS('color', 'rgb(255, 121, 69)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(24, 22, 20)');
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#181614');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 640, 641, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 844});
    const lines = await role.evaluate(h => h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight));
    expect(Math.round(lines)).toBe(2);
  }
  await page.setViewportSize({width: 320, height: 844});
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('install help, copy email and contact drafts work without sending mail', async ({ context, page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    window.open = url => { window.draft = url; };
  });
  await page.goto('/');
  await page.locator('#install').click();
  await expect(page.locator('#install-help')).toBeVisible();
  await page.keyboard.press('Escape');
  const email = await page.locator('.email').textContent();
  await page.locator('#copy-email').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(email);
  await page.locator('[name=person]').fill('Demo');
  await page.locator('[name=email]').fill('demo@example.com');
  await page.locator('[name=message]').fill('Test & verify');
  for (const call of [false, true]) {
    if (call) {
      await page.locator('[value=call]').check();
      await page.locator('[name=time]').fill('Tuesday 3 pm IST');
    }
    await page.locator('#enquiry .cta').click();
    const draft = new URL(await page.evaluate(() => window.draft));
    expect(draft.origin).toBe('https://mail.google.com');
    expect(draft.searchParams.get('to')).toBe(email);
    expect(draft.searchParams.get('body')).toContain('Test & verify');
    if (call) expect(draft.searchParams.get('body')).toContain('Tuesday 3 pm IST');
  }
  expect(errors).toEqual([]);
});

test('search and social previews expose the cat and portfolio card without JavaScript', async ({ browser, baseURL, request }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto('/');
    const icon = page.locator('link[rel="icon"]');
    await expect(icon).toHaveAttribute('href', '/favicon.png');
    await expect(icon).toHaveAttribute('sizes', '192x192');
    const ico = await request.get('/favicon.ico');
    expect(ico.ok()).toBeTruthy();
    const bytes = await ico.body();
    expect(bytes.readUInt16LE(2)).toBe(1);
    const lastIcon = 6 + (bytes.readUInt16LE(4) - 1) * 16;
    const png = await request.get('/favicon.png');
    expect(bytes.subarray(bytes.readUInt32LE(lastIcon + 12)).equals(await png.body())).toBe(true);
    const share = new URL(await page.getByRole('link', { name: 'Share on WhatsApp' }).getAttribute('href'));
    const target = new URL(share.searchParams.get('text'));
    expect(target.origin + target.pathname).toBe(canonical);
    await page.goto(target.pathname + target.search);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical);
    const image = new URL(await page.locator('meta[property="og:image"]').getAttribute('content'));
    await expect(page).toHaveTitle('Samarjeet Ray | Full-Stack Developer & Agentic AI');
    expect(image.href).toBe(canonical + 'assets/samarjeet-business-card.jpg');
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', image.href);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
    const card = await request.get(image.pathname);
    expect(card.headers()['content-type']).toContain('image/jpeg');
    expect((await card.body()).length).toBeLessThan(600000);
    expect(await page.evaluate(async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, image.pathname)).toEqual([1200, 630]);
  } finally {
    await page.close();
  }
});
