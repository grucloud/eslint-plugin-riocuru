# Wrap a value in an object with `objOf` (`riocuru/prefer-obj-of`)

Use `objOf(key)` from `riocuru` instead of an arrow function that wraps its parameter in a single-key object literal.

## Formal patterns

| Bad | Good |
| --- | --- |
| `(x) => ({ x })` | `objOf("x")` |
| `(x) => ({ id: x })` | `objOf("id")` |
| `(x) => ({ "content-type": x })` | `objOf("content-type")` |

## Why this rule exists

`objOf("x")` names the operation directly instead of introducing a parameter only to place it under one key. It drops cleanly into `pipe`, `map`, and `all` stages.

## Wrapping a request payload

**Bad**

```js
const asBody = pipe(parse, (body) => ({ body }));
```

**Good**

```js
const asBody = pipe(parse, objOf("body"));
```

## Limits

- Only single-parameter, non-`async` arrows with an identifier parameter returning an object with one plain, non-computed, non-method property whose value is that parameter are flagged.
- `__proto__` and non-string keys (such as numeric keys) are left alone.
