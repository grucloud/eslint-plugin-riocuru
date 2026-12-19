# Update one field with set (`riocuru/prefer-set`)

`set(path, value)` returns a copy of an object with one field changed. With a nested path, it copies each object along the way. A function value is called with the object, like an `assign` resolver.

When a transformation drops unrelated fields and adds one value, [`no-manual-pick`](no-manual-pick.md) recommends one `all` stage. A full input spread is handled by [`no-manual-spread-assign`](no-manual-spread-assign.md).

## Formal patterns

| Bad | Good |
| --- | --- |
| `assign({ a: pipe(get("a"), assign({ b: () => c })) })` | `set("a.b", () => c)` |
| `assign({ a: pipe(get("a"), assign({ b: () => "x" })) })` | `set("a.b", "x")` |
| `assign({ b: () => "x" })` | `set("b", "x")` |

## Why this rule exists

A nested update with `assign` repeats each key twice and nests a pipeline per level, while `set` names the path once. A literal needs no resolver: `set("status", "paid")` reads as the change it makes.

## Change the status of an order

**Bad**

```js
const markOrder = (status) => assign({ order: pipe(get("order"), assign({ status: () => status })) });
```

**Good**

```js
const markOrder = (status) => set("order.status", () => status);
```

## Flag a revoked certificate

**Bad**

```js
const revoke = assign({ revoked: () => true });
```

**Good**

```js
const revoke = set("revoked", true);
```

## Limits

The rule reports an `assign` with one property and a plain key, a name or a string without `.` or `[`, when:

- its value is `pipe(get(key), assign({ ... }))` down to a constant resolver, `() => value`. The inner `assign` also has one property, and `get` has no default;
- or its value is a constant resolver returning a literal: a string, number, boolean, `null` or template without expressions.

It leaves alone:

- a resolver that reads the object, such as `assign({ memory: pipe(get("file"), memoryIn) })`. `set` would only rename it;
- a constant that is not a literal, such as `() => status` or `() => mkdtemp(prefix)`. `set` calls a function value, and a call must run on each update;
- a regular expression, an object that keeps state between matches;
- several properties, which are one `assign`.

A nested constant keeps its arrow, `set("order.status", () => status)`: `status` may hold a function, which `set` would call.

`set` returns an input that is not an object unchanged, while `assign` builds a new object from `null` or `undefined`. Review the replacement where the input can be missing.

The rule reports suggestions without automatically changing code or imports.
