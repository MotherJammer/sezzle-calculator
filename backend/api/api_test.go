package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func send(method, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, "/api/v1/calculate", strings.NewReader(body))
	rec := httptest.NewRecorder()
	NewHandler().ServeHTTP(rec, req)
	return rec
}

func TestCalculateSuccess(t *testing.T) {
	tests := []struct {
		name string
		body string
		want string
	}{
		{"add", `{"operation":"add","a":2,"b":3}`, `{"result":5}`},
		{"subtract", `{"operation":"subtract","a":2,"b":3}`, `{"result":-1}`},
		{"multiply", `{"operation":"multiply","a":2.5,"b":4}`, `{"result":10}`},
		{"divide", `{"operation":"divide","a":10,"b":4}`, `{"result":2.5}`},
		{"power", `{"operation":"power","a":2,"b":10}`, `{"result":1024}`},
		{"sqrt", `{"operation":"sqrt","a":9}`, `{"result":3}`},
		{"percentage", `{"operation":"percentage","a":10,"b":200}`, `{"result":20}`},
		{"zero is a valid operand", `{"operation":"add","a":0,"b":0}`, `{"result":0}`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := send(http.MethodPost, tt.body)
			if rec.Code != http.StatusOK {
				t.Errorf("got status %d, want 200", rec.Code)
			}
			if got := strings.TrimSpace(rec.Body.String()); got != tt.want {
				t.Errorf("got body %s, want %s", got, tt.want)
			}
			if got := rec.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("got Content-Type %q", got)
			}
		})
	}
}

func TestCalculateErrors(t *testing.T) {
	tests := []struct {
		name   string
		body   string
		status int
		code   string
	}{
		{"empty body", ``, 400, "invalid_request"},
		{"malformed JSON", `{"operation":`, 400, "invalid_request"},
		{"not an object", `[1,2]`, 400, "invalid_request"},
		{"text instead of a number", `{"operation":"add","a":"2","b":3}`, 400, "invalid_request"},
		{"number out of range", `{"operation":"add","a":1e999,"b":3}`, 400, "invalid_request"},
		{"unknown field", `{"operation":"add","a":1,"b":2,"c":3}`, 400, "invalid_request"},
		{"data after the object", `{"operation":"add","a":1,"b":2}{}`, 400, "invalid_request"},
		{"missing operation", `{"a":1,"b":2}`, 400, "unknown_operation"},
		{"unknown operation", `{"operation":"modulo","a":1,"b":2}`, 400, "unknown_operation"},
		{"missing a", `{"operation":"add","b":2}`, 400, "invalid_operands"},
		{"missing b", `{"operation":"add","a":1}`, 400, "invalid_operands"},
		{"extra b", `{"operation":"sqrt","a":9,"b":2}`, 400, "invalid_operands"},
		{"division by zero", `{"operation":"divide","a":1,"b":0}`, 422, "division_by_zero"},
		{"square root of a negative", `{"operation":"sqrt","a":-1}`, 422, "not_real"},
		{"overflow", `{"operation":"power","a":10,"b":400}`, 422, "overflow"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			assertError(t, send(http.MethodPost, tt.body), tt.status, tt.code)
		})
	}
}

func TestCalculateBodyLimit(t *testing.T) {
	const valid = `{"operation":"add","a":1,"b":2}`
	padded := func(size int) string { return valid + strings.Repeat(" ", size-len(valid)) }

	if rec := send(http.MethodPost, padded(1024)); rec.Code != http.StatusOK {
		t.Errorf("1024 bytes: got status %d, want 200", rec.Code)
	}
	assertError(t, send(http.MethodPost, padded(1025)), http.StatusBadRequest, "body_too_large")
}

func TestCalculateRejectsOtherMethods(t *testing.T) {
	rec := send(http.MethodGet, "")
	assertError(t, rec, http.StatusMethodNotAllowed, "method_not_allowed")
	if got := rec.Header().Get("Allow"); got != http.MethodPost {
		t.Errorf("got Allow %q, want POST", got)
	}
}

func TestUnknownPath(t *testing.T) {
	rec := httptest.NewRecorder()
	NewHandler().ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/v1/unknown", nil))
	assertError(t, rec, http.StatusNotFound, "not_found")
}

func assertError(t *testing.T, rec *httptest.ResponseRecorder, status int, code string) {
	t.Helper()
	if rec.Code != status {
		t.Errorf("got status %d, want %d", rec.Code, status)
	}
	var got errorResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatalf("error body is not JSON: %v", err)
	}
	if got.Error.Code != code {
		t.Errorf("got code %q, want %q", got.Error.Code, code)
	}
	if got.Error.Message == "" {
		t.Error("error message is empty")
	}
}
