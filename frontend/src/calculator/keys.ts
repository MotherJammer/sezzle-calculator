import type { Key, Operator } from './reducer';

export interface KeyInfo {
  key: Key;
  label: string;
  /** Spoken by screen readers. */
  name: string;
  /** Values of KeyboardEvent.key that press it. The first one is shown as a hint. */
  shortcuts: string[];
  kind: 'number' | 'function' | 'operator' | 'erase' | 'equals';
}

/** The erase keys, at the top right, beside the messages. */
export const eraseKeys: KeyInfo[] = [
  { key: 'backspace', label: 'DEL', name: 'Backspace', shortcuts: ['Backspace', 'Delete'], kind: 'erase' },
  { key: 'clear', label: 'AC', name: 'Clear', shortcuts: ['Escape'], kind: 'erase' },
];

/** The other keys, in the order they appear on the five-column keypad. */
export const mainKeys: KeyInfo[] = [
  { key: '7', label: '7', name: '7', shortcuts: ['7'], kind: 'number' },
  { key: '8', label: '8', name: '8', shortcuts: ['8'], kind: 'number' },
  { key: '9', label: '9', name: '9', shortcuts: ['9'], kind: 'number' },
  { key: 'sqrt', label: '√', name: 'Square root', shortcuts: ['r'], kind: 'function' },
  { key: 'power', label: 'xʸ', name: 'To the power of', shortcuts: ['^', 'p'], kind: 'function' },

  { key: '4', label: '4', name: '4', shortcuts: ['4'], kind: 'number' },
  { key: '5', label: '5', name: '5', shortcuts: ['5'], kind: 'number' },
  { key: '6', label: '6', name: '6', shortcuts: ['6'], kind: 'number' },
  { key: 'percentage', label: '%', name: 'Percent', shortcuts: ['%'], kind: 'function' },
  { key: 'multiply', label: '×', name: 'Multiply', shortcuts: ['*', 'x'], kind: 'operator' },

  { key: '1', label: '1', name: '1', shortcuts: ['1'], kind: 'number' },
  { key: '2', label: '2', name: '2', shortcuts: ['2'], kind: 'number' },
  { key: '3', label: '3', name: '3', shortcuts: ['3'], kind: 'number' },
  { key: 'subtract', label: '−', name: 'Subtract', shortcuts: ['-'], kind: 'operator' },
  { key: 'divide', label: '÷', name: 'Divide', shortcuts: ['/'], kind: 'operator' },

  { key: '0', label: '0', name: '0', shortcuts: ['0'], kind: 'number' },
  { key: 'point', label: '.', name: 'Decimal point', shortcuts: ['.', ','], kind: 'number' },
  { key: 'negate', label: '±', name: 'Change sign', shortcuts: ['n'], kind: 'function' },
  { key: 'add', label: '+', name: 'Add', shortcuts: ['+'], kind: 'operator' },
  { key: 'equals', label: '=', name: 'Equals', shortcuts: ['=', 'Enter'], kind: 'equals' },
];

/** How the pending operation is written, and how it is spoken. */
export const operators: Record<Operator, { symbol: string; spoken: string }> = {
  add: { symbol: '+', spoken: 'plus' },
  subtract: { symbol: '−', spoken: 'minus' },
  multiply: { symbol: '×', spoken: 'times' },
  divide: { symbol: '÷', spoken: 'divided by' },
  power: { symbol: '^', spoken: 'to the power of' },
};

const byShortcut = new Map(
  [...eraseKeys, ...mainKeys].flatMap(({ key, shortcuts }) => shortcuts.map((shortcut) => [shortcut, key] as const)),
);

export function keyFromKeyboard(eventKey: string): Key | undefined {
  return byShortcut.get(eventKey.length === 1 ? eventKey.toLowerCase() : eventKey);
}
