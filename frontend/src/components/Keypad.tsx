import { keys } from '../calculator/keys';
import type { Key } from '../calculator/reducer';

export function Keypad({ onPress }: { onPress: (key: Key) => void }) {
  return (
    <div className="keypad" role="group" aria-label="Keypad">
      {keys.map(({ key, label, name, shortcuts, kind, wide }) => (
        <button
          key={key}
          type="button"
          className={`key ${kind}${wide ? ' wide' : ''}`}
          aria-label={name}
          title={`${name} (${shortcuts.join(' or ')})`}
          // Keeps the focus off a clicked key, so that Enter means equals and not that key again.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPress(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
