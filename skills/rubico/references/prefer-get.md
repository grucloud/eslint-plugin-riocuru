# Read a field with get (`rubico/prefer-get`)

`get(path)` reads a field, nested or not, and returns `undefined` when a step along the path is missing.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => x.a.b` | `get("a.b")` |
| `(x) => x?.a?.b` | `get("a.b")` |
| `(x) => x["a.b"]` | `get(["a.b"])` |
| `({ a: { b } }) => b` | `get("a.b")` |
| `(x) => f(x.a.b)` | `pipe(get("a.b"), f)` |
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

## Domains of the presented challenges

In `map`, the selector becomes `get`, then `pluck` by `rubico/no-map-get`.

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

It also reports an arrow that calls a named function with one such chain, `(x) => f(x.a.b)`. `pipe(get("a.b"), f)` reads `f` when it is built, where the arrow reads it when called, so `f` must be defined before the arrow: a global, an import, a parameter, a function declaration, or a variable declared earlier.

It leaves alone:

- `.length`, reported by `rubico/prefer-size`, and number indexes, reported by `rubico/prefer-first-last`;
- `x.a ?? fallback`: `get("a", fallback)` replaces `undefined` only, while `??` also replaces `null`;
- method calls, `x.a()` or `o.f(x.a)`, which need their receiver;
- `f(x.a, y)`, `f?.(x.a)`, and a call to a function declared later or to the variable being declared, `const walk = (node) => walk(node.child)`;
- adjacent `get` stages with a default, a variable path or an array path.

`get` returns `undefined` where a field read on `null` or `undefined` throws. Three adjacent `get` stages give two reports, one per pair: merge them into one path.

The rule reports suggestions without automatically changing code or imports.
