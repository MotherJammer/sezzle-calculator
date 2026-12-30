package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestNewHandler(t *testing.T) {
	withFiles := t.TempDir()
	if err := os.WriteFile(filepath.Join(withFiles, "index.html"), []byte("the interface"), 0o600); err != nil {
		t.Fatal(err)
	}
	const sum = `{"operation":"add","a":2,"b":3}`

	tests := []struct {
		name, staticDir, method, path, body string
		status                              int
		want                                string
	}{
		{"interface", withFiles, http.MethodGet, "/", "", 200, "the interface"},
		{"missing file", withFiles, http.MethodGet, "/missing.js", "", 404, "not found"},
		{"API beside the interface", withFiles, http.MethodPost, "/api/v1/calculate", sum, 200, `{"result":5}`},
		{"unknown API path beside the interface", withFiles, http.MethodGet, "/api/v2", "", 404, `"code":"not_found"`},
		{"API path without a slash", withFiles, http.MethodGet, "/api", "", 404, `"code":"not_found"`},
		{"API alone", "", http.MethodPost, "/api/v1/calculate", sum, 200, `{"result":5}`},
		{"no interface", "", http.MethodGet, "/", "", 404, `"code":"not_found"`},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			rec := httptest.NewRecorder()
			newHandler(tt.staticDir).ServeHTTP(rec, httptest.NewRequest(tt.method, tt.path, strings.NewReader(tt.body)))
			if rec.Code != tt.status {
				t.Errorf("got status %d, want %d", rec.Code, tt.status)
			}
			if !strings.Contains(rec.Body.String(), tt.want) {
				t.Errorf("got body %q, want it to contain %q", rec.Body.String(), tt.want)
			}
		})
	}
}
