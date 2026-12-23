package main

import (
	"fmt"
	"iter"
)

func all[T any](xs []T) iter.Seq[T] {
	return func(yield func(T) bool) {
		for i := range xs {
			if !yield(xs[i]) {
				return
			}
		}
	}
}

func main() {
	names := []string{"Ada", "Grace"}
	seq := all(names)
	for name := range seq {
		fmt.Println(name)
	}
	names[0] = "Lin"
	fmt.Println(names[0])
}
