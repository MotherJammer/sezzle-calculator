import { describe, expect, it, vi } from 'vitest';
import { calculate } from './client';

const sum = { operation: 'add', a: 2, b: 3 } as const;

const connectionProblem = {
  ok: false,
  message: 'Connection problem. Press = to retry or AC to clear.',
  retryable: true,
};

function stubFetch(respond: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(respond);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('calculate', () => {
  it('posts the calculation and returns the result', async () => {
    const fetchMock = stubFetch(async () => Response.json({ result: 5 }));

    expect(await calculate(sum)).toEqual({ ok: true, result: 5 });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/api/v1/calculate');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ operation: 'add', a: 2, b: 3 });
  });

  it('leaves b out when there is no second operand', async () => {
    const fetchMock = stubFetch(async () => Response.json({ result: 3 }));
    await calculate({ operation: 'sqrt', a: 9 });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ operation: 'sqrt', a: 9 });
  });

  it.each([400, 422])('shows the message of a %d answer and does not offer a retry', async (status) => {
    stubFetch(async () =>
      Response.json({ error: { code: 'x', message: 'Cannot divide by zero.' } }, { status }),
    );
    expect(await calculate(sum)).toEqual({
      ok: false,
      message: 'Cannot divide by zero.',
      retryable: false,
    });
  });

  it.each<[string, () => Promise<Response>]>([
    ['there is no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the proxy answers 502', async () => new Response('', { status: 502 })],
    ['the API answers 500', async () => Response.json({ error: { message: 'x' } }, { status: 500 })],
    ['the body is not JSON', async () => new Response('<html>')],
    ['the body has another shape', async () => Response.json({ result: '5' })],
    ['the body is null', async () => Response.json(null)],
  ])('offers a retry when %s', async (_, respond) => {
    stubFetch(respond);
    expect(await calculate(sum)).toEqual(connectionProblem);
  });

  it('gives up when the API is too slow', async () => {
    vi.stubGlobal(
      'fetch',
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    expect(await calculate(sum, 10)).toEqual(connectionProblem);
  });
});
