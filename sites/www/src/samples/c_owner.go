package main

/*
#include <stdlib.h>
#include <string.h>
*/
import "C"

import (
	"fmt"
	"unsafe"
)

// A Page is memory that malloc gave us. Call Free once, when nobody uses it.
type Page struct {
	at   unsafe.Pointer
	size int
}

func (p *Page) Free() {
	C.free(p.at)
	fmt.Println("freed", p.size, "bytes")
}

func newPage(size int) *Page {
	at := C.malloc(C.size_t(size))
	C.memset(at, 0, C.size_t(size))
	return &Page{at, size}
}

func main() {
	page := newPage(4096)
	defer page.Free()
	kept := page
	fmt.Println("we have", kept.size, "bytes")
}
