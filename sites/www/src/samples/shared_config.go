package main

import "fmt"

type Config struct {
	name  string
	ports []int
}

func main() {
	old := &Config{name: "blue", ports: []int{80}}
	kept := old

	next := *old
	next.name = "green"
	next.ports = append([]int(nil), old.ports...)
	next.ports[0] = 8080
	old = &next

	fmt.Println(kept.name, kept.ports[0])
	fmt.Println(old.name, old.ports[0])
}
