import { test, expect } from '@playwright/test';

test('homepage quick quote shows services', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Parcel2Go/i);

  await page.getByRole('button', { name: 'Deny' }).click();
  await page.getByRole('button', { name: 'Get a Quote' }).click();
  await page.waitForTimeout(2000);

  const services = await page.locator('button:has-text("Book")').count();
  expect(services).toBeGreaterThan(0);
});
