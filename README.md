# eslint-plugin-riocuru

ESLint rules for writing data-first JavaScript with [riocuru](https://github.com/grucloud/riocuru) pipelines, aligned with the [riocuru skill](skills/riocuru/SKILL.md).

## Install

```sh
pnpm add -D eslint-plugin-riocuru eslint
```

## Usage (ESLint 9+ Flat Config)

```js
// eslint.config.js
import riocuru from "eslint-plugin-riocuru";

export default [
  ...riocuru.configs.recommended,
];
```

## riocuru agent skill

The [riocuru skill](skills/riocuru/SKILL.md) explains the recommended rules with [Bad and Good examples](skills/riocuru/references/). Install it for your coding agent with the Skills CLI.

```sh
npx skills add grucloud/eslint-plugin-riocuru --skill riocuru
```

For development, link the skill from the root of this checkout so local edits take effect immediately.

```sh
mkdir -p ~/.agents/skills ~/.claude/skills
ln -s "$PWD/skills/riocuru" ~/.agents/skills/riocuru
ln -s "$PWD/skills/riocuru" ~/.claude/skills/riocuru
```

## Rules (`recommended`)

`recommended` also enables 16 built-in ESLint bug-catching rules by default (with runtime/Node globals from `globalThis`): `no-const-assign`, `no-dupe-args`, `no-dupe-keys`, `no-duplicate-case`, `no-func-assign`, `no-import-assign`, `no-loss-of-precision`, `no-obj-calls`, `no-self-assign`, `no-self-compare`, `no-undef`, `no-unexpected-multiline`, `no-unreachable`, `no-unsafe-optional-chaining`, `use-isnan`, and `valid-typeof`.

| Rule | Description | Example caught | Preferred |
| --- | --- | --- | --- |
| `riocuru/no-eager-combinator` | Pass eager data only to `pipe`, even for one operation | `map(rows, f)` / `get(user, "id")` | `pipe(rows, map(f))` / `pipe(user, get("id"))` |
| `riocuru/no-eager-computed-pipe` | Disallow computed inputs including constructors, arithmetic, property reads, nested computed values and adjacent single-use temporaries in eager `pipe(data, ...)` (exempts `Promise.resolve(...)`, `process.env`, and `process.argv`) | `pipe(fetch(url), callProp("json"))` / `pipe(node.body.properties, ...)` | `pipe(url, fetch, callProp("json"))` / `pipe(node, get("body.properties"), ...)` |
| `riocuru/no-eager-function-pipe` | Disallow eager `pipe(fn, [...])` where the first argument is a function (composes instead of running) | `pipe(getResponse, [respond])` | `pipe(getResponse, respond)()` |
| `riocuru/no-data-last-combinator` | Disallow data-last calls to combinators (`fn(cfg)(data)`) while allowing zero-arg `pipe(...)()` | `switchCase([...])(data)` | `pipe(data, switchCase([...]))` |
| `riocuru/no-object-assign-mutation` | Disallow in-place `Object.assign(target, ...)` mutation (except `new Error(...)`) | `Object.assign(state, { ready: true })` | `assign({ ready: () => true })` |
| [`riocuru/no-assign-state-mutation`](skills/riocuru/references/no-assign-state-mutation.md) | Disallow writing to the input of an `assign` resolver, which is a copy; keep what changes in a nested object | `assign({ start: (state) => () => { state.token = "abc"; } })` | `assign({ start: ({ session }) => () => { session.token = "abc"; } })` |
| [`riocuru/no-copy-spread`](skills/riocuru/references/no-copy-spread.md) | Disallow an object that only spreads the result of a call: the copy freezes its getters | `(state) => ({ ...createProvider(state) })` | `createProvider` |
| [`riocuru/no-obj-of-assign`](skills/riocuru/references/no-obj-of-assign.md) | Prefer `all({...})` over `objOf(...)` followed by `assign({...})` | `pipe(objOf("x"), assign({ y }))` | `pipe(all({ x: identity, y }))` |
| `riocuru/no-imperative-control-flow` | Disallow `if`, `switch`, `try/catch/finally`, `for`, `while`, `throw`, `async`, and `await`, except loops that `yield` and functions that only `throw` | `if (ok) return x;` / `try { ... } catch (e) {}` | `switchCase` / `tap.if` / `tryCatch` / returned promises |
| [`riocuru/no-incompatible-lazy`](skills/riocuru/references/no-incompatible-lazy.md) | Reject async callbacks after `lazy`, and incompatible consumers of `lazy` and `lazyAsync` iterators (error) | `pipe(rows, lazy, take(5), size)` | `pipe(rows, lazy, take(5), Array.from, size)` |
| [`riocuru/no-inline-call-argument`](skills/riocuru/references/no-inline-call-argument.md) | Separate nested calls and inline arguments in pipelines, conditional branches and object callbacks | `pipe(() => read(4))`<br>`pipe(() => parseArgs({ allowPositionals: true }), main)()`<br>`pipe(id => JSON.stringify({ id }))` | `pipe(() => 4, read)`<br>`pipe({ allowPositionals: true }, parseArgs, main)`<br>`pipe(id => ({ id }), JSON.stringify)` |
| [`riocuru/no-inline-config-call`](skills/riocuru/references/no-inline-config-call.md) | Disallow calling a function on data after an inline object over several lines | `iam({ … })("ListUsers")`<br>`fields({ … })(value)` | `pipe({ … }, iam, applyTo("ListUsers"))`<br>`pipe(value, fields({ … }))` |
| `riocuru/no-inline-negation` | Disallow inline negation arrows (`=> !...`) | `() => !allowedOrigin` | `not(() => allowedOrigin)` |
| `riocuru/no-logical-operators` | Disallow inline `&&` and `||` (allows `??` defaults and `...(a && { b })` object spreads) | `a && b` / `a \|\| b` | `and(a, b)` / `or(a, b)` |
| [`riocuru/no-manual-omit`](skills/riocuru/references/no-manual-omit.md) | Use `omit` when returning the remaining fields unchanged | `({ id, ...row }) => row` | `omit(["id"])` |
| [`riocuru/no-manual-pick`](skills/riocuru/references/no-manual-pick.md) | Select unchanged fields and add one fixed value | `({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle })` | `all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl })` |
| [`riocuru/no-manual-spread-assign`](skills/riocuru/references/no-manual-spread-assign.md) | Update a record while retaining its other fields (including `() => ({ ...obj, k: v })` inside `pipe`) | `x => ({ ...x, status: "sent" })` | `assign({ status: "sent" })` |
| `riocuru/no-map-get` | Prefer `pluck(path)` over `map(get(path))` | `map(get("name"))` | `pluck("name")` |
| `riocuru/no-map-tap` | Prefer `forEach(run)` over `map(tap(run))` | `map(tap(run))` | `forEach(run)` |
| `riocuru/no-method-wrapper` | Prefer matching Riocuru helpers, falling back to `callProp` for other methods | `xs => xs.slice(1)` | `slice(1)` |
| [`riocuru/no-switchcase-thunks`](skills/riocuru/references/no-switchcase-thunks.md) | Pass the input to `switchCase` instead of closing over it | `({ x }) => switchCase(() => p(x), () => f(x), () => g(x))()` | `pipe(get("x"), switchCase(p, f, g))` |
| [`riocuru/no-switchcase-without-default`](skills/riocuru/references/no-switchcase-without-default.md) | End a `switchCase` with a default, its last argument | `switchCase(isAdmin, grant)` | `switchCase(isAdmin, grant, deny)` |
| [`riocuru/no-duplicate-switchcase-call`](skills/riocuru/references/no-duplicate-switchcase-call.md) | Factor out a shared curried call when `switchCase` branches on an input-independent condition | `switchCase(() => flag, f(a), f(b))` | `pipe(switchCase(() => flag, a, b), f)` |
| [`riocuru/no-sync`](skills/riocuru/references/no-sync.md) | Disallow calls to synchronous functions such as `readFileSync`: they block the event loop | `readFileSync(path)` | `readFile(path)` |
| `riocuru/no-ternary` | Disallow ternary expressions (`? :`) | `ok ? a : b` | `switchCase([ok, a, b])` |
| `riocuru/no-block-arrow` | Disallow block-bodied arrow functions (`=> { ... }`), except a block of expression statements or a single `throw` | `(x) => { const y = f(x); return g(y); }` | `pipe(f, g)` |
| `riocuru/no-class` | Use functions, pipelines or factories instead of classes | `class Encoder { encode(x) { return g(f(x)); } }` | `const encode = pipe(f, g);` |
| `riocuru/no-function-declaration` | Prefer const arrows and pipelines to function declarations, except generators | `function h(x) { return g(f(x)); }` | `const h = pipe(f, g);` |
| `riocuru/no-passthrough-wrapper` | Remove redundant forwarding arrows, built-ins such as `Array.from` included. Preserve receivers, argument adapters such as `map(x => parseInt(x))` and functions defined further down. `() => f()` as the first stage of `pipe(...)()`, `() => eq(a, b)()`, and `() => pipe(() => x, ...)()` are redundant too | `(text) => normalize(text)` | `normalize` |
| `riocuru/no-strict-equality` | Disallow inline `===`, `!==`, `<`, `<=`, `>` and `>=` (allowed directly in `assert(...)` and with `typeof`) | `x === "valid"` / `x.count <= 10` | `eq("valid")` / `lte(get("count"), 10)` |
| `riocuru/no-destructure-pipe-wrapper` | Disallow `({ x }) => pipe(x, ...)` wrappers, unless a stage reads `x` from the scope | `({ res }) => pipe(res, send)` | `pipe(get("res"), send)` |
| [`riocuru/no-destructure-rebuild`](skills/riocuru/references/no-destructure-rebuild.md) | Keep a destructured parameter as a single object instead of rebuilding it in a nested stage | `({ a, b, c }) => pipe(a, () => ({ a, b, c: c + 1 }), f)` | `(state) => pipe(state, set("c", state.c + 1), f)` |
| `riocuru/no-destructure-call` | Disallow `({ x }) => fn(x)` and `({ x }) => fn(x.y)` wrappers | `({ onRenew: notify }) => checkAndRenew(notify)` | `pipe(get("onRenew"), checkAndRenew)` |
| `riocuru/no-dynamic-bracket-lookup` | Disallow `(key) => obj[key]` and `(obj) => obj[key]` dynamic bracket lookups | `(env) => process.env[env]` | `pipe(process.env, get([env]))` |
| `riocuru/no-manual-includes` | Prefer `isIn(list)` / `eq(...)` over `(x) => list.includes(x)`, `({ list, x }) => list.includes(x)` or `pipe([...], includes(x))` | `(status) => ["valid", "ready"].includes(status)` | `isIn(["valid", "ready"])` |
| `riocuru/no-redundant-pipe-forward` | Disallow forwarding the whole parameter unchanged into `pipe(...)` | `(x) => pipe(x, a, b)` | `pipe(a, b)` |
| `riocuru/no-redundant-promise-all` | Remove redundant `Promise.all` after Riocuru mapping | `pipe(ids, map(load), rows => Promise.all(rows))` | `pipe(ids, map(load))` |
| `riocuru/no-template-prepend-append` | Prefer `prepend(...)` and `append(...)` for string prefixes and suffixes in templates and `+` expressions | `(name) => "  " + name` / ``(name) => `${name}.js` `` | `prepend("  ")` / `append(".js")` |
| [`riocuru/no-string-concat`](skills/riocuru/references/no-string-concat.md) | Use a template string to join text and values, instead of `+` | `(a) => ", operations." + a + ".token"` | ``(a) => `, operations.${a}.token` `` |
| [`riocuru/no-call-in-template`](skills/riocuru/references/no-call-in-template.md) | Compute a call on the input in a stage, before the string which contains it | ``(name) => `token:${JSON.stringify(name)},` `` | ``pipe(JSON.stringify, (json) => `token:${json},`)`` |
| [`riocuru/no-finally`](skills/riocuru/references/no-finally.md) | Clean up with the third argument of `tryCatch` instead of `.finally()`, which only promises have | `pipe(data, run).finally(clean)` | `pipe(data, tryCatch(run, undefined, clean))` |
| [`riocuru/no-pipe-chain`](skills/riocuru/references/no-pipe-chain.md) | Disallow `.then()` and `.catch()` on call results | `pipe(data, run).catch(onError)` | `pipe(data, tryCatch(run, onError))` |
| [`riocuru/no-pipe-in-binary`](skills/riocuru/references/no-pipe-in-binary.md) | Compute an eager `pipe(...)` in a preceding stage instead of inside a binary expression | `acc.n + pipe(x, f)` | compute in `all`/`assign`, then `acc.n + delta` |
| `riocuru/no-callprop-collection` | Prefer riocuru collection combinators over `callProp(...)` | `callProp("map", fn)` | `map(fn)` |
| [`riocuru/no-callprop-method`](skills/riocuru/references/no-callprop-method.md) | Prefer riocuru string and sequence helpers (`at`, `endsWith`, `flatten`, `includes`, `indexOf`, `lastIndexOf`, `join`, `match`, `matchAll`, `replace`, `replaceAll`, `reverse`, `slice`, `sort`, `split`, `startsWith`, `toLowerCase`, `toUpperCase`, `trim`) over `callProp(...)` | `callProp("split", ":")` / `callProp("trim")` | `split(":")` / `trim` |
| `riocuru/no-selector-param` | Disallow selector parameter as first stage of `pipe(...)` | `(idOf) => pipe([idOf, getRow])` | `pipe(get("id"), getRow)` |
| [`riocuru/no-simple-transform`](skills/riocuru/references/no-simple-transform.md) | Use `map`, `filter`, `flatMap` or `flatten` for a `transform` into an empty array with one transducer | `transform(Transducer.filter(isOdd), [])` | `filter(isOdd)` |
| [`riocuru/no-spread-accumulator`](skills/riocuru/references/no-spread-accumulator.md) | Disallow reduce rebuilding a spread accumulator | `reduce((acc, x) => [...acc, f(x)], [])` / `reduce((acc, x) => ({ ...acc, [x.k]: x.v }), {})` | `map(f)` / `pipe(map((x) => [x.k, x.v]), Object.fromEntries)` |
| [`riocuru/no-transducer-pipe`](skills/riocuru/references/no-transducer-pipe.md) | Chain transducers with `compose`: in `pipe` they run right to left | `pipe(Transducer.map(f), Transducer.filter(p))` | `compose(Transducer.map(f), Transducer.filter(p))` |
| [`riocuru/no-unnecessary-lazy`](skills/riocuru/references/no-unnecessary-lazy.md) | Avoid `lazy` when it is repeated or when every item is read (warning) | `pipe(rows, lazy, map(f), Array.from)` | `pipe(rows, map(f))` |
| `riocuru/no-nested-call-arrow` | Disallow `(x) => outer(inner(x))` nested call arrows, except with a function defined further down | `(x) => outer(inner(x))` | `pipe(inner, outer)` |
| [`riocuru/no-multi-arg-callback`](skills/riocuru/references/no-multi-arg-callback.md) | Disallow `parseInt`, `fetch` and `structuredClone` as a callback that also receives the index | `["1", "2", "3"].map(parseInt)` / `map(fetch)` | `map(Number)` / `map((url) => fetch(url))` |
| [`riocuru/no-multiple-params`](skills/riocuru/references/no-multiple-params.md) | Take a single options object instead of multiple positional parameters (allows curried outer functions and callbacks, a named one of `reduce`, `scan` or `tryCatch` included) | `const readField = (bytes, cursor) => pipe(a, f)` | `const readField = ({ bytes, cursor }) => pipe(a, f)` |
| `riocuru/no-mutable-binding` | Disallow mutable `let` and `var` declarations | `let count = 0` | Flow values through `pipe`, `assign`, or `all` |
| `riocuru/no-bare-console-stage` | Disallow bare console methods and logging arrows inside `pipe(...)` stages | `pipe(data, (v) => console.log(v), next)` | `tap((v) => console.log(v))` |
| [`riocuru/no-nested-curried-call`](skills/riocuru/references/no-nested-curried-call.md) | Pipe a value, or an object built from it, into a configured function instead of nesting the call | `respond(res, 500)(errorXml(error))` / `(x) => sendJson(res)({ body: x })` | `pipe(error, errorXml, respond(res, 500))` / `pipe(all({ body: identity }), sendJson(res))` |
| [`riocuru/no-compose-data`](skills/riocuru/references/no-compose-data.md) | Keep compose for stacking wrappers; data and data stages go through pipe | `compose(x, f, g)` / `compose(map(f), filter(p))` | `pipe(x, g, f)` / `pipe(filter(p), map(f))` |
| [`riocuru/no-computed-callprop-argument`](skills/riocuru/references/no-computed-callprop-argument.md) | Resolve calls before configuring `callProp`, including nested calls in options and arrays. Simple arithmetic, and templates or `RegExp`s built from values, are allowed | `pipe(res, callProp("end", encode(body)))` | `pipe(body, encode, end(res))` |
| [`riocuru/no-computed-method-argument`](skills/riocuru/references/no-computed-method-argument.md) | Compute a call passed to a method of the arrow's parameter in a stage, gathered with `all` when the receiver is needed too, so it can be tapped | `(client) => client.deleteBlob(getBlobName(name))` | `pipe(all({ client: identity, blobName: () => getBlobName(name) }), ({ client, blobName }) => client.deleteBlob(blobName))` |
| `riocuru/no-consecutive-collection-stages` | Combine adjacent pure, order-independent unary `map`/`filter`/`flatMap`/`some`/`every` stages into single-pass pipelines | `[map(f), map(g)]` / `[map(f), flatMap(g)]` / `[filter(f), filter(g)]` | `map(pipe(f, g))` / `flatMap(pipe(f, g))` / `filter(and(f, g))` |
| [`riocuru/no-empty-defaults-deep`](skills/riocuru/references/no-empty-defaults-deep.md) | Drop `defaultsDeep` with empty defaults, which only copies the object | `pipe([() => props, defaultsDeep({})])()` | `props` |
| [`riocuru/no-filter-not`](skills/riocuru/references/no-filter-not.md) | Prefer `filterOut(f)` over `filter(not(f))` | `filter.deep(not(isEmpty))` | `filterOut.deep(isEmpty)` |
| `riocuru/no-method-chain` | Prefer `pipe(..., callProp("method", ...))` over chained transform methods, and `pipe(..., map(f))` over a collection method such as `map`, `filter` or `find` on the result of a call | `f(a).split("/").join("-")` / `[a, b].join(".")` | `pipe(f, callProp("split", "/"), callProp("join", "-"))` |
| `riocuru/no-typeof` | Disallow comparing `typeof` with `"string"`, `"function"` and `"object"`, which have a riocuru predicate | `typeof x === "string"` / `(x) => typeof x !== "object"` | `isString(x)` / `not(isObject)` |
| [`riocuru/prefer-all`](skills/riocuru/references/prefer-all.md) | Build independent fields from one input or a zero-arg pipe stage with calls | `x => ({ x, hash: digest(x) })` / `pipe(() => ({ a: f(x), b }), g)` | `all({ x: identity, hash: digest })` / `pipe(all({ a: () => f(x), b }), g)` |
| [`riocuru/prefer-all-arguments`](skills/riocuru/references/prefer-all-arguments.md) | Derive arguments from one input | `x => f(x, g(x))` | `pipe(all({ x: identity, y: g }), f)` with `f({ x, y })` |
| [`riocuru/prefer-curried-function`](skills/riocuru/references/prefer-curried-function.md) | Configure fixed arguments before passing a stage or collection callback | `pipe(x => f(x, y))` / `pipe(({ a }) => f(a, y))` / `map(id => load({ ...config, id }))` / `all([x => run({ ...x, send })])` | `pipe(f(y))` / `pipe(get("a"), f(y))` / `map(load(config))` / `all([run(send)])` after currying |
| [`riocuru/prefer-curried-method`](skills/riocuru/references/prefer-curried-method.md) | Capture the receiver in a curried helper | `pipe(start, n => bytes.readUInt32BE(n))` | `pipe(start, readUInt32BE(bytes))` |
| [`riocuru/prefer-apply-to`](skills/riocuru/references/prefer-apply-to.md) | Pass a value to a received handler with `applyTo`, or call it with none | `handler => handler(x)` / `when(isFunction, (f) => f())` | `applyTo(x)` / `when(isFunction, applyTo())` |
| [`riocuru/prefer-constant-branch`](skills/riocuru/references/prefer-constant-branch.md) | Pass a constant branch of `switchCase`, `when`, or `unless` as the value itself (auto-fix) | `switchCase(isUp, () => "UP", () => "DOWN")` / `unless(Boolean, () => "")` | `switchCase(isUp, "UP", "DOWN")` / `unless(Boolean, "")` |
| [`riocuru/prefer-evolve`](skills/riocuru/references/prefer-evolve.md) | Update fields from their own value with `evolve`, riocuru 0.24.0 or later (warning, no autofix) | `assign({ name: pipe(get("name"), trim) })` | `evolve({ name: trim })` |
| [`riocuru/prefer-sum`](skills/riocuru/references/prefer-sum.md) | Add numeric values | `reduce((total, n) => total + n, 0)` | `sum` |
| [`riocuru/prefer-compact`](skills/riocuru/references/prefer-compact.md) | Remove falsy values | `pipe(labels, filter(Boolean))` | `pipe(labels, compact)` |
| [`riocuru/prefer-difference`](skills/riocuru/references/prefer-difference.md) | Remove values present in another collection | `pipe(tags, filterOut(isIn(hidden)))` | `pipe(tags, difference(hidden))` |
| [`riocuru/prefer-intersection`](skills/riocuru/references/prefer-intersection.md) | Keep values present in another collection | `pipe(tags, filter(isIn(allowed)))` | `pipe(tags, intersection(allowed))` |
| [`riocuru/prefer-excludes`](skills/riocuru/references/prefer-excludes.md) | Test whether a value is absent | `pipe(path, not(includes("..")))` | `pipe(path, excludes(".."))` |
| [`riocuru/prefer-none`](skills/riocuru/references/prefer-none.md) | Check that no item matches | `pipe(jobs, not(some(get("failed"))))` | `pipe(jobs, none(get("failed")))` |
| [`riocuru/prefer-clamp`](skills/riocuru/references/prefer-clamp.md) | Limit a number to an inclusive interval | `Math.min(100, Math.max(0, percent))` | `pipe(percent, clamp(0, 100))` |
| [`riocuru/prefer-sum-by`](skills/riocuru/references/prefer-sum-by.md) | Add selected numeric values | `pipe(orders, pluck("cents"), sum)` | `pipe(orders, sumBy(get("cents")))` |
| [`riocuru/prefer-chunk`](skills/riocuru/references/prefer-chunk.md) | Split a sequence into fixed-size batches | `Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(i * 2, (i + 1) * 2))` | `pipe(ids, chunk(2))` |
| [`riocuru/prefer-is-not-empty`](skills/riocuru/references/prefer-is-not-empty.md) | Check for a nonempty collection | `pipe(cart, not(isEmpty))` | `pipe(cart, isNotEmpty)` |
| [`riocuru/prefer-lines`](skills/riocuru/references/prefer-lines.md) | Split text into lines | `pipe(log, split(/\r?\n/))` | `pipe(log, lines)` |
| [`riocuru/prefer-range`](skills/riocuru/references/prefer-range.md) | Generate consecutive integer indices | `Array.from({ length: pageCount }, (_, index) => index)` | `pipe(pageCount, range(0))` |
| [`riocuru/prefer-min-max`](skills/riocuru/references/prefer-min-max.md) | Find the minimum or maximum of numeric values | `Math.min(...prices)` | `pipe(prices, min)` |
| [`riocuru/prefer-count`](skills/riocuru/references/prefer-count.md) | Count matching items | `pipe(orders, filter(get("paid")), size)` | `pipe(orders, count(get("paid")))` |
| [`riocuru/prefer-filter-map`](skills/riocuru/references/prefer-filter-map.md) | Keep truthy mapped results | `pipe(map(trim), filter(Boolean))` | `filterMap(trim)` |
| [`riocuru/prefer-map-keys`](skills/riocuru/references/prefer-map-keys.md) | Rename keys and keep values (warning) | `map.entries(([key, value]) => [lower(key), value])` | `mapKeys(lower)` |
| [`riocuru/prefer-last-slice`](skills/riocuru/references/prefer-last-slice.md) | Keep or remove a fixed suffix | `slice(-3)` / `slice(0, -2)` | `takeLast(3)` / `dropLast(2)` |
| [`riocuru/prefer-find`](skills/riocuru/references/prefer-find.md) | Take the first or last match | `pipe(filter(p), first)` / `pipe(filter(p), last)` | `find(p)` / `findLast(p)` |
| [`riocuru/prefer-pairwise`](skills/riocuru/references/prefer-pairwise.md) | Pair adjacent array items | `pipe(xs, slice(1), map((x, i) => [xs[i], x]))` | `pipe(xs, pairwise)` |
| [`riocuru/prefer-zip`](skills/riocuru/references/prefer-zip.md) | Pair arrays by index up to the shorter length (warning) | `xs.map((x, i) => [x, ys[i]])` | `pipe(ys, zip(xs))` |
| [`riocuru/prefer-find-index`](skills/riocuru/references/prefer-find-index.md) | Use `findIndex` or `findLastIndex` for an index, and `some` for a `findIndex` compared with `-1` | `xs.findIndex(p) !== -1` | `pipe(xs, some(p))` |
| [`riocuru/prefer-first-last`](skills/riocuru/references/prefer-first-last.md) | Select the first or last element with a named stage | `get(0)` / `callProp("at", -1)` | `first` / `last` |
| [`riocuru/prefer-get`](skills/riocuru/references/prefer-get.md) | Read a field with `get`, with its default, and merge adjacent `get` stages | `(x) => x.a.b` / `(x) => x.a ?? 1` / `pipe(get("a"), get("b"))` / `(x) => f(x.a)` | `get("a.b")` / `get("a", 1)` / `pipe(get("a"), f)` |
| [`riocuru/prefer-is-empty`](skills/riocuru/references/prefer-is-empty.md) | Test whether a collection is empty | `eq(size, 0)` / `gt(get("length"), 0)` / `eq(get("rows.length"), 0)` / `xs.length === 0` / `!xs.length` / `pipe(size, lt(0), Number)` | `isEmpty` / `isNotEmpty` / `pipe(get("rows"), isEmpty)` / `isEmpty(xs)` / `pipe(isNotEmpty, Number)` |
| [`riocuru/prefer-keys-values`](skills/riocuru/references/prefer-keys-values.md) | Read keys and values with riocuru | `Object.keys(o)` / `map(Object.values)` | `keys(o)` / `map(values)` |
| [`riocuru/prefer-obj-of`](skills/riocuru/references/prefer-obj-of.md) | Wrap a value in a single-key object with `objOf` | `x => ({ x })`, `x => fn({ x })` | `objOf("x")`, `pipe(objOf("x"), fn)` |
| `riocuru/prefer-reduce-right` | Prefer `reduceRight` over `.reduceRight(...)` or reversing before `reduce` | `xs.reduceRight(add, 0)` | `pipe(xs, reduceRight(add, 0))` |
| [`riocuru/prefer-set`](skills/riocuru/references/prefer-set.md) | Update one field with `set`: a nested update, or a literal | `assign({ order: pipe(get("order"), assign({ status: () => s })) })` | `set("order.status", () => s)` |
| [`riocuru/prefer-size`](skills/riocuru/references/prefer-size.md) | Use `size` to count a collection | `eq(get("length"), 1)` / `items => items.length` | `eq(size, 1)` / `size` |
| [`riocuru/prefer-sort-keys`](skills/riocuru/references/prefer-sort-keys.md) | Use `sortKeys` for alphabetical key order | `Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)))` | `pipe(row, sortKeys)` |
| [`riocuru/prefer-string`](skills/riocuru/references/prefer-string.md) | Convert a value to text with `String`; assert it first if it can be missing (no autofix) | `callProp("toString")` | `String` |
| [`riocuru/prefer-variadic-pipe`](skills/riocuru/references/prefer-variadic-pipe.md) | Pass stages, and the tests of `and` and `or`, as separate arguments | `pipe([f, g])` / `and([f, g])` | `pipe(f, g)` / `and(f, g)` |
| [`riocuru/prefer-when-unless`](skills/riocuru/references/prefer-when-unless.md) | Transform a value on one branch and pass it through on the other | `switchCase([isString, trim, identity])` | `when(isString, trim)` |

## Optional rule

`recommended` does not enable this rule. Lazy evaluation is only faster when a search stops early in a large collection, or when the callbacks are costly: on short lists, it is several times slower.

| Rule | Description | Bad | Good |
| --- | --- | --- | --- |
| [`riocuru/prefer-lazy`](skills/riocuru/references/prefer-lazy.md) | Consider lazy iteration before an early exit (no autofix) | `pipe(rows, map(f), find(p))` | `pipe(rows, lazy, map(f), find(p))` |

```js
export default [
  ...riocuru.configs.recommended,
  { rules: { "riocuru/prefer-lazy": "warn" } },
];
```

## riocuru

The rules check code written with [riocuru](https://github.com/grucloud/riocuru), which exports every helper by name from `"riocuru"`. They recognize its imports, `import { pipe, get } from "riocuru"`, and unbound names used in standalone examples. An import from any other package, `rubico` included, takes precedence.

- `switchCase` takes its cases as arguments, `switchCase(p, f, g)`, and `tryCatch` a third, `finalize`. Neither is an eager call.
- A comparison of two values returns a stage: `gt(a, b)` is a function, always truthy, and `gt(a, b)()` compares. `riocuru/no-strict-equality` says so.
- `all({ a: 1 })` returns a stage too, so `pipe(eq(a, b), f)` composes.

## Calling conventions

riocuru takes variadic stages only: `pipe(f, g)`, not `pipe([f, g])`, and `and(f, g)`, not `and([f, g])`. `riocuru/prefer-variadic-pipe` reports a stage array and an array of tests.

Use `pipe(rows, map(f))` to run a stage. Both `map(f)` and `pipe(map(f))` define reusable stages. The eager-call rule distinguishes configuration such as `get("port", 80)`, `map.pool(4, f)` and `tryCatch(read, recover, finalize)` from calls with data. Where overloads are ambiguous, linting uses the visible argument shapes. For example, `get(record, path)` may need manual review.

The combinator checks skip unrelated local bindings. The collection rule cannot establish purity for arbitrary external callbacks. Keep separate stages whenever the callback needs its index, the original collection, or a particular execution order.

## License

MIT
