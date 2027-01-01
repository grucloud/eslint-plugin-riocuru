# Test for empty collections (`riocuru/prefer-is-empty`)

Use `isEmpty` when a collection must contain zero elements and `not(isEmpty)` when it must contain at least one.

```js
import { get, isEmpty, not, pipe } from "riocuru";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `eq(size, 0)` | `isEmpty` |
| `gt(size, 0)` | `not(isEmpty)` |
| `pipe(f, size, eq(0), g)` | `pipe(f, isEmpty, g)` |
| `pipe(f, size, lt(0), g)` | `pipe(f, not(isEmpty), g)` |
| `pipe(f, size, Boolean, g)` | `pipe(f, not(isEmpty), g)` |
| `eq(get("length"), 0)` | `isEmpty` |
| `gt(get("length"), 0)` | `not(isEmpty)` |
| `eq(get("rows.length"), 0)` | `pipe(get("rows"), isEmpty)` |
| `gt(get("rows.length"), 0)` | `pipe(get("rows"), not(isEmpty))` |
| `eq(items => items.length, 0)` | `isEmpty` |
| `pipe(filter(p), gt(size, 0))` / `xs.filter(p).length > 0` | `some(p)` |
| `pipe(filter(p), eq(size, 0))` / `!xs.filter(p).length` | `not(some(p))` |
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

### Count providers with at least one destroy plan

Each provider contributes either zero or one to the total. Keep `Number` to convert the predicate result to that numeric contribution.

```js
// Bad
const providerDelta = pipe(size, lt(0), Number);

// Good
const providerDelta = pipe(not(isEmpty), Number);
```

### Check the result of a filter

`some` stops at the first match, and `not(some(isOpen))` checks that there is none. With an async predicate, the rule keeps `filter`, which tests the items together.

```js
// Bad
const hasOpenOrders = pipe(orders, filter(isOpen), size, Boolean);

// Good
const hasOpenOrders = pipe(orders, some(isOpen));
```

## Scope and semantics

- In a lazy or eager pipe, the count selector and the test must be adjacent. A stage between them may change or inspect the count. For example, keep `pipe(size, tap(logCount), Boolean)` when the log needs the numeric count.
- The rule recognizes both variadic and array stage lists. It accepts `size` or a direct length selector followed by `eq(0)`, `lt(0)`, or the global `Boolean`.

- The rule recognizes direct `length` selectors, including `get(["length"])` and `xs => xs["length"]`. It also recognizes a nested path, `get("rows.length")` or `get(["rows", "length"])`, and names the path of the collection in its message. It leaves `get("size")` and getters with explicit defaults unchanged.
- Native checks: `xs.length` compared with `0` using `===`, `==`, `!==`, `!=`, `>` or `<=`, or with `1` using `<` or `>=`, on either side, and `!xs.length` and `!!xs.length`. `riocuru/no-strict-equality` leaves these comparisons to this rule. `xs?.length`, `xs.size` and computed keys other than `"length"` are left alone.
- Only a numeric literal `0` in the second argument of `eq` or `gt` triggers this rule. For exactly one element, use `size, eq(1)` as described in [`riocuru/prefer-size`](prefer-size.md).
- `isEmpty(null)` and `isEmpty(undefined)` return `true`. A missing `length` yields `undefined` with `get` and direct access can throw. So when `rows` is missing, `eq(get("rows.length"), 0)` is `false` and `pipe(get("rows"), isEmpty)` is `true`. If missing data has a distinct meaning, handle it before testing emptiness. The rule cannot infer the input type and offers no automatic fix.
