import { expect, test } from '@playwright/test';

for (const path of ['/', '/about']) {
  test(`${path} loads cleanly and fits the screen`, async ({ page, request }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(path);

    const sources = await page
      .locator('img[src]:not([src=""])')
      .evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).src));
    expect(sources.length).toBeGreaterThan(0);
    for (const src of new Set(sources)) {
      expect((await request.get(src)).status(), src).toBe(200);
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('hero photos are uncropped and clear of the nav', async ({ page }) => {
  await page.goto('/');

  // The nav grows to its full height over the hero, so wait for that before measuring.
  await expect(page.locator('[data-nav-name]')).toHaveCSS('font-size', '30px');
  const navBottom = await page.locator('[data-nav]').evaluate((el) => el.getBoundingClientRect().bottom);
  const heroBottom = await page.locator('[data-hero]').evaluate((el) => el.getBoundingClientRect().bottom);
  const photos = await page.locator('[data-hero] .photo').all();
  expect(photos.length).toBeGreaterThan(0);

  for (const photo of photos) {
    await expect(photo).toHaveCSS('object-fit', 'contain');
    const box = await photo.evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { top, bottom };
    });
    expect(box.top).toBeGreaterThanOrEqual(navBottom);
    expect(box.bottom).toBeLessThanOrEqual(heroBottom);
  }
});

test('hero moves to the next photo every 5 seconds', async ({ page }) => {
  // Pause the clock before loading, so only runFor moves time forward.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto('/');

  const slides = page.locator('[data-hero] .slide');
  await page.clock.runFor(4900);
  await expect(slides.nth(0)).toHaveClass(/active/);
  await page.clock.runFor(200);
  await expect(slides.nth(1)).toHaveClass(/active/);
  await expect(slides.nth(0)).not.toHaveClass(/active/);
});

test('the gallery shows below the hero without scrolling', async ({ page }) => {
  await page.goto('/');

  const firstThumb = page.locator('.thumb-img').first();
  await expect(firstThumb).toBeInViewport();
  await expect(firstThumb).toHaveCSS('opacity', '1');
});

test('gallery columns start level', async ({ page }) => {
  await page.goto('/');

  const tops = await page.locator('.gallery-grid').evaluate(async (grid) => {
    const imgs = Array.from(grid.querySelectorAll('img'));
    for (const img of imgs) img.loading = 'eager';
    await Promise.all(imgs.map((img) => img.decode()));

    const columns = new Map<number, number>();
    for (const button of grid.querySelectorAll('.thumb-btn')) {
      const { left, top } = button.getBoundingClientRect();
      const column = Math.round(left);
      columns.set(column, Math.min(columns.get(column) ?? Infinity, Math.round(top)));
    }
    return [...columns.values()];
  });

  expect(tops.length).toBeGreaterThan(1);
  expect(new Set(tops).size, `column tops: ${tops.join(', ')}`).toBe(1);
});

test('a photo opens, moves to the next one, and closes with Escape', async ({ page }) => {
  await page.goto('/');

  const thumbs = page.locator('.thumb-btn');
  const dialog = page.locator('.photo-dialog');
  const title = dialog.locator('.dialog-title');
  const firstTitle = (await thumbs.nth(0).getAttribute('data-title')) ?? '';
  const secondTitle = (await thumbs.nth(1).getAttribute('data-title')) ?? '';

  await thumbs.nth(0).click();
  await expect(dialog).toBeVisible();
  await expect(title).toHaveText(firstTitle);

  await page.keyboard.press('ArrowRight');
  await expect(title).toHaveText(secondTitle);

  // Escape is ignored until the opening animation ends, so press until it closes.
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden({ timeout: 500 });
  }).toPass();
});

test('the nav leads to the About page', async ({ page, isMobile }) => {
  await page.goto('/');

  if (isMobile) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.locator('[data-mobile-menu]').getByRole('link', { name: 'about' }).click();
  } else {
    await page.locator('[data-nav]').getByRole('link', { name: 'about' }).click();
  }

  await expect(page).toHaveURL(/\/about\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
