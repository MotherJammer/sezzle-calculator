import { describe, expect, it } from 'vitest';
import { formatEntry, formatNumber } from './format';
import { initialState } from './reducer';

describe('formatNumber', () => {
  it.each([
    ['0', '0'],
    ['1234567.5', '1,234,567.5'],
    ['-1234', '-1,234'],
    ['0.30000000000000004', '0.3'],
    ['0.3333333333333333', '0.333333333333'],
    ['1234.56789', '1,234.56789'],
    ['999999999999', '999,999,999,999'],
    ['999999999999.9', '1e12'],
    ['1234567890123', '1.23456789012e12'],
    ['1e+21', '1e21'],
    ['-1.5e-7', '-1.5e-7'],
    ['0.000001', '0.000001'],
  ])('%s -> %s', (text, shown) => {
    expect(formatNumber(text)).toBe(shown);
  });
});

describe('formatEntry', () => {
  it('shows typed text as typed, with separators', () => {
    expect(formatEntry({ ...initialState, entry: '1234.50' })).toBe('1,234.50');
    expect(formatEntry({ ...initialState, entry: '-0.' })).toBe('-0.');
  });

  it('rounds results', () => {
    expect(formatEntry({ ...initialState, entry: '0.30000000000000004', mode: 'result' })).toBe('0.3');
  });
});
