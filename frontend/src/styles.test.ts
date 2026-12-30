import { expect, it } from 'vitest';
import css from './styles.css?raw';

/** The red, green and blue of a variable in the dark theme, from 0 to 1. The operations use it in both. */
function colour(name: string): number[] {
  const hex = new RegExp(`--${name}: #(\\w{6});`).exec(css)?.[1];
  if (!hex) throw new Error(`No colour named ${name}`);
  return [0, 2, 4].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

/** Contrast ratio as defined by WCAG. `brightness` is the CSS filter of a pressed key. */
function contrast(a: number[], b: number[], brightness: number): number {
  const [dark = 0, light = 0] = [a, b]
    .map((rgb) => {
      const [red = 0, green = 0, blue = 0] = rgb
        .map((value) => value * brightness)
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    })
    .sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

it.each([
  ['add', '#1dca95', 'operator-text'],
  ['subtract', '#fe6b73', 'operator-text'],
  ['multiply', '#a445d0', 'multiply-text'],
  ['divide', '#fea503', 'operator-text'],
])('%s has the agreed colour and a readable symbol at rest, hovered and pressed', (name, hex, text) => {
  expect(css).toContain(`--${name}: ${hex};`);
  expect(css).toMatch(new RegExp(`\\[data-key='${name}'\\] \\{\\s+--fill: var\\(--${name}\\);\\s+--fill-hover: var\\(--${name}-hover\\);`));
  for (const fill of [name, `${name}-hover`]) {
    for (const brightness of [1, 0.9]) {
      expect(contrast(colour(fill), colour(text), brightness)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

it('blackens only the name of a logo with light lettering, and only in the light theme', () => {
  const light = /@media \(prefers-color-scheme: light\) \{\s+\.black-name[\s\S]*?\n\}/.exec(css)?.[0] ?? '';
  expect(light).toMatch(/\.black-name picture img \{\s+clip-path: inset\(0 76\.7% 0 0\);\s+\}/);
  expect(light).toMatch(
    /\.black-name \.name \{\s+display: block;\s+clip-path: inset\(0 0 0 23\.3%\);\s+filter: brightness\(0\);/,
  );
  expect(css.match(/brightness\(0\)/g)).toHaveLength(1);
  expect(css).toMatch(/\.logo \.name \{\s+display: none;/);
  expect(css).toMatch(/\.logo img \{\s+grid-area: 1 \/ 1;/); // both copies in the same place
});
