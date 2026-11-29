import type { ApiGender, UiGender } from '@models/spartan.types';

export class UiHelpers {
  static toUiGender(gender: ApiGender): UiGender {
    return gender.toUpperCase() as UiGender;
  }

  static toApiGender(gender: UiGender | ApiGender): ApiGender {
    return gender.toUpperCase() === 'FEMALE' ? 'Female' : 'Male';
  }

  static extractSpartanIdFromUrl(url: string): number {
    const match = url.match(/\/web\/v2\/spartans\/(?:edit\/|update\/|delete\/)?(\d+)(?:[/?#]|$)/);
    if (!match) {
      throw new Error(`Unable to extract Spartan ID from URL: ${url}`);
    }
    return Number(match[1]);
  }
}
