# Pass a constant branch as the value itself (`riocuru/prefer-switchcase-constant`)

`switchCase` calls a branch that is a function, and returns any other branch as it is. A branch that returns the same string, number, boolean, `null` or `undefined` at every call can be that value.

## Formal patterns

| Bad | Good |
| --- | --- |
| `switchCase(p, () => "a", () => "b")` | `switchCase(p, "a", "b")` |
| `switchCase(p, f, () => undefined)` | `switchCase(p, f, undefined)` |
| `switchCase(p, () => 1, q, () => -1, () => 0)` | `switchCase(p, 1, q, -1, 0)` |

## Why this rule exists

`() => "UP"` is a function written only to return a value. `switchCase` resolves each branch: it calls a function with the arguments it was given and returns anything else unchanged, so the arrow adds nothing. Without it, the cases read as a table from conditions to values. The fix is automatic: `eslint --fix` replaces each arrow with its value.

## A label from a flag

**Bad**

```js
const upOrDown = switchCase(identity, () => "UP", () => "DOWN");
```

**Good**

```js
const upOrDown = switchCase(identity, "UP", "DOWN");
```

## A count

**Bad**

```js
const label = switchCase(gte(size, 10), () => "many", gte(size, 1), () => "a few", () => "none");
```

**Good**

```js
const label = switchCase(gte(size, 10), "many", gte(size, 1), "a few", "none");
```

## Limits

- Only the branches and the default are checked, not the conditions: `switchCase(() => true, f, g)` is left alone.
- An arrow returning an array, an object or a regex stays: `() => []` makes a new array at each call, where `[]` would be one array shared by every call, which a caller could change.
- An arrow with a parameter, an `async` arrow, a block body or a template with `${}` stays.
- `when`, `unless` and `tryCatch` call their handler, so a value there throws: `when(p, () => "x")` stays.
- A `switchCase` with a spread argument is skipped: the positions of its branches are known at runtime only.
