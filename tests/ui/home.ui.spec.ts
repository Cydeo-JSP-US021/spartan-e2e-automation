import { test, expect } from '@fixtures/testFixtures';

test.describe('Spartan Home Page — Navigation & Shell @ui', () => {
  test('Root URL and /web/v2/home render Spartan Home page cleanly @smoke', async ({
    homePage,
  }) => {
    await homePage.goto(true);

    expect(await homePage.getPageTitle()).toBe('Spartan Home');
    await expect(homePage.navbarBrand).toContainText('Spartan Home Page');
    await expect(homePage.homeHeading).toBeVisible();
    await expect(homePage.webDataLink).toBeVisible();
    await expect(homePage.addSpartanLink).toBeVisible();
    await expect(homePage.apiDocLink).toBeVisible();
    await expect(homePage.heroImage).toBeVisible();
    await expect(homePage.footer).toContainText('A Spartan will never give up!');
    await expect(homePage.footer).toContainText('CYDEO');
  });

  test('Web Data link navigates to Spartan List page', async ({ homePage, spartanListPage }) => {
    await homePage.goto();
    await homePage.openWebData();

    expect(await spartanListPage.getPageTitle()).toBe('All Spartan');
    await expect(spartanListPage.spartansTable).toBeVisible();
  });

  test('Add Spartan link navigates to Add New Spartan page', async ({
    homePage,
    addSpartanPage,
  }) => {
    await homePage.goto();
    await homePage.openAddSpartan();

    expect(await addSpartanPage.getPageTitle()).toBe('Add New Spartan');
    await expect(addSpartanPage.heading).toBeVisible();
  });

  test('API Doc link opens Swagger UI in a new browser tab', async ({ homePage }) => {
    await homePage.goto();
    const swaggerPage = await homePage.openApiDocInNewTab();

    try {
      await expect(swaggerPage).toHaveURL(/\/swagger-ui\/index\.html/);
      await expect(swaggerPage.getByRole('heading', { name: /Spartan Rest API/i })).toBeVisible();
    } finally {
      await swaggerPage.close();
    }
  });
});
