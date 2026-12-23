package main

import "fmt"

func first(xs []int) (int, bool) {
	if len(xs) == 0 {
		return 0, false
	}
	return xs[0], true
}

func call[R any](f func() R) R {
	return f()
}

func try[R any](f func() (R, bool)) (R, bool) {
	return f()
}

func main() {
	fmt.Println(call(func() int { return 42 }))
	n, ok := try(func() (int, bool) { return first(nil) })
	if !ok {
		n = -1
	}
	fmt.Println(n)
}
