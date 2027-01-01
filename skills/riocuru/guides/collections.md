# Collections

- **Pluck one field (`riocuru/no-map-get`):**
  - Bad: `map(get("a"))` → Good: `pluck("a")`
- **Side effects per item (`riocuru/no-map-tap`):**
  - Bad: `map(tap(f))` → Good: `forEach(f)`
- **Use the collection combinators (`riocuru/no-callprop-collection`):** use `map`, `filter`, `every`, `some`, `forEach`, `flatMap`, `reduce` directly instead of `callProp(...)`.
- **Use string and sequence helpers (`riocuru/no-callprop-method`):** use `at`, `endsWith`, `flatten`, `includes`, `indexOf`, `lastIndexOf`, `join`, `match`, `matchAll`, `replace`, `replaceAll`, `reverse`, `slice`, `sort`, `split`, `startsWith`, `toLowerCase`, `toUpperCase`, `trim` directly instead of `callProp(...)`. Use `sort()` or `sort(compare)` only when a sorted copy is appropriate.
  - Bad: `callProp("map", f)` → Good: `map(f)`
- **Fuse safe adjacent collection stages (`riocuru/no-consecutive-collection-stages`):** combine only pure unary callbacks. Keep separate stages when callbacks use the index or collection, or when execution order matters. Leave stages separated by `tap(...)` or `[map(f), filter(g)]` untouched (`map` + `filter` returns `f(x)`, while `filter(pipe(f, g))` returns `x`).
  - Bad: `[map(f), map(g)]` → Good: `[map(pipe(f, g))]`
  - Bad: `[filter(f), filter(g)]` → Good: `[filter(and(f, g))]`
  - Bad: `[map(f), some(g)]` → Good: `[some(pipe(f, g))]`
  - Bad: `[map(f), every(g)]` → Good: `[every(pipe(f, g))]`
- **Matching items ([`riocuru/prefer-find`](../references/prefer-find.md)).** Use `find(p)` for the first match and `findLast(p)` for the last. Reverse search runs predicates from right to left and stops on a match.
- **Pairing items.** Use [`pairwise`](../references/prefer-pairwise.md) for consecutive items of one array. Use [`pipe(right, zip(left))`](../references/prefer-zip.md) for pairs from two arrays when stopping at the shorter length is intended.
- **Index or match ([`riocuru/prefer-find-index`](../references/prefer-find-index.md)).** Use `findIndex(p)` or `findLastIndex(p)` for the first or last matching index. To test whether an item matches, use `some(p)`, not `findIndex(p)` compared with `-1`.
- **First and last elements ([`riocuru/prefer-first-last`](../references/prefer-first-last.md)).** Use `first` and `last`: `pipe(get("authConfig.admins"), first)` for the first configured admin. Preserve explicit defaults and named property paths.
- **Field reads ([`riocuru/prefer-get`](../references/prefer-get.md)).** Read a field with `get("a.b")`, not `(x) => x.a.b`, `(x) => x?.a?.b` or `({ a: { b } }) => b`, read then call with `pipe(get("a"), f)`, not `(x) => f(x.a)`, and merge adjacent `get` stages into one path. `get("a", fallback)` replaces `undefined` and `null`, like `x.a ?? fallback`: write it instead of `(x) => x.a ?? fallback`. It calls a function with the input: `get("a", f)` for `(x) => x.a ?? f(x)`.
- **Empty collections ([`riocuru/prefer-is-empty`](../references/prefer-is-empty.md)).** Use `isEmpty` for zero elements and `isNotEmpty` for at least one. Replace adjacent `size, eq(0)` with `isEmpty` and either `size, lt(0)` or `size, Boolean` with `isNotEmpty`. Both `null` and `undefined` count as empty.
- **Keys and values ([`riocuru/prefer-keys-values`](../references/prefer-keys-values.md)).** Use `keys` and `values` instead of `Object.keys` and `Object.values`. They return `[]` for `null`, list a `Map` or `Set`, and give array keys as numbers.
- **Lazy search ([`riocuru/prefer-lazy`](../references/prefer-lazy.md)).** Optional, not in `recommended`. Consider `lazy` before costly, synchronous and side-effect-free transformations of a large collection when `first`, `find`, `some` or `every` can stop early. For locally declared async generators the rule suggests `lazyAsync`. On short lists it is slower. The warning has no autofix. Check that the installed Riocuru exports `lazy`.
- **Redundant lazy stages ([`riocuru/no-unnecessary-lazy`](../references/no-unnecessary-lazy.md)).** Avoid duplicate wrappers, and `lazy` before stages which end with `Array.from` or `reduce`: every item is read, which is slower. Keep lazy evaluation for bounded reads and for generators whose items do not fit in memory.
- **Lazy compatibility ([`riocuru/no-incompatible-lazy`](../references/no-incompatible-lazy.md)).** Use synchronous transformations after `lazy`, and `lazyAsync` for async callbacks, paginators and streams: it runs one item at a time. Materialize finite iterators before operations that require a collection, with `Array.from` after `lazy` and `Array.fromAsync` after `lazyAsync`. Both lazy checks report diagnostics without autofixes.
- **Fields from their own value ([`riocuru/prefer-evolve`](../references/prefer-evolve.md)).** Use `evolve({ name: trim })` instead of `assign({ name: pipe(get("name"), trim) })`. `evolve` skips a missing field, while `assign` adds it: keep `assign` when the function gives a default value, and assert a required field first instead of relying on the function to throw. The warning has no autofix. `evolve` needs Riocuru 0.24.0 or later.
- **One field ([`riocuru/prefer-set`](../references/prefer-set.md)).** Use `set("order.status", () => status)` for a nested update instead of an `assign` inside an `assign`, and `set("status", "paid")` for a literal. Keep `assign` for fields computed from the object and for several fields at once.
- **Collection counts ([`riocuru/prefer-size`](../references/prefer-size.md)).** Use `size, eq(1)` in a pipe for exactly one item, or `eq(size, 1)` as a predicate on its own, and `map(size)` to count each group. Only direct `length` selectors are flagged. Fields named `size`, explicit defaults and nested paths are allowed. Both `size(null)` and `size(undefined)` return zero.
- **Count matches ([`riocuru/prefer-count`](../references/prefer-count.md)).** Use `count(p)` instead of `filter(p), size`, and `count(p), eq(1)` for exactly one match. To know whether any item matches, use `some(p)`.
- **Text of a value ([`riocuru/prefer-string`](../references/prefer-string.md)).** Use `String` instead of `callProp("toString")`. `String(undefined)` is `"undefined"`: when the value can be missing, assert it first instead of relying on `callProp` to throw. Keep `callProp("toString", "hex")`.
- **Empty defaults ([`riocuru/no-empty-defaults-deep`](../references/no-empty-defaults-deep.md)).** `defaultsDeep({})` fills nothing and only copies the object: drop the stage, or use the data. Apply `defaultsDeep(defaults)` as a stage, `pipe(data, defaultsDeep(defaults))`, not `defaultsDeep(defaults)(data)`.
- **Map instead of spreading the accumulator ([`riocuru/no-spread-accumulator`](../references/no-spread-accumulator.md)):** the spread copies the accumulator at every item.
  - Bad: `reduce((acc, x) => [...acc, f(x)], [])` → Good: `map(f)`
  - Bad: `reduce((acc, x) => ({ ...acc, [x.k]: x.v }), {})` → Good: `pipe(map((x) => [x.k, x.v]), Object.fromEntries)`
- **Inverse filter (`riocuru/no-filter-not`):**
  - Bad: `filter(not(f))` → Good: `filterOut(f)`
  - Use `filterOut.deep(f)` for nested leaf properties instead of `filter.deep(not(f))`.
- **Flatten one level (`flatten`, `flatMap`):** like `Array.prototype.flat`, they spread array items only and keep a string, an object or a set whole. To gather the arrays under a field, write `flatMap(get("resources"))`.
- **When to use `scan`.** `scan(fn, initial)`, since riocuru 0.13.0, takes the arguments of `reduce` and returns an array with the accumulator of each item, for running totals: `scan((sum, n) => sum + n, 0)([1, 2, 3])` is `[1, 3, 6]`. The initial value is not in it.
- **When to use `transform` ([`riocuru/no-simple-transform`](../references/no-simple-transform.md)).** `transform(transducer, initial)` sends one item at a time through every step, then adds it to a copy of `initial`, which sets the result: an array, a string, a set, a typed array, an object, or a sink with `write` such as a stream. Chain the steps with `compose(Transducer.filter(p), Transducer.map(f))`, never `pipe` ([`riocuru/no-transducer-pipe`](../references/no-transducer-pipe.md)): a transducer wraps the reducer, so in `compose` the first one sees each item first, and in `pipe` the last one does. An array item adds its items to an array, a set or a typed array, like `concat`.
  - Use it when the results go somewhere other than a new array, `transform(Transducer.map(toLine), process.stdout)`, when the source is large or endless, such as an async generator, so that no array is built between the steps, or when each item must go through every step before the next one starts, with `Transducer.tryCatch` to drop the items that fail.
  - Otherwise, use the plain combinators: `map(f)`, not `transform(Transducer.map(f), [])`; `filter(p)`, not `transform(Transducer.filter(p), [])`; `pipe(values, flatten)`, not `transform(Transducer.passthrough, [])` on an object.

## Collection shortcuts

- [compact](../references/prefer-compact.md) removes all falsy values. Use [isNotEmpty](../references/prefer-is-not-empty.md) to check collection contents.
- [intersection](../references/prefer-intersection.md) keeps matches and [difference](../references/prefer-difference.md) removes them. Both preserve duplicate input values.
- [none](../references/prefer-none.md) checks a predicate. [excludes](../references/prefer-excludes.md) checks membership.
- [sumBy](../references/prefer-sum-by.md) totals selected numbers in one pass. [clamp](../references/prefer-clamp.md) bounds a number.
- [chunk](../references/prefer-chunk.md) splits an array or string into fixed-size batches.
