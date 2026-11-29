// spec: specs/spartan-edit-validation.plan.md
import { test, expect } from '@fixtures/testFixtures';
import type { ResponseWrapper, Spartan } from '@models/spartan.types';
import { TestDataFactory } from '@utilities/index';

test.describe('Web Data UI — Edit Spartan Validation & Error Handling @ui', () => {
  test('shows server-side validation messages on invalid Edit submit and preserves original record @negative', async ({
    seededSpartan,
    editSpartanPage,
    spartanApi,
  }) => {
    // 1. Open Edit Spartan page for the seeded record
    await editSpartanPage.goto(seededSpartan.id);
    await expect(editSpartanPage.heading).toBeVisible();
    await expect(editSpartanPage.nameInput).toHaveValue(seededSpartan.name);

    // 2. Submit blank name and invalid 5-digit phone
    await editSpartanPage.fillForm({
      name: '',
      phone: '12345',
    });
    await editSpartanPage.submit();

    const errors = await editSpartanPage.getValidationErrorMessages();
    expect(errors).toContain('The name is required.');
    expect(errors).toContain(
      'The phone number should be 10 to 13 characters long, and can only include digits.',
    );

    // 3. Confirm persisted record was not corrupted in backend
    const { response, body } = await spartanApi.getSpartanById(seededSpartan.id);
    expect(response.status()).toBe(200);
    expect((body as ResponseWrapper<Spartan>).data).toEqual(seededSpartan);
  });

  test('returns 404 XML ExceptionWrapper when visiting non-existent Spartan edit URL @negative', async ({
    page,
  }) => {
    // 1. Navigate to Edit URL for a non-existent ID
    const response = await page.goto(
      `/web/v2/spartans/edit/${TestDataFactory.buildNonExistentId()}`,
    );

    expect(response).not.toBeNull();
    expect(response!.status()).toBe(404);
    expect(response!.headers()['content-type']).toContain('xml');

    const bodyText = await response!.text();
    expect(bodyText).toContain('Spartan with the given ID number could not be found.');
    expect(bodyText).toContain('NOT_FOUND');
  });
});
