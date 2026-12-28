# Configure a comparison predicate (`riocuru/no-strict-equality`)

Use `eq` with a fixed value and a resolver. Use `not` to invert the predicate. Order comparisons work the same way: `lt` for `<`, `lte` for `<=`, `gt` for `>` and `gte` for `>=`.

## Formal patterns

**Bad**

```js
(x) => x === A;
```

**Good**

```js
eq(A);
```

**Bad**

```js
(x) => f(x) <= A;
```

**Good**

```js
lte(f, A);
```

## Allowed: the type of a value

`typeof x === "bigint"` is a predicate already. [`no-typeof`](no-typeof.md) reports the types which have one in riocuru.

## Why this rule exists

A predicate such as `eq(get("status"), 204)` can be shared by a filter and a branch. Pass a single value to compare the entire input: `eq("ready")`. That value is the **left** operand, so order comparisons read from the value to the input. The rule reports `identity` on the left and suggests the flipped operator:

| Instead of | Write | Meaning |
|---|---|---|
| `eq(identity, A)` | `eq(A)` | `x === A` |
| `gt(identity, A)` | `lt(A)` | `x > A` |
| `gte(identity, A)` | `lte(A)` | `x >= A` |
| `lt(identity, A)` | `gt(A)` | `x < A` |
| `lte(identity, A)` | `gte(A)` | `x <= A` |

Flip the operator: `gte(A)` is `A >= x`, not `x >= A`.

A function works as the value too: `gte(identity, get("min"))` is `lte(get("min"))`. When both operands depend on the record, put a function on each side.

A comparison passed directly to `assert(...)` or `assert.ok(...)` is allowed: `assert(index >= 0)` states an invariant, and there is no predicate to compose.

## Real-world examples

**Bad**

```js
(x) => x === "ready";
```

**Good**

```js
eq("ready");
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

### Compare two fields of the input

A function on either side receives the input, from riocuru 0.10.0. Older versions give the right function the second argument, `undefined` in a pipeline.

**Bad**

```js
(account) => account.used <= account.quota;
```

**Good**

```js
lte(get("used"), get("quota"));
```

`eq` is `===`, except that two dates are equal when their times are.

A length compared with 0, such as `xs.length > 0`, is reported by [`riocuru/prefer-is-empty`](prefer-is-empty.md) instead.

A comparison of two values returns a stage: `gt(count, 0)` is a function, which is truthy, so call it, `gt(count, 0)()`. The message says so.
