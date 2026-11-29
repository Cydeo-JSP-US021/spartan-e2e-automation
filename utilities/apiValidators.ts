import { expect } from '@playwright/test';
import type { ExceptionWrapper, ResponseWrapper, Spartan } from '@models/spartan.types';

const PHONE_REGEX = /^\d{10,13}$/;
const ISO_LOCAL_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/;

export class ApiValidators {
  static assertValidSpartan(spartan: unknown): asserts spartan is Spartan {
    expect(spartan, 'Spartan object should be defined').toBeTruthy();
    const record = spartan as Record<string, unknown>;

    expect(typeof record.id, 'Spartan.id should be a number').toBe('number');
    expect(Number.isInteger(record.id), 'Spartan.id should be an integer').toBe(true);
    expect(record.id as number, 'Spartan.id should be positive').toBeGreaterThan(0);

    expect(typeof record.name, 'Spartan.name should be a string').toBe('string');
    expect(
      (record.name as string).trim().length,
      'Spartan.name should not be empty',
    ).toBeGreaterThan(0);

    expect(['Male', 'Female'], 'Spartan.gender should be Male or Female').toContain(record.gender);

    expect(typeof record.phone, 'Spartan.phone must be a string').toBe('string');
    expect(record.phone as string, 'Spartan.phone must match 10-13 digits').toMatch(PHONE_REGEX);
  }

  static assertResponseWrapper<T>(
    body: ResponseWrapper<T>,
    expectedMessage: string,
    expectedTotalElement?: number,
  ): void {
    expect(body.message).toBe(expectedMessage);
    if (expectedTotalElement !== undefined) {
      expect(body.totalElement).toBe(expectedTotalElement);
    }
  }

  static assertExceptionWrapper(
    body: ExceptionWrapper,
    expectedHttpStatus: string,
    expectedMessage?: string | RegExp,
  ): void {
    expect(body.httpStatus).toBe(expectedHttpStatus);
    expect(body.localDateTime).toMatch(ISO_LOCAL_DATETIME_REGEX);
    if (expectedMessage instanceof RegExp) {
      expect(body.message).toMatch(expectedMessage);
    } else if (expectedMessage !== undefined) {
      expect(body.message).toBe(expectedMessage);
    } else {
      expect(body.message.length).toBeGreaterThan(0);
    }
  }

  static assertValidationError(
    body: ExceptionWrapper,
    expectedField: string,
    expectedReason: string | RegExp,
  ): void {
    expect(body.validationExceptions, 'validationExceptions should be present').toBeDefined();
    expect(Array.isArray(body.validationExceptions)).toBe(true);
    expect(body.errorCount).toBe(body.validationExceptions!.length);

    const matching = body.validationExceptions!.find((item) => item.errorField === expectedField);
    expect(
      matching,
      `Expected validation error for field "${expectedField}", got: ${JSON.stringify(body.validationExceptions)}`,
    ).toBeDefined();

    if (expectedReason instanceof RegExp) {
      expect(matching!.reason).toMatch(expectedReason);
    } else {
      expect(matching!.reason).toBe(expectedReason);
    }
  }
}
