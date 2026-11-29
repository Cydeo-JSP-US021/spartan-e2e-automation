import { test, expect } from '@fixtures/testFixtures';

/**
 * Seed test for live agentic exploration, generation, and self-healing with `playwright-cli`.
 * Usage:
 *   PLAYWRIGHT_HTML_OPEN=never npx playwright test --project=seed --debug=cli
 *   playwright-cli attach tw-XXXX
 */
test('seed Spartan application home state', async ({ homePage }) => {
  await homePage.goto();
  await expect(homePage.homeHeading).toBeVisible();
});
