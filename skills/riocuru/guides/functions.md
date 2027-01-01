# Function design and currying

- **Separate config from piped data:** curry fixed configuration `c` first so every function returns a unary stage over the changing piped data `a` and drops directly into `pipe`, `assign`, `all`, or `map` without a repacking wrapper lambda:
  - Formal (`c` = config, `a` = piped data, `f`, `g` = stages):
    - Bad: `const h = ({ c, a }) => f(c, a);` called as `pipe(a, (x) => h({ c, a: x }), g);`
    - Good: `const h = ({ c }) => (a) => f(c, a);` called as `pipe(a, h({ c }), g);`
  - `joinIn` (fixed file name vs. piped directory):
    - Bad: `const joinPath = (dir, file) => join(dir, file);` called as `assign({ path: ({ dir }) => joinPath(dir, "account.json") });`
    - Good: `const joinIn = (file) => (dir) => join(dir, file);` called as `assign({ path: pipe(get("dir"), joinIn("account.json")) });`
- **Single parameter or options object ([`riocuru/no-multiple-params`](../references/no-multiple-params.md)):** prefer `(a) => ...` or `({ a, b }) => ...` over positional `(a, b) => ...`, and take dependencies as parameters rather than reading module globals. Curried outer functions such as `(a, b) => ({ c, d }) => pipe(...)` and positional callbacks passed to calls are allowed, also a named function used only as the callback of `reduce`, `reduceRight` or `scan`, or as the recovery of `tryCatch`.
- **No selector parameters (`riocuru/no-selector-param`):** take the value directly and let the caller compose `pipe(get("a"), g)`.
  - Bad: `const f = (g) => pipe(g, h); const run = f(get("a"));` → Good: `const run = pipe(get("a"), h);`
- **Function wrappers take an options object:** pass a wrapped handler inside the options object rather than data-last currying `f(a)(g)`.
  - Bad: `f(a)(g)` → Good: `f({ a, handler: g })` (or `f(g)` when nothing else is configured)
- **Classes ([`riocuru/no-class`](../references/no-class.md)).** Use functions and pipelines for transformations. When operations share configuration, return a plain object of functions from a factory. Avoid class declarations and class expressions.
- **Function declarations ([`riocuru/no-function-declaration`](../references/no-function-declaration.md)).** Define transformations as named `const` pipelines or expression-bodied arrows. Move initialization above its first use. Preserve receiver binding for methods. Generators (`function*`) are allowed, since an arrow cannot `yield`.
- **Single-expression arrows (`riocuru/no-block-arrow`):** Use expression bodies for every arrow. A block of expression statements run for their effects, such as `tap(() => { assert(a); logger.debug(a); })`, is allowed, and so is a single `throw`. For factories, [extract shared setup](../references/no-block-arrow.md#database-factories) into a stage that runs once per resource.
  - Bad: `(a) => { const b = f(a); return g(b); }` → Good: `pipe(f, g)`
