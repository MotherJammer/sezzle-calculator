import type { State } from '../calculator/reducer';

/** Errors and progress, on the bottom strip of the screen. */
export function Message({ state: { request, error } }: { state: State }) {
  return (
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
  );
}
