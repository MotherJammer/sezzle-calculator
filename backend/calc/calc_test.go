package calc

import (
	"errors"
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		name     string
		op       string
		operands []float64
		want     float64
	}{
		{"add", "add", []float64{2, 3}, 5},
		{"subtract", "subtract", []float64{2, 3}, -1},
		{"multiply", "multiply", []float64{2.5, 4}, 10},
		{"divide", "divide", []float64{10, 4}, 2.5},
		{"zero divided by a number", "divide", []float64{0, 5}, 0},
		{"power", "power", []float64{2, 10}, 1024},
		{"negative exponent", "power", []float64{2, -2}, 0.25},
		{"negative base, whole exponent", "power", []float64{-2, 3}, -8},
		{"negative base, negative exponent", "power", []float64{-2, -2}, 0.25},
		{"zero to the zero", "power", []float64{0, 0}, 1},
		{"square root", "sqrt", []float64{9}, 3},
		{"square root of zero", "sqrt", []float64{0}, 0},
		{"percentage", "percentage", []float64{10, 200}, 20},
		{"percentage without rounding error", "percentage", []float64{7, 100}, 7},
		{"percentage whose product overflows", "percentage", []float64{50, 1e308}, 5e307},
		{"percentage whose product overflows below zero", "percentage", []float64{-50, 1e308}, -5e307},
		{"too small for float64 becomes zero", "multiply", []float64{1e-200, 1e-200}, 0},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Calculate(tt.op, tt.operands...)
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if got != tt.want {
				t.Errorf("got %v, want %v", got, tt.want)
			}
		})
	}
}

func TestCalculateErrors(t *testing.T) {
	tests := []struct {
		name     string
		op       string
		operands []float64
		want     error
	}{
		{"divide by zero", "divide", []float64{1, 0}, ErrDivisionByZero},
		{"zero divided by zero", "divide", []float64{0, 0}, ErrDivisionByZero},
		{"zero to a negative power", "power", []float64{0, -1}, ErrDivisionByZero},
		{"square root of a negative", "sqrt", []float64{-1}, ErrNotReal},
		{"fractional power of a negative", "power", []float64{-8, 0.5}, ErrNotReal},
		{"add overflow", "add", []float64{math.MaxFloat64, math.MaxFloat64}, ErrOverflow},
		{"negative overflow", "multiply", []float64{-1e200, 1e200}, ErrOverflow},
		{"power overflow", "power", []float64{10, 400}, ErrOverflow},
		{"percentage overflow", "percentage", []float64{1e200, 1e200}, ErrOverflow},
		{"unknown operation", "modulo", []float64{1, 2}, ErrUnknownOperation},
		{"missing operand", "add", []float64{1}, ErrOperandCount},
		{"extra operand", "sqrt", []float64{1, 2}, ErrOperandCount},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := Calculate(tt.op, tt.operands...); !errors.Is(err, tt.want) {
				t.Errorf("got error %v, want %v", err, tt.want)
			}
		})
	}
}

func TestCalculateNeverReturnsNegativeZero(t *testing.T) {
	got, err := Calculate("multiply", 0, -5)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if math.Signbit(got) {
		t.Error("got -0, want 0")
	}
}
