import { keys } from '../calculator/keys';
import type { Key, Operator } from '../calculator/reducer';

interface Props {
  /** The pending operation, whose key is highlighted. */
  active: Operator | undefined;
  onPress: (key: Key) => void;
}

export function Keypad({ active, onPress }: Props) {
  return (
    <div className="keypad" role="group" aria-label="Keypad">
      {keys.map(({ key, label, name, shortcuts, kind, size }) => (
        <button
          key={key}
          type="button"
          className={`key ${kind}${size ? ` ${size}` : ''}${key === active ? ' active' : ''}`}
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
