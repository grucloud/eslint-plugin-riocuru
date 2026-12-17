# Count collection elements with `size` (`rubico/prefer-size`)

Use the Rubico selector when the result represents the number of elements in a collection.

```js
import size from "rubico/x/size.js";
```

For `eq` and `gt` with a count selector followed by literal `0`, [`rubico/prefer-is-empty`](prefer-is-empty.md) reports the whole predicate. This rule skips the selector to avoid a second diagnostic.

## Formal patterns

| Bad | Good |
| --- | --- |
| `eq(get("length"), n)` | `eq(size, n)` |
| `pipe([filter(isValid), get("length")])` | `pipe([filter(isValid), size])` |
| `map(xs => xs.length)` | `map(size)` |
| `map(get("length"))` | `map(size)` |

## Why this rule exists

The selector `size` counts elements in an array or UTF-16 code units in a string using its length. Passing it directly removes a wrapper function or a configured getter. In `eq(size, 1)`, the comparison and its threshold are visible together.

## Require exactly one matching host

The phone lookup must identify a single host before sign-in can proceed.

**Bad**

```js
const hasOneMatch = pipe([filter(matchesPhone), eq(get("length"), 1)]);
```

**Good**

```js
const hasOneMatch = pipe([filter(matchesPhone), eq(size, 1)]);
```

## Check a minimum buffer length

A parser needs at least 30 bytes before reading the header of a Node.js Buffer.

**Bad**

```js
const hasHeader = gte(get("length"), 30);
```

**Good**

```js
const hasHeader = gte(size, 30);
```

## Count guests per stay

Each item is an array of guest IDs. Passing the selector directly removes the per-item wrapper.

**Bad**

```js
const guestCounts = map(ids => ids.length);
```

**Good**

```js
const guestCounts = map(size);
```

## Scope and exceptions

The rule only flags direct `length` selectors. It recognizes single-key Rubico getters, including `get(["length"])`, and synchronous unary arrow selectors such as `items => items["length"]`. It skips nested paths, explicit defaults, dynamic keys, optional access, and ordinary reads such as `items.length` inside a larger expression.

The rule allows `get("size")` and `item => item.size`. For example, `get("size")` reads the label `"XL"` from `{ size: "XL" }`, whereas `size` returns the key count, `1`.

Review suggestions before changing code. The rule cannot infer the input type and provides no automatic fix.

- `size(null)` and `size(undefined)` return zero. A getter may return `undefined`, and direct access can throw. This matters when comparing a count to zero.
- Keep `get("length", fallback)` when the fallback is part of the contract. Keep `get("payload.length")` when selecting a nested field.
