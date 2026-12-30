import { describe, expect, it } from 'vitest';
import { keyFromKeyboard } from './keys';

describe('keyFromKeyboard', () => {
  it.each([
    ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'],
    ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8'], ['9', '9'],
    ['.', 'point'], [',', 'point'],
    ['+', 'add'], ['-', 'subtract'], ['*', 'multiply'], ['x', 'multiply'], ['/', 'divide'],
    ['^', 'power'], ['p', 'power'], ['r', 'sqrt'], ['R', 'sqrt'], ['n', 'negate'], ['%', 'percentage'],
    ['Backspace', 'backspace'], ['Escape', 'clear'], ['Delete', 'backspace'],
    ['=', 'equals'], ['Enter', 'equals'],
    ['q', undefined], ['Shift', undefined],
  ])('%s presses %s', (eventKey, key) => {
    expect(keyFromKeyboard(eventKey)).toBe(key);
  });
});
