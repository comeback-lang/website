package main

import "fmt"

type Key struct {
	name string
}

type Click struct {
	x int
	y int
}

type Resize struct {
	width  int
	height int
}

// Event is any type with the method isEvent. Go cannot list the
// types of a value, so nothing closes the set.
type Event interface {
	isEvent()
}

func (Key) isEvent()    {}
func (Click) isEvent()  {}
func (Resize) isEvent() {}

func describe(e Event) {
	switch v := e.(type) {
	case Key:
		fmt.Println("key", v.name)
	case Click:
		fmt.Println("click at", v.x, v.y)
	case Resize:
		fmt.Println("resize to", v.width, "by", v.height)
	}
}

func main() {
	events := []Event{Key{"q"}, Click{3, 4}, Resize{80, 24}}
	for _, e := range events {
		describe(e)
	}
}
