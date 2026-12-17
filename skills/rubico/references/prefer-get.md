# Read a field with get (`rubico/prefer-get`)

`get(path)` reads a field, nested or not, and returns `undefined` when a step along the path is missing.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => x.a.b` | `get("a.b")` |
| `(x) => x?.a?.b` | `get("a.b")` |
| `(x) => x["a.b"]` | `get(["a.b"])` |
| `({ a: { b } }) => b` | `get("a.b")` |
| `pipe(get("a"), get("b.c"))` | `get("a.b.c")` |

## Why this rule exists

A selector arrow names a parameter only to read a field from it. `get` states the path alone, and reads the same in a `pipe`, a `map` or an `assign`. Two adjacent `get` stages read one path, which a single stage names once.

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

It leaves alone:

- `.length`, reported by `rubico/prefer-size`, and number indexes, reported by `rubico/prefer-first-last`;
- `x.a ?? fallback`: `get("a", fallback)` replaces `undefined` only, while `??` also replaces `null`;
- method calls, `x.a()`, which need their receiver;
- adjacent `get` stages with a default, a variable path or an array path.

`get` returns `undefined` where a field read on `null` or `undefined` throws. Three adjacent `get` stages give two reports, one per pair: merge them into one path.

The rule reports suggestions without automatically changing code or imports.
