# Use a named type predicate (`riocuru/no-typeof`)

Use an existing predicate such as `isString` or `isFunction` when its accepted values match the intended contract.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => typeof x === "string"` | `isString` |
| `(x) => typeof x === "function"` | `isFunction` |
| `(x) => typeof x === "object"` | `isObject` |
| `(x) => typeof x !== "string"` | `not(isString)` |

The rule names the predicate for a comparison with `"string"`, `"function"` or `"object"`, written with `==`, `===`, `!=` or `!==`, on either side. Any other `typeof` is allowed.

## Why this rule exists

A named predicate removes the parameter, comparison and repeated type string from each callback. Verify the accepted domain first. riocuru `isString` also accepts boxed strings, while the primitive `typeof` check excludes them.

## Real-world examples

**Bad**

```js
(value) => typeof value === "string";
```

**Good**

```js
isString;
```

**Bad**

```js
(handler) => typeof handler === "function";
```

**Good**

```js
isFunction;
```

**Bad**

```js
(row) => typeof row.label === "string";
```

**Good**

```js
pipe(get("label"), isString);
```

## Limits

The predicates do not match `typeof` exactly. Check the values your code receives:

| Check | Differs on |
| --- | --- |
| `isString` | also accepts a boxed string, `new String("a")` |
| `isObject` | rejects `null`, which `typeof` calls `"object"`, and accepts a function |
| `isFunction` | none |

## Allowed: a type without a predicate

riocuru has no predicate for `"number"`, `"boolean"`, `"undefined"`, `"bigint"` or `"symbol"`. Name the check in one helper. [`no-strict-equality`](no-strict-equality.md) also leaves a comparison of `typeof` alone.

```js
const isBigInt = (value) => typeof value === "bigint";
```

A type which is not written in the comparison is allowed too: `typeof value === type`.
