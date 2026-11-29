import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type {
  ExceptionWrapper,
  ResponseWrapper,
  Spartan,
  SpartanPartialUpdatePayload,
  SpartanPayload,
  SpartanSearchCriteria,
} from '@models/spartan.types';
import { envConfig } from '@utilities/envConfig';
import { TestDataFactory } from '@utilities/testDataFactory';

export interface ApiResult<T> {
  response: APIResponse;
  body: T;
}

const JSON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

export class SpartanApiClient {
  private readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  private async parseJson<T>(response: APIResponse): Promise<T> {
    const rawText = await response.text();
    try {
      return JSON.parse(rawText) as T;
    } catch (error) {
      throw new Error(
        `Expected JSON response from ${response.url()} (HTTP ${response.status()}), ` +
          `but received: ${rawText.slice(0, 300)}`,
        { cause: error },
      );
    }
  }

  async getHello(): Promise<{ response: APIResponse; text: string }> {
    const response = await this.request.get(envConfig.apiPath('/hello'), {
      headers: { Accept: 'text/plain' },
    });
    const text = await response.text();
    return { response, text };
  }

  async getAllSpartans(): Promise<ApiResult<ResponseWrapper<Spartan[]>>> {
    const response = await this.request.get(envConfig.apiPath('/spartans'), {
      headers: { Accept: 'application/json' },
    });
    const body = await this.parseJson<ResponseWrapper<Spartan[]>>(response);
    return { response, body };
  }

  async getSpartanById(
    id: number,
  ): Promise<ApiResult<ResponseWrapper<Spartan> | ExceptionWrapper>> {
    const response = await this.request.get(envConfig.apiPath(`/spartans/${id}`), {
      headers: { Accept: 'application/json' },
    });
    const body = await this.parseJson<ResponseWrapper<Spartan> | ExceptionWrapper>(response);
    return { response, body };
  }

  async createSpartan(
    payload: SpartanPayload | Record<string, unknown>,
  ): Promise<ApiResult<ResponseWrapper<Spartan> | ExceptionWrapper>> {
    const response = await this.request.post(envConfig.apiPath('/spartans'), {
      headers: JSON_HEADERS,
      data: payload,
    });
    const body = await this.parseJson<ResponseWrapper<Spartan> | ExceptionWrapper>(response);
    return { response, body };
  }

  async updateSpartan(
    id: number,
    payload: SpartanPayload | Record<string, unknown>,
  ): Promise<ApiResult<ResponseWrapper<Spartan> | ExceptionWrapper>> {
    const response = await this.request.put(envConfig.apiPath(`/spartans/${id}`), {
      headers: JSON_HEADERS,
      data: payload,
    });
    const body = await this.parseJson<ResponseWrapper<Spartan> | ExceptionWrapper>(response);
    return { response, body };
  }

  async patchSpartan(
    id: number,
    payload: SpartanPartialUpdatePayload | Record<string, unknown>,
  ): Promise<ApiResult<ResponseWrapper<Spartan> | ExceptionWrapper>> {
    const response = await this.request.patch(envConfig.apiPath(`/spartans/${id}`), {
      headers: JSON_HEADERS,
      data: payload,
    });
    const body = await this.parseJson<ResponseWrapper<Spartan> | ExceptionWrapper>(response);
    return { response, body };
  }

  async deleteSpartan(id: number): Promise<ApiResult<ResponseWrapper | ExceptionWrapper>> {
    const response = await this.request.delete(envConfig.apiPath(`/spartans/${id}`), {
      headers: { Accept: 'application/json' },
    });
    const body = await this.parseJson<ResponseWrapper | ExceptionWrapper>(response);
    return { response, body };
  }

  async searchSpartans(
    criteria: SpartanSearchCriteria,
  ): Promise<ApiResult<ResponseWrapper<Spartan[]> | ExceptionWrapper>> {
    const params: Record<string, string> = {};
    if (criteria.nameContains !== undefined) {
      params.nameContains = criteria.nameContains;
    }
    if (criteria.gender !== undefined) {
      params.gender = criteria.gender;
    }

    const response = await this.request.get(envConfig.apiPath('/spartans/search'), {
      headers: { Accept: 'application/json' },
      params,
    });
    const body = await this.parseJson<ResponseWrapper<Spartan[]> | ExceptionWrapper>(response);
    return { response, body };
  }

  /**
   * Fixture & E2E helper: creates a Spartan via API, asserts 201, and returns the created entity.
   */
  async createSpartanOrThrow(
    payload: SpartanPayload = TestDataFactory.buildSpartan(),
  ): Promise<Spartan> {
    const { response, body } = await this.createSpartan(payload);
    expect(
      response.status(),
      `Failed to seed Spartan (${JSON.stringify(payload)}): ${JSON.stringify(body)}`,
    ).toBe(201);
    const created = (body as ResponseWrapper<Spartan>).data;
    expect(created, 'POST /api/v2/spartans response must include data').toBeDefined();
    return created!;
  }

  /**
   * Teardown helper: removes a synthetic test Spartan while safely ignoring already-deleted records.
   */
  async safeDeleteSpartan(id: number): Promise<void> {
    const response = await this.request.delete(envConfig.apiPath(`/spartans/${id}`), {
      headers: { Accept: 'application/json' },
    });
    if (![200, 404, 409].includes(response.status())) {
      const text = await response.text();
      console.warn(
        `[Cleanup] Unexpected HTTP ${response.status()} deleting Spartan #${id}: ${text}`,
      );
    }
  }
}
