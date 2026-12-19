package main

import "fmt"

func request() (status int) {
	defer func() {
		if recover() != nil {
			status = 500
		}
	}()
	status = 200
	panic("connection lost")
}

func main() {
	fmt.Println(request())
	fmt.Println("ready for the next request")
}
