// Package calc holds the calculator's arithmetic. It knows nothing about HTTP.
package calc

import (
	"errors"
	"math"
)

var (
	ErrUnknownOperation = errors.New("unknown operation")
	ErrOperandCount     = errors.New("wrong number of operands")
	ErrDivisionByZero   = errors.New("division by zero")
	ErrNotReal          = errors.New("result is not a real number")
	ErrOverflow         = errors.New("result is too large")
)

type operation struct {
	operands int
	apply    func(x []float64) (float64, error)
}

// operations lists everything the calculator can do. Calculate checks the
// operand count first, so each function can index x safely.
var operations = map[string]operation{
	"add":        {2, func(x []float64) (float64, error) { return x[0] + x[1], nil }},
	"subtract":   {2, func(x []float64) (float64, error) { return x[0] - x[1], nil }},
	"multiply":   {2, func(x []float64) (float64, error) { return x[0] * x[1], nil }},
	"divide":     {2, divide},
	"power":      {2, power},
	"sqrt":       {1, func(x []float64) (float64, error) { return math.Sqrt(x[0]), nil }},
	"percentage": {2, percentage},
}

// Calculate runs the named operation. It returns either a finite number or an error.
func Calculate(name string, operands ...float64) (float64, error) {
	op, ok := operations[name]
	if !ok {
		return 0, ErrUnknownOperation
	}
	if len(operands) != op.operands {
		return 0, ErrOperandCount
	}

	result, err := op.apply(operands)
	switch {
	case err != nil:
		return 0, err
	case math.IsNaN(result): // for example, the square root of a negative
		return 0, ErrNotReal
	case math.IsInf(result, 0):
		return 0, ErrOverflow
	case result == 0:
		return 0, nil // turns -0 into 0, so 0 * -5 is not shown as "-0"
	}
	return result, nil
}

func divide(x []float64) (float64, error) {
	if x[1] == 0 {
		return 0, ErrDivisionByZero
	}
	return x[0] / x[1], nil
}

func power(x []float64) (float64, error) {
	if x[0] == 0 && x[1] < 0 { // 0^-n is 1/0^n
		return 0, ErrDivisionByZero
	}
	return math.Pow(x[0], x[1]), nil
}

// percentage returns x[0] percent of x[1].
func percentage(x []float64) (float64, error) {
	product := x[0] * x[1]
	if math.IsInf(product, 0) { // the product can overflow when the result does not
		return x[0] / 100 * x[1], nil
	}
	return product / 100, nil
}
