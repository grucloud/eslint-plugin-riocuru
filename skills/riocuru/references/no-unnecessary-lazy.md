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
| `pipe([1, 2], lazy, Array.from)` | `Array.from([1, 2])` |
| `pipe(rows, lazy, filter(active), Array.from)` | `pipe(rows, filter(active))` |
| `pipe(rows, lazy, map(f), filter(p), Array.from)` | `pipe(rows, map(f), filter(p))` |
| `pipe(rows, lazy, map(f), reduce(add, 0))` | `pipe(rows, map(f), reduce(add, 0))` |
| `pipe(rows, lazy, lazy, find(p))` | `pipe(rows, lazy, find(p))` |
| `pipe([a, b], lazy, some(p))` | `pipe([a, b], some(p))` |
| `pipe([1, 2], lazyAsync, Array.fromAsync)` | `Array.fromAsync([1, 2])` |
| `pipe(pages, lazyAsync, map(f), lazyAsync, first)` | `pipe(pages, lazyAsync, map(f), first)` |

## Scope

The rule checks repeated wrappers, immediate materialization with `Array.from`, and
any number of `map`, `map.call`, `flatMap`, `filter`, `filterOut` or `pluck` stages
before `Array.from` or `reduce`. It skips a source known to be a generator, async
callbacks and callbacks which can read the collection, through a parameter, `...args`,
`arguments` or a function given to `reduce` as the initial value. It also checks `first`, `find`,
`some` and `every` directly after `lazy` for array literals and local constants
initialized with array literals: these searches already stop early on an array.

For immediate `Array.from`, the rule suggests removing `lazy` only for known arrays
or generator calls. A bare cursor may have `next()` without `Symbol.iterator`, in
which case `Array.from(cursor)` can silently discard every item. The rule also
skips transformations on known sparse arrays because eager filters skip holes
while array iterators yield `undefined`.

For `lazyAsync`, it only checks repeated wrappers and immediate materialization with
`Array.fromAsync`. For immediate materialization, the rule checks generator calls
and inline arrays containing only literal values. Even a `const` array can gain
promises through `push`, so the rule skips named arrays. It also skips arrays with calls,
identifiers or spreads because they may contain promises. If the first promise
rejects, `Array.fromAsync` alone can leave later rejections unhandled.
A bare iterator with only `next()` needs the wrapper because
`Array.fromAsync` would otherwise return an empty array.

Before other stages, `lazyAsync` runs the callbacks one by one, whereas
an eager `map` starts them together. It also awaits the promises of an array.

Check the actual input and callback behavior before removing a wrapper.
Eager operators may preserve a collection's type, while `Array.from` returns
an array. A callback can also observe the source collection.

Keep `lazy` when a transformation can stop early, when `take` bounds the
input, or when a generator gives more items than the memory can hold.
For example, `pipe(rows, lazy, filter(active), take(5), Array.from)` can stop
after the fifth active row.

See [prefer-lazy](prefer-lazy.md) and [no-incompatible-lazy](no-incompatible-lazy.md).
