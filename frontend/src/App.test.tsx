import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { Calculation } from './calculator/reducer';

/** Answers each request in turn and records what was asked. */
function stubApi(...answers: (Response | Error | Promise<Response>)[]) {
  const asked: Calculation[] = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    asked.push(JSON.parse(String(init.body)) as Calculation);
    const answer = answers.shift();
    if (!answer || answer instanceof Error) throw answer ?? new Error('Unexpected request');
    return answer;
  });
  return asked;
}

const result = (value: number) => Response.json({ result: value });
const mathError = (message: string) =>
  Response.json({ error: { code: 'x', message } }, { status: 422 });

const button = (name: string) => screen.getByRole('button', { name });
const entry = () => screen.getByTestId('entry');
const pending = () => screen.getByTestId('pending');
const alert = () => screen.getByRole('alert');

const canRetry = /^Connection problem. Press = to retry or AC to clear.$/;
const onlyClear = /^Connection problem. Press AC to clear.$/;

async function click(...names: string[]) {
  for (const name of names) await userEvent.click(button(name));
}

describe('App', () => {
  it('has every key in the design, in the agreed order and group', () => {
    render(<App />);
    const keysIn = (name: string) =>
      within(screen.getByRole('group', { name }))
        .getAllByRole('button')
        .map((key) => `${key.getAttribute('aria-label')}: ${key.textContent} (${key.className})`);

    expect(keysIn('Erase')).toEqual(['Backspace: DEL (key erase)', 'Clear: AC (key erase)']);
    expect(keysIn('Keypad')).toEqual([
      '7: 7 (key number)', '8: 8 (key number)', '9: 9 (key number)',
      'Square root: √ (key function)', 'To the power of: xʸ (key function)',
      '4: 4 (key number)', '5: 5 (key number)', '6: 6 (key number)',
      'Add: + (key operator)', 'Subtract: − (key operator)',
      '1: 1 (key number)', '2: 2 (key number)', '3: 3 (key number)',
      'Multiply: × (key operator)', 'Divide: ÷ (key operator)',
      '0: 0 (key number)', 'Decimal point: . (key number)', 'Change sign: ± (key function)',
      'Percent: % (key function)', 'Equals: = (key equals)',
    ]);
  });

  it('has a heading with the logo file', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Sezzle Calculator' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sezzle' }).getAttribute('src')).toContain('/brand/logo');
  });

  it('marks the four basic operations, so that each one gets its own colour', () => {
    render(<App />);
    const operators = [...document.querySelectorAll('.operator')].map((key) => key.getAttribute('data-key'));
    expect(operators).toEqual(['add', 'subtract', 'multiply', 'divide']);
  });

  it('calculates with clicks, shows the pending operation and announces the result', async () => {
    const asked = stubApi(result(5), result(20));
    render(<App />);

    await click('2', 'Add', '3', 'Multiply');
    expect(entry()).toHaveTextContent(/^5$/);
    expect(pending()).toHaveTextContent('5 ×');
    expect(screen.getByRole('status')).toHaveTextContent('5 times');

    await click('4', 'Equals');
    expect(entry()).toHaveTextContent(/^20$/);
    expect(pending()).toBeEmptyDOMElement();
    expect(screen.getByRole('status')).toHaveTextContent('Result: 20');
    expect(asked).toEqual([
      { operation: 'add', a: 2, b: 3 },
      { operation: 'multiply', a: 5, b: 4 },
    ]);
  });

  it('highlights the pending operation until it is done', async () => {
    stubApi(result(5));
    render(<App />);
    await userEvent.keyboard('2+');
    expect(button('Add')).toHaveClass('active');
    await userEvent.keyboard('*3');
    expect(button('Add')).not.toHaveClass('active');
    expect(button('Multiply')).toHaveClass('active');
    await userEvent.keyboard('=');
    expect(button('Multiply')).not.toHaveClass('active');
  });

  it('works with the physical keyboard', async () => {
    const asked = stubApi(result(20), result(220));
    render(<App />);

    await userEvent.keyboard('200+10%');
    expect(entry()).toHaveTextContent(/^20$/);
    await userEvent.keyboard('{Enter}');
    expect(entry()).toHaveTextContent(/^220$/);
    expect(asked).toEqual([
      { operation: 'percentage', a: 10, b: 200 },
      { operation: 'add', a: 200, b: 20 },
    ]);

    await userEvent.keyboard('{Escape}1,59{Backspace}N');
    expect(entry()).toHaveTextContent(/^-1.5$/);
  });

  it('treats Enter as equals after clicking a key', async () => {
    const asked = stubApi(result(5));
    render(<App />);
    await click('2', 'Add', '3');
    await userEvent.keyboard('{Enter}');
    expect(asked).toEqual([{ operation: 'add', a: 2, b: 3 }]);
  });

  it('presses a key reached with Tab once, with Enter or Space', async () => {
    render(<App />);
    button('7').focus();
    await userEvent.keyboard('{Enter}[Space]');
    expect(entry()).toHaveTextContent(/^77$/);
  });

  it('leaves browser shortcuts alone', async () => {
    render(<App />);
    await userEvent.keyboard('{Meta>}5{/Meta}{Control>}5{/Control}{Alt>}5{/Alt}q');
    expect(entry()).toHaveTextContent(/^0$/);
  });

  it('stops the browser from also using a calculator key', () => {
    render(<App />);
    const slash = createEvent.keyDown(window, { key: '/' });
    fireEvent(window, slash);
    expect(slash.defaultPrevented).toBe(true);
  });

  it('rounds the result and the pending number on the display', async () => {
    stubApi(result(0.1 + 0.2));
    render(<App />);
    await userEvent.keyboard('.1+.2+');
    expect(entry()).toHaveTextContent(/^0.3$/);
    expect(pending()).toHaveTextContent(/^0.3 \+$/);
  });

  it('does not repeat an old result during a request or beside an error', async () => {
    let answer: (response: Response) => void = () => {};
    stubApi(new Promise((resolve) => (answer = resolve)));
    render(<App />);
    await userEvent.keyboard('5=');
    expect(screen.getByRole('status')).toHaveTextContent('Result: 5');
    await userEvent.keyboard('r');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    answer(mathError('Nope.'));
    expect(await screen.findByText('Nope. Press AC to clear.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('announces a math error and keeps it until clear: 5 / 0 + 45 = is never 45', async () => {
    const asked = stubApi(mathError('Cannot divide by zero.'));
    render(<App />);
    await userEvent.keyboard('5/0=');
    expect(alert()).toHaveTextContent(/^Cannot divide by zero. Press AC to clear.$/);
    await userEvent.keyboard('+45=');
    expect(alert()).toHaveTextContent(/^Cannot divide by zero. Press AC to clear.$/);
    expect(entry()).toHaveTextContent(/^0$/);
    expect(asked).toHaveLength(1);

    await userEvent.keyboard('{Escape}7');
    expect(alert()).toBeEmptyDOMElement();
    expect(pending()).toBeEmptyDOMElement();
    expect(entry()).toHaveTextContent(/^7$/);
  });

  it('keeps the values when the API is unreachable, and retries with equals', async () => {
    const asked = stubApi(new TypeError('Failed to fetch'), result(5));
    render(<App />);
    await userEvent.keyboard('2+3=');
    expect(alert()).toHaveTextContent(canRetry);
    expect(pending()).toHaveTextContent('2 +');
    expect(entry()).toHaveTextContent(/^3$/);

    await userEvent.keyboard('=');
    expect(entry()).toHaveTextContent(/^5$/);
    expect(alert()).toBeEmptyDOMElement();
    expect(asked[1]).toEqual(asked[0]);
  });

  it('announces that only clear works once a key is ignored: 2 + 3 = + 4 = is never 5', async () => {
    const asked = stubApi(new TypeError('Failed to fetch'));
    render(<App />);
    await userEvent.keyboard('2+3=');
    const before = alert().firstChild;
    expect(before).not.toHaveClass('reminder');

    await userEvent.keyboard('+');
    expect(alert()).toHaveTextContent(onlyClear);
    // The text is a new element, so it flashes and screen readers announce it.
    expect(alert().firstChild).not.toBe(before);
    expect(alert().firstChild).toHaveClass('reminder');

    await userEvent.keyboard('4=');
    expect(alert()).toHaveTextContent(onlyClear);
    expect(entry()).toHaveTextContent(/^3$/);
    expect(asked).toHaveLength(1);
  });

  describe('with a slow API', () => {
    /** An answer that arrives only when the test sends it. */
    function delayed() {
      let send: (response: Response) => void = () => {};
      const response = new Promise<Response>((resolve) => (send = resolve));
      return { response, send };
    }

    it('gives 225 for 2 + 3 x 45 = typed before the first answer', async () => {
      const first = delayed();
      const asked = stubApi(first.response, result(225));
      render(<App />);
      await userEvent.keyboard('2+3*');
      await click('4', '5', 'Equals');
      expect(screen.getByText('Calculating…')).toBeInTheDocument();
      expect(asked).toHaveLength(1);

      first.send(result(5));
      expect(await screen.findByText('Result: 225')).toBeInTheDocument();
      expect(screen.queryByText('Calculating…')).not.toBeInTheDocument();
      expect(asked).toEqual([
        { operation: 'add', a: 2, b: 3 },
        { operation: 'multiply', a: 5, b: 45 },
      ]);
    });

    it.each<[string, string, Response, string, string]>([
      ['a math error', '5/0=+45=', mathError('Cannot divide by zero.'), 'Cannot divide by zero. Press AC to clear.', '0'],
      ['an unreachable API', '2+3=+4=', new Response('', { status: 502 }), 'Connection problem. Press AC to clear.', '3'],
    ])('drops the waiting keys after %s, and says so until clear', async (_, keys, answer, message, shown) => {
      const first = delayed();
      const asked = stubApi(first.response);
      render(<App />);
      await userEvent.keyboard(keys);
      first.send(answer);
      expect(await screen.findByText(message)).toBeInTheDocument();

      await userEvent.keyboard('45=');
      expect(alert()).toHaveTextContent(message);
      expect(entry()).toHaveTextContent(new RegExp(`^${shown}$`));
      expect(asked).toHaveLength(1);

      await click('Clear');
      expect(alert()).toBeEmptyDOMElement();
      expect(pending()).toBeEmptyDOMElement();
    });

    it('ignores the answer to a cancelled calculation, even if another one is running', async () => {
      const first = delayed();
      const second = delayed();
      stubApi(first.response, second.response);
      render(<App />);
      await userEvent.keyboard('2+3={Escape}4*5=');
      first.send(result(5));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(entry()).toHaveTextContent(/^5$/);
      expect(pending()).toHaveTextContent('4 ×');

      second.send(result(20));
      expect(await screen.findByText('Result: 20')).toBeInTheDocument();
    });
  });
});
