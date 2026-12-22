# `riocuru/no-pipe-in-binary`

Compute an eager `pipe(...)` in a preceding stage instead of embedding it inside a binary expression.

## Why

An eager `pipe(...)` inside `+`, `-`, `*`, or `/` mixes pipeline flow with inline arithmetic and hides an intermediate result that belongs in `all` or `assign`.

## Example

```js
// Bad
({ resourceCount }) => ({
  providers: acc.providers + pipe(resourceCount, gt(identity, 0), Number),
});

// Good
pipe(
  all({
    providerDelta: pipe(size, gt(identity, 0), Number),
    resourceCount: size,
  }),
  ({ providerDelta, resourceCount }) => ({
    providers: acc.providers + providerDelta,
    resources: acc.resources + resourceCount,
  }),
);
```
