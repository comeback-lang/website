package main

import "fmt"

type Bank struct {
	balances []int
}

func (b *Bank) At(i int) *int {
	return &b.balances[i]
}

func main() {
	b := Bank{balances: []int{10, 20}}
	*b.At(0) += 5
	last := b.At(1)
	*last++
	fmt.Println(b.balances[0], b.balances[1])
}
