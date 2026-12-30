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
| Keypad layout | Five columns of equal keys, after a physical calculator, with DEL and AC in the top right corner | The human asked for it: a layout people already know, with erasing kept apart. See "Keypad layout" below. |
| Visual style | In line with Sezzle's: dark purple, soft glow, glass card, pill keys, and the logo's colours on the four basic operations | The human asked for it, to show attention to detail. See "Visual style" below. |
| UI state | One pure reducer (`state + key -> state`), separate from components and API calls | Every key sequence can be tested without a browser or a server. |
| Docker | One image: Go serves the API and the built frontend, when `STATIC_DIR` says where it is | One command to run, and no CORS in production. The image has only the program and the files, and runs without root. |

## Keypad behaviour
- Keys: digits, decimal point, sign change, `+ - x / x^y sqrt %`, backspace, clear, equals.
- Operations run in the order entered: `2 + 3 x 4 =` gives `20`. The display always shows the pending operation, so the order is visible.
- Pressing a second operator before a number replaces the first one.
- All arithmetic happens in the API. Only one request runs at a time, so results cannot arrive out of order. Keys pressed meanwhile are kept and applied in order when the answer arrives. If the request fails, they are dropped. (Changed with the human's approval on 2026-12-30. Before, those keys were ignored, and fast typing with a slow API could give a wrong number.)
- Every error stays on the display until clear is pressed. The message always says what works at that moment.
- The only exception is equals after a connection failure: it repeats the request, if no key was lost or ignored. It is not offered when a square root or percentage fails inside another operation, because there equals could also mean "calculate" (`1 + 9 sqrt = 4 =` could end in `5`). Any other key removes that option, and the message changes to say so. (Approved by the human on 2026-12-30. Before, fast typing could hide a message and show a wrong number: `2 + 3 = + 4 =` could end in `5`, and `5 / 0 + 45 =` in `45`.)

## Keypad layout
Requested by the human on 2026-12-30, in several steps: erase keys in the top right corner and easy to tell apart, a layout people know, and one-key sizes for `+` and `0`. For the final grid they sent a photo of a physical calculator as the reference.

```
[ logo     ] DEL AC     <- the logo or title; messages take its place
7   8   9   √   xʸ
4   5   6   +   −
1   2   3   ×   ÷
0   .   ±   %   =
```

- Every key is the same size, including `=` and `+`. An earlier version had a larger equals; the photo has no double keys.
- DEL and AC sit over the last two columns. The screen has a notch around them, so it is shaped like an L and the keypad seems to rise into it. (Requested by the human on 2026-12-30.)
- The space on their left holds the logo. An error replaces it until clear, and "Calculating…" while a slow request runs. Nothing moves, except with text enlarged to about 200%, where a long message can push the keypad down.
- Four groups look different: numbers, functions, operations and erasing. Equals stands alone. Labels and position tell them apart too, not only colour.
- **From the photo:** the five-column grid of equal keys. The implementing agent received a description of it, not the image.
- The four basic operations form a square, requested by the human on 2026-12-30, in an order that follows the flow of colours in the logo: green, coral, purple, orange. The coordinating Claude proposed the exact places from the image. The keys do not imitate the logo's shape.
- **Our own choices:** `xʸ` takes the place of the photo's CE key, and there are no memory or power keys. Only the arrangement follows the photo, not the look or brand.
- **Not confirmed:** the coordinating Claude found no mandatory layout standard for calculators.

## Visual style
Requested by the human on 2026-12-30: a style similar to Sezzle's. It is inspiration only: no Sezzle images or fonts, and no added packages. The one exception is the logo, below.

- **Confirmed:** `#382757` is the theme colour Sezzle's site declares, as reported by the coordinating Claude.
- **Approximate:** the rest of the dark palette was sampled from four JPEG screenshots of Sezzle's mobile site, sent by the human. The implementing agent received the values and a description, not the images.
- **Our own choices:** the light theme (purple replaces mint for text and borders, which would not be readable), the error colours, a lighter secondary text for contrast, and how the style maps to the keys. The pending operation has a ring around its key.
- **Operation colours**, requested by the human on 2026-12-30: `+` green `#1dca95`, `−` coral `#fe6b73`, `×` purple `#a445d0`, `÷` orange `#fea503`. The coordinating Claude measured them in a small JPEG of the logo, so they are approximate. Which colour goes to which operation is our choice. Only the colours are used, not the logo or its shape.
- The operation keys are flat, like the others, and the same in both themes. Their symbols are nearly black, except on purple, where only white is readable. The symbol identifies the operation; colour is never the only sign.
- To stay apart from those four, two keys changed colour: DEL and AC went from coral to periwinkle blue, and equals from mint to pale lavender (dark purple in the light theme).
- **Logo**, requested by the human on 2026-12-30: the official file goes in `frontend/src/brand/`, whose README gives the names and formats. The human supplied `logo-dark.png`, which is used unchanged; the agents did not draw, imitate or download it. Its name is white, so the light theme shows the name in black and the symbol in its colours. It is the same file, shown twice and cut with CSS between the symbol and the name. (Requested by the human on 2026-12-30: "in colour" also in the light theme, after trying a dark plate and an all-black logo.) If a version with dark lettering is added, it is shown as it is. Without any file, the title "Calculator" takes its place.
- Colours, radii, shadows and fonts are CSS variables at the top of `frontend/src/styles.css`.

## Out of scope
Expression parsing, history, accounts and persistence.

## Assumptions made while building the API
> Added by the implementing agent.

All approved by the human on 2026-12-30:
- Numbers too small for `float64` become `0`, in the input as well as in the result. So `1 / 1e-400` is a division by zero.
- `0^0` is `1`.
- Operation names are `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt` and `percentage`.
- The API returns the full `float64`. Rounding to 12 significant digits is done by the client.
- `0` to a negative power is a division by zero.
- Bodies over 1024 bytes get `400`. Methods other than POST get `405` and unknown paths `404`, with the same JSON error format.
- JSON follows Go's defaults: field names ignore case, the last duplicate wins, and `"b": null` counts as omitted. Unknown fields are rejected.

## Assumptions made while building the interface
> Added by the implementing agent. All approved by the human on 2026-12-30.

- `%` takes a percentage of the first number only after `+` or `-`. After `x`, `/` or `x^y`, `10 %` is `0.1`.
- Clear does not wait for a running request: it cancels it at once, along with the keys waiting for it.
- Waiting keys are not shown until they are applied. After 0.4 seconds, the display says "Calculating…".
- Any key ignored after an error makes the message flash softly and be announced again.
- The message hides while a retry runs. Equals pressed twice before the failure arrives counts as a lost key, so only clear works.
- A request is given up after 8 seconds and treated as an unreachable API.
- Up to 12 digits can be typed. Results of `1e12` or more, or below `0.000001`, use an exponent.
- Equals does nothing while the second number is missing. Backspace edits typed numbers only, not results.
- `sqrt` and `%` pressed right after an operator use the number on the display. Sign change there starts a negative second number.
- Keyboard: `r` square root, `^` or `p` power, `n` sign change, Escape clear, Enter equals. Backspace and Delete both erase one digit, like the DEL key (requested by the human on 2026-12-30). Enter on a key reached with Tab presses that key.
- The logo's text alternative is "Sezzle". The page heading stays "Calculator" for screen readers, also while a message covers it.
- With text enlarged to about 200%, a long message can push the keypad down. The alternative was to shrink the message for the people who enlarged it.
