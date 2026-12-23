package main

import "fmt"

func convert[To ~int | ~float64, From ~int | ~float64](x From) To {
	return To(x)
}

func main() {
	n := convert[int](2.75)
	fmt.Println(n)
	fmt.Println(convert[float64, int](n) == 2.75)
}
