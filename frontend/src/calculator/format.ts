import { MAX_DIGITS, type State } from './reducer';

/** The entry as shown on screen: typed text stays as typed, results are rounded. */
export function formatEntry({ entry, mode }: State): string {
  return mode === 'typing' ? group(entry) : formatNumber(entry);
}

/** Rounds to 12 significant digits. Very large or small numbers use an exponent, such as 1.5e20. */
export function formatNumber(text: string): string {
  const rounded = Number(Number(text).toPrecision(MAX_DIGITS));
  const size = Math.abs(rounded);
  if (size !== 0 && (size >= 10 ** MAX_DIGITS || size < 1e-6)) {
    const [digits, exponent] = rounded.toExponential().split('e');
    return `${digits}e${Number(exponent)}`;
  }
  return group(String(rounded));
}

/** Adds thousands separators to the whole part: 1234.5 -> 1,234.5 */
function group(text: string): string {
  const [whole = '', ...decimals] = text.split('.');
  return [whole.replace(/\B(?=(\d{3})+$)/g, ','), ...decimals].join('.');
}
