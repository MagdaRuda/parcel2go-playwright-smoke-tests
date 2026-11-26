# Parcel2Go - Smoke Tests

Playwright (TypeScript) smoke tests for the key customer journeys on the live Parcel2Go site, run automatically in GitHub Actions on every push.

## My contribution

I designed and built this test suite from the starter repository, which contained Playwright and a single example test.

- **Test strategy:** I chose the scenarios by risk and customer impact and prioritised them P1 and P2. The P1 tests cover the domestic and international order journeys. The P2 tests cover input validation and accessibility.
- **End-to-end journeys:** I wrote `domestic.smoke.spec.ts` (UK to UK) and `international.smoke.spec.ts` (UK to USA, including customs details). Each one runs from quote to booking to Order Summary, and checks that the courier and price stay consistent across every step.
- **Data-driven validation:** `quote-validation.smoke.spec.ts` runs one test against five invalid dimension values (empty, -5, 0, 0.5, abc).
- **Accessibility checks:** `accessibility.spec.ts` uses axe to check that quote form fields and buttons on both tabs have names screen readers can read.
- **Known issue handling:** I documented a real `aria-controls` bug with `test.fail()`, so it is flagged automatically when fixed and does not turn CI red.
- **Safe testing on a live site:** I used only fictitious test data and stopped every journey at Order Summary, with no sign-in, accepted terms or payment.
- **Reliable tests:** I avoided checking things that change often on the live site (delivery dates, specific couriers and prices, upsells), and made each test independent with a fresh browser and cookie banner handling.
- **CI:** I set up the GitHub Actions workflow to run the suite on every push and upload the HTML report, with traces and screenshots for failures, as a downloadable artifact.
- **Exploratory testing:** I recorded my manual findings (see "Known observations" below) separately from the automated checks.

## Smoke tests

**Site:** https://www.parcel2go.com/ (live)

**Scope:** happy paths for the domestic and international order journeys, stopping at Order Summary, plus input validation on the international quote form. No sign-in, no terms accepted, no payment.

**Tag:** all tests are tagged `@smoke`.

**Test data:** fictitious only (names such as "Test Smoke", `@example.com` emails, test phone numbers 07700 900123 / 212 555 0123).

**Isolation:** each test starts in a fresh browser, so the basket is always empty at the start, and the cookie banner is dismissed if it appears.

| Priority | Scenario | Expected result | Why |
|---|---|---|---|
| P1 | Domestic: get a quote from the homepage (UK Mainland, less than 1 metre, 1 kg) | Quote results page loads and lists services with prices and at least one "Book" button | Getting a quote is the entry point for nearly every customer. If it breaks, no orders can be placed. |
| P1 | Domestic: book the first service from the quote results | Checkout opens on "Address Details". The chosen courier and price show in the Order Breakdown and match the quote. | Proves the quote hands over to checkout correctly. A price or service mismatch means lost revenue and lost customer trust. |
| P1 | Domestic: complete address and parcel details with test data, continue to Order Summary | Order Summary shows the chosen courier, entered addresses, parcel details and a total matching the checkout breakdown | Covers the full path to purchase, which has the most steps and the most risk. Stops at Order Summary because this is the live site. |
| P1 | International: UK Mainland to USA (1 kg, 30x20x10 cm), book the first service, complete address and customs details, continue to Order Summary | Quote lists services. US address, recipient contact and customs details (description, commodity code, value) are accepted. Order Summary shows one item with the chosen courier, the US delivery address, the parcel contents and dimensions, and a total matching the quote price. | International orders have extra steps (customs, recipient contact, duties) and cost more, so failures are more costly. |
| P2 | International quote form: dimension validation (values: empty, -5, 0, 0.5, abc) | Each invalid field is marked invalid (`aria-invalid="true"`) and the quote is not submitted (page stays on the homepage) | Stops bad data reaching quotes and couriers. Fast to run and independent of the checkout flow. |
| P2 | Accessibility: quote form fields and buttons on both tabs have names screen readers can read (axe, label and ARIA rules) | No accessibility violations reported for the quote form | Customers using screen readers must be able to get a quote. Catches a removed label or broken ARIA early. |
| Known issue | Quote tabs point to panels that don't exist (`aria-controls`) | Marked `test.fail()`: expected to fail today, flagged automatically when fixed | Documents a real accessibility bug without making CI red |

## Prerequisites

- Node.js 20 or later
- Git, with access to push to this repository

## How to run

```bash
npm ci
npx playwright install --with-deps chromium
npx playwright test --grep @smoke
npx playwright show-report
```

Run only the accessibility checks:

```bash
npx playwright test --grep "@a11y"
```

Run with a visible browser:

```bash
npm run test:headed
```

To point the tests at a different environment, set `BASE_URL`:

```bash
BASE_URL=https://example.test/ npm test
```

## Project layout

| Path | Purpose |
| --- | --- |
| `playwright.config.ts` | Playwright configuration (base URL, browser, reporter) |
| `tests/` | Test files (`*.spec.ts`) |
| `.github/workflows/playwright.yml` | GitHub Actions workflow that runs the smoke suite on every push |

## CI

The smoke suite runs in GitHub Actions on every push. Results appear on the workflow run page, and the HTML report (with traces and screenshots for failures) is uploaded as a downloadable artifact.

## What the tests deliberately do not check

These change often on the live site and would make tests flaky:

- delivery dates and collection cut-off times
- specific couriers or prices on the quote page (the tests book the first service and compare prices across steps instead)
- upsell offers and the charity round-up

## Known observations from exploratory testing

- Invalid dimensions are shown only with a red border (`aria-invalid`). There is no error text, which is an accessibility gap.
- Typing `0.005` into a dimension field was seen to become `5` without a warning. This needs manual confirmation before it is raised as a bug.
- Decimal dimensions are truncated without a warning (for example `12.7` becomes `12`).
- The prohibited-items declaration on the international Parcel Details step appeared already ticked. Worth checking whether this is the intended default.