# Transform on one branch only (`riocuru/prefer-when-unless`)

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

`switchCase` passes every argument to its predicate and branches, while `when` and `unless` pass the value only. A `pipe` stage gets one value: every stage of `pipe(data, ...)`, and every stage after the first of `pipe(f, g, ...)`. There, the rule reports any functions:

- the functions listed below, and other functions the file declares;
- imported names, except CONSTANT_CASE ones, taken for values;
- configured stages such as `tap(f)`, and calls to a local curried factory that returns an arrow, such as `failAcme(400, "malformed")` with `const failAcme = (status, code) => () => reject(...)`.

Elsewhere, in a `map`, `reduce` or `tryCatch` callback or a stage stored in a constant, it reports only when the predicate and both branches are visibly unary:

- an arrow function with at most one parameter, and no rest parameter;
- Rubico stages that read the value only, such as `get`, `pick`, `omit`, `callProp`, `map` or `isIn`, and the helpers `identity`, `isEmpty`, `isString`, `size`, `first`, `last`, `Array.isArray`, `Boolean`, `String`, `Number`, `isNaN`, `isFinite`, `parseFloat`, `encodeURIComponent` and `decodeURIComponent`;
- a local constant bound to one of those, or a name no scope declares, as in a standalone example, except `fetch`, `structuredClone` and the timers, which read a second argument;
- a call to a local curried factory that returns a one-parameter arrow, such as `fetchNonce(cfg)` with `const fetchNonce = (cfg) => () => fetchHead(cfg)`.

A known global, such as `process`, `window` or a global set in the ESLint config, counts only when listed above. It may be a value: `switchCase` returns a value branch as it is, while `when` and `unless` call it and throw `func is not a function`.

It leaves alone a `switchCase` with more than one condition, and one where both branches or neither are `identity`. Outside a pipe stage, it also leaves alone branches such as `parseInt`, `tap(f)`, `(a, b) => b` or a declared function: check that a callback passed by name ignores any extra arguments before you replace it.

The rule reports suggestions without automatically changing code or imports.
