package main

import "fmt"

func counter(start int) func() int {
	return func() int {
		start++
		return start
	}
}

func repeat[T any](next func() T, show func(T)) {
	show(next())
	show(next())
}

func main() {
	next := counter(40)
	repeat(next, func(n int) { fmt.Println(n) })
}
