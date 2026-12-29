package main

/*
#include <unistd.h>
*/
import "C"

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func main() {
	var done atomic.Int64
	var wg sync.WaitGroup
	for range 100 {
		wg.Go(func() {
			C.usleep(50000)
			done.Add(1)
		})
	}
	wg.Wait()
	fmt.Println(done.Load(), "naps")
}
