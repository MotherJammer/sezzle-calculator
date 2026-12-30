import type { Calculation } from '../calculator/reducer';

export type Outcome =
  | { ok: true; result: number }
  | { ok: false; message: string; retryable: boolean };

const unreachable: Outcome = {
  ok: false,
  message: 'Connection problem. Press = to retry or AC to clear.',
  retryable: true,
};

/** Asks the API for one calculation. Never throws: every failure comes back as an outcome. */
export async function calculate(calculation: Calculation, timeoutMs = 8000): Promise<Outcome> {
  try {
    const response = await fetch('/api/v1/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(calculation),
      signal: AbortSignal.timeout(timeoutMs),
    });
    // A proxy in front of a stopped API also answers with a 5xx.
    if (response.status >= 500) return unreachable;
    return readBody(await response.json());
  } catch {
    return unreachable; // no connection, timeout, or a body that is not JSON
  }
}

function readBody(body: unknown): Outcome {
  if (isRecord(body)) {
    if (typeof body.result === 'number') return { ok: true, result: body.result };
    if (isRecord(body.error) && typeof body.error.message === 'string') {
      return { ok: false, message: body.error.message, retryable: false };
    }
  }
  return unreachable;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
