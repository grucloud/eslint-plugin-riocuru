# Raw input first (`riocuru/no-eager-computed-pipe`)

Start every eager `pipe(a, ...)` from the raw input `a`, not a pre-computed expression, member access, indexed lookup, template interpolation, object with computed fields, or `undefined`.

## Formal patterns

| Pattern | Bad | Good |
| --- | --- | --- |
| Call expression | `pipe(f(a), g)` | `pipe(a, f, g)` |
| Arithmetic | `pipe(a + b, f)` | `pipe(a, x => x + b, f)` |
| Constructor | `pipe(new URL(text), f)` | `pipe(text, value => new URL(value), f)` |
| Nested field | `pipe({ id: row.id }, f)` | `pipe(row, pick(["id"]), f)` |
| Member access | `pipe(a.b, f)` | `pipe(a, get("b"), f)` |
| Indexed lookup | `pipe(a[b], f)` | `pipe(a, get([b]), f)` |
| Template interpolation | ``pipe(`${a}b`, f)`` | `pipe(a, append("b"), f)` |
| Computed object fields | `pipe({ b: f(a) }, g)` | `pipe(a, all({ b: f }), g)` |
| Empty placeholder | `pipe(undefined, f, g)` | `pipe(f, g)()` |

**Exemptions (allowed):**
- `Promise.resolve(a)` — wraps a value as a starting promise for an async pipeline.
- `process.env` / `process.argv` — process-level globals at an application entry point.

---

## Why this rule exists

### 1. Remove temporary variables

Keep the computation inside the pipeline. Both examples below run `f(a)` before the pipeline starts.

```js
// Bad
const h = (a) => {
  const x = f(a);
  return pipe(x, g);
};
```

```js
// Bad
const h = (a) => pipe(f(a), g);
```

```js
// Good
const h = pipe(f, g);
```

When the input is already available, use `pipe(a, f, g)`. When defining a reusable function, `pipe(f, g)` removes the temporary variable, the explicit return, and the forwarding arrow.

ESLint also checks a computed `const` used only as the input of the immediately following pipeline statement. Shared bindings and computations farther away need manual review.

### 2. Inspect any stage

To inspect the result of `f`, insert a temporary `tap` between `f` and `g`. Set a breakpoint on the log line to inspect `x` before `g` receives it. Move the tap before `f` to inspect the raw input.

```js
const h = pipe(
  f,
  tap((x) => console.log("After f", x)),
  g,
);
```

### 3. Handle failures where they occur

In `pipe(f(a), tryCatch(g, h))`, a synchronous throw from `f` occurs before JavaScript calls `pipe`. If `f` returns a rejected promise, the pipeline skips the stage containing `tryCatch`. Wrap the operation that can fail.

```js
// Bad
pipe(reader.cancel(), tryCatch(identity, () => undefined));

// Good
pipe(reader, tryCatch(callProp("cancel"), () => undefined));
```

---

## Real-world examples

### 1. HTTP fetch & JSON parsing

```js
// Bad
const fetchDirectory = (url) => pipe(fetch(url), callProp("json"));

// Good — insert tap(console.log) anywhere
const fetchDirectory = pipe(
  fetch,
  tap((res) => console.log("GET status:", res.status)),
  callProp("json"),
);
```

### 2. Parsing environment variables at startup

```js
// Bad: pre-computed object before pipe
pipe(
  {
    domains: parseList(process.env.ACME_DOMAINS ?? ""),
    httpPort: Number(process.env.HTTP_PORT ?? 80),
  },
  [tryCatch(startServer, onError)],
);

// Good: pass raw process.env, derive inside all({ ... })
pipe(process.env,
  all({
    domains: pipe(get("ACME_DOMAINS", ""), parseList),
    httpPort: pipe(get("HTTP_PORT", 80), Number),
  }),
  tap(console.log), // inspect parsed config before starting
  tryCatch(startServer, onError),
);
```

### 3. URL query parameters in an HTTP handler

```js
// Bad
const getEvents = (request) =>
  pipe(request.url.searchParams, Object.fromEntries, validateRange);

// Good
const getEvents = pipe(
  get("url.searchParams"),
  Object.fromEntries,
  validateRange,
);
```

### 4. Reading a byte from a binary `Buffer` (DER / ASN.1 parsing)

```js
// Bad: indexed lookup evaluated before entering pipe
const readTlvLength = ({ buf, offset }) =>
  pipe(buf[offset + 1], decodeLength);

// Good
const readTlvLength = ({ buf, offset }) =>
  pipe(buf,
    get([offset + 1]),
    decodeLength,
  );
```

### 5. AST / object property traversal (ESLint rules)

When `node.body` is `undefined`, reading `node.body.properties` throws a `TypeError` before `pipe` starts. Using `get("body.properties")` avoids that crash by returning `undefined` for the missing path.

The array check makes a missing property list return `false` and prevents `every` from passing `undefined` to `isIdentProp`. An empty array still passes `every`.

```js
// Bad
const matchesKeys = (node) =>
  pipe(node.body.properties, every(isIdentProp));

// Good
const matchesKeys = pipe(
  get("body.properties"),
  and(Array.isArray, every(isIdentProp)),
);
```

### 6. Constructed URL paths

```js
// Bad: template literal built eagerly outside pipe
const readDirectory = (host) =>
  pipe(`${host}/directory`, fetch, callProp("json"));

// Good
const readDirectory = pipe(
  append("/directory"),
  fetch,
  callProp("json"),
);
```

### 7. Zero-argument pipeline / test setup

```js
// Bad
pipe(undefined, createAcmeServer, runTests);

// Good
pipe(createAcmeServer, tap(console.log), runTests)();
```

## Variadic calls

In `pipe(get("id"), loadUser)` the getter is a stage. In `pipe(user.id, loadUser)` the member access derives an input before the pipeline runs. Use `pipe(user, get("id"), loadUser)`. The rule skips calls to directly imported helpers in the first variadic position because their return type may be a function.

## Stages in data

A configured stage such as `get("newAccount")` or `map(Number)` builds a function and computes nothing. In array or object data, the rule treats it as a value, like an arrow function:

```js
// Good: a table of cases, each with the endpoint to read
pipe([[get("newAccount"), signAccount, 400], [get("newOrder"), signOrder, 400]], map(checkProblem));
```

## Pipes in a stage position

A `pipe` passed where riocuru expects a function must return one, so it composes, and its first argument is a stage, even when a call computes it: `findName({ lives, config })` below is a factory that returns a stage. The rule skips a `pipe` that is called, `pipe(...)()`, passed to a combinator that takes functions, such as `find`, `map`, `filter`, `switchCase`, `when` or `tap`, a later stage of another `pipe`, or a field of `all`, `all.series` or `assign`:

```js
// Good: find takes a function, so this pipe composes findName({ lives, config }) with the comparison
find(pipe(findName({ lives, config }), eq(identity, name)));

// Good: called, so it composes
pipe(providerGru.planQuery({ providers }), defaultsDeep({ start }))();
```

Elsewhere, such as `const names = pipe(namesOf({ lives }), uniq)` or a field of `defaultsDeep`, nothing shows that the `pipe` returns a function, and the rule still reports a computed first argument.

A `const` function whose body is the `pipe` returns it, and the rule follows its calls: when the function is only called, and every call is in one of these positions, the `pipe` it returns is a stage too.

```js
// Good: transformName is only called as a later stage of pipe or a branch of switchCase
const transformName = ({ providerConfig, resource }) =>
  pipe(providerConfig.transformResourceName({ resource }), prepend("name: "));

pipe(() => resourceName, transformName({ providerConfig, resource }));
switchCase(isEmpty, "", transformName({ providerConfig, resource }));
```

An exported function, or one with a call elsewhere, such as `const name = transformName({ providerConfig, resource })`, has callers the rule does not follow, and is still reported.
