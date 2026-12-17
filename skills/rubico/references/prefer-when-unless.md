# Transform on one branch only (`rubico/prefer-when-unless`)

Use `when` or `unless` when one branch of a `switchCase` returns its input unchanged.

```js
import when from "rubico/x/when.js";
import unless from "rubico/x/unless.js";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `switchCase([p, f, identity])` | `when(p, f)` |
| `switchCase([p, identity, f])` | `unless(p, f)` |
| `switchCase([not(p), identity, f])` | `when(p, f)` |
| `switchCase([not(p), f, identity])` | `unless(p, f)` |

## Why this rule exists

The `identity` branch only says "leave the value alone". `when` and `unless` make that the default, so the call states the condition and the one change that depends on it. A negated predicate becomes the opposite helper, which removes the `not`.

## Trim text fields

**Bad**

```js
const clean = map(switchCase([isString, callProp("trim"), identity]));
```

**Good**

```js
const clean = map(when(isString, callProp("trim")));
```

## Accept one recipient or a list

**Bad**

```js
const recipients = flatMap(switchCase([Array.isArray, identity, (address) => [address]]));
```

**Good**

```js
const recipients = flatMap(unless(Array.isArray, (address) => [address]));
```

## Default a missing name

**Bad**

```js
const displayName = switchCase([not(isEmpty), identity, () => "Guest"]);
```

**Good**

```js
const displayName = when(isEmpty, () => "Guest");
```

## Limits

`switchCase` passes every argument to its predicate and branches, while `when` and `unless` pass the value only. The rule therefore reports only when the predicate and both branches are visibly unary:

- an arrow function with at most one parameter, and no rest parameter;
- Rubico stages that read the value only, such as `get`, `pick`, `omit`, `callProp`, `map` or `isIn`, and the helpers `identity`, `isEmpty`, `isString`, `size`, `first`, `last`, `Array.isArray`, `Boolean`, `String` and `Number`;
- a local constant bound to one of those, or a name the file does not declare;
- a call to a local curried factory that returns a one-parameter arrow, such as `fetchNonce(cfg)` with `const fetchNonce = (cfg) => () => fetchHead(cfg)`.

It leaves alone a `switchCase` with more than one condition, one where both branches or neither are `identity`, and branches such as `parseInt`, `tap(f)`, `(a, b) => b` or a declared function. Check that a callback passed by name ignores any extra arguments before you replace it.

The rule reports suggestions without automatically changing code or imports.
