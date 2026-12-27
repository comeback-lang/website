package main

import "fmt"

type Page struct {
	name  string
	words []string
}

func count(pages <-chan Page, counts chan<- int) {
	for p := range pages {
		counts <- len(p.words)
	}
	close(counts)
}

func main() {
	pages, counts := make(chan Page), make(chan int, 2)
	go count(pages, counts)

	home := Page{name: "home", words: []string{"welcome", "back"}}
	fmt.Println("sending", home.name)
	pages <- home
	pages <- Page{name: "news", words: []string{"it", "is", "out"}}
	close(pages)

	for n := range counts {
		fmt.Println(n)
	}
}
