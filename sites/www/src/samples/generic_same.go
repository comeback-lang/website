package main

import "fmt"

func same[T comparable](a, b T) bool {
	return a == b
}

func main() {
	fmt.Println(same(7, 7))
	fmt.Println(same("go", "back"))
}
