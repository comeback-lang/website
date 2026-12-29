package main

import (
	"fmt"
	"slices"
)

type Person struct {
	name string
	born int
}

// older compares two people. In Go the sort is written in Go too.
func older(a, b Person) int { return a.born - b.born }

func main() {
	people := []Person{{"Grace", 1906}, {"Ada", 1815}, {"Barbara", 1939}}
	slices.SortFunc(people, older)
	for _, p := range people {
		fmt.Println(p.name, p.born)
	}
}
