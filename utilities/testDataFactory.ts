import { faker } from '@faker-js/faker';
import type { ApiGender, SpartanPayload } from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';

export type ValidPhoneLength = 10 | 11 | 12 | 13;

export class TestDataFactory {
  /**
   * Generates a unique, traceable Spartan name safe for UI search & parallel execution.
   */
  static buildUniqueName(tag?: string): string {
    const cleanFirst = faker.person.firstName().replace(/[^A-Za-z]/g, '');
    const cleanLast = faker.person.lastName().replace(/[^A-Za-z]/g, '');
    const uniqueToken = faker.string.alphanumeric({ length: 6, casing: 'upper' });
    const segment = tag ? `${envConfig.testDataPrefix}_${tag}` : envConfig.testDataPrefix;
    return `${segment}_${uniqueToken} ${cleanFirst} ${cleanLast}`;
  }

  /**
   * Generates a valid 10–13 digit string phone number (API regex: ^\d{10,13}$).
   */
  static buildPhone(length: ValidPhoneLength = 10, options?: { leadingZero?: boolean }): string {
    if (options?.leadingZero) {
      return `0${faker.string.numeric({ length: length - 1 })}`;
    }
    return faker.string.numeric({ length, allowLeadingZeros: false });
  }

  static buildGender(): ApiGender {
    return faker.helpers.arrayElement<ApiGender>(['Male', 'Female']);
  }

  static oppositeGender(gender: ApiGender): ApiGender {
    return gender === 'Male' ? 'Female' : 'Male';
  }

  /**
   * Creates a valid, isolated Spartan payload using Faker.
   */
  static buildSpartan(overrides: Partial<SpartanPayload> = {}, tag?: string): SpartanPayload {
    return {
      name: overrides.name ?? this.buildUniqueName(tag),
      gender: overrides.gender ?? this.buildGender(),
      phone: overrides.phone ?? this.buildPhone(10),
    };
  }

  /**
   * Creates a valid Spartan whose phone begins with '0' to verify string preservation.
   */
  static buildSpartanWithLeadingZeroPhone(
    overrides: Partial<SpartanPayload> = {},
    tag = 'ZERO',
  ): SpartanPayload {
    return this.buildSpartan(
      {
        phone: this.buildPhone(10, { leadingZero: true }),
        ...overrides,
      },
      tag,
    );
  }

  static buildNonExistentId(): number {
    return 999_999_999;
  }

  static buildNonExistentName(): string {
    return `NON_EXISTENT_${faker.string.alphanumeric({ length: 12, casing: 'upper' })}`;
  }

  static buildInvalidPayloads() {
    const valid = this.buildSpartan({}, 'NEG');
    return {
      emptyAll: { name: '', gender: '', phone: '' },
      blankName: { ...valid, name: '   ' },
      missingName: { gender: valid.gender, phone: valid.phone },
      missingGender: { name: valid.name, phone: valid.phone },
      invalidGender: { ...valid, gender: 'Unknown' },
      shortPhone9Digits: { ...valid, phone: faker.string.numeric({ length: 9 }) },
      longPhone14Digits: { ...valid, phone: faker.string.numeric({ length: 14 }) },
      alphanumericPhone: { ...valid, phone: '12345ABCDE' },
      formattedPhoneWithDashes: { ...valid, phone: '123-456-7890' },
    };
  }
}
