import { test, expect } from '@playwright/test';
import { openHomePage, readFirstService } from './helpers/site';

test.describe('International order journey', { tag: '@smoke' }, () => {
  test.beforeEach(async ({ page }) => {
    await openHomePage(page);
  });

  test('quote, book and reach Order Summary (UK to USA)', async ({ page }) => {
    let serviceName = '';
    let price = '';

    await test.step('Get an international quote (UK Mainland to USA, 1 kg, 30x20x10 cm)', async () => {
      await page.getByRole('tab', { name: 'Send Internationally' }).click();
      // Send From, Send To (USA) and Weight (1 kg) keep their default values
      await page.getByRole('spinbutton', { name: 'Length' }).fill('30');
      await page.getByRole('spinbutton', { name: 'Width' }).fill('20');
      await page.getByRole('spinbutton', { name: 'Height' }).fill('10');
      await page.getByRole('button', { name: 'Get a Quote' }).click();
      await expect(page, 'Get a Quote should open the quote results page').toHaveURL(/order-process\/quote/);
    });

    await test.step('Book the first service - checkout shows the same service and price', async () => {
      const first = await readFirstService(page);
      serviceName = first.serviceName;
      price = first.price;
      await first.bookButton.click();

      await expect(page).toHaveURL(/order-process\/address/);
      await expect(
        page.getByRole('button', { name: `Change service: currently ${serviceName}` }),
        'Checkout should show the service that was booked',
      ).toBeVisible();
      await expect(page.getByText(price).first(), 'Checkout total should match the quote price').toBeVisible();
    });

    await test.step('Fill in sender, collection and US delivery details', async () => {
      await page.getByLabel('Forename').fill('Test');
      await page.getByLabel('Surname').fill('Smoke');
      await page.getByLabel('Email Address').first().fill('qe.smoke@example.com');

      // Collection address: "Use the same details as above" is ticked by default
      await page.getByRole('combobox', { name: 'Address Search' }).first().fill('M1 1AE');
      await page.getByRole('option', { name: /M1 1AE/ }).first().click();
      await page.getByLabel('Phone Number').first().fill('07700900123');

      // US delivery address: the lookup has two levels - building first, then floor or suite
      await page.getByLabel('Contact Name').last().fill('Receiver Test');
      await page.getByRole('combobox', { name: 'Address Search' }).last().fill('350 Fifth Avenue New York');
      await page.getByRole('option', { name: /^350 5th Ave New York NY 10118$/ }).click();
      await page.getByRole('option', { name: /10118/ }).first().click();
      await expect(page.getByRole('button', { name: /Edit address Receiver Test/ })).toBeVisible();

      // International deliveries need the recipient's email and phone for customs
      await page.getByRole('textbox', { name: 'Email Address', exact: true }).last().fill('qe.receiver@example.com');
      await page.getByRole('textbox', { name: 'Phone Number', exact: true }).last().fill('2125550123');

      await page.getByRole('button', { name: 'Next Step' }).click();
      await expect(page, 'Valid address details should move to Parcel Details').toHaveURL(/order-process\/parcel/);
    });

    await test.step('Fill in customs and parcel details', async () => {
      // Export Reason ("Sold"), Quantity (1) and Country of Manufacture (UK) keep their default values
      await page.getByRole('textbox', { name: 'Description' }).fill('Paperback book, new');
      await page.getByRole('textbox', { name: 'Commodity Code' }).fill('4901990000');
      await page.getByRole('spinbutton', { name: 'Total Value' }).fill('10');
      await page.getByRole('radio', { name: /recipient will pay/i }).check();
      await page.getByRole('checkbox', { name: /terms and conditions/i }).check();
      await page.getByRole('checkbox', { name: /prohibited/i }).check();
      await page.getByRole('button', { name: 'Next Step' }).click();
    });

    await test.step('Order Summary shows the booked parcel to the USA and matching total', async () => {
      await expect(page, 'Valid parcel details should move to Order Summary').toHaveURL(/order-process\/confirm/);
      await expect(page.getByText(`being sent with ${serviceName}`)).toBeVisible();
      await expect(page.getByText(/New York, 10118, USA/)).toBeVisible();
      await expect(page.getByText('Paperback book, new')).toBeVisible();
      await expect(page.getByText('30 x 20 x 10cm')).toBeVisible();
      await expect(page.getByText(price).last(), 'Order Summary total should match the quote price').toBeVisible();
    });
  });
});