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

// host returns an address from its @ on.
func host(address string) (string, bool) {
	text := C.CString(address)
	defer C.free(unsafe.Pointer(text))
	at := C.strchr(text, '@')
	if at == nil {
		return "", false
	}
	return C.GoString(at), true
}

func main() {
	for _, a := range []string{"ada@example.com", "ada"} {
		h, ok := host(a)
		if !ok {
			h = "no host"
		}
		fmt.Println(h)
	}
}
