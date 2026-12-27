package main

import "fmt"

type Missing struct {
	path string
}

func (m Missing) Error() string { return "nothing at " + m.path }

func load(path string) (string, error) {
	if path == "/old" {
		return "", Missing{path: path}
	}
	return "the page " + path, nil
}

type result struct {
	page string
	err  error
}

func start(path string) <-chan result {
	r := make(chan result, 1)
	go func() {
		page, err := load(path)
		r <- result{page, err}
	}()
	return r
}

func main() {
	home, old := start("/home"), start("/old")
	fmt.Println("two pages are loading")
	for _, r := range []<-chan result{home, old} {
		if got := <-r; got.err != nil {
			fmt.Println(got.err)
		} else {
			fmt.Println(got.page)
		}
	}
}
