# Resolve both operands before comparing (`rubico/no-two-fn-comparison`)

Use `all` to obtain both values from the same input, then compare the resulting pair.

## Formal patterns

**Bad**

```js
eq(get("a"), get("b"));
```

**Good**

```js
pipe([all([get("a"), get("b")]), ([a, b]) => eq(a, b)]);
```

## Why this rule exists

### 1. Make the comparison inputs explicit

In Rubico 2.24.0 the second resolver can receive `undefined` on a unary call. Resolving both fields together avoids that ambiguity. The extra stage makes the order visible, which matters for comparisons such as `lt` and `gte`.

### 2. Check the operand order

Inspect the pair before destructuring. For `lt(used, quota)`, the first entry must be usage and the second must be the limit. Check equality at the quota boundary.

```js
pipe([
  all([get("used"), get("quota")]),
  tap((pair) => console.log("Usage and quota", pair)),
  ([used, quota]) => lt(used, quota),
]);
```

Naming the resolvers does not change which arguments they receive. Given `const used = get("used"), quota = get("quota")`, use `pipe([all([used, quota]), ([a, b]) => lt(a, b)])` instead of `lt(used, quota)`.

## Real-world examples

**Bad**

```js
eq(get("expected"), get("actual"));
```

**Good**

```js
pipe([all([get("expected"), get("actual")]), ([a, b]) => eq(a, b)]);
```

**Bad**

```js
lt(get("used"), get("quota"));
```

**Good**

```js
pipe([all([get("used"), get("quota")]), ([a, b]) => lt(a, b)]);
```

**Bad**

```js
gte(get("stock"), get("requested"));
```

**Good**

```js
pipe([
  all([get("stock"), get("requested")]),
  ([a, b]) => gte(a, b),
]);
```
