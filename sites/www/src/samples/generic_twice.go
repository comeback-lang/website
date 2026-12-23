package main

import "fmt"

func twice[T any](x T) (T, T) {
	return x, x
}

func main() {
	a, b := twice(21)
	fmt.Println(a + b)
}
