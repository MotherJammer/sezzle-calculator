import type { CSSProperties } from 'react';
import { formatEntry, formatNumber } from '../calculator/format';
import { operators } from '../calculator/keys';
import type { State } from '../calculator/reducer';

export function Display({ state }: { state: State }) {
  const { pending } = state;
  const entry = formatEntry(state);
  const left = pending ? `${formatNumber(pending.left)} ${operators[pending.operator].symbol}` : '';

  return (
    <div className="display">
      <p className="pending" data-testid="pending" style={lengthOf(left)}>
        {left}
      </p>
      <p className="entry" data-testid="entry" style={lengthOf(entry)}>
        {entry}
      </p>
      <p role="status" className="visually-hidden">
        {announcement(state)}
      </p>
    </div>
  );
}

/** The style sheet uses the length to shrink long numbers instead of cutting them. */
function lengthOf(text: string) {
  return { '--length': Math.max(text.length, 1) } as CSSProperties;
}

/** Results and operators are spoken. Typed digits are not: the pressed key already was. */
function announcement(state: State): string {
  if (state.request || state.error) return '';
  if (state.mode === 'result') return `Result: ${formatEntry(state)}`;
  if (state.mode === 'operator' && state.pending) {
    return `${formatEntry(state)} ${operators[state.pending.operator].spoken}`;
  }
  return '';
}
