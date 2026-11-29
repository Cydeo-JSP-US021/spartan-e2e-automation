import type { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  protected readonly page: Page;
  readonly navbarBrand: Locator;
  readonly footer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.navbarBrand = page.getByRole('navigation').getByRole('link').first();
    this.footer = page.getByRole('contentinfo');
  }

  protected async navigateTo(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  async clickNavbarBrand(): Promise<void> {
    await this.navbarBrand.click();
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }
}
