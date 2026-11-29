import { test, expect } from '@fixtures/testFixtures';
import type { ExceptionWrapper, ResponseWrapper, Spartan } from '@models/spartan.types';
import { ApiValidators, TestDataFactory } from '@utilities/index';

test.describe('Spartan REST API — Search Endpoint @api', () => {
  test('GET /api/v2/spartans/search filters by nameContains, gender, and case-insensitive gender @smoke', async ({
    spartanApi,
    cleanupTracker,
  }) => {
    const sharedToken = TestDataFactory.buildUniqueName('SRCH').split(' ')[0];

    const maleSpartan = await spartanApi.createSpartanOrThrow(
      TestDataFactory.buildSpartan({ name: `${sharedToken} Achilles`, gender: 'Male' }),
    );
    cleanupTracker.track(maleSpartan.id);

    const femaleSpartan = await spartanApi.createSpartanOrThrow(
      TestDataFactory.buildSpartan({ name: `${sharedToken} Athena`, gender: 'Female' }),
    );
    cleanupTracker.track(femaleSpartan.id);

    // 1. Name-only search returns both seeded Spartans
    const byName = await spartanApi.searchSpartans({ nameContains: sharedToken });
    expect(byName.response.status()).toBe(200);
    const byNameBody = byName.body as ResponseWrapper<Spartan[]>;
    ApiValidators.assertResponseWrapper(byNameBody, 'Successfully queried all the Spartans.', 2);
    expect(byNameBody.data!.map((s) => s.id).sort((a, b) => a - b)).toEqual(
      [maleSpartan.id, femaleSpartan.id].sort((a, b) => a - b),
    );

    // 2. Combined name + Female filter
    const femaleOnly = await spartanApi.searchSpartans({
      nameContains: sharedToken,
      gender: 'Female',
    });
    expect(femaleOnly.response.status()).toBe(200);
    const femaleBody = femaleOnly.body as ResponseWrapper<Spartan[]>;
    ApiValidators.assertResponseWrapper(femaleBody, 'Successfully queried all the Spartans.', 1);
    expect(femaleBody.data![0]).toEqual(femaleSpartan);

    // 3. Case-insensitive gender parameter (UPPERCASE MALE)
    const maleCaseInsensitive = await spartanApi.searchSpartans({
      nameContains: sharedToken,
      gender: 'MALE',
    });
    expect(maleCaseInsensitive.response.status()).toBe(200);
    const maleBody = maleCaseInsensitive.body as ResponseWrapper<Spartan[]>;
    ApiValidators.assertResponseWrapper(maleBody, 'Successfully queried all the Spartans.', 1);
    expect(maleBody.data![0]).toEqual(maleSpartan);
  });

  test('GET /api/v2/spartans/search returns 200 with empty array when nothing matches', async ({
    spartanApi,
  }) => {
    const { response, body } = await spartanApi.searchSpartans({
      nameContains: TestDataFactory.buildNonExistentName(),
      gender: 'Female',
    });

    expect(response.status()).toBe(200);
    const wrapped = body as ResponseWrapper<Spartan[]>;
    ApiValidators.assertResponseWrapper(wrapped, 'Successfully queried all the Spartans.', 0);
    expect(wrapped.data).toEqual([]);
  });

  test('GET /api/v2/spartans/search returns 400 validation errors for blank nameContains and invalid gender @negative', async ({
    spartanApi,
  }) => {
    const { response, body } = await spartanApi.searchSpartans({
      nameContains: '   ',
      gender: 'InvalidGender',
    });

    expect(response.status()).toBe(400);
    const err = body as ExceptionWrapper;
    ApiValidators.assertExceptionWrapper(err, 'BAD_REQUEST', 'Invalid Input(s)');
    // Note: API maps invalid nameContains query param to errorField "name"
    ApiValidators.assertValidationError(
      err,
      'name',
      "The 'name contains' can not include only spaces, if provided.",
    );
    ApiValidators.assertValidationError(
      err,
      'gender',
      "The gender can only have 'Male' or 'Female' values, if provided.",
    );
  });
});
