package main

import (
	"fmt"
	"sync"
)

type Row struct {
	cells []int
	sum   int
}

func main() {
	rows := []Row{}
	for i := range 4 {
		rows = append(rows, Row{cells: []int{i, i * 10}})
	}
	weight := 3

	var wg sync.WaitGroup
	for i := range rows {
		wg.Go(func() {
			r := &rows[i]
			for _, c := range r.cells {
				r.sum += c * weight
			}
		})
	}
	wg.Wait()

	for i := range rows {
		fmt.Println(rows[i].sum)
	}
}
