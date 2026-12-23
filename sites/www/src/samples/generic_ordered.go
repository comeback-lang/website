package main

import "fmt"

type Minutes int

type Ordered interface {
	~int | ~string
}

func later[T Ordered](a, b T) T {
	if a < b {
		return b
	}
	return a
}

func main() {
	fmt.Println(later(Minutes(15), 20))
	fmt.Println(later("09:30", "09:05"))
}
