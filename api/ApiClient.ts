import { APIRequestContext, APIResponse, test } from '@playwright/test';

/** Options of APIRequestContext.fetch: params, headers, data, form, multipart, timeout, failOnStatusCode, maxRedirects ... */
export type ApiRequestOptions = Omit<NonNullable<Parameters<APIRequestContext['fetch']>[1]>, 'method'>;

/**
 * HTTP client for API tests. Wraps a Playwright APIRequestContext and reports every call as a step.
 * Paths are resolved against the context's baseURL. A leading "/" replaces any path in the baseURL,
 * so use "orders/1" (no slash) when the baseURL ends in a path such as https://host/api/v1/.
 *
 * Fixture `api` (fixtures/api.fixture.ts): apiBaseURL with "Authorization: Bearer <API_TOKEN>".
 * To call the site with the browser's own session (cookies), wrap the page's context: new ApiClient(page.request).
 */
export class ApiClient
{
  constructor(readonly request: APIRequestContext) {}

  get(path: string, options?: ApiRequestOptions)    { return this.send('GET', path, options); }
  post(path: string, options?: ApiRequestOptions)   { return this.send('POST', path, options); }
  put(path: string, options?: ApiRequestOptions)    { return this.send('PUT', path, options); }
  patch(path: string, options?: ApiRequestOptions)  { return this.send('PATCH', path, options); }
  delete(path: string, options?: ApiRequestOptions) { return this.send('DELETE', path, options); }

  async send(method: string, path: string, options: ApiRequestOptions = {}): Promise<APIResponse>
  {
    return test.step(`API ${method} ${path}`, async () =>
    {
      const res = await this.request.fetch(path, { ...options, method });
      if (!res.ok()) await attachResponse(res, method, path);
      return res;
    });
  }

  /** Sends the request, fails unless the status is 2xx, and returns the parsed JSON body */
  async json<T = unknown>(method: string, path: string, options?: ApiRequestOptions): Promise<T>
  {
    const res = await this.send(method, path, options);
    if (!res.ok())
    {
      throw new Error(`API ${method} ${path} returned ${res.status()} ${res.statusText()}: ${(await res.text()).slice(0, 500)}`);
    }
    return (await res.json()) as T;
  }

  getJson<T = unknown>(path: string, options?: ApiRequestOptions) { return this.json<T>('GET', path, options); }
  postJson<T = unknown>(path: string, options?: ApiRequestOptions) { return this.json<T>('POST', path, options); }
}

/** Puts the failed response in the report, so a failure shows what the server answered */
async function attachResponse(res: APIResponse, method: string, path: string): Promise<void>
{
  const body = await res.text().catch(() => '');
  await test.info().attach(`API ${method} ${path} -> ${res.status()}`, {
    body: `${res.status()} ${res.statusText()}\n${res.url()}\n\n${body.slice(0, 10_000)}`,
    contentType: 'text/plain',
  }).catch(() => {});
}
