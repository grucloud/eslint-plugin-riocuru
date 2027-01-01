# Rule index

| ESLint rule | Bad | Good |
| --- | --- | --- |
| [`riocuru/no-bare-console-stage`](../references/no-bare-console-stage.md) | `pipe(a, (b) => console.log(b), f)` | `pipe(a, tap((b) => console.log(b)), f)` |
| [`riocuru/no-block-arrow`](../references/no-block-arrow.md) | `(a) => { const b = f(a); return g(b); }` | `pipe(f, g)` |
| [`riocuru/no-class`](../references/no-class.md) | `class Encoder { encode(x) { return g(f(x)); } }` | `const encode = pipe(f, g);` |
| [`riocuru/no-function-declaration`](../references/no-function-declaration.md) | `function h(x) { return g(f(x)); }` | `const h = pipe(f, g);` |
| [`riocuru/no-callprop-collection`](../references/no-callprop-collection.md) | `callProp("map", f)` | `map(f)` |
| [`riocuru/no-callprop-method`](../references/no-callprop-method.md) | `callProp("split", ":")` / `callProp("trim")` | `split(":")` / `trim` |
| [`riocuru/no-nested-curried-call`](../references/no-nested-curried-call.md) | `f(a)(g(x))` / `(x) => f(a)({ b: x })` | `pipe(x, g, f(a))` / `pipe(all({ b: identity }), f(a))` |
| [`riocuru/no-compose-data`](../references/no-compose-data.md) | `compose(map(f), filter(p))` | `pipe(filter(p), map(f))` |
| [`riocuru/no-computed-callprop-argument`](../references/no-computed-callprop-argument.md) | `pipe(obj, callProp("send", f(a)))` | `pipe(a, f, send(obj))` |
| [`riocuru/no-computed-method-argument`](../references/no-computed-method-argument.md) | `(r) => r.send(f(a))` | `pipe(all({ r: identity, b: () => f(a) }), ({ r, b }) => r.send(b))` |
| [`riocuru/no-consecutive-collection-stages`](../references/no-consecutive-collection-stages.md) | `[map(f), map(g)]` / `[map(f), flatMap(g)]` / `[filter(f), filter(g)]` | `map(pipe(f, g))` / `flatMap(pipe(f, g))` / `filter(and(f, g))` |
| [`riocuru/no-data-last-combinator`](../references/no-data-last-combinator.md) | `switchCase(f, g, h)(a)` | `pipe(a, switchCase(f, g, h))` |
| [`riocuru/no-destructure-call`](../references/no-destructure-call.md) | `({ a }) => f(a)` / `({ a }) => f(a.b)` | `pipe(get("a"), f)` / `pipe(get("a.b"), f)` |
| [`riocuru/no-destructure-pipe-wrapper`](../references/no-destructure-pipe-wrapper.md) | `({ a }) => pipe(a, f)` | `pipe(get("a"), f)` |
| [`riocuru/no-destructure-rebuild`](../references/no-destructure-rebuild.md) | `({ a, b, c }) => pipe(a, () => ({ a, b, c: c + 1 }), f)` | `(state) => pipe(state, set("c", state.c + 1), f)` |
| [`riocuru/no-dynamic-bracket-lookup`](../references/no-dynamic-bracket-lookup.md) | `(b) => a[b]` / `(a) => a[b]` | `(b) => pipe(a, get([b]))` / `get([b])` |
| [`riocuru/no-eager-combinator`](../references/no-eager-combinator.md) | `map(rows, f)` | `pipe(rows, map(f))` |
| [`riocuru/no-eager-computed-pipe`](../references/no-eager-computed-pipe.md) | `pipe(f(a), g)` / `pipe(a.b, f)` | `pipe(a, f, g)` / `pipe(a, get("b"), f)` |
| [`riocuru/no-eager-function-pipe`](../references/no-eager-function-pipe.md) | `pipe(f, [g])` | `pipe(f, g)()` / `g(f)` |
| [`riocuru/no-empty-defaults-deep`](../references/no-empty-defaults-deep.md) | `pipe(f, defaultsDeep({}), g)` | `pipe(f, g)` |
| [`riocuru/no-filter-not`](../references/no-filter-not.md) | `filter(not(f))`, `filter.deep(not(f))` | `filterOut(f)`, `filterOut.deep(f)` |
| [`riocuru/no-imperative-control-flow`](../references/no-imperative-control-flow.md) | `async x => g(await f(x))` | `pipe(f, g)` |
| [`riocuru/no-incompatible-lazy`](../references/no-incompatible-lazy.md) | `pipe(rows, lazy, take(5), size)` | `pipe(rows, lazy, take(5), Array.from, size)` |
| [`riocuru/no-inline-call-argument`](../references/no-inline-call-argument.md) | `pipe(() => read(4))`<br>`pipe(() => parseArgs({ allowPositionals: true }), main)()`<br>`pipe(id => JSON.stringify({ id }))` | `pipe(() => 4, read)`<br>`pipe({ allowPositionals: true }, parseArgs, main)`<br>`pipe(id => ({ id }), JSON.stringify)` |
| [`riocuru/no-inline-config-call`](../references/no-inline-config-call.md) | `f({ … })("x")` / `f({ … })(x)`, with the object over several lines | `pipe({ … }, f, applyTo("x"))` / `pipe(x, f({ … }))` |
| [`riocuru/no-inline-negation`](../references/no-inline-negation.md) | `() => !a` | `not(() => a)` |
| [`riocuru/no-logical-operators`](../references/no-logical-operators.md) | `x => f(x) && g(x)` / `x => f(x) \|\| g(x)` | `and(f, g)` / `or(f, g)` |
| [`riocuru/no-manual-includes`](../references/no-manual-includes.md) | `(x) => list.includes(x)` | `isIn(list)` |
| [`riocuru/no-manual-omit`](../references/no-manual-omit.md) | `({ id, ...row }) => row` | `omit(["id"])` |
| [`riocuru/no-manual-pick`](../references/no-manual-pick.md) | `({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle })` | `all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl })` |
| [`riocuru/no-manual-spread-assign`](../references/no-manual-spread-assign.md) | `x => ({ ...x, status: "sent" })` | `assign({ status: "sent" })` |
| [`riocuru/no-map-get`](../references/no-map-get.md) | `map(get("a"))` | `pluck("a")` |
| [`riocuru/no-map-tap`](../references/no-map-tap.md) | `map(tap(f))` | `forEach(f)` |
| [`riocuru/no-method-chain`](../references/no-method-chain.md) | `f(a).split("/").join("-")` / `[a, b].join(".")` | `pipe(a, f, callProp("split", "/"), callProp("join", "-"))` |
| [`riocuru/no-method-wrapper`](../references/no-method-wrapper.md) | `p => eq(p.get("Version"), "2011-06-15")` | `eq(callProp("get", "Version"), "2011-06-15")` |
| [`riocuru/no-multi-arg-callback`](../references/no-multi-arg-callback.md) | `map(parseInt)` / `map(fetch)` | `map(Number)` / `map((url) => fetch(url))` |
| [`riocuru/no-multiple-params`](../references/no-multiple-params.md) | `const readField = (bytes, cursor) => pipe(a, f)` | `const readField = ({ bytes, cursor }) => pipe(a, f)` |
| [`riocuru/no-mutable-binding`](../references/no-mutable-binding.md) | `let a = f(x); a = g(a);` | `const a = pipe(x, f, g);` |
| [`riocuru/no-nested-call-arrow`](../references/no-nested-call-arrow.md) | `(a) => g(f(a))` | `pipe(f, g)` |
| [`riocuru/no-obj-of-assign`](../references/no-obj-of-assign.md) | `pipe(objOf("x"), assign({ y }))` | `pipe(all({ x: identity, y }))` |
| [`riocuru/no-object-assign-mutation`](../references/no-object-assign-mutation.md) | `Object.assign(a, { b })` | `pipe(a, assign({ b: () => b }))` |
| [`riocuru/no-assign-state-mutation`](../references/no-assign-state-mutation.md) | `assign({ f: (s) => () => { s.a = 1; } })` | `assign({ f: ({ session }) => () => { session.a = 1; } })` |
| [`riocuru/no-copy-spread`](../references/no-copy-spread.md) | `(a) => ({ ...f(a) })` | `f` |
| [`riocuru/no-passthrough-wrapper`](../references/no-passthrough-wrapper.md) | `(a) => f(a)` / `(a) => a` / `tap(x => console.log(x))` | `f` / `identity` / `tap(console.log)` |
| [`riocuru/no-finally`](../references/no-finally.md) | `pipe(a, f).finally(clean)` | `pipe(a, tryCatch(f, undefined, clean))` |
| [`riocuru/no-pipe-chain`](../references/no-pipe-chain.md) | `f(a).then(g)` / `f(a).catch(g)` | `pipe(a, f, g)` / `pipe(a, tryCatch(f, g))` |
| [`riocuru/no-pipe-in-binary`](../references/no-pipe-in-binary.md) | `acc.n + pipe(x, f)` | compute in `all`/`assign`, then `acc.n + delta` |
| [`riocuru/no-redundant-pipe-forward`](../references/no-redundant-pipe-forward.md) | `(a) => pipe(a, f, g)` | `pipe(f, g)` |
| [`riocuru/no-redundant-promise-all`](../references/no-redundant-promise-all.md) | `pipe(ids, map(load), rows => Promise.all(rows))` | `pipe(ids, map(load))` |
| [`riocuru/no-selector-param`](../references/no-selector-param.md) | `(f) => pipe(f, g)` | `pipe(get("a"), g)` |
| [`riocuru/no-simple-transform`](../references/no-simple-transform.md) | `transform(Transducer.map(f), [])` | `map(f)` / `flatMap(f)` |
| [`riocuru/no-spread-accumulator`](../references/no-spread-accumulator.md) | `reduce((acc, x) => [...acc, f(x)], [])` | `map(f)` |
| [`riocuru/no-strict-equality`](../references/no-strict-equality.md) | `x => f(x) === b` / `x => f(x) <= b` | `eq(f, b)` / `lte(f, b)` |
| [`riocuru/no-template-prepend-append`](../references/no-template-prepend-append.md) | `(b) => "a" + b` / ``(a) => `${a}b` `` | `prepend("a")` / `append("b")` |
| [`riocuru/no-string-concat`](../references/no-string-concat.md) | `(a) => ", operations." + a + ".token"` | ``(a) => `, operations.${a}.token` `` |
| [`riocuru/no-call-in-template`](../references/no-call-in-template.md) | ``(name) => `token:${JSON.stringify(name)},` `` | ``pipe(JSON.stringify, (json) => `token:${json},`)`` |
| [`riocuru/no-switchcase-thunks`](../references/no-switchcase-thunks.md) | `({ x }) => switchCase(() => p(x), () => f(x), () => g(x))()` | `pipe(get("x"), switchCase(p, f, g))` |
| [`riocuru/no-switchcase-without-default`](../references/no-switchcase-without-default.md) | `switchCase(p, f)` | `switchCase(p, f, undefined)` |
| [`riocuru/no-duplicate-switchcase-call`](../references/no-duplicate-switchcase-call.md) | `switchCase(() => flag, f(a), f(b))` | compute arg, call `f` once |
| [`riocuru/no-sync`](../references/no-sync.md) | `fSync(a)` | `f(a)` |
| [`riocuru/no-ternary`](../references/no-ternary.md) | `f(a) ? a : b` | `unless(f, () => b)` |
| [`riocuru/no-transducer-pipe`](../references/no-transducer-pipe.md) | `pipe(Transducer.map(f), Transducer.filter(p))` | `compose(Transducer.map(f), Transducer.filter(p))` |
| [`riocuru/no-unnecessary-lazy`](../references/no-unnecessary-lazy.md) | `pipe(rows, lazy, map(f), Array.from)` | `pipe(rows, map(f))` |
| [`riocuru/no-typeof`](../references/no-typeof.md) | `typeof a === "string"` / `(a) => typeof a !== "object"` | `isString(a)` / `not(isObject)` |
| [`riocuru/prefer-all`](../references/prefer-all.md) | `x => ({ x, hash: digest(x) })` | `all({ x: identity, hash: digest })` |
| [`riocuru/prefer-all-arguments`](../references/prefer-all-arguments.md) | `x => f(x, g(x))` | `pipe(all({ x: identity, y: g }), f)` with `f({ x, y })` |
| [`riocuru/prefer-curried-function`](../references/prefer-curried-function.md) | `pipe(x => f(x, y))` / `pipe(({ a }) => f(a, y))` / `map(id => load({ ...config, id }))` / `all([x => run({ ...x, send })])` | `pipe(f(y))` / `pipe(get("a"), f(y))` / `map(load(config))` / `all([run(send)])` after currying |
| [`riocuru/prefer-curried-method`](../references/prefer-curried-method.md) | `pipe(start, n => bytes.readUInt32BE(n))` | `pipe(start, readUInt32BE(bytes))` |
| [`riocuru/prefer-apply-to`](../references/prefer-apply-to.md) | `handler => handler(x)` / `(f) => f()` | `applyTo(x)` / `applyTo()` |
| [`riocuru/prefer-constant-branch`](../references/prefer-constant-branch.md) | `switchCase(f, () => "a", () => "b")` / `unless(Boolean, () => "")` | `switchCase(f, "a", "b")` / `unless(Boolean, "")` |
| [`riocuru/prefer-evolve`](../references/prefer-evolve.md) | `assign({ a: pipe(get("a"), f) })` | `evolve({ a: f })` |
| [`riocuru/prefer-sum`](../references/prefer-sum.md) | `reduce((total, n) => total + n, 0)` | `sum` |
| [`riocuru/prefer-compact`](../references/prefer-compact.md) | `pipe(labels, filter(Boolean))` | `pipe(labels, compact)` |
| [`riocuru/prefer-difference`](../references/prefer-difference.md) | `pipe(tags, filterOut(isIn(hidden)))` | `pipe(tags, difference(hidden))` |
| [`riocuru/prefer-intersection`](../references/prefer-intersection.md) | `pipe(tags, filter(isIn(allowed)))` | `pipe(tags, intersection(allowed))` |
| [`riocuru/prefer-excludes`](../references/prefer-excludes.md) | `pipe(path, not(includes("..")))` | `pipe(path, excludes(".."))` |
| [`riocuru/prefer-none`](../references/prefer-none.md) | `pipe(jobs, not(some(get("failed"))))` | `pipe(jobs, none(get("failed")))` |
| [`riocuru/prefer-clamp`](../references/prefer-clamp.md) | `Math.min(100, Math.max(0, percent))` | `pipe(percent, clamp(0, 100))` |
| [`riocuru/prefer-sum-by`](../references/prefer-sum-by.md) | `pipe(orders, pluck("cents"), sum)` | `pipe(orders, sumBy(get("cents")))` |
| [`riocuru/prefer-chunk`](../references/prefer-chunk.md) | `Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(i * 2, (i + 1) * 2))` | `pipe(ids, chunk(2))` |
| [`riocuru/prefer-is-not-empty`](../references/prefer-is-not-empty.md) | `pipe(cart, not(isEmpty))` | `pipe(cart, isNotEmpty)` |
| [`riocuru/prefer-lines`](../references/prefer-lines.md) | `pipe(log, split(/\r?\n/))` | `pipe(log, lines)` |
| [`riocuru/prefer-range`](../references/prefer-range.md) | `Array.from({ length: pageCount }, (_, index) => index)` | `pipe(pageCount, range(0))` |
| [`riocuru/prefer-min-max`](../references/prefer-min-max.md) | `Math.min(...prices)` | `pipe(prices, min)` |
| [`riocuru/prefer-count`](../references/prefer-count.md) | `pipe(orders, filter(get("paid")), size)` | `pipe(orders, count(get("paid")))` |
| [`riocuru/prefer-filter-map`](../references/prefer-filter-map.md) | `pipe(map(trim), filter(Boolean))` | `filterMap(trim)` |
| [`riocuru/prefer-map-keys`](../references/prefer-map-keys.md) | `map.entries(([key, value]) => [lower(key), value])` | `mapKeys(lower)` |
| [`riocuru/prefer-last-slice`](../references/prefer-last-slice.md) | `slice(-3)` / `slice(0, -2)` | `takeLast(3)` / `dropLast(2)` |
| [`riocuru/prefer-find`](../references/prefer-find.md) | `pipe(filter(p), first)` / `pipe(filter(p), last)` | `find(p)` / `findLast(p)` |
| [`riocuru/prefer-pairwise`](../references/prefer-pairwise.md) | `pipe(xs, slice(1), map((x, i) => [xs[i], x]))` | `pipe(xs, pairwise)` |
| [`riocuru/prefer-zip`](../references/prefer-zip.md) | `xs.map((x, i) => [x, ys[i]])` | `pipe(ys, zip(xs))` |
| [`riocuru/prefer-find-index`](../references/prefer-find-index.md) | `pipe(findIndex(p), lte(0))` / `callProp("findIndex", p)` | `some(p)` / `findIndex(p)` |
| [`riocuru/prefer-first-last`](../references/prefer-first-last.md) | `get(0)`, `callProp("at", -1)` | `first`, `last` |
| [`riocuru/prefer-get`](../references/prefer-get.md) | `(x) => x.a.b` / `(x) => x.a ?? 1` / `pipe(get("a"), get("b"))` / `(x) => f(x.a)` | `get("a.b")` / `get("a", 1)` / `pipe(get("a"), f)` |
| [`riocuru/prefer-is-empty`](../references/prefer-is-empty.md) | `eq(size, 0)` / `gt(get("length"), 0)` / `eq(get("rows.length"), 0)` / `xs.length === 0` / `!xs.length` / `pipe(size, lt(0), Number)` | `isEmpty` / `isNotEmpty` / `pipe(get("rows"), isEmpty)` / `isEmpty(xs)` / `pipe(isNotEmpty, Number)` |
| [`riocuru/prefer-keys-values`](../references/prefer-keys-values.md) | `Object.keys(o)` / `map(Object.values)` | `keys(o)` / `map(values)` |
| [`riocuru/prefer-obj-of`](../references/prefer-obj-of.md) | `x => ({ x })`, `x => fn({ x })` | `objOf("x")`, `pipe(objOf("x"), fn)` |
| [`riocuru/prefer-set`](../references/prefer-set.md) | `assign({ a: pipe(get("a"), assign({ b: () => c })) })` / `assign({ b: () => "x" })` | `set("a.b", () => c)` / `set("b", "x")` |
| [`riocuru/prefer-size`](../references/prefer-size.md) | `eq(get("length"), 1)`, `items => items.length` | `eq(size, 1)`, `size` |
| [`riocuru/prefer-sort-keys`](../references/prefer-sort-keys.md) | `Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)))` | `pipe(row, sortKeys)` |
| [`riocuru/prefer-string`](../references/prefer-string.md) | `callProp("toString")` | `String` |
| [`riocuru/prefer-variadic-pipe`](../references/prefer-variadic-pipe.md) | `pipe([f, g])` / `pipe(data, [f, g])` / `and([f, g])` | `pipe(f, g)` / `pipe(data, f, g)` / `and(f, g)` |
| [`riocuru/prefer-when-unless`](../references/prefer-when-unless.md) | `switchCase(f, g, identity)` / `switchCase(f, identity, g)` | `when(f, g)` / `unless(f, g)` |
