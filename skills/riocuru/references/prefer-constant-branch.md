# Pass a constant branch as the value itself (`riocuru/prefer-constant-branch`)

`switchCase`, `when`, and `unless` call a branch that is a function, and return any other branch as it is. A branch that returns the same string, number, boolean, `null`, or `undefined` at every call can be that value.

## Formal patterns

| Bad | Good |
| --- | --- |
| `switchCase(p, () => "a", () => "b")` | `switchCase(p, "a", "b")` |
| `switchCase(p, f, () => undefined)` | `switchCase(p, f, undefined)` |
| `switchCase(p, () => 1, q, () => -1, () => 0)` | `switchCase(p, 1, q, -1, 0)` |
| `when(p, () => "a")` | `when(p, "a")` |
| `unless(p, () => "")` | `unless(p, "")` |

## Why this rule exists

`() => "UP"` or `() => ""` is a function written only to return a constant value. Passing the constant directly removes the wrapper arrow so the branch reads as a value. The fix is automatic: `eslint --fix` replaces each arrow with its value.

## A label from a flag

**Bad**

```js
const upOrDown = switchCase(identity, () => "UP", () => "DOWN");
```

**Good**

```js
const upOrDown = switchCase(identity, "UP", "DOWN");
```

## A fallback string

**Bad**

```js
const label = unless(Boolean, () => "");
```

**Good**

```js
const label = unless(Boolean, "");
```

## Limits

- Only branches and defaults are checked, not conditions: `switchCase(() => true, f, g)` and `when(() => true, f)` are left alone.
- An arrow returning an array, an object, or a regex stays: `() => []` makes a new array at each call, where `[]` would be one array shared by every call, which a caller could mutate.
- An arrow with a parameter, an `async` arrow, a block body, or a template with `${}` stays.
- `tryCatch` calls its handler, so `tryCatch(parse, () => "none")` stays.
- Calls with a spread argument are skipped: the positions of branches are known at runtime only.
