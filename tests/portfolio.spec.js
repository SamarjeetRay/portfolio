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
  await expect(page.locator('article:visible')).toHaveId('work-ai-ticket-desk');
  const dialog = page.locator('#walkthrough');
  for (const slug of projects) {
    await page.locator('#select-work-' + slug).click();
    const article = page.locator('article:visible');
    await article.locator('summary').click();
    await expect(article.locator('.build .inline')).toHaveAttribute('href', /github.com\/SamarjeetRay\/.+\/blob\//);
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
    await expect(article.locator('.links a').first()).toHaveAttribute('href', entry.url);
    await expect(article.locator('.links a').last()).toHaveAttribute('href', entry.codeRepository);
    expect(entry['@id']).toBe(canonical + '#' + await article.getAttribute('id'));
  }
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  expect(await (await request.get('/robots.txt')).text()).toContain(canonical + 'sitemap.xml');
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>' + canonical + '</loc>');
});
