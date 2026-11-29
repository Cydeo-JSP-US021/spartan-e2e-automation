import { test, expect } from '@fixtures/testFixtures';
import { TestDataFactory } from '@utilities/index';

test.describe('Web Data List — Client-Side Search & Filter @ui', () => {
  test('renders table headers, total badge, and synchronized filtered count @smoke', async ({
    spartanListPage,
  }) => {
    await spartanListPage.goto();

    expect(await spartanListPage.getPageTitle()).toBe('All Spartan');
    await expect(spartanListPage.tableHeaders).toHaveText([
      'ID',
      'Name',
      'Phone',
      'Gender',
      'View',
      'Edit',
      'Delete',
    ]);

    const total = await spartanListPage.getTotalBadgeNumber();
    const filtered = await spartanListPage.getFilteredCountNumber();
    expect(total).toBeGreaterThan(0);
    expect(filtered).toBe(total);
    await expect(spartanListPage.tableCaption).toHaveText(`Total returned : ${total}`);
  });

  test('filters by name and gender client-side with zero network calls, then clears cleanly @smoke', async ({
    page,
    spartanApi,
    spartanListPage,
    cleanupTracker,
  }) => {
    const sharedToken = TestDataFactory.buildUniqueName('UISRCH').split(' ')[0];

    const male = await spartanApi.createSpartanOrThrow(
      TestDataFactory.buildSpartan({ name: `${sharedToken} Leonidas`, gender: 'Male' }),
    );
    cleanupTracker.track(male.id);

    const female = await spartanApi.createSpartanOrThrow(
      TestDataFactory.buildSpartan({ name: `${sharedToken} Gorgo`, gender: 'Female' }),
    );
    cleanupTracker.track(female.id);

    await spartanListPage.goto();
    const initialTotal = await spartanListPage.getTotalBadgeNumber();
    const listUrl = page.url();

    // Monitor network activity during client-side filtering
    let networkRequestsDuringFilter = 0;
    const onRequest = () => {
      networkRequestsDuringFilter += 1;
    };
    page.on('request', onRequest);

    try {
      // Filter by shared name token → both rows visible
      await spartanListPage.search({ name: sharedToken });
      await expect(spartanListPage.visibleRows).toHaveCount(2);
      await expect(spartanListPage.filteredResultCount).toHaveText('2');
      await expect(spartanListPage.tableCaption).toHaveText('Total returned : 2');
      expect(page.url()).toBe(listUrl);

      // Narrow down by gender = Female → 1 visible row
      await spartanListPage.search({ gender: 'Female' });
      await expect(spartanListPage.visibleRows).toHaveCount(1);
      await expect(spartanListPage.getRowById(female.id)).toBeVisible();
      await expect(spartanListPage.getRowById(male.id)).toBeHidden();
      await expect(spartanListPage.filteredResultCount).toHaveText('1');

      // Clear button restores all rows and resets inputs
      await spartanListPage.clearSearch();
      await expect(spartanListPage.nameSearchInput).toHaveValue('');
      await expect(spartanListPage.filteredResultCount).toHaveText(String(initialTotal));

      // Verify zero network requests occurred during all filter/clear interactions
      expect(networkRequestsDuringFilter).toBe(0);
    } finally {
      page.off('request', onRequest);
    }
  });

  test('shows zero visible rows on non-matching search and resets via Total badge', async ({
    spartanListPage,
  }) => {
    await spartanListPage.goto();
    const initialTotal = await spartanListPage.getTotalBadgeNumber();

    await spartanListPage.search({ name: TestDataFactory.buildNonExistentName() });

    await expect(spartanListPage.visibleRows).toHaveCount(0);
    await expect(spartanListPage.filteredResultCount).toHaveText('0');
    await expect(spartanListPage.tableCaption).toHaveText('Total returned : 0');

    // Clicking the Total badge also calls reset()
    await spartanListPage.resetViaTotalBadge();
    await expect(spartanListPage.filteredResultCount).toHaveText(String(initialTotal));
  });
});
