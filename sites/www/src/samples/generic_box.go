package main

import "fmt"

type Box[T any] struct {
	value T
}

func Map[T, U any](b Box[T], f func(T) U) Box[U] {
	return Box[U]{value: f(b.value)}
}

func main() {
	word := Box[string]{value: "salmon"}
	size := Map(word, func(s string) int { return len(s) })
	fmt.Println(word.value, size.value)
}
