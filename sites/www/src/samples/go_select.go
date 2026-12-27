package main

import "fmt"

// hand gives the jobs away one by one, until there are none or somebody says stop.
func hand(jobs []string, out chan<- string, stop <-chan bool) int {
	for len(jobs) > 0 {
		select {
		case out <- jobs[len(jobs)-1]:
			jobs = jobs[:len(jobs)-1]
		case <-stop:
			return len(jobs)
		}
	}
	return 0
}

func main() {
	out, stop := make(chan string), make(chan bool)
	left := make(chan int, 1)
	go func() { left <- hand([]string{"paint", "saw", "measure"}, out, stop) }()
	fmt.Println(<-out)
	fmt.Println(<-out)
	close(stop)
	fmt.Println(<-left, "left")
}
