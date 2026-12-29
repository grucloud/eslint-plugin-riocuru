# Wrap a value in an object with `objOf` (`riocuru/prefer-obj-of`)

Use `objOf(key)` from `riocuru` instead of an arrow function that wraps its parameter in a single-key object literal, or passes that wrapped object directly to a function.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => ({ x })` | `objOf("x")` |
| `(x) => ({ id: x })` | `objOf("id")` |
| `(x) => ({ "content-type": x })` | `objOf("content-type")` |
| `(x) => fn({ x })` | `pipe(objOf("x"), fn)` |
| `(x) => fn({ id: x })` | `pipe(objOf("id"), fn)` |

## Why this rule exists

`objOf("x")` names the operation directly instead of introducing a parameter only to place it under one key. It drops cleanly into `pipe`, `map`, and `all` stages, and composes directly with functions that take a single options object.

## Wrapping a request payload

**Bad**

```js
const asBody = pipe(parse, (body) => ({ body }));
```

**Good**

```js
const asBody = pipe(parse, objOf("body"));
```

## Calling a function with a wrapped argument

**Bad**

```js
const readRegion = (profile) => findProfileRegion({ profile });
```

**Good**

```js
const readRegion = pipe(objOf("profile"), findProfileRegion);
```

## Limits

- Only single-parameter, non-`async` arrows with an identifier parameter returning an object (or calling an identifier function with a single object argument) containing one plain, non-computed, non-method property whose value is that parameter are flagged.
- `__proto__` and non-string keys (such as numeric keys) are left alone.
- Method calls (`(x) => obj.fn({ x })`), riocuru combinators (`(x) => assign({ x })`), self-calls (`(fn) => fn({ fn })`), and functions declared later in the same scope are left alone.
