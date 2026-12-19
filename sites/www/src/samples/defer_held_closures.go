package main

import "fmt"

func main() {
	total := 0
	f := func() { total += 2 }
	defer f()
	g := func() { fmt.Println(total) }
	defer g()
}
