import { test, expect } from '@fixtures/testFixtures';
import type { ResponseWrapper, Spartan } from '@models/spartan.types';
import { ApiValidators, TestDataFactory, UiHelpers } from '@utilities/index';

test.describe('Spartan Hybrid End-to-End Flows (UI <-> API) @e2e', () => {
  test('API Create -> UI Search, View & Edit -> API Verify -> UI Delete -> API 404 @smoke', async ({
    spartanApi,
    spartanListPage,
    viewSpartanPage,
    editSpartanPage,
    cleanupTracker,
  }) => {
    // 1. Seed a Spartan via REST API with a leading-zero phone number
    const initialPayload = TestDataFactory.buildSpartanWithLeadingZeroPhone({}, 'E2E1');
    const created = await spartanApi.createSpartanOrThrow(initialPayload);
    cleanupTracker.track(created.id);

    // 2. Locate and verify in Web Data UI
    await spartanListPage.goto();
    await spartanListPage.search({ name: created.name, gender: created.gender });
    await expect(spartanListPage.visibleRows).toHaveCount(1);

    const uiRow = await spartanListPage.readRowData(created.id);
    expect(uiRow).toEqual({
      id: created.id,
      name: created.name,
      phone: created.phone,
      gender: UiHelpers.toUiGender(created.gender),
    });

    // 3. Verify View page matches API data
    await spartanListPage.openViewSpartan(created.id);
    expect(await viewSpartanPage.getDisplayedDetails()).toEqual({
      name: created.name,
      gender: UiHelpers.toUiGender(created.gender),
      phone: created.phone,
    });

    // 4. Edit Spartan via UI
    const updatedPayload = TestDataFactory.buildSpartan(
      { gender: TestDataFactory.oppositeGender(created.gender) },
      'E2E1_UPD',
    );
    await editSpartanPage.goto(created.id);
    await editSpartanPage.updateSpartan(updatedPayload);

    // 5. Verify UI update is reflected in REST API with Title-Case gender
    const afterUpdate = await spartanApi.getSpartanById(created.id);
    expect(afterUpdate.response.status()).toBe(200);
    const updatedFromApi = (afterUpdate.body as ResponseWrapper<Spartan>).data!;
    ApiValidators.assertValidSpartan(updatedFromApi);
    expect(updatedFromApi).toEqual({ id: created.id, ...updatedPayload });

    // 6. Delete via UI
    await spartanListPage.goto();
    await spartanListPage.search({ name: updatedPayload.name });
    await expect(spartanListPage.getRowById(created.id)).toBeVisible();
    await spartanListPage.deleteSpartan(created.id);
    cleanupTracker.untrack(created.id);

    // 7. Confirm API returns 404 after UI deletion
    const afterDelete = await spartanApi.getSpartanById(created.id);
    expect(afterDelete.response.status()).toBe(404);
  });

  test('UI Create -> API Verify & PATCH -> UI Verify -> API Delete -> UI Absence', async ({
    spartanApi,
    addSpartanPage,
    spartanListPage,
    viewSpartanPage,
    cleanupTracker,
  }) => {
    // 1. Create Spartan through the Web UI
    const uiPayload = TestDataFactory.buildSpartan({ gender: 'Female' }, 'E2E2');
    cleanupTracker.trackByName(uiPayload.name);
    await addSpartanPage.goto();
    await addSpartanPage.createSpartan(uiPayload);

    // 2. Find generated ID from Web Data list & register cleanup
    await spartanListPage.goto();
    const createdId = await spartanListPage.findSpartanIdByUniqueName(uiPayload.name);
    cleanupTracker.track(createdId);

    // 3. Verify newly created UI record via API
    const fetched = await spartanApi.getSpartanById(createdId);
    expect(fetched.response.status()).toBe(200);
    const apiRecord = (fetched.body as ResponseWrapper<Spartan>).data!;
    expect(apiRecord).toEqual({ id: createdId, ...uiPayload });

    // 4. Partially update via API PATCH
    const patchedName = TestDataFactory.buildUniqueName('E2E2_PATCH');
    const patchedPhone = TestDataFactory.buildPhone(11);
    const patchRes = await spartanApi.patchSpartan(createdId, {
      name: patchedName,
      phone: patchedPhone,
    });
    expect(patchRes.response.status()).toBe(200);

    // 5. Verify View Spartan UI displays API PATCH changes while keeping original gender
    await viewSpartanPage.goto(createdId);
    expect(await viewSpartanPage.getDisplayedDetails()).toEqual({
      name: patchedName,
      gender: UiHelpers.toUiGender(uiPayload.gender),
      phone: patchedPhone,
    });

    // 6. Delete via API
    const deleteRes = await spartanApi.deleteSpartan(createdId);
    expect(deleteRes.response.status()).toBe(200);
    cleanupTracker.untrack(createdId);

    // 7. Verify record no longer appears in UI list search
    await spartanListPage.goto();
    await spartanListPage.search({ name: patchedName });
    await expect(spartanListPage.visibleRows).toHaveCount(0);
  });
});
