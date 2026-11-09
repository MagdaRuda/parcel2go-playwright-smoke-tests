import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openHomePage } from './helpers/site';

// axe rules that check screen readers can name and understand each control
// (labels on fields, names on buttons, and valid ARIA attributes)
const LABEL_AND_ARIA_RULES = [
  'label',
  'button-name',
  'input-button-name',
  'select-name',
  'aria-input-field-name',
  'aria-valid-attr',
  'aria-valid-attr-value',
  'aria-allowed-attr',
  'aria-required-attr',
  'aria-roles',
];

/** Turns axe results into a short, readable list for the failure message */
function describe(violations: { id: string; help: string; nodes: { target: unknown[] }[] }[]) {
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`).join('\n');
}

test.describe('Home page quote form - accessibility', { tag: ['@smoke', '@a11y'] }, () => {
  test.beforeEach(async ({ page }) => {
    await openHomePage(page);
  });

  for (const tab of ['Send UK to UK', 'Send Internationally']) {
    test(`"${tab}" form: every field and button has a name screen readers can read`, async ({ page }) => {
      await page.getByRole('tab', { name: tab }).click();

      const results = await new AxeBuilder({ page }).include('form').withRules(LABEL_AND_ARIA_RULES).analyze();

      expect(results.violations, `Accessibility problems found:\n${describe(results.violations)}`).toEqual([]);
    });
  }

  test('quote tabs point to a real panel (aria-controls) - known issue', async ({ page }) => {
    // KNOWN ISSUE: each tab says aria-controls="panel-id-N", but no element with that id exists,
    // so screen readers cannot link a tab to its form. Marked as expected to fail:
    // the suite stays green, and Playwright reports it if the site gets fixed.
    test.fail();

    const tabs = page.getByRole('tab');
    await expect(tabs.first()).toBeVisible();
    for (const tab of await tabs.all()) {
      const panelId = await tab.getAttribute('aria-controls');
      await expect(page.locator(`[id="${panelId}"]`), `Tab "${await tab.innerText()}" points to missing panel "${panelId}"`).toHaveCount(1, { timeout: 2_000 });
    }
  });
});