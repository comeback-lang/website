package main

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func main() {
	var hits atomic.Int64
	var wg sync.WaitGroup
	for range 100 {
		wg.Go(func() {
			hits.Add(1)
		})
	}
	wg.Wait()
	fmt.Println(hits.Load())
}
