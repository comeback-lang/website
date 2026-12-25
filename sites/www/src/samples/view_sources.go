package main

import "fmt"

func longer(a, b []byte) []byte {
	if len(a) >= len(b) {
		return a
	}
	return b
}

func main() {
	city, river := []byte("Rome"), []byte("Tiber")
	name := longer(city, river)
	fmt.Println(string(name))
	city[0] = 'D'
	fmt.Println(string(city))
}
