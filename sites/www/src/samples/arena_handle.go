package main

import "fmt"

type Handle struct{ slot, made int }

type Slot struct {
	job  string
	made int
}

func get(slots []Slot, h Handle) string {
	if s := slots[h.slot]; s.made == h.made {
		return s.job
	}
	return "gone"
}

func main() {
	slots := []Slot{{"build", 1}}
	build := Handle{0, 1}
	slots[0] = Slot{"test", 2}
	test := Handle{0, 2}

	fmt.Println(get(slots, test))
	fmt.Println(get(slots, build))
}
