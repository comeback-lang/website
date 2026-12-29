package main

/*
#include <stdio.h>
#include <stdlib.h>
*/
import "C"

import (
	"errors"
	"fmt"
	"syscall"
	"unsafe"
)

// check says whether a file can be read.
func check(name string) error {
	path := C.CString(name)
	defer C.free(unsafe.Pointer(path))
	mode := C.CString("r")
	defer C.free(unsafe.Pointer(mode))
	file, err := C.fopen(path, mode)
	if file == nil {
		if errors.Is(err, syscall.ENOENT) {
			return errors.New("there is no " + name)
		}
		return errors.New("cannot open " + name)
	}
	C.fclose(file)
	return nil
}

func main() {
	if err := check("poems.txt"); err != nil {
		fmt.Println(err)
	}
}
