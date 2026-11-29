import type { Locator, Page } from '@playwright/test';
import { envConfig } from '@utilities/envConfig';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly homeHeading: Locator;
  readonly webDataLink: Locator;
  readonly addSpartanLink: Locator;
  readonly apiDocLink: Locator;
  readonly heroImage: Locator;

  constructor(page: Page) {
    super(page);
    this.homeHeading = page.getByRole('heading', { level: 1, name: /Home/i });
    this.webDataLink = page.getByRole('link', { name: /Web Data/i });
    this.addSpartanLink = page.getByRole('link', { name: /Add Spartan/i });
    this.apiDocLink = page.getByRole('link', { name: /API Doc/i });
    this.heroImage = page.getByRole('img', { name: 'logo' });
  }

  async goto(useRoot = false): Promise<void> {
    await this.navigateTo(useRoot ? '/' : envConfig.webPath('/home'));
  }

  async openWebData(): Promise<void> {
    await this.webDataLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans')}`);
  }

  async openAddSpartan(): Promise<void> {
    await this.addSpartanLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans/add')}`);
  }

  async openApiDocInNewTab(): Promise<Page> {
    const [swaggerPage] = await Promise.all([
      this.page.context().waitForEvent('page'),
      this.apiDocLink.click(),
    ]);
    await swaggerPage.waitForLoadState('domcontentloaded');
    return swaggerPage;
  }
}
