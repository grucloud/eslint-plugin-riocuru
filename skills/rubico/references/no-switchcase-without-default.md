# End every switchCase with a default (`rubico/no-switchcase-without-default`)

A `switchCase` array alternates conditions and branches, and its last element is the default. With an even number of elements, there is no default: when no condition holds, `switchCase` returns `undefined`.

## Formal patterns

| Bad | Good |
| --- | --- |
| `switchCase([p, f])` | `switchCase([p, f, g])` |
| `switchCase([p, f])` when the value passes on | `when(p, f)` |
| `switchCase([p, f, q, g])` | `switchCase([p, f, q, g, () => undefined])` |

## Why this rule exists

A missing default is easy to misread as "otherwise, nothing happens". In Rubico 2.24, the value does not pass on unchanged: the stage returns `undefined`, and the next stage gets it. A default written out states what happens when no condition holds, even when the answer is `undefined`.

## Optional field

`switchCase([p, f])` drops the value when `p` fails. To change it only when `p` holds, use `when`.

**Bad**

```js
const withNotBefore = switchCase([() => Boolean(notBefore), assign({ notBefore: () => notBefore })]);
```

**Good**

```js
const withNotBefore = when(() => Boolean(notBefore), assign({ notBefore: () => notBefore }));
```

## Answer by request method

Without a default, a method that has no handler answers `undefined` instead of a response.

**Bad**

```js
const byMethod = switchCase([
  eq(get("request.method"), "GET"), getProperty,
  eq(get("request.method"), "PUT"), updateProperty,
]);
```

**Good**

```js
const byMethod = switchCase([
  eq(get("request.method"), "GET"), getProperty,
  eq(get("request.method"), "PUT"), updateProperty,
  () => ({ status: 405, body: { detail: "Method Not Allowed" } }),
]);
```

## Limits

The rule checks the array form, `switchCase([...])` and `switchCase(value, [...])`. It leaves alone:

- an array with a spread element, whose length is known at runtime only, such as `switchCase([...cases, fallback])`;
- an array held in a variable, `switchCase(cases)`;
- the variadic form, `switchCase(p, f, g)`, which overlaps with the eager call `switchCase(value, f)`.

Holes count as elements: `switchCase([p, , g])` has three.
