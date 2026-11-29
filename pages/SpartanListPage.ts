import { expect, type Locator, type Page } from '@playwright/test';
import type { ApiGender, UiGender, UiSpartanRow } from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';
import { BasePage } from './BasePage';

export interface ListSearchCriteria {
  name?: string;
  gender?: ApiGender;
}

export class SpartanListPage extends BasePage {
  readonly addSpartanButton: Locator;
  readonly backToHomeButton: Locator;
  readonly totalBadgeButton: Locator;
  readonly filteredResultCount: Locator;
  readonly tableCaption: Locator;

  readonly nameSearchInput: Locator;
  readonly genderSearchSelect: Locator;
  readonly searchButton: Locator;
  readonly clearButton: Locator;

  readonly spartansTable: Locator;
  readonly tableHeaders: Locator;
  readonly allRows: Locator;
  readonly visibleRows: Locator;

  constructor(page: Page) {
    super(page);
    this.addSpartanButton = page.getByRole('link', { name: /Add Spartan/i });
    this.backToHomeButton = page.getByRole('link', { name: 'Back to Home' });
    this.totalBadgeButton = page.locator('#total');
    this.filteredResultCount = page.locator('#total_up_count');
    this.tableCaption = page.locator('#caption');

    // Note: #name has aria-label="name contains", which overrides <label for="name">Name:</label> in ARIA
    this.nameSearchInput = page.getByRole('textbox', { name: 'name contains' });
    this.genderSearchSelect = page.getByRole('combobox', { name: 'Gender:' });
    this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.clearButton = page.getByRole('button', { name: 'Clear', exact: true });

    this.spartansTable = page.getByRole('table');
    this.tableHeaders = this.spartansTable.getByRole('columnheader');
    this.allRows = this.spartansTable.locator('tbody tr');
    this.visibleRows = this.spartansTable.locator('tbody tr').filter({ visible: true });
  }

  async goto(): Promise<void> {
    await this.page.goto(envConfig.webPath('/spartans'), { waitUntil: 'load' });
    await expect(this.filteredResultCount).not.toHaveText('');
  }

  getRowById(id: number): Locator {
    return this.spartansTable.locator('tbody tr').filter({
      has: this.page.locator(`#view_spartan_${id}`),
    });
  }

  getVisibleRowsByName(name: string): Locator {
    return this.visibleRows.filter({ hasText: name });
  }

  getViewButton(id: number): Locator {
    return this.page.locator(`#view_spartan_${id}`);
  }

  getEditButton(id: number): Locator {
    return this.page.locator(`#edit_spartan_${id}`);
  }

  getDeleteButton(id: number): Locator {
    return this.page.locator(`#delete_spartan_${id}`);
  }

  async search(criteria: ListSearchCriteria): Promise<void> {
    if (criteria.name !== undefined) {
      await this.nameSearchInput.fill(criteria.name);
    }
    if (criteria.gender !== undefined) {
      await this.genderSearchSelect.selectOption(criteria.gender);
    }
    await this.searchButton.click();
  }

  async clearSearch(): Promise<void> {
    await this.clearButton.click();
  }

  async resetViaTotalBadge(): Promise<void> {
    await this.totalBadgeButton.click();
  }

  async clickAddSpartan(): Promise<void> {
    await this.addSpartanButton.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans/add')}`);
  }

  async clickBackToHome(): Promise<void> {
    await this.backToHomeButton.click();
    await this.page.waitForURL(`**${envConfig.webPath('/home')}`);
  }

  async openViewSpartan(id: number): Promise<void> {
    await this.getViewButton(id).click();
    await this.page.waitForURL(`**${envConfig.webPath(`/spartans/${id}`)}`);
  }

  async openEditSpartan(id: number): Promise<void> {
    await this.getEditButton(id).click();
    await this.page.waitForURL(`**${envConfig.webPath(`/spartans/edit/${id}`)}`);
  }

  /**
   * Note: UI delete link triggers an immediate HTTP GET without a confirmation modal.
   */
  async deleteSpartan(id: number): Promise<void> {
    await this.getDeleteButton(id).click();
    await this.page.waitForLoadState('load');
  }

  async getVisibleRowCount(): Promise<number> {
    return this.visibleRows.count();
  }

  async getFilteredCountNumber(): Promise<number> {
    const text = (await this.filteredResultCount.innerText()).trim();
    return Number(text);
  }

  async getTotalBadgeNumber(): Promise<number> {
    const text = (await this.totalBadgeButton.innerText()).trim();
    const match = text.match(/Total:\s*(\d+)/i);
    if (!match) {
      throw new Error(`Unable to parse total count from badge text: "${text}"`);
    }
    return Number(match[1]);
  }

  async readRowData(id: number): Promise<UiSpartanRow> {
    const row = this.getRowById(id);
    const cells = row.getByRole('cell');
    const idText = (await cells.nth(0).innerText()).trim();
    const name = (await cells.nth(1).innerText()).trim();
    const phone = (await cells.nth(2).innerText()).trim();
    const gender = (await cells.nth(3).innerText()).trim() as UiGender;

    return {
      id: Number(idText),
      name,
      phone,
      gender,
    };
  }

  async findSpartanIdByUniqueName(uniqueName: string): Promise<number> {
    await this.clearSearch();
    await this.search({ name: uniqueName });
    await expect(this.visibleRows).toHaveCount(1);
    const idText = (await this.visibleRows.first().getByRole('cell').nth(0).innerText()).trim();
    return Number(idText);
  }
}
