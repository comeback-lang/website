package main

import "fmt"

type File struct {
	name string
}

func (f *File) Close() {
	fmt.Println("close", f.name)
}

func open(name string) *File {
	fmt.Println("open", name)
	return &File{name}
}

// archive takes over the file and closes it. Only this comment
// says so: the caller can still use f, or close it again.
func archive(f *File) {
	fmt.Println("archive", f.name)
	f.Close()
}

func main() {
	log := open("log.txt")
	notes := open("notes.txt")
	defer notes.Close()
	archive(log)
	fmt.Println("still writing", notes.name)
}
