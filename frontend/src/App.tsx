import { useEffect, useReducer } from 'react';
import { calculate } from './api/client';
import { eraseKeys, keyFromKeyboard, mainKeys } from './calculator/keys';
import { initialState, reducer, type Key } from './calculator/reducer';
import { Display } from './components/Display';
import { Keypad } from './components/Keypad';
import { Message } from './components/Message';

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { request } = state;

  useEffect(() => {
    if (!request) return;
    let active = true;
    void calculate(request.calculation).then((outcome) => {
      if (!active) return;
      dispatch(
        outcome.ok
          ? { type: 'succeeded', result: outcome.result }
          : { type: 'failed', message: outcome.message, retryable: outcome.retryable },
      );
    });
    return () => {
      active = false;
    };
  }, [request]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      // Enter on a key reached with Tab presses that key.
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
      const key = keyFromKeyboard(event.key);
      if (!key) return;
      event.preventDefault(); // for example, "/" opens a search box in some browsers
      dispatch({ type: 'pressed', key });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onPress = (key: Key) => dispatch({ type: 'pressed', key });

  return (
    <main className="calculator">
      <h1>Calculator</h1>
      <div className="screen">
        <Display state={state} />
        <div className="strip">
          <Message state={state} />
          <Keypad name="Erase" keys={eraseKeys} onPress={onPress} />
        </div>
      </div>
      <Keypad name="Keypad" keys={mainKeys} active={state.pending?.operator} onPress={onPress} />
    </main>
  );
}
