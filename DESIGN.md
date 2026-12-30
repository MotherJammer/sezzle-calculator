# Design

> Status: approved by the human on 2026-12-30, before coding.

## Done means
- Seven operations work end to end: add, subtract, multiply, divide, power, square root, percentage.
- Invalid input and undefined results show a clear message, never a crash or a wrong number.
- The interface is usable on a phone-width screen and with a keyboard.
- Both layers have unit tests, and a coverage report can be produced with one command each.
- CI runs all checks and builds the Docker image.
- The README covers setup, running both parts, API examples and design decisions.
- `CLAUDE.md`, the reviewer agent and `AI_WORKFLOW.md` show how AI was used, with the real prompts in `PROMPTS.md` as an appendix.
- The reviewer agent has run, and its findings are fixed or answered.

## Decisions
| Topic | Choice | Why |
|---|---|---|
| API shape | One endpoint: `POST /api/v1/calculate` | Operations share validation and response format. Adding one does not add a route. |
| Request | `{"operation": "divide", "a": 10, "b": 4}` | Explicit and easy to call with curl. `b` is omitted for square root. |
| Success | `200 {"result": 2.5}` | |
| Errors | `{"error": {"code": "division_by_zero", "message": "..."}}` | Stable code for the client, readable message for people. |
| Status codes | `400` malformed or invalid request, `422` valid request with no real, finite result | Separates a client bug from a math limit. |
| Numbers | `float64`, shown with up to 12 significant digits | Enough for a general calculator. Not meant for money: that would need decimals. |
| Percentage | API: `a` percent of `b` (`a * b / 100`). Keypad: `200 + 10 %` becomes `200 + 20`; otherwise `50 %` becomes `0.5` | Matches common calculators, and both cases use the same API operation. |
| Go | Standard library only | `net/http` covers one endpoint. |
| Frontend | Vite, React, strict TypeScript, Vitest, Testing Library | Small and standard. No state library is needed. |
| UI | Calculator keypad with a display showing the pending operation, plus physical keyboard support | Behaves like a finished product people already know how to use. |
| Keypad layout | Five columns, like Casio's scientific calculators, with DEL and AC in the top right corner | The human asked for it: a layout people already know, with erasing kept apart. See "Keypad layout" below. |
| Visual style | In line with Sezzle's: dark purple, soft glow, glass card, pill keys, mint accent | The human asked for it, to show attention to detail. See "Visual style" below. |
| UI state | One pure reducer (`state + key -> state`), separate from components and API calls | Every key sequence can be tested without a browser or a server. |
| Docker | One image: Go serves the API and the built frontend | One command to run, and no CORS in production. |

## Keypad behaviour
- Keys: digits, decimal point, sign change, `+ - x / x^y sqrt %`, backspace, clear, equals.
- Operations run in the order entered: `2 + 3 x 4 =` gives `20`. The display always shows the pending operation, so the order is visible.
- Pressing a second operator before a number replaces the first one.
- All arithmetic happens in the API. Only one request runs at a time, so results cannot arrive out of order. Keys pressed meanwhile are kept and applied in order when the answer arrives. If the request fails, they are dropped. (Changed with the human's approval on 2026-12-30. Before, those keys were ignored, and fast typing with a slow API could give a wrong number.)
- After an error, the message stays visible until the next number or clear. If the failure dropped waiting keys, numbers are ignored too, until a retry with equals works or clear is pressed. (Approved by the human on 2026-12-30, so that the message cannot be missed while typing fast.) If the API is unreachable, the entered values are kept so the user can retry.

## Keypad layout
Requested by the human on 2026-12-30: erase keys in the top right corner and easy to tell apart, following a calculator standard if there is one, with Casio as the reference.

```
√   xʸ  %   DEL AC
7   8   9   ×   ÷
4   5   6   +   −
1   2   3   +   =
[  0  ] .   ±   =
```

- `0` fills two columns; `+` and `=` fill two rows. The human asked for a smaller equals (it filled two columns and two rows before), in the bottom right corner. The wide `0` and the tall `+` are our way to fill the space it left, as on desktop calculators, without gaps or new keys.
- Four groups look different: numbers, functions, operations and erasing. Equals stands alone. Labels and position tell them apart too, not only colour.
- **Not confirmed:** the coordinating Claude found no mandatory standard for calculators. ISO/IEC 9995-4 covers numeric keypads, and it could not confirm that it applies here. The Casio layout (`7 8 9 DEL AC` / `4 5 6 × ÷` / `1 2 3 + −` / `0 . =`) comes from a key list and general knowledge, not from a checked photo.
- **Our own choices:** a row of functions at the top, so DEL and AC sit in that row and the operations move one row down. Only the arrangement follows Casio, not its look, name or logo.

## Visual style
Requested by the human on 2026-12-30: a style similar to Sezzle's. It is inspiration only: no Sezzle logo, name, images or fonts, and no added packages.

- **Confirmed:** `#382757` is the theme colour Sezzle's site declares, as reported by the coordinating Claude.
- **Approximate:** the rest of the dark palette was sampled from four JPEG screenshots of Sezzle's mobile site, sent by the human. The implementing agent received the values and a description, not the images.
- **Our own choices:** the light theme (purple replaces mint for text and borders, which would not be readable), the error colours, a lighter secondary text for contrast, and how the style maps to the keys. The erase keys are coral, a colour used for nothing else. Equals is the only key filled with mint, and the pending operation has a thin border.
- Colours, radii, shadows and fonts are CSS variables at the top of `frontend/src/styles.css`.

## Out of scope
Expression parsing, history, accounts and persistence.

## Assumptions made while building the API
> Added by the implementing agent.

Approved by the human on 2026-12-30:
- Numbers too small for `float64` become `0`, in the input as well as in the result. So `1 / 1e-400` is a division by zero.
- `0^0` is `1`.

Pending human approval:
- Operation names are `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt` and `percentage`.
- The API returns the full `float64`. Rounding to 12 significant digits is done by the client.
- `0` to a negative power is a division by zero.
- Bodies over 1024 bytes get `400`. Methods other than POST get `405`, with the same JSON error format.
- JSON follows Go's defaults: field names ignore case, the last duplicate wins, and `"b": null` counts as omitted. Unknown fields are rejected.

## Open decision
The rule above only helps when keys were already waiting. If the API fails faster than the next key, nothing was waiting, so the next digit clears the message and joins the old number: `2 + 3 x 45 =` can still end in `347`.
Proposed change, waiting for the human: after any unreachable-API failure, ignore numbers until a retry with equals works or clear is pressed. It would replace "A number continues the entry" below.

## Assumptions made while building the interface
> Added by the implementing agent. Pending human approval.

- `%` takes a percentage of the first number only after `+` or `-`. After `x`, `/` or `x^y`, `10 %` is `0.1`.
- Clear does not wait for a running request: it cancels it at once, along with the keys waiting for it.
- Waiting keys are not shown until they are applied. After 0.4 seconds, the display says "Calculating…".
- When a math error drops waiting keys, the message adds "Press AC to continue."
- After a math error, the next number starts a new calculation. Other keys do nothing until then, except clear.
- If the API is unreachable, equals repeats the exact request that failed. The message hides while the retry runs. A number continues the entry, unless waiting keys were dropped. Other keys do nothing until then, except clear.
- Known limit: if the failure arrives just before a quickly typed equals, that equals retries at once. The digits lost before it must be typed again; the pending operation on the display shows it.
- A request is given up after 8 seconds and treated as an unreachable API.
- Up to 12 digits can be typed. Results of `1e12` or more, or below `0.000001`, use an exponent.
- Equals does nothing while the second number is missing. Backspace edits typed numbers only, not results.
- `sqrt` and `%` pressed right after an operator use the number on the display. Sign change there starts a negative second number.
- Keyboard: `r` square root, `^` or `p` power, `n` sign change, Escape clear, Enter equals. Backspace and Delete both erase one digit, like the DEL key (requested by the human on 2026-12-30). Enter on a key reached with Tab presses that key.
