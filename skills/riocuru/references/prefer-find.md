# Find the first or last match (`riocuru/prefer-find`)

`find(predicate)` returns the first item for which the predicate holds, or `undefined`. It stops at that item, where `filter` tests every item, then builds an array that is mostly dropped.

```js
import { find } from "riocuru";
```

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(f, filter(p), first)` | `pipe(f, find(p))` |
| `callProp("find", p)` | `find(p)` |
| `xs.filter(p)[0]` / `xs.filter(p).at(0)` | `pipe(xs, find(p))` |

## Why this rule exists

`filter` then `first` reads as "all matches, then one", when the code needs one. `find` names the intent, and an asynchronous predicate runs only until the first match instead of once per item.

## First administrator

**Bad**

```js
const firstAdmin = pipe(fetchUsers, filter(get("admin")), first);
```

**Good**

```js
const firstAdmin = pipe(fetchUsers, find(get("admin")));
```

## Account of a key

**Bad**

```js
const accountOf = (key) => (accounts) => accounts.filter((account) => account.key == key)[0];
```

**Good**

```js
const accountOf = (key) => find(eq(get("key"), key));
```

## Last match

**Bad**

```js
pipe(builds, filter(passed), last);
```

**Good**

```js
pipe(builds, findLast(passed));
```

The same recommendation applies to `builds.filter(passed).at(-1)` and `callProp("findLast", passed)`. Check the predicate before changing a filter. `findLast` starts at the right and stops at the first match. Filtering visits all items from the left and can start several asynchronous tests together. Side effects, errors and sparse arrays may therefore behave differently.

## Limits

`find` passes the predicate the item, its index and the array, as `filter` does, so the rule reports any predicate.

It leaves alone:

- `filter(p)[1]`;
- `filter(p)` and `first` or `last` with a stage between them;
- `callProp("find", p, thisArg)`, and `findIndex`.

On a plain object, `find` searches its values, while `filter` then `first` gives `undefined`. On an array, they return the same item.

`riocuru/prefer-first-last` leaves `xs.filter(p).at(0)` and `xs.filter(p).at(-1)` to this rule.

The rule reports suggestions without automatically changing code or imports.
