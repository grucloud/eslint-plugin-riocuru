# Avoid redundant lazy stages (`riocuru/no-unnecessary-lazy`)

The recommended configuration emits a **warning** with **no autofix**.
Use this rule with a Riocuru version that exports `lazy`.

## Collect every transformed item

**Bad**

```js
import { lazy, map, pipe } from "riocuru";

const names = pipe(users, lazy, map(displayName), Array.from);
```

**Good**

```js
import { map, pipe } from "riocuru";

const names = pipe(users, map(displayName));
```

For an array and a synchronous mapper, both pipelines visit every item and
produce one array. The eager version is about 3 times faster on 1,000 numbers.

It is the same with several stages. Lazy evaluation avoids the intermediate arrays, which
saves memory, not time.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(rows, lazy, Array.from)` | `Array.from(rows)` |
| `pipe(rows, lazy, filter(active), Array.from)` | `pipe(rows, filter(active))` |
| `pipe(rows, lazy, map(f), filter(p), Array.from)` | `pipe(rows, map(f), filter(p))` |
| `pipe(rows, lazy, map(f), reduce(add, 0))` | `pipe(rows, map(f), reduce(add, 0))` |
| `pipe(rows, lazy, lazy, find(p))` | `pipe(rows, lazy, find(p))` |
| `pipe([a, b], lazy, some(p))` | `pipe([a, b], some(p))` |

## Scope

The rule checks repeated wrappers, immediate materialization with `Array.from`, and
any number of `map`, `map.call`, `flatMap`, `filter`, `filterOut` or `pluck` stages
before `Array.from` or `reduce`. It skips a source known to be a generator, async
callbacks and callbacks which receive the collection. It also checks `first`, `find`,
`some` and `every` directly after `lazy` for array literals and local constants
initialized with array literals: these searches already stop early on an array.

Check the actual input and callback behavior before removing a wrapper.
Eager operators may preserve a collection's type, while `Array.from` returns
an array. A callback can also observe the source collection.

Keep `lazy` when a transformation can stop early, when `take` bounds the
input, or when a generator gives more items than the memory can hold.
For example, `pipe(rows, lazy, filter(active), take(5), Array.from)` can stop
after the fifth active row.

See [prefer-lazy](prefer-lazy.md) and [no-incompatible-lazy](no-incompatible-lazy.md).
