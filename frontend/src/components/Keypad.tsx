import type { KeyInfo } from '../calculator/keys';
import type { Key, Operator } from '../calculator/reducer';

interface Props {
  name: string;
  keys: KeyInfo[];
  /** The pending operation, whose key is highlighted. */
  active?: Operator | undefined;
  onPress: (key: Key) => void;
}

export function Keypad({ name: groupName, keys, active, onPress }: Props) {
  return (
    <div className="keypad" role="group" aria-label={groupName}>
      {keys.map(({ key, label, name, shortcuts, kind }) => (
        <button
          key={key}
          type="button"
          className={`key ${kind}${key === active ? ' active' : ''}`}
          data-key={key} // styles.css gives each basic operation its own colour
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
