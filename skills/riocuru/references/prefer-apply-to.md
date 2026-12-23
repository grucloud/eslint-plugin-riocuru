# Apply a value to a handler with `applyTo` (`riocuru/prefer-apply-to`)

Use `applyTo(value)` from `riocuru` instead of an arrow function that calls its parameter with a fixed value.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(handler) => handler(x)` | `applyTo(x)` |
| `(fn) => fn("ok")` | `applyTo("ok")` |
| `(handler) => handler(ctx.req)` | `applyTo(ctx.req)` |
| `when(isFunction, (value) => value())` | `when(isFunction, applyTo())` |

## Why this rule exists

`applyTo(x)` expresses passing a fixed value to each function received by a pipeline stage without an inline wrapper arrow.

## Running middleware handlers

**Bad**

```js
const runAll = map((handler) => handler(ctx.req));
```

**Good**

```js
const runAll = map(applyTo(ctx.req));
```

## Calling a function without a value

`applyTo()` calls the function with `undefined`. A default parameter still applies. Only a function that counts its arguments, with `(...args)` or `arguments`, sees a difference: keep the arrow for it, with a disable comment.

**Bad**

```js
const resolveOption = when(isFunction, (value) => value());
```

**Good**

```js
const resolveOption = when(isFunction, applyTo());
```

## Limits

- Only single-parameter, non-`async` arrows with an identifier parameter calling that parameter directly (not optionally) with no argument or a single static argument (identifier, non-regex literal, plain template literal, negated literal, or non-computed non-optional member chain) are flagged.
- Calls that reference the parameter inside their argument (such as `(fn) => fn(fn)` or `(fn) => fn(fn.name)`) are left alone.
- Fresh objects, arrays, regexes, and computed expressions (such as `getValue()` or templates with `${}`) are left alone.
