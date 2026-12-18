# Test for empty collections (`riocuru/prefer-is-empty`)

Use `isEmpty` when a collection must contain zero elements and `not(isEmpty)` when it must contain at least one.

```js
import rubico from "rubico";
import isEmpty from "rubico/x/isEmpty.js";

const { get, not, pipe } = rubico;
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `eq(size, 0)` | `isEmpty` |
| `gt(size, 0)` | `not(isEmpty)` |
| `eq(get("length"), 0)` | `isEmpty` |
| `gt(get("length"), 0)` | `not(isEmpty)` |
| `eq(items => items.length, 0)` | `isEmpty` |
| `xs.length === 0` / `!xs.length` | `isEmpty(xs)` |
| `xs.length > 0` / `xs.length !== 0` / `!!xs.length` | `pipe(xs, not(isEmpty))`, or `not(isEmpty)` as a stage |

## Why this rule exists

A reader can see the condition directly in `isEmpty`. A count comparison requires reading the selector, operator and threshold together. Passing the predicate as a stage also removes the getter or callback and keeps the surrounding function smaller.

## Examples

### Check whether a host has no bookings

The host record always contains a bookings array.

```js
// Bad
const hasNoBookings = pipe(get("bookings"), eq(get("length"), 0));

// Good
const hasNoBookings = pipe(get("bookings"), isEmpty);
```

### Check whether a role has any permissions

The permissions are stored in a Set.

```js
// Bad
const hasPermissions = pipe(get("permissions"), gt(size, 0));

// Good
const hasPermissions = pipe(get("permissions"), not(isEmpty));
```

## Scope and semantics

- The rule recognizes direct `length` selectors, including `get(["length"])` and `xs => xs["length"]`. It leaves `get("size")`, nested paths and getters with explicit defaults unchanged.
- Native checks: `xs.length` compared with `0` using `===`, `==`, `!==`, `!=`, `>` or `<=`, or with `1` using `<` or `>=`, on either side, and `!xs.length` and `!!xs.length`. `riocuru/no-strict-equality` leaves these comparisons to this rule. `xs?.length`, `xs.size` and computed keys other than `"length"` are left alone.
- Only a numeric literal `0` in the second argument of `eq` or `gt` triggers this rule. For exactly one element, use `eq(size, 1)` as described in [`riocuru/prefer-size`](prefer-size.md).
- `isEmpty(null)` and `isEmpty(undefined)` return `true`. A missing `length` yields `undefined` with `get` and direct access can throw. If missing data has a distinct meaning, handle it before testing emptiness. The rule cannot infer the input type and offers no automatic fix.
