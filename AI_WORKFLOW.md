# How AI was used

## Process
1. The human approved the scope and decisions in `DESIGN.md` before any code was written.
2. A coordinating Claude drafted the prompts and the human approved them. They are in `PROMPTS.md`.
3. An implementing agent wrote the code and tests, following `CLAUDE.md`.
4. A reviewer with fresh context looked for reasons to reject the change, following `.claude/agents/reviewer.md`.
5. The human tests, approves, merges and pushes.

## Review 1: Go API (`feat/api`), 2026-12-30

How it ran: the `reviewer` agent file was created in the same session, so the tool had not registered it yet.
A general-purpose agent with fresh context was told to read that file and follow it. The working tree was unchanged afterwards.

Result: no blockers, one "should fix" and six minor findings.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | Results too small for `float64` silently become 0, and the design did not say so | Should fix | Recorded as an assumption in `DESIGN.md`, plus a test |
| 2 | Four mutations survived the tests: zero-base check in `power`, both parts of the overflow fallback in `percentage`, and the body limit | Minor | Fixed: tests added. The mutations were repeated and all are now caught |
| 3 | `main.go` has no tests | Minor | Not fixed then: it only read `PORT` and started the server. Its routing has tests since `feat/delivery` |
| 4 | The `405` status is not in the design | Minor | Recorded as an assumption in `DESIGN.md` |
| 5 | Unknown paths return a plain-text 404 | Minor | Fixed in `feat/delivery`: they answer in JSON |
| 6 | JSON field names ignore case, the last duplicate wins, and `"b": null` counts as omitted | Minor | Recorded as an assumption in `DESIGN.md`: Go's defaults, harmless here |
| 7 | A body of just `null` is answered with `"a" is required` | Minor | Not fixed: it is still a 400 with a usable message |

The fixes were checked by the implementing agent, not by a second review.

## Review 2: interface (`feat/ui`), 2026-12-30

How it ran: as in review 1, a general-purpose agent with fresh context followed `reviewer.md`. The working tree was unchanged afterwards.

Result: no blockers, two "should fix" and two minor findings.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | With a slow API, keys typed during a request are dropped, so fast typing can give a wrong number (`2+3*45=` gave `25` with 100 ms of delay) | Should fix | Fixed after asking the human, because it changed an approved rule: keys are now kept and applied in order |
| 2 | 16 of 26 mutations survived the tests: shortcuts, key names, rounding on the display, tidying, status text, `preventDefault`, the Alt key and others | Should fix | Fixed for the ones the reviewer recommended. Not covered: the 8 second default, the `Content-Type` header, the stale-answer guard and the listener cleanup |
| 3 | After an unreachable API, backspace and operators do nothing, and the design did not say so | Minor | Recorded as an assumption in `DESIGN.md` |
| 4 | Sign change, backspace and "Calculating…" are not announced to screen readers | Minor | Not fixed: results, operators and errors are announced, as required |

The fixes were checked by the implementing agent, not by a second review.

## Review 3: Sezzle-like style (`feat/ui`), 2026-12-30

How it ran: as in reviews 1 and 2. It covered the tests added after review 2 and the restyle.

Result: no blockers and one minor finding. The reviewer's 10 mutations were all caught by the tests.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | Hovering over number and function keys barely changed them | Minor | Fixed: they have their own hover colour in each theme, measured in Chrome by the implementing agent |

## Review 4: keys pressed during a request (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews. It covered the hover fix and the new rule for keys pressed during a request.

Result: no blockers, one "should fix" and one minor finding. The reviewer replayed 100,000 random key sequences with late answers. In all those without a math error, the result matched the one with immediate answers. Its 12 mutations were all caught.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | If a request fails in the middle of fast typing, the digits typed after the failure hide the message and can give a wrong number | Should fix | Fixed after asking the human, because it changed an approved rule. Review 6 found a case the first fix did not cover, and it was then extended to every connection failure |
| 2 | Waiting keys are not visible, so a user may press one twice | Minor | Recorded as an assumption in `DESIGN.md` |

## Review 5: keypad layout (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews. It confirmed that the calculation logic did not change.

Result: no blockers, one "should fix" and one minor finding.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | Older iOS versions add side padding to buttons, which would push DEL and AC off a narrow screen | Should fix | Fixed: the keys set their own padding. Checked by simulating that padding in Chrome, not on an iPhone |
| 2 | No unit test noticed when a key changed group, such as DEL losing its colour | Minor | Fixed: the keypad test now checks the group of every key |

## Review 6: lost keys, Delete key and smaller equals (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews.

Result: no blockers, one "should fix" with two routes to it, and two minor findings.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1a | If the API fails before the next key, no key was waiting, so the next digit hides the message and can give a wrong number (`347` instead of `225`) | Should fix | Fixed after asking the human, because it changed an approved rule: numbers are ignored after any connection failure |
| 1b | If the retry failed too, numbers were accepted again although keys had been lost | Should fix | Fixed, with a test |
| 2 | An equals typed just after the failure retries at once, and the lost digits must be typed again | Minor | First recorded in `DESIGN.md` as a known limit. Review 7 showed it was worse than described, so the rule was changed |
| 3 | No test in the repository checks the size of the keys or the iOS padding fix | Minor | Not fixed: those need a real browser, and a browser test tool would be a new dependency. They were checked in Chrome with a script kept outside the repository |

The fix for 1b was checked by the implementing agent, not by a second review.

## Review 7: every connection failure, new message, plus and equals (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews.

Result: the three requests work as worded, but the reviewer would not approve the branch until finding 1 is resolved.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | An equals typed right after a connection failure retries, and its result hides that other keys were lost (`2+3=+4=` shows `5`, not `9`). `DESIGN.md` wrongly said the display always showed it | Should fix | Fixed after asking the human, because it changed an approved rule: every error stays until clear, and equals retries only if no key was lost or ignored |
| 2 | After a math error with no key waiting, the next number hides the message (`5/0+45=` ends in `45`) | Should fix | Fixed by the same rule |
| 3 | Blocked keys other than numbers do not make the message flash | Minor | Fixed by the same rule: any ignored key makes it flash |
| 4 | The tests did not notice if the message flashed from the start, or if the animation was removed | Minor | First part fixed. The second needs a real browser and was checked in Chrome |

## Review 8: grid of equal keys (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews. It confirmed that the calculation logic did not change.

Result: no blockers, one "should fix" and two minor findings.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | With text enlarged to 200% on a phone, the DEL and AC labels ran together and a message stretched both keys | Should fix | Fixed: labels, gaps and padding are limited by the screen width, and messages no longer stretch the keys. A long message still moves the grid down at that size |
| 2 | On a 280 px screen, the connection message stretched DEL and AC | Minor | Fixed by the same change |
| 3 | With text at 200%, a long first number left the panel | Minor | Fixed: it shrinks to fit, like the main number |

The fixes were measured in Chrome by the implementing agent, not by a second review.

## Review 9: one rule for errors, operation colours (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews. The reviewer compared 600,000 random key sequences, with late answers and failures, with an ideal calculator. About 363,000 ended without an error. Of those, 1,899 were wrong, all because of the known limit in finding 1.

Result: no blockers, one "should fix" and two minor findings. Of its 13 mutations, 11 were caught; the other two are finding 3.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | The known limit in `DESIGN.md` was described too narrowly: other keys, not only numbers, can also act on the wrong value | Should fix | Fixed after asking the human, because it narrowed the approved retry: equals is not offered as a retry there |
| 2 | This file still listed the findings of review 7 as open | Minor | Fixed |
| 3 | No test protected the operation colours, their contrast or the focus outline | Minor | Colours and contrast: fixed with a test that reads the CSS. Focus outline: not fixed, it needs a real browser and was checked in Chrome |

The fixes were checked by the implementing agent, not by a second review.

## Review 10: ambiguous equals, square of operations, notch and logo (`feat/ui`), 2026-12-30

How it ran: as in the earlier reviews, with its own screenshots in headless Chrome, in both themes, with and without the logo file. It confirmed that the file is identical to the one the human sent.

Result: no blockers, one "should fix" and three minor findings. Of its 14 mutations, 7 were caught.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | No test noticed if the logo or the heading disappeared from the app, or if an operation got another's colour | Should fix | Fixed with tests. Two of the surviving mutations, hiding the logo behind a message and the notch itself, need a real browser and were checked in Chrome |
| 2 | On a 320 px light screen with text at 200%, the plate's padding made the logo smaller than at normal size | Minor | Fixed. The human then asked to remove the plate, which solves it too |
| 3 | With text at 200%, a long message still moves the keypad down | Minor | Not fixed: avoiding it means smaller text for someone who enlarged it. Recorded in `DESIGN.md` for the human to accept |
| 4 | This file still listed finding 1 of review 9 as open | Minor | Fixed |

Before the review, the implementing agent's own browser script found that the new panel covered the AC key and blocked its clicks. The unit tests did not notice, because they have no layout.

**Follow-up:** the same reviewer checked the fixes and the black logo for the light theme. It found no blockers and two small gaps: no test protected the black filter, without which the logo is nearly invisible there, and this file did not mention the follow-up. Both are fixed, and those last fixes were checked by the implementing agent only.

**Second follow-up:** the human then asked for the logo in colour on the light theme too. The same reviewer checked it: no blockers and two minor findings, both fixed. It decoded the PNG itself and confirmed that the cut between the symbol and the name touches neither.

## Review 11: Docker, CI, coverage and README (`feat/delivery`), 2026-12-30

How it ran: a new agent with fresh context followed `reviewer.md`. It checked the README's API examples and figures, compared the pinned actions with their tags, and searched every commit for personal data. It could not build the image or run the workflow: the computer has no Docker, and nothing had been pushed.

Result: no blockers, one "should fix" and seven minor findings. Of its 14 mutations, 10 were caught; the other four are in `main()`.

| # | Finding | Severity | Outcome |
|---|---|---|---|
| 1 | The README overstated how many random sequences have connection failures | Should fix | Fixed |
| 2 | The first request to the new container in CI could fail at random | Minor | Fixed: it retries after any error |
| 3 | `/api`, without a final slash, redirected instead of answering in JSON | Minor | Fixed, with a test |
| 4 | `/assets/` lists the built files | Minor | Not fixed: they are all public already |
| 5 | `COVERAGE.md` said that `main()` only starts the program | Minor | Fixed |
| 6 | Two outcomes of review 1 were out of date | Minor | Fixed |
| 7 | A failed coverage summary would not have failed its CI step | Minor | Fixed |
| 8 | `PROMPTS.md` has the human's name, and says that the computer was borrowed | Minor | Left for the human to decide before publishing |

The fixes were checked by the implementing agent, not by a second review.
