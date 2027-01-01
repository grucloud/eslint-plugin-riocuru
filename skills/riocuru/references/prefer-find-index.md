# Use findIndex for an index, some for a match (`riocuru/prefer-find-index`)

`findIndex(predicate)` returns the index of the first item for which the predicate holds, or `-1`. Comparing that index with `-1` only asks whether an item matches, which `some` answers.

```js
import { findIndex } from "riocuru";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `callProp("findIndex", p)` | `findIndex(p)` |
| `pipe(findIndex(p), lte(0))` | `some(p)` |
| `pipe(findIndex(p), eq(-1))` | `not(some(p))` |
| `xs.findIndex(p) !== -1` | `pipe(xs, some(p))` |

## Why this rule exists

An index compared with `-1` is a yes or no question, with the index thrown away. `some(p)` asks it directly. Keep `findIndex` when the index itself is used: to read, replace or remove the item, or to select a default position.

## Whether a default subscription exists

**Bad**

```js
const hasDefault = pipe(findIndex(get("isDefault")), lte(0));
```

**Good**

```js
const hasDefault = some(get("isDefault"));
```

## Position of the current region, the first one otherwise

`findIndex` is right here: the index selects a position.

```js
const regionIndex = pipe(findIndex(eq(get("RegionName"), currentRegion)), when(eq(-1), () => 0));
```

## Last matching index

**Bad**

```js
pipe(lines, callProp("findLastIndex", isHeader));
```

**Good**

```js
pipe(lines, findLastIndex(isHeader));
```

The search starts at the end and returns the original index or `-1`. The rule leaves calls with a `thisArg` alone. Existence checks on a reverse search stay unchanged because `some` would change traversal order.

## Limits

The rule reports a comparison right after `findIndex`: `lte(0)`, `lt(-1)` and `not(eq(-1))` for a match, `eq(-1)` and `gt(0)` for none. It also reports the native `!==`, `!=`, `>` and `>=` against `-1` or `0`, and their opposites, with the call on the left.

`findIndex` and `some` pass the predicate the item, its index and the array, as the native `findIndex` does, so the rule reports any predicate.

On a plain object, `findIndex` returns the key of the first matching value, or `-1`.

The rule reports suggestions without automatically changing code or imports.
