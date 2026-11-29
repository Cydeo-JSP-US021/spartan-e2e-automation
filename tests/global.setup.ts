import { test as setup, expect } from '@playwright/test';
import { SpartanApiClient } from '@api/SpartanApiClient';
import { envConfig } from '@utilities/envConfig';

setup('warm up Spartan service before test execution', async ({ request }) => {
  const api = new SpartanApiClient(request);

  await expect
    .poll(
      async () => {
        try {
          const { response, text } = await api.getHello();
          return response.status() === 200 && text.trim() === 'Hello World!';
        } catch {
          return false;
        }
      },
      {
        message: `Spartan service at ${envConfig.baseUrl}${envConfig.apiPath('/hello')} did not become ready`,
        timeout: envConfig.warmupTimeoutMs,
        intervals: [1_000, 2_000, 3_000, 5_000],
      },
    )
    .toBe(true);
});
