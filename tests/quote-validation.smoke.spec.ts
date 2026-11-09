import { test, expect } from '@playwright/test';
import { openHomePage } from './helpers/site';

// Invalid values for the parcel dimensions. Each one becomes its own test in the report.
// '' means the field is left empty. Values are typed key by key, as a customer would.
const invalidDimensions = ['', '-5', '0', '0.5', 'abc'];

test.describe('International quote form - dimension validation', { tag: '@smoke' }, () => {
  test.beforeEach(async ({ page }) => {
    await openHomePage(page);
    await page.getByRole('tab', { name: 'Send Internationally' }).click();
  });

  for (const value of invalidDimensions) {
    test(`rejects dimension value "${value || 'empty'}"`, async ({ page }) => {
      const dimensions = ['Length', 'Width', 'Height'].map((name) => page.getByRole('spinbutton', { name }));

      for (const field of dimensions) {
        await field.clear();
        await field.pressSequentially(value);
      }
      await page.getByRole('button', { name: 'Get a Quote' }).click();

      for (const field of dimensions) {
        await expect(field, `Field should be marked invalid for "${value || 'empty'}"`).toHaveAttribute('aria-invalid', 'true');
      }
      await expect(page, 'Invalid dimensions should not open the quote results page').not.toHaveURL(/order-process\/quote/);
    });
  }
});