import type { Locator, Page } from '@playwright/test';
import type { ApiGender, SpartanPayload, UiGender } from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';
import { UiHelpers } from '@utilities/uiHelpers';
import { BasePage } from './BasePage';

export interface SpartanFormInput {
  name?: string;
  gender?: ApiGender | UiGender;
  phone?: string;
}

export class AddSpartanPage extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly genderSelect: Locator;
  readonly phoneInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly backToListLink: Locator;
  readonly backToHomeLink: Locator;
  readonly validationErrors: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Add Spartan' });
    this.nameInput = page.getByLabel('Name:');
    this.genderSelect = page.getByLabel('Gender:');
    // Add page uses "Phone" label without colon or "Number"
    this.phoneInput = page.getByLabel('Phone', { exact: true });
    this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    this.cancelButton = page.getByRole('button', { name: 'Cancel', exact: true });
    this.backToListLink = page.getByRole('link', { name: 'Back to the List' });
    this.backToHomeLink = page.getByRole('link', { name: 'Back to Home' });
    this.validationErrors = page.locator('div.invalid-feedback li');
  }

  async goto(): Promise<void> {
    await this.navigateTo(envConfig.webPath('/spartans/add'));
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
    await this.saveButton.click();
    await this.page.waitForLoadState('load');
  }

  async createSpartan(payload: SpartanPayload): Promise<void> {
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
