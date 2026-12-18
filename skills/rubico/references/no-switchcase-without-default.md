# End every switchCase with a default (`riocuru/no-switchcase-without-default`)

The arguments of `switchCase` alternate conditions and branches, and the last one is the default. With an even number of arguments, there is no default.

## Formal patterns

| Bad | Good |
| --- | --- |
| `switchCase(p, f)` | `switchCase(p, f, g)` |
| `switchCase(p, f)` when the value passes on | `when(p, f)` |
| `switchCase(p, f, q, g)` | `switchCase(p, f, q, g, () => undefined)` |

## Why this rule exists

riocuru refuses a `switchCase` without a default: building it throws `Expected predicate/handler pairs and a fallback`. A `switchCase` is usually built when its module loads, so the error stops the module from loading. The rule reports it when the code is written. A default written out also states what happens when no condition holds, even when the answer is `undefined`.

## Optional field

`switchCase(p, f)` has nothing to return when `p` fails. To change the value only when `p` holds, use `when`.

**Bad**

```js
const withNotBefore = switchCase(() => Boolean(notBefore), assign({ notBefore: () => notBefore }));
```

**Good**

```js
const withNotBefore = when(() => Boolean(notBefore), assign({ notBefore: () => notBefore }));
```

## Answer by request method

A method that has no handler needs an answer of its own.

**Bad**

```js
const byMethod = switchCase(
  eq(get("request.method"), "GET"), getProperty,
  eq(get("request.method"), "PUT"), updateProperty,
);
```

**Good**

```js
const byMethod = switchCase(
  eq(get("request.method"), "GET"), getProperty,
  eq(get("request.method"), "PUT"), updateProperty,
  () => ({ status: 405, body: { detail: "Method Not Allowed" } }),
);
```

## Limits

The rule counts the arguments of `switchCase`. It leaves alone a `switchCase` with a spread argument, `switchCase(...cases)` or `switchCase(...cases, fallback)`, whose count is known at runtime only.
