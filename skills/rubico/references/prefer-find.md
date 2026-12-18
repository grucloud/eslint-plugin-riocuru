# Take the first match with find (`riocuru/prefer-find`)

`find(predicate)` returns the first item for which the predicate holds, or `undefined`. It stops at that item, where `filter` tests every item, then builds an array that is mostly dropped.

```js
import find from "rubico/x/find.js";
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

## Limits

`filter` and the native `.find` pass the index and the array to the predicate, while Rubico `find` passes the item only. The rule reports only when the predicate reads one argument: an arrow with at most one parameter, a Rubico stage such as `get("admin")`, a helper such as `isString`, or a name the file does not declare.

It leaves alone:

- `filter(p)` then `last`, or `filter(p)[1]`;
- `filter(p)` and `first` with a stage between them;
- `callProp("find", p, thisArg)`, and `findIndex`.

On a plain object, `find` searches its values, while `filter` then `first` gives `undefined`. On an array, they return the same item.

`riocuru/prefer-first-last` leaves `xs.filter(p).at(0)` to this rule.

The rule reports suggestions without automatically changing code or imports.
