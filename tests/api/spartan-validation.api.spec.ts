import { test, expect } from '@fixtures/testFixtures';
import type { ExceptionWrapper, ResponseWrapper, Spartan } from '@models/spartan.types';
import { ApiValidators, TestDataFactory } from '@utilities/index';

test.describe('Spartan REST API — Input Validation & Boundary Tests @api @negative', () => {
  test('POST /api/v2/spartans rejects blank name with 400 BAD_REQUEST', async ({ spartanApi }) => {
    const invalid = TestDataFactory.buildInvalidPayloads().blankName;
    const { response, body } = await spartanApi.createSpartan(invalid);

    expect(response.status()).toBe(400);
    const err = body as ExceptionWrapper;
    ApiValidators.assertExceptionWrapper(err, 'BAD_REQUEST');
    ApiValidators.assertValidationError(err, 'name', 'The name is required.');
  });

  test('POST /api/v2/spartans rejects missing gender with 400 BAD_REQUEST', async ({
    spartanApi,
  }) => {
    const invalid = TestDataFactory.buildInvalidPayloads().missingGender;
    const { response, body } = await spartanApi.createSpartan(invalid);

    expect(response.status()).toBe(400);
    const err = body as ExceptionWrapper;
    ApiValidators.assertExceptionWrapper(err, 'BAD_REQUEST');
    ApiValidators.assertValidationError(
      err,
      'gender',
      "The gender is required, and can only have 'Male' or 'Female' values.",
    );
  });

  test('POST /api/v2/spartans rejects unrecognized gender enum string (backend quirk: 500)', async ({
    spartanApi,
  }, testInfo) => {
    testInfo.annotations.push({
      type: 'backend-quirk',
      description:
        'Unrecognized gender strings fail Jackson enum deserialization before Bean Validation, returning 500 INTERNAL_SERVER_ERROR instead of 400.',
    });

    const invalid = TestDataFactory.buildInvalidPayloads().invalidGender;
    const { response, body } = await spartanApi.createSpartan(invalid);

    expect(response.status()).toBe(500);
    ApiValidators.assertExceptionWrapper(
      body as ExceptionWrapper,
      'INTERNAL_SERVER_ERROR',
      'Action failed: An error occurred!',
    );
  });

  const invalidPhoneCases = [
    {
      label: '9 digits (below min)',
      getPayload: () => TestDataFactory.buildInvalidPayloads().shortPhone9Digits,
    },
    {
      label: '14 digits (above max)',
      getPayload: () => TestDataFactory.buildInvalidPayloads().longPhone14Digits,
    },
    {
      label: 'alphanumeric characters',
      getPayload: () => TestDataFactory.buildInvalidPayloads().alphanumericPhone,
    },
    {
      label: 'hyphenated phone format',
      getPayload: () => TestDataFactory.buildInvalidPayloads().formattedPhoneWithDashes,
    },
  ];

  for (const testCase of invalidPhoneCases) {
    test(`POST /api/v2/spartans rejects phone with ${testCase.label}`, async ({ spartanApi }) => {
      const { response, body } = await spartanApi.createSpartan(testCase.getPayload());

      expect(response.status()).toBe(400);
      const err = body as ExceptionWrapper;
      ApiValidators.assertExceptionWrapper(err, 'BAD_REQUEST');
      ApiValidators.assertValidationError(
        err,
        'phone',
        'The phone number should be 10 to 13 characters long, and can only include digits.',
      );
    });
  }

  test('PUT /api/v2/spartans/{id} rejects invalid payload and leaves existing Spartan unchanged', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const invalid = TestDataFactory.buildInvalidPayloads().shortPhone9Digits;
    const { response, body } = await spartanApi.updateSpartan(seededSpartan.id, invalid);

    expect(response.status()).toBe(400);
    ApiValidators.assertExceptionWrapper(body as ExceptionWrapper, 'BAD_REQUEST');

    // Verify record was NOT corrupted
    const fetched = await spartanApi.getSpartanById(seededSpartan.id);
    expect(fetched.response.status()).toBe(200);
    expect((fetched.body as ResponseWrapper<Spartan>).data).toEqual(seededSpartan);
  });

  test('PATCH /api/v2/spartans/{id} rejects invalid phone and leaves existing Spartan unchanged', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const { response, body } = await spartanApi.patchSpartan(seededSpartan.id, {
      phone: '12345',
    });

    expect(response.status()).toBe(400);
    ApiValidators.assertExceptionWrapper(body as ExceptionWrapper, 'BAD_REQUEST');

    const fetched = await spartanApi.getSpartanById(seededSpartan.id);
    expect(fetched.response.status()).toBe(200);
    expect((fetched.body as ResponseWrapper<Spartan>).data).toEqual(seededSpartan);
  });
});
