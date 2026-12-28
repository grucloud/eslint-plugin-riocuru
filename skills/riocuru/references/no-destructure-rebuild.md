# Keep destructured state as one object (`riocuru/no-destructure-rebuild`)

Do not destructure a parameter object only to rebuild it field by field inside a nested stage. Keep the parameter as a single object and update the changing field with `set` or `assign`.

## Formal pattern

**Bad**

```js
const retry = ({ publish, maxAttempts = 5, baseDelay = 2000, count = 1 }) =>
  pipe(
    count,
    wait,
    () => ({ publish, maxAttempts, baseDelay, count: count + 1 }),
    retry,
  );
```

**Good**

```js
const retry = (state) =>
  pipe(
    state,
    tap(backoff),
    set("count", state.count + 1),
    retry,
  );
```

## Why this rule exists

Listing every unchanged destructured binding in a nested object literal duplicates the parameter shape and silently drops newly added fields. Keeping the whole object lets `set` or `assign` update only what changes.

## Scope and semantics

Reports an `ObjectExpression` nested inside a single-parameter function whose parameter is an `ObjectPattern` when:

- the object literal has the exact same set of keys as the destructured parameter,
- at least two destructured bindings are passed through unchanged, and
- at least one field in the object literal is updated.

Direct arrow returns (`({ a, b }) => ({ a, b: b + 1 })`) are skipped here and left to `no-manual-pick` and `prefer-all`. Subset projections (`({ a, b, c }) => pipe(a, () => ({ a, b }), next)`) are allowed.
