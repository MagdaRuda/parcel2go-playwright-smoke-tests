# Smoke test suite - approach note

## What I tested and why
I explored the live site first, then automated the journeys that matter most for revenue:

- **Domestic order journey (UK to UK)** - quote, book the first service, address and parcel details, Order Summary. This is the most common path to purchase.
- **International order journey (UK to USA)** - same flow plus recipient contact, a two-level US address lookup and customs details. More steps and higher order values, so failures cost more.
- **Quote form validation** - empty, negative, zero, below-1 and non-numeric dimensions are rejected. Stops bad data reaching quotes and couriers.
- **Accessibility (stretch)** - axe checks that every quote form field and button has a name screen readers can read, on both tabs.

Tests stop at Order Summary: no sign-in, no terms accepted, no payment. Only fictitious test data is used. All tests are tagged `@smoke` and run in GitHub Actions on every push, with an HTML report (screenshots and traces on failure) uploaded as an artifact.

## How I know the tests are reliable
- Ran the full suite repeatedly, locally and in CI: all green, 0 flaky.
- No fixed waits. Tests wait for real page states (URL, visible elements).
- Assertions avoid things that change daily: no hard-coded couriers, prices or dates. The test books the first service and checks that its name and price stay the same from quote to Order Summary.
- Each test starts in a fresh browser (empty basket). The cookie banner is declined automatically whenever it appears; it shows on my machine (UK) but not on GitHub's runners.
- Different couriers ask for different fields (e.g. Royal Mail needs the recipient's email); the test handles this.
- I proved the tests can fail: with a valid value, the validation test fails with "Field should be marked invalid... Received: false". Every assertion has a plain-English message.

## Findings from exploratory testing
- Invalid dimensions are shown only by a red border, with no error text (an accessibility gap).
- The quote tabs reference panels that don't exist (`aria-controls`). Kept as a documented known-issue test (`test.fail`), so the suite stays green and flags when it's fixed.
- `0.005` typed into a dimension became `5`; decimals are truncated without warning (`12.7` becomes `12`). Needs manual confirmation.
- The international prohibited-items declaration appeared pre-ticked.

## What I would do next with more time
- Run the suite on a schedule (e.g. every 15 minutes) as production monitoring, alerting on two consecutive failures of a journey test, or on a quote-to-checkout price mismatch.
- Add a page object per checkout step, so developers can reuse steps in their own feature tests.
- Widen the accessibility checks (colour contrast, whole page) once the known issues are triaged.
- Agree with the team on cleaning up test baskets on the live site, or a test flag to exclude them from analytics.
- Cover Multiple Parcels and other destinations.

## How I used AI and checked its output
I used Claude in the Chrome side panel throughout: to plan the time, explore the live site, draft the README, and write and debug the tests. I checked its output by:
- running every test locally and in CI before trusting it,
- reading traces and screenshots when tests failed (e.g. I found the cookie banner timeout myself in the trace and proposed `addLocatorHandler`),
- making it prove a test could fail, not just pass,
- questioning findings based on a single observation, and labelling them "needs confirmation".
The AI could not see the cookie banner from its location and pasted content sometimes went to the wrong file; both were caught by running the tests myself.