# Sezzle calculator

A full-stack calculator: a REST API in Go that does all the arithmetic, and a React + TypeScript interface that uses it.
It adds, subtracts, multiplies, divides, and calculates powers, square roots and percentages.

| Light | Dark |
|---|---|
| <img src="docs/calculator-light.png" alt="The calculator in the light theme" width="300"> | <img src="docs/calculator-dark.png" alt="The calculator in the dark theme" width="300"> |

## Setup
You need [Go](https://go.dev/dl/) 1.27.5 or later and [Node.js](https://nodejs.org/) 26. The backend has no dependencies. For the frontend, from the root of the repository:

```sh
cd frontend
npm ci
```

## Run
Use two terminals, both from the root of the repository.

```sh
cd backend
go run .
```

```sh
cd frontend
npm run dev
```

Open <http://localhost:5173>. The API listens on port 8080, and Vite forwards `/api` to it.

### Or with Docker
One image runs both parts:

```sh
docker build -t sezzle-calculator .
docker run --rm -p 8080:8080 sezzle-calculator
```

Open <http://localhost:8080>.

## API
There is one endpoint, `POST /api/v1/calculate`. The operations are `add`, `subtract`, `multiply`, `divide`, `power`, `sqrt` and `percentage`.

```sh
curl http://localhost:8080/api/v1/calculate -d '{"operation": "divide", "a": 10, "b": 4}'
# 200 {"result":2.5}

curl http://localhost:8080/api/v1/calculate -d '{"operation": "sqrt", "a": 9}'
# 200 {"result":3}

curl http://localhost:8080/api/v1/calculate -d '{"operation": "percentage", "a": 10, "b": 200}'
# 200 {"result":20}     (10 percent of 200)

curl http://localhost:8080/api/v1/calculate -d '{"operation": "divide", "a": 1, "b": 0}'
# 422 {"error":{"code":"division_by_zero","message":"Cannot divide by zero."}}

curl http://localhost:8080/api/v1/calculate -d '{"operation": "add", "a": 1}'
# 400 {"error":{"code":"invalid_operands","message":"\"sqrt\" takes only \"a\"; every other operation needs \"a\" and \"b\"."}}
```

| Status | Meaning | Codes |
|---|---|---|
| `400` | The request is wrong | `invalid_request`, `invalid_operands`, `unknown_operation`, `body_too_large` |
| `422` | The request is right, but has no real, finite result | `division_by_zero`, `not_real`, `overflow` |
| `404`, `405` | Wrong address or method | `not_found`, `method_not_allowed` |

## Tests and coverage

```sh
cd backend
go test -cover ./...
```

```sh
cd frontend
npm run coverage
npm run lint
npm run typecheck
```

Coverage is 83.7% of statements in the backend (100% of the arithmetic) and 96.8% in the frontend. [COVERAGE.md](COVERAGE.md) has the details and the commands for HTML reports. [CI](.github/workflows/ci.yml) runs all of this and also builds and tries the Docker image.

## Design decisions
[DESIGN.md](DESIGN.md) has all of them, with every assumption. The main ones:

- **All arithmetic is in Go.** The interface never calculates, so there is one source of truth. Arithmetic (`backend/calc`) is separate from HTTP (`backend/api`).
- **One endpoint.** The operations share validation, errors and response format.
- **The keypad is one pure function**, `state + key -> state`, in [`reducer.ts`](frontend/src/calculator/reducer.ts). One test plays 40,000 random key sequences, thousands of them with connection failures, and checks that none ends in a wrong number without a message.
- **Fast typing is safe.** Keys pressed while the API answers wait their turn. An error stays until AC, so it cannot be missed.
- **Operations run in the order entered:** `2 + 3 × 4 =` is `20`, as on a simple calculator. `200 + 10 %` adds 10 percent of 200.
- **Few dependencies.** The Go code uses only the standard library, and React is the only library in the interface.

## Known limits
- Numbers are `float64`, shown with 12 significant digits. This is not meant for exact money calculations.
- There are no parentheses, operator precedence, history or memory.
- With text enlarged to about 200%, a long message can push the keypad down.
- **Not verified:** real phones, Safari, Firefox and real screen readers. The interface was checked in Chrome, at phone and desktop sizes. The Docker image is built and tried by CI on every push, not on the computer used for development, which had no Docker.

## How AI was used
Claude wrote the code. A person set the scope, made the decisions and approved each change. The rules came first:

1. [CLAUDE.md](CLAUDE.md): the working rules for agents, such as asking instead of guessing and never claiming an unrun check.
2. [The reviewer](.claude/agents/reviewer.md): an agent with fresh context that looks for reasons to reject each change.
3. [AI_WORKFLOW.md](AI_WORKFLOW.md): the process, and what each review found and what was done about it.
4. [PROMPTS.md](PROMPTS.md): an appendix with the real prompts, in Spanish, each with a one-line summary in English.

---
The Sezzle name and logo belong to Sezzle. They are used here only because this is a technical test for the company.
