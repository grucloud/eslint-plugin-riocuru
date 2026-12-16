# Configure a comparison predicate (`rubico/no-strict-equality`)

Use `eq` with a fixed value and a resolver. Use `not` to invert the predicate.

## Formal patterns

**Bad**

```js
(x) => x === A;
```

**Good**

```js
eq(identity, A);
```

## Why this rule exists

A predicate such as `eq(get("status"), 204)` can be shared by a filter and a branch. Use `identity` to compare the entire input. When both operands depend on the record, resolve them together before comparing.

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
