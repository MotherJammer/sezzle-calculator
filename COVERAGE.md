# Coverage

Measured on 2026-12-30 with the commands below. CI measures it again on every push and uploads both HTML reports as artifacts.

| Layer | Part | Coverage |
|---|---|---|
| Backend | `calc` (arithmetic) | 100% of statements |
| Backend | `api` (HTTP) | 90.4% of statements |
| Backend | `main` (start-up and file serving) | 37.5% of statements |
| Backend | **Total** | **83.3% of statements** |
| Frontend | **Total** | **96.8% of statements, 98.8% of branches, 100% of functions, 97.0% of lines** |

All tests pass: 158 in the frontend, and three Go packages.

## What is not covered
- `main()` in `backend/main.go` and `frontend/src/main.tsx`: they only start each program. The routing in `main.go` is covered.
- In `api.go`: a request body that breaks off midway, a failed write to the client, and the fallback for an unknown arithmetic error.
- Layout. The unit tests run without a real browser, so sizes, contrast on screen and the notch were checked in Chrome by hand-run scripts that are not in the repository.

## Commands
```sh
cd backend
go test -coverprofile=coverage.out ./...
go tool cover -func=coverage.out                     # summary
go tool cover -html=coverage.out -o coverage.html    # line by line
```

```sh
cd frontend
npm run coverage    # summary, and line by line in coverage/index.html
```
