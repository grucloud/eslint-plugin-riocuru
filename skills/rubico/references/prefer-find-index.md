# Use findIndex for an index, some for a match (`riocuru/prefer-find-index`)

`findIndex(predicate)` returns the index of the first item for which the predicate holds, or `-1`. Comparing that index with `-1` only asks whether an item matches, which `some` answers.

```js
import findIndex from "rubico/x/findIndex.js";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `callProp("findIndex", p)` | `findIndex(p)` |
| `pipe(findIndex(p), gte(identity, 0))` | `some(p)` |
| `pipe(findIndex(p), eq(identity, -1))` | `not(some(p))` |
| `xs.findIndex(p) !== -1` | `pipe(xs, some(p))` |

## Why this rule exists

An index compared with `-1` is a yes or no question, with the index thrown away. `some(p)` asks it directly. Keep `findIndex` when the index itself is used: to read, replace or remove the item, or to select a default position.

## Whether a default subscription exists

**Bad**

```js
const hasDefault = pipe(findIndex(get("isDefault")), gte(identity, 0));
```

**Good**

```js
const hasDefault = some(get("isDefault"));
```

## Position of the current region, the first one otherwise

`findIndex` is right here: the index selects a position.

```js
const regionIndex = pipe(findIndex(eq(get("RegionName"), currentRegion)), when(eq(identity, -1), () => 0));
```

## Limits

The rule reports a comparison right after `findIndex`: `gte(identity, 0)`, `gt(identity, -1)` and `not(eq(identity, -1))` for a match, `eq(identity, -1)` and `lt(identity, 0)` for none. It also reports the native `!==`, `!=`, `>` and `>=` against `-1` or `0`, and their opposites, with the call on the left.

The native `findIndex` passes the index and the array to the predicate, while Rubico `findIndex` and `some` pass the item only. The rule reports `callProp("findIndex", p)` and a native comparison only when the predicate reads one argument.

On a plain object, `findIndex` returns `-1`, while `some` searches its values.

The rule reports suggestions without automatically changing code or imports.
