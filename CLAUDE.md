# Working rules for agents in this repository

Full-stack calculator: a Go REST API (`backend/`) and a React + TypeScript client (`frontend/`).
`DESIGN.md` holds the agreed scope and decisions. Read it before changing anything.

## Who does what
- The human owns scope, design decisions, final review, and every push.
- The implementing agent proposes, writes code and tests, and reports honestly.
- The reviewer agent (`.claude/agents/reviewer.md`) starts with fresh context and looks for reasons to reject.

## Before coding
1. Restate the change and what "done" means for it. Wait for approval if it is not covered by `DESIGN.md`.
2. If a requirement is ambiguous, ask or record the assumption in `DESIGN.md`. Never decide silently.
3. Log the human's prompt in `PROMPTS.md`, word for word and in order. `AI_WORKFLOW.md` explains the process and what the reviews found.

## While coding
- One branch and one small change at a time: `feat/<slug>`, `fix/<slug>`, `docs/<slug>`.
- Choose the simplest code that meets the requirement. No new dependency, layer or shared abstraction without approval.
- Go: standard library first, `gofmt` clean, errors returned and handled, arithmetic kept free of HTTP.
- TypeScript: strict mode, no `any`, API calls kept out of components.
- Every behaviour change ships with its test. Cover the failure path as well as the happy path.

## Before each commit
Run the checks for what changed. All of them must pass:
- Backend: `gofmt -l .` prints nothing, `go vet ./...`, `go test -race -cover ./...`
- Frontend: `npm run lint`, `npm run typecheck`, `npm test`

Never weaken, skip or delete a test to make a check pass.

## Before merging
1. Run the reviewer agent on the diff.
2. Fix each confirmed finding, or write down why it is not being fixed.
3. The human tests the change by hand and approves it.

## Hard limits
- Never run `git push`. The human does (`.claude/settings.json` blocks it).
- Never claim a check passed without having run it. State what was not verified.
- Commits made with AI help carry a `Co-Authored-By` line.
- No secrets or personal data in code, logs or commits.
