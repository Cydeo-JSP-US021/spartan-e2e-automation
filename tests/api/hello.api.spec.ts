import { test, expect } from '@fixtures/testFixtures';

test.describe('Hello & OpenAPI Health Endpoints @api', () => {
  test('GET /api/v2/hello returns plain text greeting @smoke', async ({ spartanApi }) => {
    const { response, text } = await spartanApi.getHello();

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');
    expect(text).toBe('Hello World!');
  });

  test('GET /v3/api-docs serves OpenAPI 3.0.1 specification', async ({ request }) => {
    const response = await request.get('/v3/api-docs', {
      headers: { Accept: 'application/json' },
    });

    expect(response.status()).toBe(200);
    const spec = (await response.json()) as {
      openapi: string;
      info: { title: string; version: string };
      paths: Record<string, unknown>;
    };

    expect(spec.openapi).toBe('3.0.1');
    expect(spec.info.title).toBe('Spartan Rest API');
    expect(spec.paths).toHaveProperty('/api/v2/spartans');
    expect(spec.paths).toHaveProperty('/api/v2/spartans/{id}');
    expect(spec.paths).toHaveProperty('/api/v2/spartans/search');
    expect(spec.paths).toHaveProperty('/api/v2/hello');
  });
});
