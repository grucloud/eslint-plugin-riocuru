# Use compatible lazy operations (`riocuru/no-incompatible-lazy`)

The recommended configuration reports an **error** with **no autofix**.
Use this rule with a Riocuru version that exports `lazy`.

## Asynchronous transformations

**Bad**

```js
import { lazy, map, pipe } from "riocuru";

const profiles = pipe(ids, lazy, map(async (id) => loadProfile(id)));
```

**Good**

```js
import { map, pipe } from "riocuru";

const profiles = await pipe(ids, map(loadProfile));
```

Lazy transformations run synchronously on each pull. A promise returned by
a mapper or filter causes a TypeError during consumption. Eager `map` awaits
the results. Use `map.pool` to limit concurrency on finite input.

Use `lazyAsync` to load the items one by one, and to stop at the first match:

```js
import { find, get, lazyAsync, map, pipe } from "riocuru";

const profile = await pipe(ids, lazyAsync, map(loadProfile), find(get("active")));
```

## Operations that require a collection

**Bad**

```js
const count = pipe(rows, lazy, filter(active), take(10), size);
```

**Good**

```js
const count = pipe(rows, lazy, filter(active), take(10), Array.from, size);
```

Bound an unbounded stream before materializing it. If the entire collection
is already available, removing `lazy` may be simpler.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(xs, lazy, filter(asyncPredicate))` | `pipe(xs, filter(asyncPredicate))` |
| `pipe(xs, lazy, take(5), last)` | `pipe(xs, lazy, take(5), Array.from, last)` |
| `pipe(xs, lazy, take(5), includes(id))` | `pipe(xs, lazy, take(5), Array.from, includes(id))` |
| `pipe(xs, lazy, map(f), join(","))` | `pipe(xs, map(f), join(","))` |
| `isIn(lazy(ids))` | `isIn(ids)` |
| `pipe(rows, lazy, take(5), JSON.stringify)` | `pipe(rows, lazy, take(5), Array.from, JSON.stringify)` |
| `pipe(tables, lazy, flatMap(scan), first)`, with `async function* scan` | `pipe(tables, lazyAsync, flatMap(scan), first)` |
| `pipe(pages, lazyAsync, map(f), Array.from)` | `pipe(pages, lazyAsync, map(f), Array.fromAsync)` |
| `pipe(pages, lazyAsync, take(5), size)` | `pipe(pages, lazyAsync, take(5), Array.fromAsync, size)` |
| `pipe(pages, lazyAsync, lazy, first)` | `pipe(pages, lazyAsync, first)` |

## Scope

The rule checks `map`, `map.call`, `filter`, `filterOut` and `flatMap` for
recognizable async callbacks: `async` functions, including local declarations, and
the ones which directly return `fetch(...)`, `new Promise(...)`, `Promise.all(...)` and
the like, a `.then(...)` or `.finally(...)` chain, or a call of a local async function.

It also flags a lazy iterator passed to an operation which needs the whole collection:

- `size`, `isEmpty`, `last`, `includes`, `isIn`, `append`, `prepend` and `differenceWith` throw.
- `at`, `join` and `slice` throw, as an iterator does not have these methods.
- `get`, `has`, `keys`, `values`, `pick`, `omit`, `sortKeys`, `sortKeys.with`, `sortKeys.deep`,
  `map.deep`, `filter.deep`, `filterOut.deep`, `pluck.deep` and `values.deep` read the
  iterator as an object, and give a wrong result without an error.
- `JSON.stringify`, `Object.keys`, `Object.values`, `Object.entries` and `String` do the same:
  `JSON.stringify` gives `"{}"`.

After `lazyAsync`, async callbacks are allowed, and the same operations are flagged. So are
`Array.from` and `map.entries`, which give an empty result without an error, and `uniq`,
`Object.fromEntries` and `lazy`, which throw. For async key-value pairs, use
`pipe(rows, lazyAsync, Array.fromAsync, Object.fromEntries)`.

After `lazy`, a `flatMap` callback which is a local async generator, or which calls one, is
flagged: the generator itself becomes an item, without an error. `lazyAsync` adds what it yields.

The rule checks callbacks inside `not(...)` and `tap(...)`, plus both the predicate
and the effect of `tap.if(predicate, effect)`. For example,
`tap(size)` passes the iterator directly to `size`, which throws. With `isIn`, the first argument is the
collection. The rule flags `pipe(ids, lazyAsync, isIn)` because the iterator becomes the
collection. In `isIn(list)`, the collection is already bound. With `includes`, the pipeline supplies the collection.

The rule tracks lazy stages through supported transformations, `take`,
`drop`, `identity` and taps, and through a `const` initialized with `lazy(rows)` or
`pipe(rows, lazy, ...)`. It also follows calls to locally composed pipelines.
Given `const transform = pipe(lazyAsync, map(f))`, the rule flags
both `size(transform(rows))` and `pipe(rows, transform, size)`. The function itself is safe to pass around.
A composed pipeline which only transforms its input keeps the laziness of this input: given
`const clean = pipe(map(f), filter(p))`, the rule flags `pipe(rows, lazy, clean, size)`. It does
not check the operations inside `clean` against the iterator which a caller passes to it.
Materialization or an unknown stage ends tracking.
It cannot infer arbitrary return types or promise-valued properties.
Search predicates and reducers may be asynchronous. `first` accepts an iterator.

See [prefer-lazy](prefer-lazy.md) and [no-unnecessary-lazy](no-unnecessary-lazy.md).
