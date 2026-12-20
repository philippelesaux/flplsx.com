import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Captures screenshots to look at, in screenshots/<desktop|phone>/. Nothing is compared.
// Playwright's WebKit doesn't draw backdrop-filter, so blur is missing from the phone shots.

async function shoot(page: Page, name: string, fullPage = false): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
  await page.screenshot({ path: `screenshots/${test.info().project.name}/${name}.png`, fullPage });
}

async function imagesLoaded(page: Page, selector: string): Promise<void> {
  await expect
    .poll(() =>
      page
        .locator(selector)
        .evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true);
}

test('home', async ({ page }) => {
  await page.goto('/');
  await imagesLoaded(page, '[data-hero] img');
  await expect(page.locator('[data-hero] .slide').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('.thumb-img').first()).toHaveCSS('opacity', '1');
  await shoot(page, 'home');
});

test('gallery', async ({ page }) => {
  await page.goto('/');
  // Lazy thumbnails have no height until they load, so load them all or the page is too short to scroll.
  await page.locator('.gallery-grid').evaluate(async (grid) => {
    const imgs = Array.from(grid.querySelectorAll('img'));
    for (const img of imgs) img.loading = 'eager';
    await Promise.all(imgs.map((img) => img.decode()));
    grid.scrollIntoView();
  });
  const firstThumb = page.locator('.thumb-img').first();
  await expect(firstThumb).toHaveCSS('opacity', '1');
  await shoot(page, 'gallery');
});

test('photo dialog', async ({ page }) => {
  await page.goto('/');
  await page.locator('.thumb-btn').first().click();
  await expect(page.locator('.photo-dialog')).toBeVisible();
  if (!test.info().project.use.isMobile) await page.mouse.move(700, 400); // The arrows show only under a cursor
  await shoot(page, 'photo-dialog');
});

test('mobile menu', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu only exists on phones');
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.locator('[data-mobile-menu]')).toHaveClass(/open/);
  await shoot(page, 'mobile-menu');
});

test('about', async ({ page }) => {
  await page.goto('/about');
  await shoot(page, 'about', true);
});
