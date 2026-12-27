package main

import (
	"fmt"
	"sync"
)

type Account struct {
	mu      sync.Mutex // protects entries
	owner   string
	entries []int
}

func main() {
	account := &Account{owner: "Ada"}
	var wg sync.WaitGroup
	for i := range 10 {
		wg.Go(func() {
			account.mu.Lock()
			defer account.mu.Unlock()
			account.entries = append(account.entries, i)
		})
	}
	wg.Wait()

	account.mu.Lock()
	defer account.mu.Unlock()
	total := 0
	for _, e := range account.entries {
		total += e
	}
	fmt.Println(total)
}
