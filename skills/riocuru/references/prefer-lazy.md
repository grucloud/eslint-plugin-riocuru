# Stop transforming items after a match (`riocuru/prefer-lazy`)

This rule is **optional**: the recommended configuration does not enable it. It has
**no autofix**. Use it with a version of Riocuru that exports `lazy`:

```js
export default [
  ...riocuru.configs.recommended,
  { rules: { "riocuru/prefer-lazy": "warn" } },
];
```

Lazy evaluation adds a cost to each item. With cheap callbacks, `map(f), find(p)` on an
array of 100 items is about 2 times slower with `lazy` when the first item matches, and
15 times slower when the match is in the middle. It is worth it for costly callbacks, or
when a match comes early in a large collection.

## Route matching

**Bad**

```js
import { find, get, map, pipe } from "riocuru";

const route = pipe(routes, map(matchRoute), find(get("matched")));
```

**Good**

```js
import { find, get, lazy, map, pipe } from "riocuru";

const route = pipe(routes, lazy, map(matchRoute), find(get("matched")));
```

With an array of routes, eager `map` calls `matchRoute` for every route before
`find` starts. With `lazy`, a match on the first route needs one call.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(rows, map(f), find(p))` | `pipe(rows, lazy, map(f), find(p))` |
| `pipe(rows, filterOut(p), first)` | `pipe(rows, lazy, filterOut(p), first)` |
| `pipe(groups, flatMap(get("items")), some(p))` | `pipe(groups, lazy, flatMap(get("items")), some(p))` |
| `pipe(rows, filter(p), pluck("id"), every(q))` | `pipe(rows, lazy, filter(p), pluck("id"), every(q))` |

## Scope

The rule reports the first transformation in a consecutive run of `map`,
`map.call`, `filter`, `filterOut`, `flatMap` or `pluck` immediately followed by
`first`, `find(p)`, `some(p)` or `every(p)`. It recognizes data-first and composed
pipelines, named imports, aliases and namespace imports.
[`prefer-find`](prefer-find.md) handles `filter(p), first`.

For a locally declared async generator, the rule suggests `lazyAsync`. It recognizes
both a direct call and a result assigned to a local constant. It tracks the source
through `tap`, `tap.if` and `identity` before the first transformation, and suggests
`lazyAsync` before the first `take` or `drop` in a chain. Both require the wrapper
when their input is an async generator. The rule skips the suggestion if a
later callback such as `tap(size)` would receive an incompatible async iterator.
It skips runs containing `flatMap` on that source because `lazyAsync` flattens
async iterables returned by the mapper and eager `flatMap` keeps them as items.
For synchronous sources, the rule also skips `flatMap` when its mapper is known
to return an async generator. This avoids suggesting a pipeline flagged by
[`no-incompatible-lazy`](no-incompatible-lazy.md).

**Bad**

```js
async function* pages() { yield { id: 1 }; }
const rows = pages();
await pipe(rows, map(get("id")), first);
```

**Good**

```js
async function* pages() { yield { id: 1 }; }
const rows = pages();
await pipe(rows, lazyAsync, map(get("id")), first);
```

A locally composed stage such as `const transform = pipe(lazyAsync, map(f))`
already produces a lazy iterator when invoked in `pipe(rows, transform, ...)`.
The rule also skips inputs known to be sparse arrays. An iterator yields
`undefined` for holes that an eager filter would skip.

The rule skips explicit lazy runs, known async callbacks, and callbacks which
can read a third argument, through a parameter, `...args` or `arguments`, the one of the search included. An async function called through
`pipe(...)` or imported from another file is not recognized. It cannot infer the input type or the behavior of arbitrary
functions. Check these conditions before applying the warning.

- Use synchronous iterables with `lazy`. Plain records cannot be passed to `lazy`. A lazy
  Map yields key-value pairs, and a Set uses numeric iteration indexes.
- With `lazy`, transformations must be synchronous, including values selected by `pluck`.
  With `lazyAsync`, callbacks run one by one and may return promises.
- `lazy` throws when its input is `undefined` or `null`, whereas an eager `map`
  returns it. Give a default value to an optional field: `get("items", [])`.
  Search predicates may be asynchronous.
- Lazy evaluation interleaves callbacks and skips later items. Keep eager
  evaluation when every callback must run, when order matters, or when a
  callback needs the original collection.
- Prefer this change for large collections or costly transformations with
  likely early matches. For small inputs or full scans, keep eager evaluation.

See [no-unnecessary-lazy](no-unnecessary-lazy.md) and [no-incompatible-lazy](no-incompatible-lazy.md).
