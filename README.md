# Quality Engineer assessment - starter repository

Playwright is installed and configured to run against the live site
(`https://www.parcel2go.com/`). There is one example test in `tests/`.

## Prerequisites

- Node.js 20 or later
- Git, with access to push to this repository

## Run the tests locally

```bash
npm ci
npx playwright install --with-deps chromium
npm test
```

Open the HTML report from the last run:

```bash
npm run report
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
| `.github/workflows/playwright.yml` | GitHub Actions workflow (empty) |

## Scope

Tests run against the live site, so keep them to public pages that don't need you to sign in. Automated sign-in may be blocked by the site's security rules. Do not book or pay for anything.

Environment check - Magda
