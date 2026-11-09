import { Page, Locator, expect } from '@playwright/test';

/**
 * Opens the Parcel2Go home page, ready for a test.
 * Whenever the cookie banner appears (it depends on location), it is declined automatically.
 * Use at the start of any test:  await openHomePage(page);
 */
export async function openHomePage(page: Page) {
  await page.addLocatorHandler(page.locator('#CybotCookiebotDialog'), async () => {
    await page.locator('#CybotCookiebotDialogBodyButtonDecline').click();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
}

/**
 * On the quote results page, reads the first popular service: its name and the price the customer pays.
 * Book buttons are labelled "Book <service name>", e.g. "Book Evri ParcelShop".
 */
export async function readFirstService(page: Page): Promise<{ bookButton: Locator; serviceName: string; price: string }> {
  const bookButton = page.getByRole('button', { name: /^Book / }).first();
  await expect(bookButton, 'Quote results should show at least one service with a Book button').toBeVisible({ timeout: 30_000 });

  const serviceName = ((await bookButton.getAttribute('aria-label')) ?? '').replace(/^Book /, '');
  // The nearest box around the Book button that shows a price
  const cardText = await bookButton.locator('xpath=ancestor::div[contains(., "£")][1]').innerText();
  // UK services show "Exc VAT" and "Inc VAT" prices - the customer pays the Inc VAT one. International shows one price.
  const price = cardText.match(/(£\d+\.\d{2})\s*Inc VAT/i)?.[1] ?? cardText.match(/£\d+\.\d{2}/)?.[0] ?? '';

  expect(serviceName, 'Service name should be read from the Book button').not.toBe('');
  expect(price, 'Service card should show a price').toMatch(/^£\d+\.\d{2}$/);
  return { bookButton, serviceName, price };
}