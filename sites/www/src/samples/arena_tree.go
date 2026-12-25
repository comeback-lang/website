package main

import "fmt"

type Node struct {
	name   string
	parent *Node
}

func path(at *Node) string {
	if at.parent == nil {
		return at.name
	}
	return path(at.parent) + "/" + at.name
}

func main() {
	usr := &Node{name: "usr"}
	lib := &Node{name: "lib", parent: usr}
	fmt.Println(path(lib))
}
