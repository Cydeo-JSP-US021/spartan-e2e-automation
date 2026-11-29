import type { Locator, Page } from '@playwright/test';
import type { SpartanPayload } from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';
import { UiHelpers } from '@utilities/uiHelpers';
import type { SpartanFormInput } from './AddSpartanPage';
import { BasePage } from './BasePage';

export class EditSpartanPage extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly genderSelect: Locator;
  readonly phoneInput: Locator;
  readonly updateButton: Locator;
  readonly cancelButton: Locator;
  readonly backToListLink: Locator;
  readonly backToHomeLink: Locator;
  readonly validationErrors: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Edit Spartan' });
    this.nameInput = page.getByLabel('Name:');
    this.genderSelect = page.getByLabel('Gender:');
    this.phoneInput = page.getByLabel('Phone Number:');
    this.updateButton = page.getByRole('button', { name: 'Update', exact: true });
    this.cancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.backToListLink = page.getByRole('link', { name: 'Back to the List' });
    this.backToHomeLink = page.getByRole('link', { name: 'Back to Home' });
    this.validationErrors = page.locator('div.invalid-feedback li');
  }

  async goto(id: number): Promise<void> {
    await this.navigateTo(envConfig.webPath(`/spartans/edit/${id}`));
  }

  getFieldValidationErrors(fieldId: 'name' | 'genderSelect' | 'phone'): Locator {
    return this.page.locator(`#${fieldId} ~ div.invalid-feedback li`);
  }

  async fillForm(data: SpartanFormInput): Promise<void> {
    if (data.name !== undefined) {
      await this.nameInput.fill(data.name);
    }
    if (data.gender !== undefined) {
      const uiGender =
        data.gender === 'MALE' || data.gender === 'FEMALE'
          ? data.gender
          : UiHelpers.toUiGender(data.gender);
      await this.genderSelect.selectOption(uiGender);
    }
    if (data.phone !== undefined) {
      await this.phoneInput.fill(data.phone);
    }
  }

  async submit(): Promise<void> {
    await this.updateButton.click();
    await this.page.waitForLoadState('load');
  }

  async updateSpartan(payload: SpartanPayload): Promise<void> {
    await this.fillForm(payload);
    await this.submit();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans')}`);
  }

  async goBackToList(): Promise<void> {
    await this.backToListLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans')}`);
  }

  async goBackToHome(): Promise<void> {
    await this.backToHomeLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/home')}`);
  }

  async getValidationErrorMessages(): Promise<string[]> {
    const texts = await this.validationErrors.allInnerTexts();
    return texts.map((item) => item.trim());
  }
}
