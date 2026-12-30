import { useEffect, useReducer } from 'react';
import { calculate } from './api/client';
import { keyFromKeyboard } from './calculator/keys';
import { initialState, reducer } from './calculator/reducer';
import { Display } from './components/Display';
import { Keypad } from './components/Keypad';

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

  return (
    <main className="calculator">
      <h1>Calculator</h1>
      <Display state={state} />
      <Keypad active={state.pending?.operator} onPress={(key) => dispatch({ type: 'pressed', key })} />
    </main>
  );
}
