# `riocuru/no-obj-of-assign`

Combine `objOf(...)` followed by `assign({ ... })` in a pipeline into a single `all({ ... })` stage.

## Why

Wrapping a value with `objOf("x")` just to attach extra fields with `assign({ ... })` splits one object construction across two stages and forces derived fields to read back through `get("x")`. `all` builds the entire object in one stage directly from the input.

## Add a fixed field

```js
// Bad
pipe(objOf("resource"), assign({ groupType }), addResource);

// Good
pipe(all({ resource: identity, groupType }), addResource);
```

## Derive a field from the wrapped value

```js
// Bad
pipe(objOf("results"), assign({ error: pipe(get("results"), some(get("error"))) }));

// Good
pipe(all({ results: identity, error: some(get("error")) }));
```
