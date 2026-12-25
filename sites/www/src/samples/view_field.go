package main

import "fmt"

type Field struct {
	name, value []byte
}

func split(line []byte) Field {
	for i := range line {
		if line[i] == '=' {
			return Field{name: line[:i], value: line[i+1:]}
		}
	}
	return Field{name: line, value: line[:0]}
}

func main() {
	line := []byte("user=ada")
	f := split(line)
	fmt.Println(string(f.name), string(f.value))
}
