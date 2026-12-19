// Prose under CC BY 4.0. Keep the fragment identifiers stable when editing titles.
import compiler from '../../data/compiler.json';

const functions = {
  append: ['append(s, values...)', 'Returns the extended slice. Assign it back with `s = append(s, x)`. The call consumes the slice and may allocate a new buffer. A fixed window cannot grow.'],
  cap: ['cap(x)', 'Returns the capacity of an array or slice as an `int`. For an array this equals its length.'],
  clear: ['clear(x)', 'Empties a writable map or sets every element of a writable slice to its zero value. The slice keeps its length. Its element type must have a zero value.'],
  clone: ['clone(x)', 'Makes an independent copy of a clonable value. For a slice of slices it copies the nested buffers too. Use it when both owners need the data.'],
  copy: ['copy(dst, src)', 'Copies as many elements as fit, up to the shorter length, and returns the count. The destination is a writable slice. Both slices must have the same copyable element type. A string can supply the bytes for a byte slice.'],
  delete: ['delete(m, key)', 'Removes an entry from a writable map and returns its previous value as an optional. A missing key yields `none`. Used as a statement, the call discards the removed value.'],
  len: ['len(x)', 'Returns an `int`. It counts bytes in a string, elements in a slice or array, and entries in a map.'],
  make: ['make([]T, length, capacity)', 'Creates a slice. Capacity defaults to length and cannot be smaller. The map form `make(map[K]V, hint)` creates an empty map with an optional size hint.'],
  max: ['max(x, ...)', 'Returns the largest of one or more ordered arguments of compatible types.'],
  min: ['min(x, ...)', 'Returns the smallest of one or more ordered arguments of compatible types.'],
  new: ['new(value)', 'Allocates storage initialized with the supplied value of type `T`. The result is an owning pointer `*T`.'],
  panic: ['panic(value)', 'Transfers the value into a panic. On native targets the runtime unwinds the stack until a deferred function recovers or the program ends.'],
  print: ['print(values...)', 'Writes its arguments to standard output without inserting spaces or a trailing newline.'],
  println: ['println(values...)', 'Writes its arguments to standard output separated by spaces and ends the line. With no arguments it writes just a newline.'],
  recover: ['recover()', 'Returns `any?`. A direct call in a deferred function can stop an active panic and return its value. A call outside that context returns `none`.'],
  replace: ['replace(&place, value)', 'Stores a new value in a writable place and returns the previous value. The place stays initialized.'],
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
    rule('source', 'Source text', 'Source files use UTF-8. The compiler ignores an initial byte order mark. Spaces, tabs and line breaks separate tokens. A line comment begins with `//`. A block comment runs from `/*` to the next `*/`.', 'token'),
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
    rule('names', 'Type declarations', 'A definition such as `type Count int` introduces a distinct type. An alias such as `type Count = int` gives the same type another name.', 'TypeSpec'),
    rule('functions', 'Functions and methods', 'A signature lists parameters, then any results and an optional error type. A method declares a receiver before its name. A parameter mode follows the parameter name. Within a parameter list either every parameter has a name or all are unnamed.', 'Signature', ['showcase_move_cleanup', 10, 12]),
  ]),
  chapter('expressions', 'Expressions', 'How expressions group, when operands run and which value is produced.', [
    rule('order', 'Evaluation order', 'Operands are evaluated from left to right. In `a() + b()*c()` the calls run in the order `a`, `b`, `c`. Multiplication groups first. With `&&` and `||` the right operand runs only when needed.', 'Expression'),
    rule('precedence', 'Operator precedence', 'From tightest to loosest, the binary groups are multiplication and shifts (`* / % << >> & &^`), addition (`+ - | ^`), comparisons, `&&` and `||`. Operators at the same level associate to the left. An `or` handler binds more tightly than prefix operators.', 'binary_op'),
    rule('arithmetic', 'Integer arithmetic', 'Integer arithmetic wraps at the width of its type. Division by a runtime integer zero causes a panic. A constant must fit the type to which it is assigned.', 'mul_op'),
  ]),
  chapter('statements', 'Statements', 'Branches, loops and the order of deferred calls.', [
    rule('branches', 'Conditionals and switches', 'An `if` or `switch` may start with a short statement whose names are scoped to the construct. A type switch selects a case by the type of the held value.', 'SwitchStmt', ['showcase_union_switch', 24, 33]),
    rule('for', 'Iteration', 'A `for` loop can have a condition, a three-part clause, a range clause or no clause. Range supports integers, arrays, slices, strings and maps. A loop over `range n` visits the integers from zero up to but excluding `n`.', 'ForStmt'),
    rule('defer', 'Deferred calls', 'A `defer` statement schedules a call when execution reaches the statement. The enclosing function runs deferred calls in reverse order before it returns. An argument passed by value is evaluated when the call is scheduled. A deferred literal can read the enclosing variables as they stand when it runs.', 'DeferStmt', ['defer_held_closures', 3, 9]),
  ]),
  chapter('ownership', 'Ownership and memory', 'Who may read, change or keep a value, and when cleanup runs.', [
    rule('move', 'Copy and move', 'Assignment copies a copyable value. Assigning a slice or map transfers ownership. After `b := a` moves a slice, reading `a` is an error until it receives another value. Use `clone(a)` when both owners need independent data.'),
    rule('borrow', 'Borrowing', 'By default a function borrows a move-only argument for reading. It may inspect the argument and lend it on for the call. It cannot keep the borrowed value after returning.', 'ParameterDecl'),
    rule('inout', 'Mutable borrows', 'An `inout` parameter borrows a place for writing. The caller passes `&x`. An `inout []T` parameter can change elements within its window. An `inout var []T` parameter borrows the owning variable and can replace or grow the slice.', 'Mode'),
    rule('sink', 'Taking ownership with sink', 'A `sink` parameter takes ownership of a move-only argument. In the example, `archive(log)` transfers the file. Reading `log.name` afterwards is a compile error, even though `log` is still in scope.', 'Mode', ['showcase_move_cleanup', 19, 28]),
    rule('cleanup', 'Cleanup', 'When an owner finishes with a value that defines a `cleanup` method, the compiler arranges one call to that method. Moving the value passes this obligation to its new owner. Native panic unwinding also runs cleanup.', 'MethodDecl', ['showcase_move_cleanup', 10, 12]),
  ]),
  chapter('errors', 'Errors and absence', 'How to distinguish a missing value from a failed operation.', [
    rule('optionals', 'Optional values', 'A `T?` holds a value of type `T` or `none`. There is no `nil`. A presence test such as `if v := opt` binds the value only in the branch where it exists.', 'PlainType'),
    rule('results', 'Results', 'A `T ! E` holds a value of type `T` or an error of type `E`. The two must be distinguishable. With `! E`, success carries no value. A call that may fail requires handling or an explicit discard such as `_ = f()`.', 'Type'),
    rule('or-return', 'Passing a failure on', 'On success, `or return` yields the value. On failure it returns the error from the enclosing function, whose result must admit that error. An optional can similarly pass absence to an optional result.', 'OrHandler', ['showcase_or_return', 23, 27]),
    rule('or-block', 'Handling a failure locally', 'An `or` block runs only on failure or absence. For a failed result, `err` names the error unless the handler supplies another name. The final expression gives the fallback value. A handler may also exit the enclosing function.', 'OrExpr', ['showcase_or_return', 31, 34]),
    rule('inspect', 'Checking in place', 'Use `if _ := x` to test for success or presence without taking the value. The statement `&x or { ... }` lets the handler inspect an error while leaving the result in `x`.'),
  ]),
  chapter('builtins', 'Built-in functions', 'Predeclared functions available without an import. The forms below show how to call them.', compiler.builtins.map((name) => {
    const [title, body] = functions[name];
    return rule(name, title, body);
  })),
  chapter('packages', 'Packages', 'Files, imports, visibility and program startup.', [
    rule('files', 'Source files and imports', 'A file starts with a package clause. Imports precede other declarations. A file may rename an import or use `_` to import a package only for initialization. Dot imports are forbidden. A directory groups the files of a package.', 'SourceFile'),
    rule('visibility', 'Visibility', 'A name starting with an uppercase letter is exported. This applies to package declarations, methods and fields. Methods belong in the package that declares the receiver type.', 'ImportSpec'),
    rule('main', 'Program entry', 'Package initialization precedes `main`. Package variables become read-only after initialization. The entry point may return nothing or declare `func main() ! error` to report a failure to the runtime.', 'FunctionDecl', ['welcome_back', 1, 5]),
  ]),
  chapter('panics', 'Panics and recovery', 'What happens to calls, resources and return values when a panic interrupts execution.', [
    rule('panic', 'Unwinding', 'On native targets, `panic(value)` interrupts normal execution. Each function the panic leaves runs its deferred calls, last scheduled first, and releases what it owns. A panic that escapes a cleanup method is fatal.'),
    rule('recover', 'Recovering a panic', 'A deferred function must call `recover()` directly. A helper called by that function gets `none`. The compiler rejects `defer recover()`. After recovery the enclosing function returns to its caller. Execution does not resume at the panic.', 'DeferStmt', ['recover_request', 3, 11]),
    rule('results', 'Returning after recovery', 'A function that defers a call capable of recovery must name its results. It returns the values those names hold after the deferred calls finish. Results with no zero value must receive a value on the recovery path.'),
    rule('wasm', 'WebAssembly', 'On `wasm32-wasip1` a panic ends the program immediately. No deferred calls run during the panic, so recovery requires a native build.'),
  ]),
  chapter('unsafe', 'Unsafe operations', 'The boundary between checked code, raw storage and C.', [
    rule('blocks', 'Unsafe blocks', 'An `unsafe` block permits operations such as accessing raw storage and calling unsafe functions. The usual type and ownership checks still apply. A block containing no operation requiring it is an error.', 'UnsafeStmt'),
    rule('raw', 'Raw memory', '`unsafe.Ptr[T]` addresses raw storage. The programmer must ensure that the address, lifetime, alignment and stored type are valid. `unsafe.Read` takes a value out of storage. `unsafe.Write` puts a value into storage.'),
    rule('extern', 'External functions', 'An `extern func` declaration names a C symbol and supplies its signature without a body. Calls require an unsafe block. Use the target’s C types from package `c`.', 'ExternDecl'),
  ]),
  chapter('targets', 'Implementation restrictions', 'Differences between native builds and the browser target.', [
    rule('wasm', 'WebAssembly limits', 'On `wasm32-wasip1` pointers occupy four bytes. The stack reserves the first 8 MiB. A single allocation can be at most 1 GiB and linear memory can grow to 2 GiB. A panic terminates the program without unwinding.'),
    rule('deferred-builtins', 'Deferred built-ins', 'Wrap a call to `clear`, `delete`, `copy` or `swap` in a deferred function literal. This compiler cannot defer those built-ins directly.', 'DeferStmt'),
    rule('printing-enums', 'Printing enums', 'To print the numeric value of a closed enum, convert it to its underlying integer type first. Neither `print` nor `println` accepts an enum member directly.'),
    rule('c-calls', 'External calls', 'External functions cannot take structs by value or accept variadic arguments in this revision. The compiler does not yet support `extern blocking`.', 'ExternDecl'),
    rule('availability', 'Language coverage', 'This draft covers the compiler revision shown above. The lexer reserves words such as `go` and `chan` before the corresponding language features are available. A token in the grammar alone does not establish compiler support.', 'keyword'),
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
};
