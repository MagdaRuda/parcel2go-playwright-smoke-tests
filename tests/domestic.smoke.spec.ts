import { test, expect } from '@playwright/test';

test.describe('Domestic order journey', { tag: '@smoke' }, () => {
  // Runs before each test: dismiss the cookie banner whenever it appears, then open the home page
  test.beforeEach(async ({ page }) => {
    await page.addLocatorHandler(page.locator('#CybotCookiebotDialog'), async () => {
      await page.locator('#CybotCookiebotDialogBodyButtonDecline').click();
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('quote, book and reach Order Summary (UK to UK)', async ({ page }) => {
    let serviceName = '';
    let priceIncVat = '';

    await test.step('Get a quote from the homepage', async () => {
      await page.getByRole('button', { name: 'Get a Quote' }).click();
      await expect(page, 'Get a Quote should open the quote results page').toHaveURL(/order-process\/quote/);
    });

    await test.step('Quote results list services with prices', async () => {
      // Popular service buttons are labelled "Book <service name>", e.g. "Book Evri ParcelShop"
      const firstBook = page.getByRole('button', { name: /^Book / }).first();
      await expect(firstBook, 'At least one service should have a Book button').toBeVisible({ timeout: 30_000 });

      serviceName = ((await firstBook.getAttribute('aria-label')) ?? '').replace(/^Book /, '');
      // The nearest box around the Book button that shows the price
      const card = firstBook.locator('xpath=ancestor::div[contains(., "Inc VAT")][1]');
      priceIncVat = (await card.innerText()).match(/(£\d+\.\d{2})\s*Inc VAT/i)?.[1] ?? '';

      expect(serviceName, 'Service name should be read from the Book button').not.toBe('');
      expect(priceIncVat, 'Quote card should show a price inc VAT').toMatch(/^£\d+\.\d{2}$/);
    });

    await test.step('Book the first service - checkout shows the same service and price', async () => {
      await page.getByRole('button', { name: /^Book / }).first().click();
      await expect(page).toHaveURL(/order-process\/address/);
      await expect(
        page.getByRole('button', { name: `Change service: currently ${serviceName}` }),
        'Checkout should show the service that was booked',
      ).toBeVisible();
      await expect(page.getByText(priceIncVat).first(), 'Checkout total should match the quote price').toBeVisible();
    });

    await test.step('Fill in sender and address details', async () => {
      await page.getByLabel('Forename').fill('Test');
      await page.getByLabel('Surname').fill('Smoke');
      await page.getByLabel('Email Address').first().fill('qe.smoke@example.com');

      // Return address: "Use the same details as above" is ticked by default
      await page.getByRole('combobox', { name: 'Address Search' }).first().fill('M1 1AE');
      await page.getByRole('option', { name: /M1 1AE/ }).first().click();
      await page.getByLabel('Phone Number').fill('07700900123');

      // Delivery address
      await page.getByLabel('Contact Name').last().fill('Receiver Test');
      await page.getByRole('combobox', { name: 'Address Search' }).last().fill('EC1A 1BB');
      await page.getByRole('option', { name: /EC1A 1BB/ }).first().click();
      await expect(page.getByRole('button', { name: /Edit address Receiver Test/ })).toBeVisible();

      // Some couriers (e.g. Royal Mail) also ask for the recipient's email - fill it only if it is shown
      const deliveryEmail = page.getByRole('textbox', { name: 'Email Address', exact: true }).last();
      if (await deliveryEmail.isEditable()) {
        await deliveryEmail.fill('qe.receiver@example.com');
      }

      await page.getByRole('button', { name: 'Next Step' }).click();
      await expect(page, 'Valid address details should move to Parcel Details').toHaveURL(/order-process\/parcel/);
    });

    await test.step('Fill in parcel details', async () => {
      await page.getByLabel('Parcel Contents').fill('Books');
      await page.getByLabel('Contents Value').fill('10');
      await page.getByLabel('Length').fill('20');
      await page.getByLabel('Width').fill('15');
      await page.getByLabel('Height').fill('10');
      await page.getByRole('checkbox', { name: /prohibited/i }).check();
      await page.getByRole('button', { name: 'Next Step' }).click();
    });

    await test.step('Order Summary shows the booked parcel and matching total', async () => {
      await expect(page, 'Valid parcel details should move to Order Summary').toHaveURL(/order-process\/confirm/);
      await expect(page.getByText(`being sent with ${serviceName}`)).toBeVisible();
      await expect(page.getByText('M1 1AE').first()).toBeVisible();
      await expect(page.getByText('EC1A 1BB').first()).toBeVisible();
      await expect(page.getByText('20 x 15 x 10cm')).toBeVisible();
      await expect(page.getByText(priceIncVat).last(), 'Order Summary total should match the quote price').toBeVisible();
    });
  });
});