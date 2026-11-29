import type { Locator, Page } from '@playwright/test';
import type { UiGender } from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';
import { BasePage } from './BasePage';

export interface DisplayedSpartanDetails {
  name: string;
  gender: UiGender;
  phone: string;
}

export class ViewSpartanPage extends BasePage {
  readonly heading: Locator;
  readonly nameField: Locator;
  readonly genderField: Locator;
  readonly phoneField: Locator;
  readonly backToListLink: Locator;
  readonly backToHomeLink: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Spartan Details' });
    // View page renders values inside readonly <input> elements
    this.nameField = page.getByLabel('Name:');
    this.genderField = page.getByLabel('Gender:');
    this.phoneField = page.getByLabel('Phone Number:');
    this.backToListLink = page.getByRole('link', { name: 'Back to the List' });
    this.backToHomeLink = page.getByRole('link', { name: 'Back to Home' });
  }

  async goto(id: number): Promise<void> {
    await this.navigateTo(envConfig.webPath(`/spartans/${id}`));
  }

  async getDisplayedDetails(): Promise<DisplayedSpartanDetails> {
    return {
      name: (await this.nameField.inputValue()).trim(),
      gender: (await this.genderField.inputValue()).trim() as UiGender,
      phone: (await this.phoneField.inputValue()).trim(),
    };
  }

  async goBackToList(): Promise<void> {
    await this.backToListLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/spartans')}`);
  }

  async goBackToHome(): Promise<void> {
    await this.backToHomeLink.click();
    await this.page.waitForURL(`**${envConfig.webPath('/home')}`);
  }
}
