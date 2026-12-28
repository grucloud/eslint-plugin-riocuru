# Read a field with get (`riocuru/prefer-get`)

`get(path)` reads a field, nested or not, and returns `undefined` when a step along the path is missing.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => x.a.b` | `get("a.b")` |
| `(x) => x?.a?.b` | `get("a.b")` |
| `(x) => x["a.b"]` | `get(["a.b"])` |
| `({ a: { b } }) => b` | `get("a.b")` |
| `(x) => x.a?.b ?? 1` | `get("a.b", 1)` |
| `(x) => x.a ?? f(x)` | `get("a", f)` |
| `(x) => f(x.a.b)` | `pipe(get("a.b"), f)` |
| `(x) => o.f(x.a.b)` | `pipe(get("a.b"), (value) => o.f(value))` |
| `(x) => console.log(x.a.b)` | `pipe(get("a.b"), tap(console.log))` |
| `pipe(get("a"), get("b.c"))` | `get("a.b.c")` |

## Why this rule exists

A selector arrow names a parameter only to read a field from it. `get` states the path alone, and reads the same in a `pipe`, a `map` or an `assign`. An arrow that reads a field to pass it to a function is two stages, the read then the call. Two adjacent `get` stages read one path, which a single stage names once.

## Directory endpoint

**Bad**

```js
const newAccountUrl = (directory) => directory.newAccount;
```

**Good**

```js
const newAccountUrl = get("newAccount");
```

## Name of a member, with a default

`get(path, fallback)` uses the fallback for `undefined` and `null`, like `??`. A function gets the input of the stage, and runs only when it is needed.

**Bad**

```js
const wire = (fallback) => (member) => member.traits?.["smithy.api#xmlName"] ?? fallback;

const requestName = (key) => (member) =>
  member.traits?.["aws.protocols#ec2QueryName"] ?? upper(wire(key)(member));
```

**Good**

```js
const wire = (fallback) => get(["traits", "smithy.api#xmlName"], fallback);

const requestName = (key) =>
  get(["traits", "aws.protocols#ec2QueryName"], pipe(wire(key), upper));
```

The two forms differ in when they read the fallback, and in what they do with a function:

- `get` computes its fallback once, when the stage is built. For `x.a ?? now()` the rule suggests `get("a", () => now())`, which computes it at each call. It does the same for a variable which changes, or which is declared further down.
- `get` calls a fallback which is a function, where `??` returns it. When the variable holds a function, write `() => fallback`.
- `get("items", [])` returns the same array each time. When a caller changes it, write `() => []`.

## Domains of the presented challenges

In `map`, the selector becomes `get`, then `pluck` by `riocuru/no-map-get`.

**Bad**

```js
const domains = map(({ domain }) => domain);
```

**Good**

```js
const domains = pluck("domain");
```

## Requests routed by their target header

**Bad**

```js
const isTargeted = (req) => Boolean(req.headers["x-amz-target"]);
```

**Good**

```js
const isTargeted = pipe(get("headers.x-amz-target"), Boolean);
```

As a `switchCase` predicate, the value is only tested: `get("headers.x-amz-target")` alone does.

## Requests sent as forms

A method keeps its object as `this`: the stage after `get` calls it on that object.

**Bad**

```js
const isForm = (req) => formType.test(req.headers["content-type"]);
```

**Good**

```js
const isForm = pipe(get("headers.content-type"), (contentType) => formType.test(contentType));
```

## Logging the message of an error

A `console` call stays in its own `tap`, as `riocuru/no-bare-console-stage` asks, after the `get` stage.

**Bad**

```js
const fail = tap((error) => console.error(error.message));
```

**Good**

```js
const fail = tap(pipe(get("message"), tap(console.error)));
```

`get` cannot crash the handler. A promise may reject with any value, `null` and `undefined` included, and a `tryCatch` handler receives that value as is. `error.message` and the destructured `({ message }) => console.error(message)` both throw a `TypeError` on `null` or `undefined`: the handler meant to report the failure fails itself, and its error replaces the original one. `get("message")` returns `undefined` for them, so the handler logs `undefined` and goes on:

| Rejected with | `({ message }) => console.error(message)` | `pipe(get("message"), tap(console.error))` |
| --- | --- | --- |
| `new Error("boom")` | logs `boom` | logs `boom` |
| `"boom"` | logs `undefined` | logs `undefined` |
| `null` | throws `TypeError` | logs `undefined` |
| `undefined` | throws `TypeError` | logs `undefined` |

## Nonce from the configured directory

**Bad**

```js
const directoryNonce = pipe(get("acme"), get("directoryUrl"), getFreshNonce);
```

**Good**

```js
const directoryNonce = pipe(get("acme.directoryUrl"), getFreshNonce);
```

## Limits

The rule reports an arrow with one parameter, not async, whose body reads a chain of fields from it, by name or by string literal, optional or not. It also reports a destructured parameter with one property per level, without a default, whose bound name is the body. A key holding `.`, `[` or `]` gives an array path, `get(["a.b"])`.

It also reports an arrow that calls a named function with one such chain, `(x) => f(x.a.b)`. `pipe(get("a.b"), f)` reads `f` when it is built, where the arrow reads it when called, so `f` must be defined before the arrow: a global, an import, a parameter, a function declaration, or a variable declared earlier. Any other call whose one argument is such a chain, and which uses the parameter nowhere else, is reported too, such as a method: `(x) => o.f(x.a)` gives `pipe(get("a"), (value) => o.f(value))`. The stage after `get` keeps the call in an arrow, so a method keeps its object as `this`, and the callee is read when the stage runs, defined before or not. Its parameter is named `value`, or after the parameter when the call reads a `value` of its own.

A `console` call is the exception: `(x) => console.log(x.a.b)` gives `pipe(get("a.b"), tap(console.log))`, the `console` call in its own `tap` as `riocuru/no-bare-console-stage` asks. Node binds the `console` methods, so they are passed alone.

It leaves alone:

- `.length`, reported by `riocuru/prefer-size`, and number indexes, reported by `riocuru/prefer-first-last`;
- a path with `constructor`, `x?.constructor?.name`: `get` reads the entries of a `Map`, not its properties, so `get("constructor.name")` gives `undefined` for a `Map`;
- `x.a ?? undefined`, which turns `null` into `undefined`: `get("a", undefined)` returns the `null`;
- a chain of defaults, `x.a ?? x.b ?? 1`;
- a method of the parameter, `x.a()`, which needs its object;
- a call with other arguments, `(x) => assert.equal(x.status, "valid")`: the stage after `get` would be a longer arrow, `(value) => assert.equal(value, "valid")`;
- a call using the parameter more than once, `x.f(x.a)`: after `get`, the next stage has the field, not the parameter;
- a spread argument, `f(...x.a)`, and `new F(x.a)`;
- `f(x.a)` with `f` declared later or being declared, `const walk = (node) => walk(node.child)`: `(value) => walk(value)` would only pass its argument through;
- adjacent `get` stages with a default, a variable path or an array path.

`get` returns `undefined` where a field read on `null` or `undefined` throws. Three adjacent `get` stages give two reports, one per pair: merge them into one path.

The rule reports suggestions without automatically changing code or imports.
