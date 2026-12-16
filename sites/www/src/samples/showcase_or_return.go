package main

import (
	"errors"
	"fmt"
)

type BadDigit struct {
	text   string
	column int
}

func (e BadDigit) Error() string {
	return fmt.Sprintf("bad digit in %q at column %d", e.text, e.column)
}

func parse(text string) (int, error) {
	n := 0
	for i := 0; i < len(text); i++ {
		c := text[i]
		if c < '0' || c > '9' {
			return 0, BadDigit{text, i + 1}
		}
		n = n*10 + int(c-'0')
	}
	return n, nil
}

func add(a string, b string) (int, error) {
	x, err := parse(a)
	if err != nil {
		return 0, err
	}
	y, err := parse(b)
	if err != nil {
		return 0, err
	}
	return x + y, nil
}

func main() {
	sum, err := add("19", "23")
	if err != nil {
		sum = -1
	}
	fmt.Println("19 + 23 =", sum)
	sum, err = add("19", "2x")
	if err != nil {
		var bad BadDigit
		if errors.As(err, &bad) {
			fmt.Println("not a number:", bad.text, "at column", bad.column)
		}
		sum = 0
	}
	fmt.Println("19 + 2x =", sum)
}
