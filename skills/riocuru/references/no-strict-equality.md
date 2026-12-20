# Configure a comparison predicate (`riocuru/no-strict-equality`)

Use `eq` with a fixed value and a resolver. Use `not` to invert the predicate. Order comparisons work the same way: `lt` for `<`, `lte` for `<=`, `gt` for `>` and `gte` for `>=`.

## Formal patterns

**Bad**

```js
(x) => x === A;
```

**Good**

```js
eq(identity, A);
```

**Bad**

```js
(x) => f(x) <= A;
```

**Good**

```js
lte(f, A);
```

## Why this rule exists

A predicate such as `eq(get("status"), 204)` can be shared by a filter and a branch. Use `identity` to compare the entire input. When both operands depend on the record, resolve them together before comparing.

A comparison passed directly to `assert(...)` or `assert.ok(...)` is allowed: `assert(index >= 0)` states an invariant, and there is no predicate to compose.

## Real-world examples

**Bad**

```js
(x) => x === "ready";
```

**Good**

```js
eq(identity, "ready");
```

**Bad**

```js
(res) => res.status === 204;
```

**Good**

```js
eq(get("status"), 204);
```

**Bad**

```js
(job) => job.state !== "failed";
```

**Good**

```js
not(eq(get("state"), "failed"));
```

### Compare the input with a fixed value

`network` is fixed for the call and `block` is the stage input. Compute the fixed side once and give the comparison one resolver.

**Bad**

```js
pipe(block, and(() => prefixLength(network) <= prefixLength(block), sameNetwork));
```

**Good**

```js
pipe(block, and(lte(prefixLength(network), prefixLength), sameNetwork));
```

Keep one side a value: in `lte(f, g)` the right function does not get the input. See [`riocuru/no-two-fn-comparison`](no-two-fn-comparison.md).

A length compared with 0, such as `xs.length > 0`, is reported by [`riocuru/prefer-is-empty`](prefer-is-empty.md) instead.

A comparison of two values returns a stage: `gt(count, 0)` is a function, which is truthy, so call it, `gt(count, 0)()`. The message says so.
