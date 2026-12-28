# Take a single options object (`riocuru/no-multiple-params`)

Avoid functions with multiple positional parameters. Pass a single options object instead so call sites are self-documenting and stages compose cleanly.

## Formal patterns

| Bad | Good |
| --- | --- |
| `const f = (a, b) => pipe(x, g)` | `const f = ({ a, b }) => pipe(x, g)` |
| `function f(a, b) { return g(a, b); }` | `const f = ({ a, b }) => g({ a, b });` |

## Why this rule exists

Positional parameter lists force callers to remember argument order. A single options object keeps signatures explicit and aligns with `pipe` and single-argument stage composition.

## Reading a binary field

**Bad**

```js
const readField = (bytes, cursor) => pipe(bytes, sliceFrom(cursor));
```

**Good**

```js
const readField = ({ bytes, cursor }) => pipe(bytes, sliceFrom(cursor));
```

## Exceptions

- **Curried outer functions** returning another arrow or function expression are allowed:

  ```js
  const f = (a, b) => ({ c, d }) => pipe(a, g);
  ```

  The inner function is still checked if it takes multiple positional parameters.

- **Callback arguments** passed directly to calls or constructors (such as `map((item, index) => ...)`, `reduce((acc, x) => ..., 0)`, `tryCatch(f, (err, input) => ...)`, or `new Promise((resolve, reject) => ...)`) are allowed. IIFEs such as `((a, b) => a + b)(1, 2)` are still flagged.

- **Named callbacks** of `reduce`, `reduceRight` and `scan`, and the recovery of `tryCatch`, get two arguments from riocuru. A function which has no other use keeps them:

  ```js
  const readLine = (state, line) =>
    pipe(line, readText, switchCase(isHeader, openSection(state), addSetting(state)));

  const parseIni = pipe(callProp("split", "\n"), reduce(readLine, { settings: [] }), get("settings"));
  ```

  It is flagged when it is also called, exported or passed elsewhere, since those callers must remember the order of its arguments.
