package main

import "fmt"

type Queue[T any] struct {
	items []T
	pos   int
}

func (q *Queue[T]) Next() (T, bool) {
	if q.pos == len(q.items) {
		var zero T
		return zero, false
	}
	q.pos++
	return q.items[q.pos-1], true
}

func main() {
	q := Queue[string]{items: []string{"build", "test", "ship"}}
	for {
		job, ok := q.Next()
		if !ok {
			break
		}
		fmt.Println(job)
	}
}
