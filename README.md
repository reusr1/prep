# Prep

A simple, expressive templating language with block definitions, includes, conditionals, and loops.

## Installation

```bash
npm install prep
```

Or link locally:

```bash
npm link
```

## CLI Usage

```bash
# Render a template
prep template.prep

# Write output to file
prep template.prep -o output.txt

# Debug: show AST
prep template.prep --ast

# Debug: show tokens
prep template.prep --tokens
```

## Programmatic API

```javascript
const prep = require('prep');

// Render a string template
const output = prep.render(`
*MAIN
Hello World!
`);

// Render a file (with include support)
const output = prep.renderFile('./template.prep');

// Compile for repeated use
const render = prep.compileFile('./template.prep');
console.log(render());
```

## Syntax

### Block Definitions

Define reusable blocks with `*BLOCKNAME` at the start of a line:

```
*GREETING
Hello, {ARG1}!

*MAIN
{GREETING::World}
```

Output: `Hello, World!`

### Arguments

Blocks receive positional arguments via `{ARG1}`, `{ARG2}`, etc:

```
*FULL_NAME
{ARG1} {ARG2}

*MAIN
{FULL_NAME::John::Doe}
```

Output: `John Doe`

### Block Calls

Call blocks with `::` separated arguments:

```
{BLOCKNAME::arg1::arg2::arg3}
```

Arguments can contain nested block calls:

```
{OUTER::{INNER::value}}
```

### File Includes

Include other template files:

```
{INCLUDE::path/to/file.prep}
```

Paths are relative to the current file. Circular includes are detected and prevented.

### Escaping

| Syntax | Output | Context |
|--------|--------|---------|
| `{{`   | `{`    | Anywhere |
| `}}`   | `}`    | Anywhere |
| `**`   | `*`    | Start of line only |

## Built-in Blocks

### Conditionals

#### IF
Renders content if value is non-empty:

```
{IF::value::then}
{IF::value::then::else}
```

Example:
```
*MAIN
{IF::hello::Value exists::Value is empty}
```

#### NOT
Opposite of IF - renders content if value IS empty:

```
{NOT::value::then::else}
```

#### IFEQ
Renders content if two values are equal:

```
{IFEQ::a::b::then::else}
```

Example:
```
*MAIN
{IFEQ::apple::apple::Match!::No match}
```

#### IFNEQ
Renders content if two values are NOT equal:

```
{IFNEQ::a::b::then::else}
```

### Loops

#### EACH
Iterates over items, calling a block for each:

```
{EACH::BLOCKNAME::item1::item2::item3}
```

Example:
```
*ITEM
- {ARG1}

*MAIN
{EACH::ITEM::Apple::Banana::Cherry}
```

Output:
```
- Apple
- Banana
- Cherry
```

#### EACHIDX
Like EACH, but also provides the 1-based index as ARG2:

```
{EACHIDX::BLOCKNAME::item1::item2::item3}
```

Example:
```
*NUMBERED
{ARG2}. {ARG1}

*MAIN
{EACHIDX::NUMBERED::Apple::Banana::Cherry}
```

Output:
```
1. Apple
2. Banana
3. Cherry
```

## Complete Example

**components.prep:**
```
*HEADER
=====================================
  {ARG1}
=====================================

*BULLET
  • {ARG1}
```

**main.prep:**
```
{INCLUDE::components.prep}

*SECTION
--- {ARG1} ---

*MAIN
{HEADER::My Document}

{SECTION::Features}
{EACH::BULLET::Simple syntax::File includes::Conditionals::Loops}

{SECTION::Status}
{IFEQ::production::production::✅ Ready::🚧 In Development}
```

Run with:
```bash
prep main.prep
```

## Project Structure

```
prep/
├── bin/
│   └── prep.js         # CLI entry point
├── src/
│   ├── index.js        # Main API
│   ├── lexer.js        # Tokenizer
│   ├── parser.js       # AST builder
│   └── compiler.js     # Renderer
├── test/
│   └── basic.test.js   # Tests
└── examples/
    └── *.prep          # Example templates
```

## License

ISC
