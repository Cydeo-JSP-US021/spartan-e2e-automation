import { test, expect } from '@fixtures/testFixtures';
import type { ExceptionWrapper, ResponseWrapper, Spartan } from '@models/spartan.types';
import { ApiValidators, TestDataFactory } from '@utilities/index';

test.describe('Spartan REST API — CRUD Operations @api', () => {
  test('GET /api/v2/spartans returns all Spartans as a direct sorted array @smoke', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const { response, body } = await spartanApi.getAllSpartans();

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    ApiValidators.assertResponseWrapper(body, 'Successfully retrieved all the Spartans.');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.totalElement).toBe(body.data!.length);

    const found = body.data!.find((item) => item.id === seededSpartan.id);
    expect(found).toEqual(seededSpartan);

    // Validate schema on a sample slice and verify ascending ID ordering
    const sample = body.data!.slice(0, 10);
    for (const spartan of sample) {
      ApiValidators.assertValidSpartan(spartan);
    }
    for (let i = 1; i < sample.length; i++) {
      expect(sample[i].id).toBeGreaterThan(sample[i - 1].id);
    }
  });

  test('POST /api/v2/spartans creates a new Spartan and returns 201 @smoke', async ({
    spartanApi,
    cleanupTracker,
  }) => {
    const payload = TestDataFactory.buildSpartan({}, 'CREATE');
    const { response, body } = await spartanApi.createSpartan(payload);

    expect(response.status()).toBe(201);
    const wrapped = body as ResponseWrapper<Spartan>;
    ApiValidators.assertResponseWrapper(wrapped, 'Successfully created the Spartan.', 1);
    ApiValidators.assertValidSpartan(wrapped.data);
    cleanupTracker.track(wrapped.data.id);

    expect(wrapped.data.name).toBe(payload.name);
    expect(wrapped.data.gender).toBe(payload.gender);
    expect(wrapped.data.phone).toBe(payload.phone);
  });

  test('POST /api/v2/spartans preserves leading-zero and 13-digit string phone numbers', async ({
    spartanApi,
    cleanupTracker,
  }) => {
    const payload = TestDataFactory.buildSpartan(
      { phone: TestDataFactory.buildPhone(13, { leadingZero: true }) },
      'PHONE13',
    );
    const { response, body } = await spartanApi.createSpartan(payload);

    expect(response.status()).toBe(201);
    const created = (body as ResponseWrapper<Spartan>).data!;
    cleanupTracker.track(created.id);

    expect(created.phone).toBe(payload.phone);
    expect(created.phone.startsWith('0')).toBe(true);
    expect(created.phone).toHaveLength(13);
  });

  test('GET /api/v2/spartans/{id} retrieves a single Spartan by ID @smoke', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const { response, body } = await spartanApi.getSpartanById(seededSpartan.id);

    expect(response.status()).toBe(200);
    const wrapped = body as ResponseWrapper<Spartan>;
    ApiValidators.assertResponseWrapper(wrapped, 'Successfully retrieved the Spartan.', 1);
    ApiValidators.assertValidSpartan(wrapped.data);
    expect(wrapped.data).toEqual(seededSpartan);
  });

  test('GET /api/v2/spartans/{id} returns 404 ExceptionWrapper for unknown ID @negative', async ({
    spartanApi,
  }) => {
    const { response, body } = await spartanApi.getSpartanById(
      TestDataFactory.buildNonExistentId(),
    );

    expect(response.status()).toBe(404);
    expect(response.headers()['content-type']).toContain('application/json');
    ApiValidators.assertExceptionWrapper(
      body as ExceptionWrapper,
      'NOT_FOUND',
      'Spartan with the given ID number could not be found.',
    );
  });

  test('PUT /api/v2/spartans/{id} replaces all Spartan fields @smoke', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const updatedPayload = TestDataFactory.buildSpartan(
      { gender: TestDataFactory.oppositeGender(seededSpartan.gender) },
      'PUT',
    );

    const { response, body } = await spartanApi.updateSpartan(seededSpartan.id, updatedPayload);

    expect(response.status()).toBe(200);
    const wrapped = body as ResponseWrapper<Spartan>;
    ApiValidators.assertResponseWrapper(wrapped, 'Successfully updated the Spartan.', 1);
    ApiValidators.assertValidSpartan(wrapped.data);
    expect(wrapped.data).toEqual({ id: seededSpartan.id, ...updatedPayload });

    // Confirm persistence on subsequent GET
    const fetched = await spartanApi.getSpartanById(seededSpartan.id);
    expect(fetched.response.status()).toBe(200);
    expect((fetched.body as ResponseWrapper<Spartan>).data).toEqual({
      id: seededSpartan.id,
      ...updatedPayload,
    });
  });

  test('PUT /api/v2/spartans/{id} returns 404 for unknown ID @negative', async ({ spartanApi }) => {
    const payload = TestDataFactory.buildSpartan({}, 'PUT404');
    const { response, body } = await spartanApi.updateSpartan(
      TestDataFactory.buildNonExistentId(),
      payload,
    );

    expect(response.status()).toBe(404);
    ApiValidators.assertExceptionWrapper(
      body as ExceptionWrapper,
      'NOT_FOUND',
      'Spartan with the given ID number could not be found.',
    );
  });

  test('PATCH /api/v2/spartans/{id} updates only supplied fields and preserves the rest', async ({
    spartanApi,
    seededSpartan,
  }) => {
    const patchedName = TestDataFactory.buildUniqueName('PATCH_NAME');
    const namePatch = await spartanApi.patchSpartan(seededSpartan.id, { name: patchedName });

    expect(namePatch.response.status()).toBe(200);
    const afterName = (namePatch.body as ResponseWrapper<Spartan>).data!;
    expect(afterName.name).toBe(patchedName);
    expect(afterName.gender).toBe(seededSpartan.gender);
    expect(afterName.phone).toBe(seededSpartan.phone);

    const patchedPhone = TestDataFactory.buildPhone(12);
    const phonePatch = await spartanApi.patchSpartan(seededSpartan.id, { phone: patchedPhone });

    expect(phonePatch.response.status()).toBe(200);
    const afterPhone = (phonePatch.body as ResponseWrapper<Spartan>).data!;
    expect(afterPhone.name).toBe(patchedName);
    expect(afterPhone.gender).toBe(seededSpartan.gender);
    expect(afterPhone.phone).toBe(patchedPhone);
  });

  test('PATCH /api/v2/spartans/{id} returns 404 for unknown ID @negative', async ({
    spartanApi,
  }) => {
    const { response, body } = await spartanApi.patchSpartan(TestDataFactory.buildNonExistentId(), {
      name: TestDataFactory.buildUniqueName('PATCH404'),
    });

    expect(response.status()).toBe(404);
    ApiValidators.assertExceptionWrapper(body as ExceptionWrapper, 'NOT_FOUND');
  });

  test('DELETE /api/v2/spartans/{id} returns 200 and removes the Spartan @smoke', async ({
    spartanApi,
    cleanupTracker,
  }) => {
    const created = await spartanApi.createSpartanOrThrow(TestDataFactory.buildSpartan({}, 'DEL'));
    cleanupTracker.track(created.id);

    const { response, body } = await spartanApi.deleteSpartan(created.id);
    expect(response.status()).toBe(200);
    expect((body as ResponseWrapper).message).toBe('Successfully deleted the Spartan.');
    cleanupTracker.untrack(created.id);

    // Confirm deleted record is no longer retrievable
    const afterDelete = await spartanApi.getSpartanById(created.id);
    expect(afterDelete.response.status()).toBe(404);

    // Deleting the same ID again should fail cleanly (404 or 409)
    const repeatDelete = await spartanApi.deleteSpartan(created.id);
    expect([404, 409]).toContain(repeatDelete.response.status());
  });
});
