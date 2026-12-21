import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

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

test('only the hero photo itself opens the lightbox, and closing returns to it', async ({ page }) => {
  await page.goto('/');
  const lightbox = page.locator('.photo-dialog');
  const photo = page.locator('[data-hero] .slide.active .photo-btn');
  const name = await photo.getAttribute('aria-label');
  const box = (await photo.boundingBox())!;
  const hero = (await page.locator('[data-hero]').boundingBox())!;

  // The blurred area beside the photo on wide screens, or below it on phones
  const besideX = box.x - hero.x > 40;
  await page.mouse.click(
    besideX ? box.x - 20 : box.x + box.width / 2,
    besideX ? box.y + box.height / 2 : (box.y + box.height + hero.y + hero.height) / 2,
  );
  await expect(lightbox).toBeHidden();

  await page.mouse.click(box.x + 10, box.y + 10);
  await expect(lightbox).toBeVisible();
  const title = await lightbox.locator('.dialog-title').textContent();
  expect(name).toContain(title);

  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden({ timeout: 500 });
  }).toPass();
  await expect(photo).toBeFocused();
  await expect(photo).toHaveAttribute('aria-label', name!);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the page behind the lightbox does not scroll', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Playwright has no wheel or swipe scrolling for mobile WebKit');
  await page.goto('/');
  await page.locator('[data-hero] .slide.active .photo-btn').click();
  await expect(page.locator('.photo-dialog')).toBeVisible();
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));

  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(500); // Nothing to wait for when the page rightly stays put
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

async function openFirstPhoto(page: Page): Promise<{ lightbox: Locator; title: Locator; titles: string[] }> {
  const thumbs = page.locator('.thumb-btn');
  const titles = await thumbs.evaluateAll((btns) => btns.map((btn) => (btn as HTMLElement).dataset['title'] ?? ''));
  await thumbs.first().click();
  const lightbox = page.locator('.photo-dialog');
  await expect(lightbox).toBeVisible();
  return { lightbox, title: lightbox.locator('.dialog-title'), titles };
}

test('the lightbox arrows change photos, and a near miss does not close it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Touch screens have no arrows');
  await page.goto('/');
  const { lightbox, title, titles } = await openFirstPhoto(page);

  // Browsers ignore clicks on the page while the opening animation runs
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));

  // Well above the circles and towards the photo, in window coordinates (1440x900)
  await page.mouse.click(1370, 240);
  await expect(title).toHaveText(titles[1]!);
  await page.mouse.click(70, 240);
  await expect(title).toHaveText(titles[0]!);
  await expect(lightbox).toBeVisible();
});

test('the lightbox arrows hide when the cursor is away, unless focused', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Touch screens have no arrows');
  await page.goto('/');
  // Opened by keyboard, so the cursor has never been over the page
  await page.locator('.thumb-btn').first().press('Enter');
  const prev = page.locator('.photo-dialog [data-prev]');
  const next = page.locator('.photo-dialog [data-next]');
  await expect(page.locator('.photo-dialog')).toBeVisible();
  await expect(prev).toHaveCSS('opacity', '0');
  await expect(next).toHaveCSS('opacity', '0');

  await page.keyboard.press('Tab');
  await expect(prev).toBeFocused();
  await expect(prev).toHaveCSS('opacity', '1');
  await expect(next).toHaveCSS('opacity', '0');

  await page.mouse.move(700, 400);
  await expect(next).toHaveCSS('opacity', '1');
});

test('touch screens have no visible arrows, but screen readers still get them', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only touch screens hide the arrows');
  await page.goto('/');
  const { lightbox, title, titles } = await openFirstPhoto(page);

  const next = lightbox.getByRole('button', { name: 'Next photo' });
  await expect(lightbox.getByRole('button', { name: 'Previous photo' })).toHaveCSS('width', '1px');
  await expect(next).toHaveCSS('width', '1px');
  await next.press('Enter');
  await expect(title).toHaveText(titles[1]!);
});

test('a slow photo never appears under the wrong caption', async ({ page }) => {
  await page.goto('/');
  const thumbs = page.locator('.thumb-btn');
  const srcs = await thumbs.evaluateAll((btns) => btns.map((btn) => (btn as HTMLElement).dataset['display'] ?? ''));
  const titles = await thumbs.evaluateAll((btns) => btns.map((btn) => (btn as HTMLElement).dataset['title'] ?? ''));
  // Hero slides use the same photo files as the lightbox, and the gallery order changes on every build.
  // A photo already on the page can skip the held-back request (Linux WebKit does), so slow down one that isn't.
  const onPage = await page
    .locator('img')
    .evaluateAll((imgs) => imgs.map((img) => new URL((img as HTMLImageElement).src).pathname));
  const index = srcs.findIndex((_, i) => i + 1 < srcs.length && !onPage.includes(srcs[i + 1]!));
  expect(index, 'a gallery photo whose next photo is not on the page yet').toBeGreaterThanOrEqual(0);

  let release = (): void => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(`**${srcs[index + 1]}`, async (route) => {
    await released;
    await route.continue();
  });

  await thumbs.nth(index).click();
  const lightbox = page.locator('.photo-dialog');
  await expect(lightbox).toBeVisible();
  const title = lightbox.locator('.dialog-title');
  const photo = lightbox.locator('.dialog-img');
  await expect(title).toHaveText(titles[index]!);
  await page.keyboard.press('ArrowRight');
  // Two frames, so a caption that didn't wait would have changed by now
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(title).toHaveText(titles[index]!);
  await expect(photo).toHaveAttribute('src', srcs[index]!);

  release();
  await expect(title).toHaveText(titles[index + 1]!);
  await expect(photo).toHaveAttribute('src', srcs[index + 1]!);
});

test('closing lands on the thumbnail of the last photo viewed', async ({ page }) => {
  await page.goto('/');
  const { lightbox, title, titles } = await openFirstPhoto(page);

  // Back from the first photo wraps to the end of the gallery, far down the page
  const last = page.locator('.thumb-btn').last();
  await expect(last).not.toBeInViewport();
  await page.keyboard.press('ArrowLeft');
  await expect(title).toHaveText(titles.at(-1)!);

  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden({ timeout: 500 });
  }).toPass();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(last).toBeFocused();
  await expect(last.locator('img')).toHaveCSS('opacity', '1');
  // Measured again once things settle, in case images loading above pushed it away
  await page.waitForLoadState('networkidle');
  await expect(last).toBeInViewport({ ratio: 1 });
});

test('a thumbnail that was never on screen is fully visible as soon as its photo shows', async ({ page }) => {
  await page.goto('/');
  const { title, titles } = await openFirstPhoto(page);
  await expect(page.locator('.thumb-img').last()).toHaveCSS('opacity', '0');

  // Read in the page, two frames after the photo changes: closing that fast must not land on a half-faded thumbnail
  const opacity = page.evaluate(async (lastTitle) => {
    const frame = (): Promise<number> => new Promise((resolve) => requestAnimationFrame(resolve));
    while (document.querySelector('.dialog-title')?.textContent !== lastTitle) await frame();
    await frame();
    await frame();
    return getComputedStyle([...document.querySelectorAll('.thumb-img')].at(-1)!).opacity;
  }, titles.at(-1)!);
  await page.keyboard.press('ArrowLeft');
  expect(await opacity).toBe('1');
  await expect(title).toHaveText(titles.at(-1)!);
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
