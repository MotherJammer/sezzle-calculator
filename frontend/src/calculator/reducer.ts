// The calculator's behaviour as a pure function: state + action -> state.
// It never does arithmetic. When a key needs a result, it leaves a `request`
// in the state; the app sends it and reports back with `succeeded` or `failed`.

export type Operator = 'add' | 'subtract' | 'multiply' | 'divide' | 'power';
export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type Key =
  | Digit
  | Operator
  | 'point'
  | 'negate'
  | 'sqrt'
  | 'percentage'
  | 'backspace'
  | 'clear'
  | 'equals';

type RequestKey = Operator | 'sqrt' | 'percentage' | 'equals';

export interface Calculation {
  operation: Operator | 'sqrt' | 'percentage';
  a: number;
  b?: number;
}

export interface State {
  /** The main number, as text. Results keep full precision; only the display rounds. */
  entry: string;
  /**
   * typing: digits are added to the entry.
   * operator: an operator was just pressed, so the next digit starts the second number.
   * result: the entry came from the API or was closed with equals; a digit replaces it.
   */
  mode: 'typing' | 'operator' | 'result';
  pending: { left: string; operator: Operator } | null;
  /** The calculation in progress and the key that asked for it. */
  request: { calculation: Calculation; key: RequestKey } | null;
  /** Keys pressed while a request runs, applied in order when the answer arrives. */
  held: Key[];
  /**
   * An error stays until clear. Equals can repeat the request only while `retryKey` is set:
   * after a connection failure, if no key was lost or ignored and equals can only mean "retry".
   * `ignored` counts the keys pressed since, so the display can point at the message again.
   */
  error: { message: string; retryKey: RequestKey | null; ignored: number } | null;
}

export type Action =
  | { type: 'pressed'; key: Key }
  | { type: 'succeeded'; result: number }
  | { type: 'failed'; message: string; retryable: boolean };

/** Every typed digit fits on the display, so nothing typed is ever hidden by rounding. */
export const MAX_DIGITS = 12;

export const initialState: State = {
  entry: '0',
  mode: 'typing',
  pending: null,
  request: null,
  held: [],
  error: null,
};

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'pressed':
      return pressOrHold(state, action.key);
    case 'succeeded':
      if (!state.request) return state;
      // If a held key starts another request, the keys after it are held again.
      return state.held.reduce(
        pressOrHold,
        applyResult({ ...state, held: [] }, state.request.key, String(action.result)),
      );
    case 'failed': {
      if (!state.request) return state;
      // The held keys counted on a result that never came, so they are dropped.
      // The entered values stay on the display.
      // Inside an operation, equals after a square root or percentage could also mean "calculate".
      const { key } = state.request;
      const ambiguous = state.pending !== null && (key === 'sqrt' || key === 'percentage');
      const canRetry = action.retryable && state.held.length === 0 && !ambiguous;
      return {
        ...state,
        request: null,
        held: [],
        error: {
          message: action.message,
          retryKey: canRetry ? key : null,
          ignored: 0,
        },
      };
    }
  }
}

/** Clear never waits: it cancels the running request. */
function pressOrHold(state: State, key: Key): State {
  if (state.request && key !== 'clear') return { ...state, held: [...state.held, key] };
  return press(state, key);
}

function press(state: State, key: Key): State {
  if (key === 'clear') return initialState;
  if (state.error) return pressAfterError(state, state.error, key);

  switch (key) {
    case 'point':
      return typePoint(state);
    case 'negate':
      return negate(state);
    case 'backspace':
      return backspace(state);
    case 'equals':
      return equals(state);
    case 'sqrt':
      return ask(state, key, { operation: 'sqrt', a: Number(state.entry) });
    case 'percentage':
      return ask(state, key, percentage(state));
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
    case 'power':
      return pressOperator(state, key);
    default:
      return typeDigit(state, key);
  }
}

/**
 * Any key ignored here may belong to a longer calculation typed quickly, so a retry
 * would leave it incomplete. From then on, only clear goes on.
 */
function pressAfterError(state: State, error: NonNullable<State['error']>, key: Key): State {
  if (key === 'equals' && error.retryKey) return press({ ...state, error: null }, error.retryKey);
  return { ...state, error: { ...error, retryKey: null, ignored: error.ignored + 1 } };
}

/** The number being typed, or a fresh zero if the entry is a result or follows an operator. */
function typedSoFar(state: State): string {
  return state.mode === 'typing' ? state.entry : '0';
}

function typeDigit(state: State, digit: Digit): State {
  const text = typedSoFar(state);
  if (text.replace(/\D/g, '').length >= MAX_DIGITS) return state;
  const entry = text === '0' ? digit : text === '-0' ? `-${digit}` : text + digit;
  return { ...state, entry, mode: 'typing' };
}

function typePoint(state: State): State {
  const text = typedSoFar(state);
  return { ...state, entry: text.includes('.') ? text : `${text}.`, mode: 'typing' };
}

function negate(state: State): State {
  // After an operator, or on a zero result, the sign belongs to the number about to be typed.
  if (state.mode === 'operator' || (state.mode === 'result' && Number(state.entry) === 0)) {
    return { ...state, entry: '-0', mode: 'typing' };
  }
  const entry = state.entry.startsWith('-') ? state.entry.slice(1) : `-${state.entry}`;
  return { ...state, entry };
}

function backspace(state: State): State {
  if (state.mode !== 'typing') return state;
  const entry = state.entry.slice(0, -1);
  return { ...state, entry: entry === '' || entry === '-' ? '0' : entry };
}

function pressOperator(state: State, operator: Operator): State {
  if (state.pending && state.mode === 'operator') {
    return { ...state, pending: { ...state.pending, operator } };
  }
  if (state.pending) return ask(state, operator, pendingCalculation(state.pending, state.entry));
  const left = tidy(state.entry);
  return { ...state, entry: left, mode: 'operator', pending: { left, operator } };
}

function equals(state: State): State {
  if (state.mode === 'operator') return state; // the second number is still missing
  if (state.pending) return ask(state, 'equals', pendingCalculation(state.pending, state.entry));
  return { ...state, entry: tidy(state.entry), mode: 'result' };
}

/** `200 + 10 %` takes 10 percent of 200. Anywhere else, `50 %` is 50 percent of 1. */
function percentage({ entry, pending }: State): Calculation {
  const ofLeft = pending?.operator === 'add' || pending?.operator === 'subtract';
  return { operation: 'percentage', a: Number(entry), b: ofLeft ? Number(pending.left) : 1 };
}

function pendingCalculation(pending: NonNullable<State['pending']>, right: string): Calculation {
  return { operation: pending.operator, a: Number(pending.left), b: Number(right) };
}

function ask(state: State, key: RequestKey, calculation: Calculation): State {
  return { ...state, request: { calculation, key } };
}

function applyResult(state: State, key: RequestKey, entry: string): State {
  const done: State = { ...state, entry, mode: 'result', request: null };
  switch (key) {
    case 'sqrt':
    case 'percentage':
      return done; // only the current number changed; the pending operation stays
    case 'equals':
      return { ...done, pending: null };
    default:
      return { ...done, mode: 'operator', pending: { left: entry, operator: key } };
  }
}

/** Turns typed text such as `5.` or `-0` into a plain number. */
function tidy(text: string): string {
  return String(Number(text));
}
