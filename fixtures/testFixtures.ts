import { test as base, expect } from '@playwright/test';
import { SpartanApiClient } from '@api/SpartanApiClient';
import type { Spartan } from '@models/spartan.types';
import {
  AddSpartanPage,
  EditSpartanPage,
  HomePage,
  SpartanListPage,
  ViewSpartanPage,
} from '@pages/index';
import { TestDataFactory } from '@utilities/testDataFactory';

export interface CleanupTracker {
  /** Register a Spartan ID for guaranteed deletion in test teardown. */
  track: (id: number) => void;
  /** Register a unique Spartan name for API search-and-delete fallback if a UI test fails before reading its ID. */
  trackByName: (uniqueName: string) => void;
  /** Remove an ID from teardown if already intentionally deleted and verified. */
  untrack: (id: number) => void;
}

export interface SpartanFixtures {
  // Page Objects
  homePage: HomePage;
  spartanListPage: SpartanListPage;
  addSpartanPage: AddSpartanPage;
  viewSpartanPage: ViewSpartanPage;
  editSpartanPage: EditSpartanPage;

  // API Client
  spartanApi: SpartanApiClient;

  // Data Isolation & Automatic Cleanup
  cleanupTracker: CleanupTracker;
  seededSpartan: Spartan;
}

export const test = base.extend<SpartanFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  spartanListPage: async ({ page }, use) => {
    await use(new SpartanListPage(page));
  },

  addSpartanPage: async ({ page }, use) => {
    await use(new AddSpartanPage(page));
  },

  viewSpartanPage: async ({ page }, use) => {
    await use(new ViewSpartanPage(page));
  },

  editSpartanPage: async ({ page }, use) => {
    await use(new EditSpartanPage(page));
  },

  spartanApi: async ({ request }, use) => {
    await use(new SpartanApiClient(request));
  },

  cleanupTracker: async ({ spartanApi }, use) => {
    const trackedIds = new Set<number>();
    const trackedNames = new Set<string>();

    const tracker: CleanupTracker = {
      track: (id: number) => {
        if (Number.isInteger(id) && id > 0) {
          trackedIds.add(id);
        }
      },
      trackByName: (uniqueName: string) => {
        if (uniqueName.trim().length > 0) {
          trackedNames.add(uniqueName.trim());
        }
      },
      untrack: (id: number) => {
        trackedIds.delete(id);
      },
    };

    try {
      await use(tracker);
    } finally {
      for (const uniqueName of trackedNames) {
        try {
          const { response, body } = await spartanApi.searchSpartans({ nameContains: uniqueName });
          if (response.status() === 200 && 'data' in body && Array.isArray(body.data)) {
            for (const item of body.data) {
              if (item.name === uniqueName) {
                trackedIds.add(item.id);
              }
            }
          }
        } catch {
          // Ignore best-effort lookup errors during teardown
        }
      }

      for (const id of trackedIds) {
        await spartanApi.safeDeleteSpartan(id);
      }
    }
  },

  seededSpartan: async ({ spartanApi }, use) => {
    const payload = TestDataFactory.buildSpartan({}, 'SEED');
    const created = await spartanApi.createSpartanOrThrow(payload);
    try {
      await use(created);
    } finally {
      await spartanApi.safeDeleteSpartan(created.id);
    }
  },
});

export { expect };
