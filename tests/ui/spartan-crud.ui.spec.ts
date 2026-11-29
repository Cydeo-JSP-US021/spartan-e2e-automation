import { test, expect } from '@fixtures/testFixtures';
import { TestDataFactory, UiHelpers } from '@utilities/index';

test.describe('Web Data UI — Spartan CRUD, Validation & Error Handling @ui', () => {
  test('creates a new Spartan via Add Spartan form and displays it in Web Data @smoke', async ({
    addSpartanPage,
    spartanListPage,
    viewSpartanPage,
    cleanupTracker,
  }) => {
    const payload = TestDataFactory.buildSpartan({ gender: 'Female' }, 'UIADD');
    cleanupTracker.trackByName(payload.name);

    await addSpartanPage.goto();
    expect(await addSpartanPage.getPageTitle()).toBe('Add New Spartan');
    // Known app quirk: placeholder option lacks `selected`, so dropdown defaults to MALE
    await expect(addSpartanPage.genderSelect).toHaveValue('MALE');

    await addSpartanPage.createSpartan(payload);

    // Navigate to list if not already redirected there, locate the new Spartan, and track cleanup
    await spartanListPage.goto();
    const createdId = await spartanListPage.findSpartanIdByUniqueName(payload.name);
    cleanupTracker.track(createdId);

    const row = await spartanListPage.readRowData(createdId);
    expect(row).toEqual({
      id: createdId,
      name: payload.name,
      phone: payload.phone,
      gender: UiHelpers.toUiGender(payload.gender),
    });

    // Verify View page displays identical readonly input values
    await spartanListPage.openViewSpartan(createdId);
    expect(await viewSpartanPage.getDisplayedDetails()).toEqual({
      name: payload.name,
      gender: UiHelpers.toUiGender(payload.gender),
      phone: payload.phone,
    });
  });

  test('displays Spartan details in readonly inputs on View page and navigates back @smoke', async ({
    seededSpartan,
    spartanListPage,
    viewSpartanPage,
  }) => {
    await spartanListPage.goto();
    await spartanListPage.search({ name: seededSpartan.name });
    await spartanListPage.openViewSpartan(seededSpartan.id);

    expect(await viewSpartanPage.getPageTitle()).toBe(seededSpartan.name);
    await expect(viewSpartanPage.heading).toBeVisible();
    await expect(viewSpartanPage.nameField).toHaveValue(seededSpartan.name);
    await expect(viewSpartanPage.genderField).toHaveValue(
      UiHelpers.toUiGender(seededSpartan.gender),
    );
    await expect(viewSpartanPage.phoneField).toHaveValue(seededSpartan.phone);
    await expect(viewSpartanPage.nameField).toHaveAttribute('readonly', '');

    await viewSpartanPage.goBackToList();
    await expect(spartanListPage.spartansTable).toBeVisible();
  });

  test('updates a Spartan via Edit Spartan page and persists changes @smoke', async ({
    seededSpartan,
    spartanListPage,
    editSpartanPage,
    viewSpartanPage,
  }) => {
    const updatedPayload = TestDataFactory.buildSpartan(
      { gender: TestDataFactory.oppositeGender(seededSpartan.gender) },
      'UIEDIT',
    );

    await spartanListPage.goto();
    await spartanListPage.search({ name: seededSpartan.name });
    await spartanListPage.openEditSpartan(seededSpartan.id);

    expect(await editSpartanPage.getPageTitle()).toBe(`Edit - ${seededSpartan.name}`);
    await expect(editSpartanPage.nameInput).toHaveValue(seededSpartan.name);
    await expect(editSpartanPage.genderSelect).toHaveValue(
      UiHelpers.toUiGender(seededSpartan.gender),
    );
    await expect(editSpartanPage.phoneInput).toHaveValue(seededSpartan.phone);

    await editSpartanPage.updateSpartan(updatedPayload);

    // Verify updated data on View page
    await viewSpartanPage.goto(seededSpartan.id);
    expect(await viewSpartanPage.getDisplayedDetails()).toEqual({
      name: updatedPayload.name,
      gender: UiHelpers.toUiGender(updatedPayload.gender),
      phone: updatedPayload.phone,
    });
  });

  test('canceling Edit Spartan returns to list without saving changes', async ({
    seededSpartan,
    spartanListPage,
    editSpartanPage,
    viewSpartanPage,
  }) => {
    await editSpartanPage.goto(seededSpartan.id);
    await editSpartanPage.fillForm({
      name: TestDataFactory.buildUniqueName('CANCELLED'),
      phone: TestDataFactory.buildPhone(11),
    });
    await editSpartanPage.cancel();

    await expect(spartanListPage.spartansTable).toBeVisible();

    await viewSpartanPage.goto(seededSpartan.id);
    await expect(viewSpartanPage.nameField).toHaveValue(seededSpartan.name);
    await expect(viewSpartanPage.phoneField).toHaveValue(seededSpartan.phone);
  });

  test('deletes a Spartan immediately via row Delete action @smoke', async ({
    spartanApi,
    spartanListPage,
    cleanupTracker,
  }) => {
    const created = await spartanApi.createSpartanOrThrow(
      TestDataFactory.buildSpartan({}, 'UIDEL'),
    );
    cleanupTracker.track(created.id);

    await spartanListPage.goto();
    await spartanListPage.search({ name: created.name });
    await expect(spartanListPage.getRowById(created.id)).toBeVisible();

    await spartanListPage.deleteSpartan(created.id);
    cleanupTracker.untrack(created.id);

    await spartanListPage.goto();
    await spartanListPage.search({ name: created.name });
    await expect(spartanListPage.visibleRows).toHaveCount(0);
  });

  test('shows server-side validation messages when submitting empty Add Spartan form @negative', async ({
    page,
    addSpartanPage,
  }) => {
    await addSpartanPage.goto();
    await addSpartanPage.submit();

    await expect(page).toHaveURL(/\/web\/v2\/spartans\/add$/);
    const errors = await addSpartanPage.getValidationErrorMessages();
    expect(errors).toContain('The name is required.');
    expect(errors).toContain('The phone number is required.');
    expect(errors).toContain(
      'The phone number should be 10 to 13 characters long, and can only include digits.',
    );
  });

  test('returns 404 XML ExceptionWrapper when visiting non-existent Spartan view URL @negative', async ({
    page,
  }) => {
    const response = await page.goto(`/web/v2/spartans/${TestDataFactory.buildNonExistentId()}`);

    expect(response).not.toBeNull();
    expect(response!.status()).toBe(404);
    expect(response!.headers()['content-type']).toContain('xml');

    const bodyText = await response!.text();
    expect(bodyText).toContain('Spartan with the given ID number could not be found.');
    expect(bodyText).toContain('NOT_FOUND');
  });
});
