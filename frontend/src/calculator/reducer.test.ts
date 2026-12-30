import { describe, expect, it } from 'vitest';
import { initialState, reducer, type Calculation, type Key, type State } from './reducer';

const symbols: Record<string, Key> = {
  '+': 'add', '-': 'subtract', x: 'multiply', '/': 'divide', '^': 'power', '.': 'point',
  '±': 'negate', '√': 'sqrt', '%': 'percentage', '<': 'backspace', C: 'clear', '=': 'equals',
};

/** Presses keys written as text, such as "2 + 3 =". */
function press(keys: string, from: State = initialState): State {
  return [...keys.replaceAll(' ', '')].reduce(
    (state, char) => reducer(state, { type: 'pressed', key: symbols[char] ?? (char as Key) }),
    from,
  );
}

const succeed = (state: State, result: number) => reducer(state, { type: 'succeeded', result });
const fail = (state: State, retryable: boolean) =>
  reducer(state, { type: 'failed', message: 'Oops', retryable });
const calculation = (state: State): Calculation | undefined => state.request?.calculation;

describe('typing', () => {
  it.each([
    ['12', '12'],
    ['007', '7'],
    ['.5', '0.5'],
    ['1.2.3', '1.23'],
    ['1.0', '1.0'],
    ['5±', '-5'],
    ['5±±', '5'],
    ['±5', '-5'],
    ['±.5', '-0.5'],
    ['12<', '1'],
    ['1<', '0'],
    ['5±<', '0'],
    ['1.<', '1'],
    ['12C', '0'],
    ['1234567890123', '123456789012'],
    ['0.1234567890123', '0.12345678901'],
  ])('%s shows %s', (keys, entry) => {
    expect(press(keys).entry).toBe(entry);
  });

  it('asks the API for nothing', () => {
    expect(press('12.5±<').request).toBeNull();
  });
});

describe('binary operations', () => {
  it.each([
    ['2+3=', 'add'],
    ['2-3=', 'subtract'],
    ['2x3=', 'multiply'],
    ['2/3=', 'divide'],
    ['2^3=', 'power'],
  ])('%s asks for %s', (keys, operation) => {
    expect(calculation(press(keys))).toEqual({ operation, a: 2, b: 3 });
  });

  it('runs in the order entered: 2 + 3 x 4 = 20', () => {
    let state = press('2+3x');
    expect(calculation(state)).toEqual({ operation: 'add', a: 2, b: 3 });
    state = succeed(state, 5);
    expect(state).toMatchObject({ entry: '5', mode: 'operator', pending: { left: '5', operator: 'multiply' } });
    state = press('4=', state);
    expect(calculation(state)).toEqual({ operation: 'multiply', a: 5, b: 4 });
    expect(succeed(state, 20)).toEqual({ ...initialState, entry: '20', mode: 'result' });
  });

  it('replaces the operator when a second one is pressed', () => {
    const state = press('2+x');
    expect(state.request).toBeNull();
    expect(state.pending).toEqual({ left: '2', operator: 'multiply' });
  });

  it('tidies the first number', () => {
    expect(press('5.+')).toMatchObject({ entry: '5', pending: { left: '5' } });
    expect(press('0±+')).toMatchObject({ entry: '0', pending: { left: '0' } });
  });

  it('keeps the pending operation while the second number is typed', () => {
    expect(press('2+34')).toMatchObject({ entry: '34', pending: { left: '2', operator: 'add' } });
  });

  it('applies a sign pressed after an operator to the second number', () => {
    expect(calculation(press('5x±3='))).toEqual({ operation: 'multiply', a: 5, b: -3 });
  });

  it('ignores backspace and equals until there is a second number', () => {
    expect(press('2+<=')).toEqual(press('2+'));
  });

  it('keeps full precision between steps', () => {
    const third = succeed(press('1/3='), 1 / 3);
    expect(calculation(press('x3=', third))).toEqual({ operation: 'multiply', a: 1 / 3, b: 3 });
  });
});

describe('after a result', () => {
  const five = succeed(press('2+3='), 5);

  it('starts a new number with a digit or a point', () => {
    expect(press('7', five).entry).toBe('7');
    expect(press('.', five).entry).toBe('0.');
  });

  it('continues with an operator', () => {
    expect(press('+', five).pending).toEqual({ left: '5', operator: 'add' });
  });

  it('can be negated but not erased digit by digit', () => {
    expect(press('±', five).entry).toBe('-5');
    expect(press('<', five)).toBe(five);
  });

  it('gives the sign to the next number when the result is zero', () => {
    expect(press('±3', succeed(press('5-5='), 0)).entry).toBe('-3');
  });

  it('treats a number closed with equals as a result', () => {
    expect(press('5.=').entry).toBe('5');
    expect(press('5=3').entry).toBe('3');
  });
});

describe('square root', () => {
  it('sends one operand', () => {
    expect(calculation(press('9√'))).toEqual({ operation: 'sqrt', a: 9 });
  });

  it('keeps the pending operation', () => {
    const state = succeed(press('1+9√'), 3);
    expect(calculation(press('=', state))).toEqual({ operation: 'add', a: 1, b: 3 });
  });
});

describe('percentage', () => {
  it.each([
    ['200+10%', 10, 200],
    ['200-10%', 10, 200],
    ['200x10%', 10, 1],
    ['200/10%', 10, 1],
    ['50%', 50, 1],
  ])('%s asks for %d percent of %d', (keys, a, b) => {
    expect(calculation(press(keys))).toEqual({ operation: 'percentage', a, b });
  });

  it('turns 200 + 10 % into 200 + 20', () => {
    const state = succeed(press('200+10%'), 20);
    expect(state).toMatchObject({ entry: '20', pending: { left: '200', operator: 'add' } });
    expect(calculation(press('=', state))).toEqual({ operation: 'add', a: 200, b: 20 });
  });
});

describe('while a request is running', () => {
  it('holds the keys and applies them in order: 2 + 3 x 45 = 225', () => {
    const busy = press('2+3x45=');
    expect(busy).toMatchObject({ entry: '3', held: ['4', '5', 'equals'] });
    expect(calculation(busy)).toEqual({ operation: 'add', a: 2, b: 3 });

    const next = succeed(busy, 5);
    expect(calculation(next)).toEqual({ operation: 'multiply', a: 5, b: 45 });
    expect(next.held).toEqual([]);
    expect(succeed(next, 225)).toEqual({ ...initialState, entry: '225', mode: 'result' });
  });

  it('holds the remaining keys again when a held key starts another request', () => {
    const next = succeed(press('2+3x4+6='), 5);
    expect(calculation(next)).toEqual({ operation: 'multiply', a: 5, b: 4 });
    expect(next.held).toEqual(['6', 'equals']);
    expect(calculation(succeed(next, 20))).toEqual({ operation: 'add', a: 20, b: 6 });
  });

  it.each([true, false])('drops the held keys if the request fails (retryable: %s)', (retryable) => {
    const failed = fail(press('5/0=+7='), retryable);
    expect(failed).toMatchObject({ entry: '0', held: [], request: null, error: { retryKey: null } });
  });

  it('clears at once, cancelling the request and the held keys', () => {
    expect(press('2+3x45C')).toEqual(initialState);
    expect(press('2+3x45C7').entry).toBe('7');
  });

  it('ignores an answer nobody is waiting for', () => {
    expect(succeed(initialState, 9)).toBe(initialState);
    expect(fail(initialState, true)).toBe(initialState);
  });
});

describe('after an error', () => {
  const connection = (keys: string) => fail(press(keys), true);
  const math = (keys: string) => fail(press(keys), false);

  it.each([
    ['a math error', math('5/0=')],
    ['a math error that dropped keys', math('5/0=+4')],
    ['a connection failure that dropped keys', connection('2+3x4')],
    ['a connection failure followed by an ignored key', press('4', connection('2+3x'))],
  ])('only clear goes on after %s', (_, failed) => {
    expect(failed.error?.retryKey).toBeNull();
    const ignored = (failed.error?.ignored ?? 0) + 9;
    expect(press('45.+√%±<=', failed)).toEqual({ ...failed, error: { ...failed.error, ignored } });
    expect(press('C', failed)).toEqual(initialState);
  });

  it('keeps the entered values after a connection failure, and equals repeats the request', () => {
    const failed = connection('2+3x');
    expect(failed).toMatchObject({ entry: '3', request: null, pending: { left: '2', operator: 'add' } });

    const failedAgain = fail(press('=', failed), true);
    expect(failedAgain).toEqual(failed);
    const retried = press('=', failedAgain);
    expect(retried).toEqual(press('2+3x'));
    expect(calculation(press('45=', succeed(retried, 5)))).toEqual({ operation: 'multiply', a: 5, b: 45 });
  });

  it.each([...'45.+-x/^√%±<'])('cannot retry once %s was ignored', (key) => {
    const state = press(`${key}=`, connection('2+3='));
    expect(state).toMatchObject({ entry: '3', request: null, error: { retryKey: null, ignored: 2 } });
  });

  it.each(['1+9√', '200+10%'])('cannot retry %s, because equals could also mean "calculate"', (keys) => {
    const state = press('=4=', connection(keys));
    expect(state).toMatchObject({ request: null, error: { retryKey: null, ignored: 3 } });
  });

  it.each(['9√', '50%'])('can retry %s, with no operation around it', (keys) => {
    expect(press('=', connection(keys))).toEqual(press(keys));
  });

  it('cannot retry if a key pressed during the retry was lost', () => {
    const state = press('=', fail(press('=+4', connection('2+3=')), true));
    expect(state).toMatchObject({ request: null, error: { retryKey: null } });
  });
});

describe('many key sequences', () => {
  /** The right answer, or null for a math error. */
  function solve({ operation, a, b = 0 }: Calculation): number | null {
    const value = {
      add: a + b, subtract: a - b, multiply: a * b, divide: a / b, power: a ** b,
      sqrt: Math.sqrt(a), percentage: (a * b) / 100,
    }[operation];
    return Number.isFinite(value) ? value : null;
  }

  function answer(state: State): State {
    if (!state.request) return state;
    const value = solve(state.request.calculation);
    return value === null ? fail(state, false) : succeed(state, value);
  }

  function settle(state: State): State {
    while (state.request) state = answer(state);
    return state;
  }

  /** Repeatable random numbers from 0 to 1, so that a failure can be reproduced. */
  function randomFrom(seed: number) {
    return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  }

  function play(random: () => number, failures: number) {
    const keys = Array.from({ length: 4 + Math.floor(random() * 14) }, () => {
      const options = random() < 0.5 ? '0123459' : random() < 0.6 ? '+-x/=' : '=.^±√%<C';
      return options.charAt(Math.floor(random() * options.length));
    });
    let state = initialState; // answers come late, and some never arrive
    let ideal = initialState; // every answer is right and immediate
    for (const key of keys) {
      state = press(key, state);
      ideal = settle(press(key, ideal));
      if (state.request && random() < 0.5) {
        state = random() < failures ? fail(state, true) : answer(state);
      }
    }
    return { keys: keys.join(''), state: settle(state), ideal };
  }

  it.each([0, 0.3])('never end in a wrong number without a message (failure rate: %d)', (failures) => {
    const random = randomFrom(2026);
    let finished = 0;
    for (let i = 0; i < 20_000; i++) {
      const { keys, state, ideal } = play(random, failures);
      if (failures === 0) expect(Boolean(state.error), keys).toBe(Boolean(ideal.error));
      if (state.error) continue;
      finished++;
      expect(state, keys).toEqual(ideal);
    }
    expect(finished).toBeGreaterThan(5_000); // most runs must reach the comparison
  });
});
