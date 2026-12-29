// Prose under CC BY 4.0. Keep the fragment identifiers stable when editing titles.
import compiler from '../../data/compiler.json';

const functions = {
  append: ['append(s, values...)', 'Returns the extended slice. Assign it back with `s = append(s, x)`. The call consumes the slice and may allocate a new buffer. A fixed window cannot grow. The form `append(s, more...)` adds every element of `more`. When the elements are moved rather than copied, `more` is used up as well, and `append(s, clone(more)...)` keeps it.'],
  cap: ['cap(x)', 'Returns the capacity of an array or slice as an `int`. For an array this equals its length. For a channel it is the number of values that the channel has room for.'],
  clear: ['clear(x)', 'Empties a writable map or sets every element of a writable slice to its zero value. The slice keeps its length. Its element type must have a zero value.'],
  clone: ['clone(x)', 'Makes an independent copy of a clonable value. For a slice of slices it copies the nested buffers too. Use it when both owners need the data.'],
  close: ['close(ch)', 'Closes a channel that can be sent on. Values already in it are still received, and after them a receive yields `none`. Sending on a closed channel or closing it again causes a panic.'],
  copy: ['copy(dst, src)', 'Copies as many elements as fit, up to the shorter length, and returns the count. The destination is a writable slice. Both slices must have the same copyable element type. A string can supply the bytes for a byte slice.'],
  delete: ['delete(m, key)', 'Removes an entry from a writable map and returns its previous value as an optional. A missing key yields `none`. Used as a statement, the call discards the removed value.'],
  len: ['len(x)', 'Returns an `int`. It counts bytes in a string, elements in a slice or array, and entries in a map. For a channel it counts the values that wait in it. A shared slice, string or map can be given as it is.'],
  make: ['make([]T, length, capacity)', 'Creates a slice. Capacity defaults to length and cannot be smaller. The map form `make(map[K]V, hint)` creates an empty map with an optional size hint. The channel form `make(chan T, n)` creates a channel with room for `n` values, or with no room when `n` is missing.'],
  max: ['max(x, ...)', 'Returns the largest of one or more ordered arguments of compatible types.'],
  min: ['min(x, ...)', 'Returns the smallest of one or more ordered arguments of compatible types.'],
  new: ['new(value)', 'Allocates storage initialized with the supplied value of type `T`. The result is an owning pointer `*T`.'],
  panic: ['panic(value)', 'Transfers the value into a panic. On native targets the runtime unwinds the stack until a deferred function recovers or the program ends.'],
  pop: ['pop(&s)', 'Moves the last element out of a slice and returns it as an optional. An empty slice yields `none`. The slice must own its elements. A window cannot shrink.'],
  print: ['print(values...)', 'Writes its arguments to standard output without inserting spaces or a trailing newline.'],
  println: ['println(values...)', 'Writes its arguments to standard output separated by spaces and ends the line. With no arguments it writes just a newline.'],
  recover: ['recover()', 'Returns `any?`. A direct call in a deferred function can stop an active panic and return its value. A call outside that context returns `none`.'],
  replace: ['replace(&place, value)', 'Stores a new value in a writable place and returns the previous value. The place stays initialized.'],
  same: ['same(a, b)', 'Reports whether two shared values of one type lead to the same value. It compares where they lead and not what is there. For values that can be compared, `*a == *b` compares the contents.'],
  shared: ['shared(value)', 'Takes ownership of the value and returns a `shared T` with one owner. Copying the result adds an owner. No owner can change the value.'],
  swap: ['swap(&a, &b)', 'Exchanges the contents of two writable places of the same type. Neither value needs to be copied.'],
  take: ['take(&opt)', 'Returns the previous optional value and leaves `none` in its place. Taking from an empty optional yields `none`.'],
};

if (Object.keys(functions).sort().join() !== compiler.builtins.join()) {
  throw new Error('Update the built-in reference to match the compiler’s name table.');
}

// An example selects whole lines of a program tested by just samples.
function rule(id, title, body, production, example) {
  return { id, title, body, production, example };
}

function chapter(slug, title, description, rules) {
  return { slug, title, description, rules };
}

export const chapters = [
  chapter('lexical', 'Lexical elements', 'Source text, identifiers, literals and the end of a statement.', [
    rule('source', 'Source text', 'Source files use UTF-8. The compiler ignores an initial byte order mark. Spaces, tabs and line breaks separate tokens. A line comment begins with `//`. A block comment runs from `/*` to the next `*/`. The characters that turn the direction of text, U+202A to U+202E and U+2066 to U+2069, are errors everywhere, also in comments. A string can hold them as escapes such as `\\u202e`.', 'token'),
    rule('identifiers', 'Identifiers and keywords', 'A name starts with a Unicode letter or underscore. Subsequent characters may also be decimal digits. Reserved keywords cannot name variables. Contextual words such as `sink` and `inout` have a special meaning only in specific positions.', 'identifier'),
    rule('literals', 'Literals', 'Integer literals admit binary, octal, decimal and hexadecimal forms. Single quotes delimit a rune. Double quotes delimit a string with escapes. Backquotes delimit a raw string.', 'BasicLit'),
    rule('semicolons', 'Semicolon insertion', 'A line ending in an identifier, literal, `break`, `continue`, `fallthrough`, `return`, `++`, `--`, `)`, `]`, `}` or `?` receives a semicolon. A semicolon may be omitted before a closing parenthesis or brace. A block comment containing a newline counts as a line break.', 'StatementList'),
  ]),
  chapter('grammar', 'Grammar', 'Follow a production from a source file down to its tokens.', []),
  chapter('types', 'Types', 'The values a name can hold and the operations its type permits.', [
    rule('basic', 'Basic types', 'The basic types include `bool`, signed and unsigned integers, `float32`, `float64` and `string`. Both `int` and `uint` are 64 bits on the supported targets. A string is an immutable sequence of bytes.', 'TypeName'),
    rule('slices', 'Arrays and slices', 'An array type `[N]T` includes its length. A slice `[]T` can own a buffer of variable length. Slicing an owner, as in `s[a:b]`, lends a window onto the elements from `a` up to but excluding `b`.', 'SliceType'),
    rule('maps', 'Maps', 'A map `map[K]V` associates keys with values. Reading `m[k]` yields an optional because the key can be missing. Iteration visits entries in insertion order.', 'MapType'),
    rule('structs', 'Structs', 'A struct groups fields by name. Select a field with a dot. An embedded field can promote its fields and methods to the enclosing struct.', 'StructType', ['showcase_union_switch', 10, 13]),
    rule('interfaces', 'Interfaces and closed unions', 'An interface can specify methods or list the types its values may hold. A closed union admits exactly the listed alternatives. A type switch must cover every member or include `default`.', 'InterfaceType', ['showcase_union_switch', 20, 22]),
    rule('enums', 'Closed enums', 'An enum has an integer representation and a fixed set of members. The default underlying type is `int`. An omitted value starts at zero or increments the preceding value. A switch must cover the set or include `default`.', 'EnumType'),
    rule('pointers', 'Owning pointers', 'A pointer `*T` owns its pointee. Create it with `new(value)` and dereference it with `*p`. To represent a pointer that may be missing, use `*T?`.', 'PointerType'),
    rule('optional', 'Optional and result types', 'The suffix `?` applies to the whole type on its left. `[]int?` is an optional slice. `[](int?)` is a slice of optional integers. The operator `!` binds more loosely, so `int? ! E` can succeed with a missing integer or fail with an error.', 'Type'),
  ]),
  chapter('declarations', 'Declarations', 'Names, bindings, function signatures and method receivers.', [
    rule('bindings', 'Constants and variables', 'A `const` declaration binds a constant. A `var` declaration provides a type, an initializer or both. Inside a function, `:=` can introduce local variables and infer their types. At least one name on the left must be new in the current block.', 'Declaration'),
    rule('names', 'Type declarations', 'A definition such as `type Count int` introduces a distinct type. An alias such as `type Count = int` gives the same type another name. An alias can declare type parameters.', 'TypeSpec'),
    rule('functions', 'Functions and methods', 'A function or method can declare type parameters after its name. Its signature lists parameters, then any results, an optional error type and, where permitted, a `from` clause. A method declares a receiver before its name. A parameter mode follows the parameter name. Within a parameter list either every parameter has a name or all are unnamed.', 'Signature', ['showcase_move_cleanup', 10, 12]),
  ]),
  chapter('generics', 'Generics', 'Type arguments, constraints, ownership and iterators that borrow their input.', [
    rule('type-parameters', 'Type parameters', 'A function, type or method can declare type parameters in brackets after its name. Each parameter names a type and has a constraint. The compiler checks the body once for all types the constraint admits. It generates code separately for each list of type arguments.', 'TypeParameters', ['generic_same', 3, 5]),
    rule('inference', 'Type arguments and inference', 'A call can supply all the type arguments, a leading part of the list or none. Explicit arguments stay fixed. The compiler infers the rest from call arguments, considering typed arguments before untyped constants. The expected result type plays no part. To use a generic function as a value, instantiate it first, as in `f := same[int]`.', 'TypeArgs', ['generic_inference', 3, 11]),
    rule('constraints', 'Constraints and underlying types', 'An interface used as a constraint can require methods or list types separated by `|`. Each argument must satisfy the constraint. The term `int` admits exactly `int`. The term `~int` also admits defined types such as `Minutes` with that underlying type. A list grants only the operations common to every alternative. The predeclared constraint `comparable` permits equality tests.', 'TypeUnion', ['generic_ordered', 3, 14]),
    rule('methods', 'Generic types and methods', 'Different type arguments produce different types. A method on `Box[T]` gets `T` from its receiver and can declare further type parameters after the method name. Here the result of the callback determines `U`, so a method on `Box[string]` can return a `Box[int]`.', 'MethodDecl', ['generic_box', 3, 9]),
    rule('copyable', 'copyable, cloneable and ownership', '`any` admits all ordinary types, including optionals. With `T any`, the body treats `T` as a move type and cannot assume a zero value. Use `T?` to represent absence. With `T copyable`, assignment copies the value. With `T cloneable`, the body may call `clone(x)` to make a second value. This constraint admits types accepted by `clone` that contain no raw pointer.', 'TypeParamDecl', ['generic_twice', 3, 5]),
    rule('callbacks', 'Callbacks and captured state', 'For a variable, field or result, `func()` promises that a call leaves captured state unchanged. A `mutating func()` may change that state. Calling it counts as a write to the place holding it. A function parameter in the default mode accepts either kind of callback, with or without `mutating` in the parameter type.', 'FunctionType', ['generic_counter', 3, 13]),
    rule('returnable', 'returnable and result types', 'Only `returnable` admits result types such as `int ! Empty` and `! error` as well as ordinary types such as `int` and `int?`. A body with `R returnable` may store, pass on or return an `R`. A call statement cannot discard it, since the caller may need to handle an error.', 'TypeParamDecl', ['generic_forward', 12, 20]),
    rule('optional-loops', 'Loops over optionals', 'In `for v := expr`, the loop evaluates the optional expression before each iteration. A present value binds to `v`. The first `none` ends the loop. If the expression can fail, handle the error explicitly, as in `for v := next() or return`.', 'ForStmt', ['generic_queue', 16, 21]),
    rule('range', 'Range over functions', 'A loop over a function calls it once with a single callback, conventionally named `yield`. The function returns nothing. The callback accepts zero, one or two values and returns a boolean. Each call runs the loop body. A `break` makes `yield` return `false`. Calling it again after it returns `false` panics. The package `iter` provides `iter.Seq[V]` for one value and `iter.Seq2[K, V]` for two.', 'RangeClause', ['generic_sequence', 5, 13]),
    rule('yield', 'Yielding values', 'The parameters of `yield` determine how the loop receives each item. The default mode copies a copyable value and lends a move-only value for reading during the iteration. With `inout` the loop can change the item in place. With `sink` the loop takes ownership and can keep it.', 'ParameterDecl'),
    rule('iterators', 'The from clause', 'A function returning a function value can name its receiver or its parameters in an explicit `from` clause. In `all(xs []T) iter.Seq[T] from xs`, the slice stays borrowed from the call through the last use of the sequence. The default borrow allows reading. An `inout` borrow is exclusive. An adapter naming a `sink` function parameter passes its existing borrow on to the result.', 'Signature', ['generic_sequence', 15, 23]),
    rule('limits', 'Current restrictions', 'Declare generic types at package scope. The compiler also rejects local type declarations inside generic functions. This revision lacks `iter.Pull` and `defer` inside a range-over-function loop.', 'FunctionDecl'),
  ]),
  chapter('views', 'Views and sharing', 'Results and structs that borrow, values with several owners, and links without pointers.', [
    rule('lending', 'Lending a place', 'With a `from` clause a function returns a place inside its receiver or a parameter instead of a copy. The caller can read the result, assign to it or borrow it with `&`. A read-only source gives a read-only place. The source stays borrowed until the last use of the result. A function whose result is `T?` or `T ! E` can also report that it has no place to lend. The way to the place may lead through an `or` whose handler leaves the function, as in `return (c.base or { panic("no base") }).name`.', 'Signature', ['view_place', 7, 15]),
    rule('sources', 'Sources', 'The clause can name a field, as in `from s.items`, or several sources, as in `from (a, b)`. While the result is in use, the caller cannot change any of them. A function that returns a view can omit the clause when only one parameter could be the source.', 'Source', ['view_sources', 3, 8]),
    rule('view-structs', 'View structs', 'A `view struct` can hold borrows. A field borrows the move-only value it is given, unless `sink` marks the field as its owner. A view that owns nothing is copied like a number. A view with a `sink` field moves. Local variables, parameters, results and other views can hold a view, directly or in a slice, an array or an optional. An ordinary struct, a map or a package variable cannot.', 'ViewType', ['view_field', 3, 14]),
    rule('shared', 'Shared values', 'A `shared T` is a value with any number of owners. Copying it adds an owner. The value is freed when the last owner goes away. Use fields and methods as on a `T`, or pass it to a function that only reads a `T`. No owner can change the value. For a new version, change a copy made with `clone(*s)` and share that. The functions `len`, `cap`, `copy` and `append(x, s...)` read a shared slice as it is, and so does a `range` loop. An element is read with `(*s)[i]`.', 'SharedType', ['shared_config', 9, 15]),
    rule('arenas', 'Arenas and handles', 'An `arena.Arena[T]` owns values that come and go. `Insert` returns an `arena.Handle[T]`, which owns nothing and can be copied, compared or used as a map key. `Get` lends the value for reading, `At` lends it for writing and `Remove` moves it out. All three return an optional. It is `none` once the value is gone, even if a newer value occupies the same room. `Clear` frees all the values, and the handles given out before find nothing afterwards.', undefined, ['arena_handle', 6, 12]),
    rule('logs', 'Logs and Refs', 'An `arena.Log[T]` only grows. `Push` returns an `arena.Ref[T]` of four bytes. `Get` and `At` panic if the `Ref` is out of range, while `Lookup` returns `none`. A `Ref` has no zero value. An optional `Ref` represents a link that may be missing and also takes four bytes. A `Ref` does not record its log, so in another log of the same type it can find the wrong value. A `Ref` of one type cannot be converted to a `Ref` of another.', undefined, ['arena_tree', 19, 22]),
    rule('cursors', 'Cursors', 'An `arena.Cursor[G, T]` is a place in a struct `G` that holds logs. Create one with `arena.CursorOf(g, r)`. A field of type `arena.Ref[U]` reads as a cursor and one of type `arena.Ref[U]?` as an optional cursor. All other fields and methods are those of the value. Two cursors are equal when they name the same place, and a `switch` can compare one cursor with several. A cursor cannot write. `arena.RefOf(c)` returns its `Ref`.', undefined, ['arena_tree', 14, 17]),
    rule('limits', 'Current restrictions', 'This revision cannot declare methods on a cursor over a generic struct. A `from` clause cannot name a field of a view or stand on a named result. A view cannot be a named result. A function that can fail cannot return a view among several results. Return a view or a lent place outside the body of a loop over a function.'),
  ]),
  chapter('goroutines', 'Goroutines and channels', 'Work that runs at the same time, and the ways in which its parts pass values on.', [
    rule('go', 'Starting a goroutine', '`go f(x)` runs the call in a goroutine of its own, and the function goes on at once. The goroutine owns what it is given. A copyable argument is copied and any other is moved, even where `f` only borrows it. The same holds for what a function literal captures. So a goroutine never shares a variable with the function that started it. When `main` returns, the program ends without waiting for the others.', 'GoStmt', ['go_channel', 15, 28]),
    rule('results', 'The result of a goroutine', 'Where a value is needed, `go f(x)` is a channel of type `<-chan T` for a call that returns a `T`. The channel has room for the result and is closed after it, so the goroutine ends even if nobody receives. What the call was given is cleaned up before the result is sent, as it is after a plain call. For a call that can fail the channel carries a `(T ! E)`. As a statement, `go` refuses such a call, because nobody would see the error.', 'GoExpr', ['go_result', 16, 21]),
    rule('channels', 'Channels', 'A `chan T` carries values of type `T` between goroutines. `chan<- T` can only be sent on and `<-chan T` only received from. A send moves the value to the goroutine that receives it. A receive yields a `T?`, which is `none` once the channel is closed and empty. A `range` loop runs until then. A channel has no zero value. Copying one gives another handle on the same channel, and the last handle to go frees what is left inside.', 'ChannelType', ['go_channel', 8, 13]),
    rule('select', 'Waiting for several channels', 'A `select` first evaluates the channels and values of all its cases. Then it waits until one can proceed, and picks at random among several. A `default` runs when none can. A variable that a case sends is moved only if that case is taken. An optional can be sent as the value it holds. While it is `none` its case is left out, and it is `none` after the send. A case whose channel is `none` is left out as well.', 'SelectStmt', ['go_select', 4, 15]),
    rule('select-values', 'What a case may send', 'With any other case the value to send would be lost, so a case cannot take it out of a place with `pop`, `take` or a receive. Take it out before the `select`. A variable may be converted on the way, for example to `error`, and gets its value back when another case is taken. An `or` after a receive handles a closed channel, as in `case job := <-jobs or return:`.', 'CommClause'),
    rule('locks', 'Locks', 'A `sync.Mutex[T]` holds the value it protects. `Lock` lends it to a function and releases the lock when the function returns or panics. `LockGet` also returns the function’s result. `TryLock` reports whether the lock was free. A `sync.RWMutex[T]` admits many readers at once through `RLock`. Put a lock in a `shared` value to use it from several goroutines.', undefined, ['go_mutex', 10, 30]),
    rule('groups', 'Waiting for goroutines', 'The method `wg.Go(f)` of a `sync.WaitGroup` starts a goroutine and counts it. `wg.Wait()` returns once all of them have finished and released what they owned. `sync.Each(&s, f)` calls `f` once for each element of a slice on several goroutines and returns after the last call. The function may read the variables around it and write only the element it borrows.', undefined, ['go_each', 10, 21]),
    rule('once-values', 'Values made once', 'A `sync.Once` runs a function at most once, and every caller waits until it has finished. A `sync.Lazy[T]` makes a value on first use and lends it to every caller from then on.'),
    rule('atomics', 'Atomic values', 'The package `sync/atomic` has the types `Bool`, `Int32`, `Int64`, `Uint32` and `Uint64`. Each method, such as `Add` or `CompareAndSwap`, reads and writes in one step. Share one among goroutines with `shared(atomic.Int64{})`.', undefined, ['go_atomic', 8, 18]),
    rule('one-goroutine', 'Types for one goroutine at a time', 'Several goroutines may read a value at once. A type whose methods write through an `unsafe.Cell` without a lock says otherwise with a field of type `unsafe.NoShare`. Its values can move to a goroutine or through a channel. They cannot be shared, kept in a package variable or stored in an interface. A `sync.Mutex` can hold one. A type parameter admits such types only with the constraint `unshared`.'),
    rule('deadlock', 'When everyone waits', 'If every goroutine waits for another one, the program ends with a fatal error and exit status 2. The report lists what each of them waits for and where it was started.'),
  ]),
  chapter('expressions', 'Expressions', 'How expressions group, when operands run and which value is produced.', [
    rule('order', 'Evaluation order', 'Operands are evaluated from left to right. In `a() + b()*c()` the calls run in the order `a`, `b`, `c`. Multiplication groups first. With `&&` and `||` the right operand runs only when needed.', 'Expression'),
    rule('precedence', 'Operator precedence', 'From tightest to loosest, the binary groups are multiplication and shifts (`* / % << >> & &^`), addition (`+ - | ^`), comparisons, `&&` and `||`. Operators at the same level associate to the left. An `or` handler binds more tightly than prefix operators.', 'binary_op'),
    rule('arithmetic', 'Integer arithmetic', 'Integer arithmetic wraps at the width of its type. Division by a runtime integer zero causes a panic. A constant must fit the type to which it is assigned.', 'mul_op'),
  ]),
  chapter('statements', 'Statements', 'Branches, loops and the order of deferred calls.', [
    rule('branches', 'Conditionals and switches', 'An `if` or `switch` may start with a short statement whose names are scoped to the construct. A type switch selects a case by the type of the held value.', 'SwitchStmt', ['showcase_union_switch', 24, 33]),
    rule('for', 'Iteration', 'A `for` loop can have a condition, a three-part clause, an optional binding, a range clause or no clause. An optional binding repeats until `none`. Range supports integers, arrays, slices, strings, maps and iterator functions. A loop over `range n` visits the integers from zero up to but excluding `n`.', 'ForStmt'),
    rule('defer', 'Deferred calls', 'A `defer` statement schedules a call when execution reaches the statement. The enclosing function runs deferred calls in reverse order before it returns. An argument passed by value is evaluated when the call is scheduled. A deferred literal can read the enclosing variables as they stand when it runs. It can also give a variable away. The function may use the variable until then, but may not move it.', 'DeferStmt', ['defer_held_closures', 3, 9]),
  ]),
  chapter('ownership', 'Ownership and memory', 'Who may read, change or keep a value, and when cleanup runs.', [
    rule('move', 'Copy and move', 'Assignment copies a copyable value. Assigning a slice or map transfers ownership. After `b := a` moves a slice, reading `a` is an error until it receives another value. Use `clone(a)` when both owners need independent data.'),
    rule('borrow', 'Borrowing', 'By default a function borrows a move-only argument for reading. It may inspect the argument and lend it on for the call. A value given to a parameter of type `T?` is borrowed in the same way. A result can borrow the argument when the signature names it in a `from` clause.', 'ParameterDecl'),
    rule('inout', 'Mutable borrows', 'An `inout` parameter borrows a place for writing. The caller passes `&x`. An `inout []T` parameter can change elements within its window. An `inout var []T` parameter borrows the owning variable and can replace or grow the slice. With `&(o or { return }).count` the callee changes the value inside the optional `o`, since the handler leaves the function.', 'Mode'),
    rule('sink', 'Taking ownership with sink', 'A `sink` parameter takes ownership of a move-only argument. In the example, `archive(log)` transfers the file. Reading `log.name` afterwards is a compile error, even though `log` is still in scope.', 'Mode', ['showcase_move_cleanup', 19, 28]),
    rule('once', 'Functions called at most once', 'A parameter of type `once func(...)` takes a function that is called at most once. A literal written as that argument may give away what it captured, so a value can move into the call. The variable is empty from there on, even if the literal never runs. Inside the function, calling the parameter or passing it on uses it up. A second use on any path is an error. A variable, a field, a result or the values of a channel can have the type too, so `make(chan once func(), 64)` is a queue of jobs. A call then uses up the variable that holds the function. The method value of a method with a `sink` receiver is a `once func` as well, so `run(f.Close)` moves `f` into the call.', 'ParameterDecl'),
    rule('captures', 'What a function literal captures', 'A function literal that is only called or passed to a function borrows the variables it uses. A literal that is stored or returned owns what it captured. It copies a copyable value and takes any other over. Changing such a variable while the literal may still run is an error, since the literal would not see the change.', 'FunctionLit'),
    rule('cleanup', 'Cleanup', 'When an owner finishes with a value that defines a `cleanup` method, the compiler arranges one call to that method. Moving the value passes this obligation to its new owner. Native panic unwinding also runs cleanup.', 'MethodDecl', ['showcase_move_cleanup', 10, 12]),
    rule('variables', 'Borrowing a variable', 'For a function argument, `inout` borrows the function for calling. With `inout var` the callee can replace the function in the caller’s variable. For an interface variable, `inout var` also allows a replacement with a different concrete type that satisfies the interface.', 'Mode'),
  ]),
  chapter('errors', 'Errors and absence', 'How to distinguish a missing value from a failed operation.', [
    rule('optionals', 'Optional values', 'A `T?` holds a value of type `T` or `none`. There is no `nil`. A presence test such as `if v := opt` binds the value only in the branch where it exists.', 'PlainType'),
    rule('results', 'Results', 'A `T ! E` holds a value of type `T` or an error of type `E`. The two must be distinguishable. With `! E`, success carries no value. A call that may fail requires handling or an explicit discard such as `_ = f()`.', 'Type'),
    rule('or-return', 'Passing a failure on', 'On success, `or return` yields the value. On failure it returns the error from the enclosing function, whose result must admit that error. An optional can similarly pass absence to an optional result. In a loop, `or break` leaves the loop on failure and `or continue` goes on with the next turn. With a label, `or continue outer` means the loop that has it. No operator may follow these forms. To return a value of your own, write `or { return -3 }`.', 'OrHandler', ['showcase_or_return', 23, 27]),
    rule('or-block', 'Handling a failure locally', 'An `or` block runs only on failure or absence. For a failed result, `err` names the error unless the handler supplies another name. The final expression gives the fallback value. A handler may also exit the enclosing function. With a fallback value the `or` takes the value out of its variable, so a write such as `(o or { Page{} }).rows[0] = 7` would be lost and is an error. Borrow it instead, `p := &o or { return }`.', 'OrExpr', ['showcase_or_return', 31, 34]),
    rule('inspect', 'Checking in place', 'Use `if _ := x` to test for success or presence without taking the value. The statement `&x or { ... }` lets the handler inspect an error while leaving the result in `x`. For an optional `o`, `len(o or { return })` or `println((o or { return }).name)` only reads the value, so the value stays in `o`. Assigning or returning it moves it out.'),
  ]),
  chapter('builtins', 'Built-in functions', 'Predeclared functions available without an import. The forms below show how to call them.', compiler.builtins.map((name) => {
    const [title, body] = functions[name];
    return rule(name, title, body);
  })),
  chapter('packages', 'Packages', 'Files, imports, visibility and program startup.', [
    rule('files', 'Source files and imports', 'A file starts with a package clause. Imports precede other declarations. A file may rename an import or use `_` to import a package only for initialization. Dot imports are forbidden. A directory groups the files of a package.', 'SourceFile'),
    rule('visibility', 'Visibility', 'A name starting with an uppercase letter is exported. This applies to package declarations, methods and fields. Methods belong in the package that declares the receiver type.', 'ImportSpec'),
    rule('main', 'Program entry', 'Package initialization precedes `main`. Package variables become read-only after initialization. The entry point may return nothing or declare `func main() ! error` to report a failure. The program then writes the text of the error, cleans the error up and ends with exit status 1.', 'FunctionDecl', ['welcome_back', 1, 5]),
  ]),
  chapter('panics', 'Panics and recovery', 'What happens to calls, resources and return values when a panic interrupts execution.', [
    rule('panic', 'Unwinding', 'On native targets, `panic(value)` interrupts normal execution. Each function the panic leaves runs its deferred calls, last scheduled first, and releases what it owns. A panic that escapes a cleanup method is fatal.'),
    rule('recover', 'Recovering a panic', 'A deferred function must call `recover()` directly. A helper called by that function gets `none`. The compiler rejects `defer recover()`. After recovery the enclosing function returns to its caller. Execution does not resume at the panic.', 'DeferStmt', ['recover_request', 3, 11]),
    rule('results', 'Returning after recovery', 'A function that defers a call capable of recovery must name its results. It returns the values those names hold after the deferred calls finish. Results with no zero value must receive a value on the recovery path.'),
    rule('overflow', 'Stack overflow', 'The stack of every goroutine holds 1 MB. A call that finds no room left ends the program with a fatal error, the calls that led there and exit status 2. No deferred call runs, and `recover` cannot stop it. Build with `--stack-size=8MB` for a program that needs more. The size is a power of two from 256KB to 1GB.'),
    rule('goroutines', 'Panics in goroutines', 'A panic that no function of its goroutine recovers ends the whole program. The trace lists the calls of that goroutine and says where it was started. A deferred function in another goroutine cannot recover it.'),
    rule('wasm', 'WebAssembly', 'On `wasm32-wasip1` a panic ends the program immediately. No deferred calls run during the panic, so recovery requires a native build.'),
  ]),
  chapter('unsafe', 'Unsafe operations', 'The boundary between checked code, raw storage and C.', [
    rule('blocks', 'Unsafe blocks', 'An `unsafe` block permits operations such as accessing raw storage and calling unsafe functions. The usual type and ownership checks still apply. A block containing no operation requiring it is an error.', 'UnsafeStmt'),
    rule('raw', 'Raw memory', '`unsafe.Ptr[T]` addresses raw storage. The programmer must ensure that the address, lifetime, alignment and stored type are valid. `unsafe.Read` takes a value out of storage. `unsafe.Write` puts a value into storage.'),
    rule('extern', 'External functions', 'An `extern func` declaration names a C symbol and supplies its signature without a body. Calls require an unsafe block. Use the target’s C types from package `c`. The chapter C libraries has the rules for headers and for functions that C calls.', 'ExternDecl'),
  ]),
  chapter('c', 'C libraries', 'Headers as packages, the types and texts of C, and functions that C calls.', [
    rule('headers', 'Importing a header', '`import std "stdlib.h"` makes a package of a C header. Its functions, structs, enums, constants and typedefs stand under the name before the path, and the name is required. A header is looked for in the folder of the package, then in the folders given with `--c-include`, then among those of the system. It is read for the target of the build, so the layout of a struct and the value of a macro are the ones C has there. A macro with parameters and a variable of C are not taken over. A small function in a C file can give the program what it needs from them.', 'ImportSpec', ['c_header', 3, 14]),
    rule('types', 'Types of C', 'The package `c` has the types of C, such as `c.int`, `c.long`, `c.size_t`, `c.char` and `c.double`. Each of them is a type of its own, so a value is converted where it changes sides. A pointer to a `T` is an `unsafe.Ptr[T]`, a `void *` is an `unsafe.Pointer`, and `unsafe.Null` is the null pointer. A struct goes to a function and comes back by value, as C passes it.', undefined, ['c_header', 10, 13]),
    rule('texts', 'Texts of C', '`c.NewText(s)` copies a string and ends the copy with a zero byte. It fails if the string has a zero byte inside. The method `Ptr` returns the address, which is valid as long as its owner lives. `c.String(p)` copies the text at an address into a `string?`, which is `none` for a null pointer.', undefined, ['c_text', 9, 15]),
    rule('errno', 'The error number', '`c.Errno()` returns the number that the last call of C in this goroutine left behind. Read it only after a call whose result says that it failed. The names of the numbers come from the header `errno.h`, and their values differ between systems.', undefined, ['c_errno', 22, 34]),
    rule('link', 'Libraries', 'The line `//cb:link name` directly above an import or an `extern func` links the program with that library. `--c-lib` adds a folder in which libraries are looked for. `--link=static` puts every library into the program, which is then one file. On Linux it holds the C library musl and runs on any distribution.'),
    rule('files', 'C files in a package', 'A package may hold `.c` and `.h` files, which are compiled with it. Each declaration in comeback is compared with the header and with the C file. If they differ, the program isn’t built. C code may read only the files of the program and the headers of the system. A C file with assembly needs the option `--c-asm`.'),
    rule('blocking', 'Functions that wait', '`extern blocking func` declares a function of C that may take long. While it runs, another thread runs the other goroutines. A header doesn’t say which functions wait, so a program declares such a function once more and the declaration is compared with the header. Without the word the call is a plain call of C, and it can hold up other goroutines for about 20 milliseconds before another thread takes over.', 'ExternDecl', ['c_blocking', 9, 20]),
    rule('callbacks', 'Functions that C calls', 'An `extern func` with a body is written in comeback, and C can call it. Its name is a value of type `c.Func[F]`, where `F` is its function type. A function literal cannot be given to C, since it may hold captured variables. `//cb:symbol name` above the function gives it a name that C files can call. The function may wait for a channel or a lock, and its goroutine stays on its thread until it returns.', 'ExternDecl', ['c_callback', 14, 20]),
    rule('callback-panics', 'Panics and C', 'A panic cannot pass through a function of C. If a function that C called doesn’t recover it, the program ends with a trace that goes through the C function. Recover in a deferred function and return the value that C takes for a failure.'),
    rule('threads', 'Staying on one thread', 'Some libraries keep data for each thread. `runtime.Pin()` keeps the goroutine on its thread until `runtime.Unpin()` has been called as often. Calling `Unpin` too many times causes a panic.'),
    rule('stack', 'The stack in C', 'A function of C doesn’t check how much of the stack is left. The memory behind a stack on which C runs is closed, so a C function that goes too deep ends the program with a message. It cannot write over the memory of another goroutine.'),
  ]),
  chapter('targets', 'Implementation restrictions', 'Differences between native builds and the browser target.', [
    rule('wasm', 'WebAssembly limits', 'On `wasm32-wasip1` pointers occupy four bytes. The stack reserves the first 8 MiB. A single allocation can be at most 1 GiB and linear memory can grow to 2 GiB. A panic terminates the program without unwinding.'),
    rule('goroutines', 'Goroutines in the browser', 'A WebAssembly module has one stack, so `go`, operations on channels, `select` and `wg.Go` are errors for `wasm32-wasip1`. `sync.Each` runs its calls one after the other there, and the locks work for the one goroutine.'),
    rule('deferred-builtins', 'Deferred built-ins', 'Wrap a call to `clear`, `delete`, `copy` or `swap` in a deferred function literal. This compiler cannot defer those built-ins directly.', 'DeferStmt'),
    rule('printing-enums', 'Printing enums', 'To print the numeric value of a closed enum, convert it to its underlying integer type first. Neither `print` nor `println` accepts an enum member directly.'),
    rule('c-calls', 'C in the browser', 'On `wasm32-wasip1` a program can call the C library of WASI and its own C files, and C can call the program. There are no other threads, so the word `blocking` changes nothing there. Bit fields of a struct cannot be read by name on any target.', 'ExternDecl'),
    rule('availability', 'Language coverage', 'This draft covers the compiler revision shown above. A token in the grammar alone does not establish compiler support.', 'keyword'),
  ]),
];

export const path = (slug, id) => '/spec/' + slug + '/' + (id ? '#' + id : '');

// Both directions use the same link. Lesson slugs are independent of rule identifiers.
export const lessons = {
  'packages/#main': 'basics/welcome-back',
  'errors/#or-return': 'errors/or-return',
  'types/#interfaces': 'unions/closed-unions',
  'ownership/#sink': 'ownership/sink',
  'statements/#defer': 'panics/defer',
  'panics/#recover': 'panics/recover',
  'generics/#type-parameters': 'generics/type-parameters',
  'generics/#inference': 'generics/inference',
  'generics/#constraints': 'generics/constraints',
  'generics/#methods': 'generics/methods',
  'generics/#copyable': 'generics/copyable',
  'generics/#callbacks': 'generics/callbacks',
  'generics/#returnable': 'generics/returnable',
  'generics/#optional-loops': 'generics/optional-loops',
  'generics/#iterators': 'generics/iterators',
  'views/#lending': 'views-and-sharing/lending',
  'views/#sources': 'views-and-sharing/sources',
  'views/#view-structs': 'views-and-sharing/view-structs',
  'views/#shared': 'views-and-sharing/shared-values',
  'views/#arenas': 'views-and-sharing/handles',
  'views/#cursors': 'views-and-sharing/cursors',
  'goroutines/#channels': 'goroutines/channels',
  'goroutines/#atomics': 'goroutines/counting',
  'goroutines/#select': 'goroutines/select',
  'goroutines/#results': 'goroutines/results',
  'goroutines/#locks': 'goroutines/locks',
  'goroutines/#groups': 'goroutines/each',
  'c/#headers': 'c-libraries/headers',
  'c/#texts': 'c-libraries/texts',
  'c/#errno': 'c-libraries/failures',
  'c/#types': 'c-libraries/owners',
  'c/#callbacks': 'c-libraries/callbacks',
  'c/#blocking': 'c-libraries/blocking',
};
