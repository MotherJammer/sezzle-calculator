import type { CSSProperties } from 'react';
import { formatEntry, formatNumber } from '../calculator/format';
import { operators } from '../calculator/keys';
import type { State } from '../calculator/reducer';

export function Display({ state }: { state: State }) {
  const { pending, request, error } = state;
  const entry = formatEntry(state);
  // The style sheet uses the length to shrink long numbers instead of cutting them.
  const length = { '--length': entry.length } as CSSProperties;

  return (
    <div className="display">
      <p className="pending" data-testid="pending">
        {pending && `${formatNumber(pending.left)} ${operators[pending.operator].symbol}`}
      </p>
      <p className="entry" data-testid="entry" style={length}>
        {entry}
      </p>
      <div className="message">
        <p role="alert">
          {/* A new key replaces the text, so it flashes and is announced again when a number is ignored. */}
          {error && (
            <span key={error.ignored} className={error.ignored > 0 ? 'reminder' : undefined}>
              {error.message}
            </span>
          )}
        </p>
        {request && <p className="busy">Calculating…</p>}
      </div>
      <p role="status" className="visually-hidden">
        {announcement(state)}
      </p>
    </div>
  );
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
