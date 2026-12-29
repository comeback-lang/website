package main

/*
#include <stdlib.h>
*/
import "C"

import "fmt"

// pack says how many boxes the apples fill, and how many apples are left.
func pack(apples, size int) (int, int) {
	d := C.div(C.int(apples), C.int(size))
	return int(d.quot), int(d.rem)
}

func main() {
	boxes, left := pack(17, 5)
	fmt.Println(boxes, "boxes,", left, "left")
}
