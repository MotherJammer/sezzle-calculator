// Package api exposes the calculator over HTTP.
package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"

	"sezzle-calculator/backend/calc"
)

const maxBodyBytes = 1024 // a valid request is well under 200 bytes

// calculateRequest uses pointers so that a missing number is not read as 0.
type calculateRequest struct {
	Operation string   `json:"operation"`
	A         *float64 `json:"a"`
	B         *float64 `json:"b"`
}

type calculateResponse struct {
	Result float64 `json:"result"`
}

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type errorResponse struct {
	Error errorDetail `json:"error"`
}

// NewHandler returns the API's routes.
func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/calculate", calculate)
	// Without these two, Go would answer in plain text instead of JSON.
	mux.HandleFunc("/api/v1/calculate", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, http.StatusMethodNotAllowed, "method_not_allowed", "Use POST.")
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, _ *http.Request) {
		writeError(w, http.StatusNotFound, "not_found", "There is nothing at this address. Use /api/v1/calculate.")
	})
	return mux
}

func calculate(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusBadRequest, "body_too_large", "The request body is too large.")
			return
		}
		writeError(w, http.StatusBadRequest, "invalid_request", "The request body could not be read.")
		return
	}

	req, err := parseRequest(body)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request",
			`The body must be one JSON object with "operation" (text), "a" and "b" (numbers).`)
		return
	}
	if req.A == nil {
		writeError(w, http.StatusBadRequest, "invalid_operands", `"a" is required.`)
		return
	}

	operands := []float64{*req.A}
	if req.B != nil {
		operands = append(operands, *req.B)
	}
	result, err := calc.Calculate(req.Operation, operands...)
	if err != nil {
		writeCalcError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, calculateResponse{Result: result})
}

// parseRequest rejects unknown fields and anything after the first JSON value.
func parseRequest(body []byte) (calculateRequest, error) {
	var req calculateRequest
	dec := json.NewDecoder(bytes.NewReader(body))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		return req, err
	}
	if _, err := dec.Token(); err != io.EOF {
		return req, errors.New("unexpected data after the JSON object")
	}
	return req, nil
}

// writeCalcError maps arithmetic errors to HTTP: 400 for a bad request,
// 422 for a valid request that has no real, finite result.
func writeCalcError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, calc.ErrUnknownOperation):
		writeError(w, http.StatusBadRequest, "unknown_operation",
			"The operation must be add, subtract, multiply, divide, power, sqrt or percentage.")
	case errors.Is(err, calc.ErrOperandCount):
		writeError(w, http.StatusBadRequest, "invalid_operands",
			`"sqrt" takes only "a"; every other operation needs "a" and "b".`)
	case errors.Is(err, calc.ErrDivisionByZero):
		writeError(w, http.StatusUnprocessableEntity, "division_by_zero", "Cannot divide by zero.")
	case errors.Is(err, calc.ErrNotReal):
		writeError(w, http.StatusUnprocessableEntity, "not_real", "The result is not a real number.")
	case errors.Is(err, calc.ErrOverflow):
		writeError(w, http.StatusUnprocessableEntity, "overflow", "The result is too large.")
	default:
		log.Printf("unexpected calculation error: %v", err)
		writeError(w, http.StatusInternalServerError, "internal_error", "Something went wrong.")
	}
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, errorResponse{Error: errorDetail{Code: code, Message: message}})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		log.Printf("write response: %v", err)
	}
}
