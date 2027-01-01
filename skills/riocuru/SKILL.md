---
name: riocuru
description: Write or review JavaScript built with riocuru pipelines (pipe, all, assign, switchCase, tryCatch, map, filter, get, when). Use for any code that imports riocuru, in any repo.
---

# riocuru pipelines

Apply this style across the entire repo — library modules, examples, helpers, and tests. Enforce it automatically with `eslint-plugin-riocuru`:

```js
// eslint.config.js
import riocuru from "eslint-plugin-riocuru";

export default [...riocuru.configs.recommended];
```

## Rule quick reference

| ESLint rule | Bad | Good |
| --- | --- | --- |
| [`riocuru/no-bare-console-stage`](references/no-bare-console-stage.md) | `pipe(a, (b) => console.log(b), f)` | `pipe(a, tap((b) => console.log(b)), f)` |
| [`riocuru/no-block-arrow`](references/no-block-arrow.md) | `(a) => { const b = f(a); return g(b); }` | `pipe(f, g)` |
| [`riocuru/no-class`](references/no-class.md) | `class Encoder { encode(x) { return g(f(x)); } }` | `const encode = pipe(f, g);` |
| [`riocuru/no-function-declaration`](references/no-function-declaration.md) | `function h(x) { return g(f(x)); }` | `const h = pipe(f, g);` |
| [`riocuru/no-callprop-collection`](references/no-callprop-collection.md) | `callProp("map", f)` | `map(f)` |
| [`riocuru/no-callprop-method`](references/no-callprop-method.md) | `callProp("split", ":")` / `callProp("trim")` | `split(":")` / `trim` |
| [`riocuru/no-nested-curried-call`](references/no-nested-curried-call.md) | `f(a)(g(x))` / `(x) => f(a)({ b: x })` | `pipe(x, g, f(a))` / `pipe(all({ b: identity }), f(a))` |
| [`riocuru/no-compose-data`](references/no-compose-data.md) | `compose(map(f), filter(p))` | `pipe(filter(p), map(f))` |
| [`riocuru/no-computed-callprop-argument`](references/no-computed-callprop-argument.md) | `pipe(obj, callProp("send", f(a)))` | `pipe(a, f, send(obj))` |
| [`riocuru/no-computed-method-argument`](references/no-computed-method-argument.md) | `(r) => r.send(f(a))` | `pipe(all({ r: identity, b: () => f(a) }), ({ r, b }) => r.send(b))` |
| [`riocuru/no-consecutive-collection-stages`](references/no-consecutive-collection-stages.md) | `[map(f), map(g)]` / `[map(f), flatMap(g)]` / `[filter(f), filter(g)]` | `map(pipe(f, g))` / `flatMap(pipe(f, g))` / `filter(and(f, g))` |
| [`riocuru/no-data-last-combinator`](references/no-data-last-combinator.md) | `switchCase(f, g, h)(a)` | `pipe(a, switchCase(f, g, h))` |
| [`riocuru/no-destructure-call`](references/no-destructure-call.md) | `({ a }) => f(a)` / `({ a }) => f(a.b)` | `pipe(get("a"), f)` / `pipe(get("a.b"), f)` |
| [`riocuru/no-destructure-pipe-wrapper`](references/no-destructure-pipe-wrapper.md) | `({ a }) => pipe(a, f)` | `pipe(get("a"), f)` |
| [`riocuru/no-destructure-rebuild`](references/no-destructure-rebuild.md) | `({ a, b, c }) => pipe(a, () => ({ a, b, c: c + 1 }), f)` | `(state) => pipe(state, set("c", state.c + 1), f)` |
| [`riocuru/no-dynamic-bracket-lookup`](references/no-dynamic-bracket-lookup.md) | `(b) => a[b]` / `(a) => a[b]` | `(b) => pipe(a, get([b]))` / `get([b])` |
| [`riocuru/no-eager-combinator`](references/no-eager-combinator.md) | `map(rows, f)` | `pipe(rows, map(f))` |
| [`riocuru/no-eager-computed-pipe`](references/no-eager-computed-pipe.md) | `pipe(f(a), g)` / `pipe(a.b, f)` | `pipe(a, f, g)` / `pipe(a, get("b"), f)` |
| [`riocuru/no-eager-function-pipe`](references/no-eager-function-pipe.md) | `pipe(f, [g])` | `pipe(f, g)()` / `g(f)` |
| [`riocuru/no-empty-defaults-deep`](references/no-empty-defaults-deep.md) | `pipe(f, defaultsDeep({}), g)` | `pipe(f, g)` |
| [`riocuru/no-filter-not`](references/no-filter-not.md) | `filter(not(f))`, `filter.deep(not(f))` | `filterOut(f)`, `filterOut.deep(f)` |
| [`riocuru/no-imperative-control-flow`](references/no-imperative-control-flow.md) | `async x => g(await f(x))` | `pipe(f, g)` |
| [`riocuru/no-incompatible-lazy`](references/no-incompatible-lazy.md) | `pipe(rows, lazy, take(5), size)` | `pipe(rows, lazy, take(5), Array.from, size)` |
| [`riocuru/no-inline-call-argument`](references/no-inline-call-argument.md) | `pipe(() => read(4))`<br>`pipe(() => parseArgs({ allowPositionals: true }), main)()`<br>`pipe(id => JSON.stringify({ id }))` | `pipe(() => 4, read)`<br>`pipe({ allowPositionals: true }, parseArgs, main)`<br>`pipe(id => ({ id }), JSON.stringify)` |
| [`riocuru/no-inline-config-call`](references/no-inline-config-call.md) | `f({ … })("x")` / `f({ … })(x)`, with the object over several lines | `pipe({ … }, f, applyTo("x"))` / `pipe(x, f({ … }))` |
| [`riocuru/no-inline-negation`](references/no-inline-negation.md) | `() => !a` | `not(() => a)` |
| [`riocuru/no-logical-operators`](references/no-logical-operators.md) | `x => f(x) && g(x)` / `x => f(x) \|\| g(x)` | `and(f, g)` / `or(f, g)` |
| [`riocuru/no-manual-includes`](references/no-manual-includes.md) | `(x) => list.includes(x)` | `isIn(list)` |
| [`riocuru/no-manual-omit`](references/no-manual-omit.md) | `({ id, ...row }) => row` | `omit(["id"])` |
| [`riocuru/no-manual-pick`](references/no-manual-pick.md) | `({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle })` | `all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl })` |
| [`riocuru/no-manual-spread-assign`](references/no-manual-spread-assign.md) | `x => ({ ...x, status: "sent" })` | `assign({ status: "sent" })` |
| [`riocuru/no-map-get`](references/no-map-get.md) | `map(get("a"))` | `pluck("a")` |
| [`riocuru/no-map-tap`](references/no-map-tap.md) | `map(tap(f))` | `forEach(f)` |
| [`riocuru/no-method-chain`](references/no-method-chain.md) | `f(a).split("/").join("-")` / `[a, b].join(".")` | `pipe(a, f, callProp("split", "/"), callProp("join", "-"))` |
| [`riocuru/no-method-wrapper`](references/no-method-wrapper.md) | `p => eq(p.get("Version"), "2011-06-15")` | `eq(callProp("get", "Version"), "2011-06-15")` |
| [`riocuru/no-multi-arg-callback`](references/no-multi-arg-callback.md) | `map(parseInt)` / `map(fetch)` | `map(Number)` / `map((url) => fetch(url))` |
| [`riocuru/no-multiple-params`](references/no-multiple-params.md) | `const readField = (bytes, cursor) => pipe(a, f)` | `const readField = ({ bytes, cursor }) => pipe(a, f)` |
| [`riocuru/no-mutable-binding`](references/no-mutable-binding.md) | `let a = f(x); a = g(a);` | `const a = pipe(x, f, g);` |
| [`riocuru/no-nested-call-arrow`](references/no-nested-call-arrow.md) | `(a) => g(f(a))` | `pipe(f, g)` |
| [`riocuru/no-obj-of-assign`](references/no-obj-of-assign.md) | `pipe(objOf("x"), assign({ y }))` | `pipe(all({ x: identity, y }))` |
| [`riocuru/no-object-assign-mutation`](references/no-object-assign-mutation.md) | `Object.assign(a, { b })` | `pipe(a, assign({ b: () => b }))` |
| [`riocuru/no-assign-state-mutation`](references/no-assign-state-mutation.md) | `assign({ f: (s) => () => { s.a = 1; } })` | `assign({ f: ({ session }) => () => { session.a = 1; } })` |
| [`riocuru/no-copy-spread`](references/no-copy-spread.md) | `(a) => ({ ...f(a) })` | `f` |
| [`riocuru/no-passthrough-wrapper`](references/no-passthrough-wrapper.md) | `(a) => f(a)` / `(a) => a` / `tap(x => console.log(x))` | `f` / `identity` / `tap(console.log)` |
| [`riocuru/no-finally`](references/no-finally.md) | `pipe(a, f).finally(clean)` | `pipe(a, tryCatch(f, undefined, clean))` |
| [`riocuru/no-pipe-chain`](references/no-pipe-chain.md) | `f(a).then(g)` / `f(a).catch(g)` | `pipe(a, f, g)` / `pipe(a, tryCatch(f, g))` |
| [`riocuru/no-pipe-in-binary`](references/no-pipe-in-binary.md) | `acc.n + pipe(x, f)` | compute in `all`/`assign`, then `acc.n + delta` |
| [`riocuru/no-redundant-pipe-forward`](references/no-redundant-pipe-forward.md) | `(a) => pipe(a, f, g)` | `pipe(f, g)` |
| [`riocuru/no-redundant-promise-all`](references/no-redundant-promise-all.md) | `pipe(ids, map(load), rows => Promise.all(rows))` | `pipe(ids, map(load))` |
| [`riocuru/no-selector-param`](references/no-selector-param.md) | `(f) => pipe(f, g)` | `pipe(get("a"), g)` |
| [`riocuru/no-simple-transform`](references/no-simple-transform.md) | `transform(Transducer.map(f), [])` | `map(f)` / `flatMap(f)` |
| [`riocuru/no-spread-accumulator`](references/no-spread-accumulator.md) | `reduce((acc, x) => [...acc, f(x)], [])` | `map(f)` |
| [`riocuru/no-strict-equality`](references/no-strict-equality.md) | `x => f(x) === b` / `x => f(x) <= b` | `eq(f, b)` / `lte(f, b)` |
| [`riocuru/no-template-prepend-append`](references/no-template-prepend-append.md) | `(b) => "a" + b` / ``(a) => `${a}b` `` | `prepend("a")` / `append("b")` |
| [`riocuru/no-string-concat`](references/no-string-concat.md) | `(a) => ", operations." + a + ".token"` | ``(a) => `, operations.${a}.token` `` |
| [`riocuru/no-call-in-template`](references/no-call-in-template.md) | ``(name) => `token:${JSON.stringify(name)},` `` | ``pipe(JSON.stringify, (json) => `token:${json},`)`` |
| [`riocuru/no-switchcase-thunks`](references/no-switchcase-thunks.md) | `({ x }) => switchCase(() => p(x), () => f(x), () => g(x))()` | `pipe(get("x"), switchCase(p, f, g))` |
| [`riocuru/no-switchcase-without-default`](references/no-switchcase-without-default.md) | `switchCase(p, f)` | `switchCase(p, f, undefined)` |
| [`riocuru/no-duplicate-switchcase-call`](references/no-duplicate-switchcase-call.md) | `switchCase(() => flag, f(a), f(b))` | compute arg, call `f` once |
| [`riocuru/no-sync`](references/no-sync.md) | `fSync(a)` | `f(a)` |
| [`riocuru/no-ternary`](references/no-ternary.md) | `f(a) ? a : b` | `unless(f, () => b)` |
| [`riocuru/no-transducer-pipe`](references/no-transducer-pipe.md) | `pipe(Transducer.map(f), Transducer.filter(p))` | `compose(Transducer.map(f), Transducer.filter(p))` |
| [`riocuru/no-unnecessary-lazy`](references/no-unnecessary-lazy.md) | `pipe(rows, lazy, map(f), Array.from)` | `pipe(rows, map(f))` |
| [`riocuru/no-typeof`](references/no-typeof.md) | `typeof a === "string"` / `(a) => typeof a !== "object"` | `isString(a)` / `not(isObject)` |
| [`riocuru/prefer-all`](references/prefer-all.md) | `x => ({ x, hash: digest(x) })` | `all({ x: identity, hash: digest })` |
| [`riocuru/prefer-all-arguments`](references/prefer-all-arguments.md) | `x => f(x, g(x))` | `pipe(all({ x: identity, y: g }), f)` with `f({ x, y })` |
| [`riocuru/prefer-curried-function`](references/prefer-curried-function.md) | `pipe(x => f(x, y))` / `pipe(({ a }) => f(a, y))` / `map(id => load({ ...config, id }))` / `all([x => run({ ...x, send })])` | `pipe(f(y))` / `pipe(get("a"), f(y))` / `map(load(config))` / `all([run(send)])` after currying |
| [`riocuru/prefer-curried-method`](references/prefer-curried-method.md) | `pipe(start, n => bytes.readUInt32BE(n))` | `pipe(start, readUInt32BE(bytes))` |
| [`riocuru/prefer-apply-to`](references/prefer-apply-to.md) | `handler => handler(x)` / `(f) => f()` | `applyTo(x)` / `applyTo()` |
| [`riocuru/prefer-constant-branch`](references/prefer-constant-branch.md) | `switchCase(f, () => "a", () => "b")` / `unless(Boolean, () => "")` | `switchCase(f, "a", "b")` / `unless(Boolean, "")` |
| [`riocuru/prefer-evolve`](references/prefer-evolve.md) | `assign({ a: pipe(get("a"), f) })` | `evolve({ a: f })` |
| [`riocuru/prefer-sum`](references/prefer-sum.md) | `reduce((total, n) => total + n, 0)` | `sum` |
| [`riocuru/prefer-filter-map`](references/prefer-filter-map.md) | `pipe(map(trim), filter(Boolean))` | `filterMap(trim)` |
| [`riocuru/prefer-map-keys`](references/prefer-map-keys.md) | `map.entries(([key, value]) => [lower(key), value])` | `mapKeys(lower)` |
| [`riocuru/prefer-last-slice`](references/prefer-last-slice.md) | `slice(-3)` / `slice(0, -2)` | `takeLast(3)` / `dropLast(2)` |
| [`riocuru/prefer-find`](references/prefer-find.md) | `pipe(filter(p), first)` / `pipe(filter(p), last)` | `find(p)` / `findLast(p)` |
| [`riocuru/prefer-pairwise`](references/prefer-pairwise.md) | `pipe(xs, slice(1), map((x, i) => [xs[i], x]))` | `pipe(xs, pairwise)` |
| [`riocuru/prefer-zip`](references/prefer-zip.md) | `xs.map((x, i) => [x, ys[i]])` | `pipe(ys, zip(xs))` |
| [`riocuru/prefer-find-index`](references/prefer-find-index.md) | `pipe(findIndex(p), lte(0))` / `callProp("findIndex", p)` | `some(p)` / `findIndex(p)` |
| [`riocuru/prefer-first-last`](references/prefer-first-last.md) | `get(0)`, `callProp("at", -1)` | `first`, `last` |
| [`riocuru/prefer-get`](references/prefer-get.md) | `(x) => x.a.b` / `(x) => x.a ?? 1` / `pipe(get("a"), get("b"))` / `(x) => f(x.a)` | `get("a.b")` / `get("a", 1)` / `pipe(get("a"), f)` |
| [`riocuru/prefer-is-empty`](references/prefer-is-empty.md) | `eq(size, 0)` / `gt(get("length"), 0)` / `eq(get("rows.length"), 0)` / `xs.length === 0` / `!xs.length` / `pipe(size, lt(0), Number)` | `isEmpty` / `not(isEmpty)` / `pipe(get("rows"), isEmpty)` / `isEmpty(xs)` / `pipe(not(isEmpty), Number)` |
| [`riocuru/prefer-keys-values`](references/prefer-keys-values.md) | `Object.keys(o)` / `map(Object.values)` | `keys(o)` / `map(values)` |
| [`riocuru/prefer-obj-of`](references/prefer-obj-of.md) | `x => ({ x })`, `x => fn({ x })` | `objOf("x")`, `pipe(objOf("x"), fn)` |
| [`riocuru/prefer-set`](references/prefer-set.md) | `assign({ a: pipe(get("a"), assign({ b: () => c })) })` / `assign({ b: () => "x" })` | `set("a.b", () => c)` / `set("b", "x")` |
| [`riocuru/prefer-size`](references/prefer-size.md) | `eq(get("length"), 1)`, `items => items.length` | `eq(size, 1)`, `size` |
| [`riocuru/prefer-sort-keys`](references/prefer-sort-keys.md) | `Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)))` | `pipe(row, sortKeys)` |
| [`riocuru/prefer-string`](references/prefer-string.md) | `callProp("toString")` | `String` |
| [`riocuru/prefer-variadic-pipe`](references/prefer-variadic-pipe.md) | `pipe([f, g])` / `pipe(data, [f, g])` / `and([f, g])` | `pipe(f, g)` / `pipe(data, f, g)` / `and(f, g)` |
| [`riocuru/prefer-when-unless`](references/prefer-when-unless.md) | `switchCase(f, g, identity)` / `switchCase(f, identity, g)` | `when(f, g)` / `unless(f, g)` |

## 1. DATA FIRST

**Pass stages as separate arguments ([`riocuru/prefer-variadic-pipe`](references/prefer-variadic-pipe.md)).** `pipe(f, g)` composes functions and `pipe(data, f, g)` runs immediately for non-function data. `pipe`, `compose`, `switchCase`, `and` and `or` throw on an array of stages, cases or tests. Arrays that represent data, paths or configuration stay arrays.

**Only `pipe` takes eager data.** See [`riocuru/no-eager-combinator`](references/no-eager-combinator.md). Pass the raw input to `pipe` and configure the other combinators as stages. Keep the pipeline even for one operation so you can insert a `tap`, set a breakpoint in its callback, or add a stage without rewriting the call.

- **Execute now.** Bad: `map(rows, f)` or `map(f)(rows)` → Good: `pipe(rows, map(f))`
- **Define a reusable stage.** Configure the stages without data, name the result after what it returns, and place it in any pipeline:

  ```js
  const activeEmails = pipe(filter(get("active")), pluck("email"));

  pipe(users, activeEmails, sendNewsletter);
  pipe(team, get("members"), activeEmails, notifyAll);
  ```

  One configured combinator is already a stage: `const emails = pluck("email")`.

- **Raw input first (`riocuru/no-eager-computed-pipe`)** ([details](references/no-eager-computed-pipe.md)): start eager `pipe` from the raw value (`a`), not a computed call, constructor, arithmetic expression, template interpolation, indexed lookup, member access, `undefined`, or an object with computed fields. Exempts `Promise.resolve(a)`, `process.env`, and `process.argv`.
  - Bad: `pipe(f(a), g)` → Good: `pipe(a, f, g)`
  - Bad: `pipe(a.b, f)` → Good: `pipe(a, get("b"), f)`
  - Bad: `pipe(a[b], f)` → Good: `pipe(a, get([b]), f)`. Keep `callProp("at", b)` for a negative index counted from the end.
  - Bad: ``pipe(`${a}b`, f)`` → Good: `pipe(a, append("b"), f)`
  - Bad: `pipe({ b: f(a) }, g)` → Good: `pipe(a, all({ b: f }), g)`
  - Bad: `pipe(undefined, f, g)` → Good: `pipe(f, g)()`
- **`pipe` for data, `compose` for wrappers ([`riocuru/no-compose-data`](references/no-compose-data.md)):** `compose(f, g)` is `pipe(g, f)`. Keep `compose` to stack functions that take a handler and return one, such as `const adminJson = compose(admin, withBody)`.
  - Bad: `compose(map(f), filter(p))` → Good: `pipe(filter(p), map(f))`
  - Bad: `compose(x, f, g)` or `compose(f, g, x)` → Good: `pipe(x, g, f)`
- **No function as eager pipe input (`riocuru/no-eager-function-pipe`)** ([details](references/no-eager-function-pipe.md)): riocuru throws on `pipe(f, [g])`, a form written to run `f` then `g`, or to pass `f` to `g`.
  - Bad: `pipe(f, [g])` → Good: `pipe(f, g)()` (to run `f()` then `g`) or `g(f)` (to pass the function `f` itself into `g`)
- **Data-first combinators (`riocuru/no-data-last-combinator`):** feed data through `pipe` instead of `combinator(cfg)(a)`. Zero-arg `pipe(f, g)()` is allowed.
  - Bad: `switchCase(f, g, h)(a)` → Good: `pipe(a, switchCase(f, g, h))`
  - Bad: `filter(f)(a)` → Good: `pipe(a, filter(f))`
- **No nested curried calls ([`riocuru/no-nested-curried-call`](references/no-nested-curried-call.md)):** pipe the result of a call, or an object built from the input, into a configured function: `pipe(all({ status: 200, body: identity }), sendJson(res))`, not `(body) => sendJson(res)({ status: 200, body })`.
  - Bad: `respond(res, 500)(errorXml(error))` → Good: `pipe(error, errorXml, respond(res, 500))`
- **No nested call arrows (`riocuru/no-nested-call-arrow`):** write stages left-to-right instead of inside-out `g(f(a))`. Keep the arrow when the `const f` or `const g` is defined further down.
  - Bad: `(a) => g(f(a))` → Good: `pipe(f, g)`
- **No destructure-and-call (`riocuru/no-destructure-call`):** extract with `get` and pipe directly into `f`.
  - Bad: `({ a }) => f(a)` → Good: `pipe(get("a"), f)`
  - Bad: `({ a }) => f(a.b)` → Good: `pipe(get("a.b"), f)`
- **No destructure-and-pipe (`riocuru/no-destructure-pipe-wrapper`):** unless a stage closes over `a`, compose `get("a")` directly.
- **No destructure-and-rebuild (`riocuru/no-destructure-rebuild`):** keep a parameter as one object and update fields with `set`/`assign` instead of rebuilding all destructured keys in a nested stage.
  - Bad: `({ a }) => pipe(a, f, g)` → Good: `pipe(get("a"), f, g)`
- **No redundant pipe forwarding (`riocuru/no-redundant-pipe-forward`):** return `pipe(...)` directly when stages do not close over the parameter or recurse on it.
  - Bad: `(a) => pipe(a, f, g)` → Good: `pipe(f, g)`
  - Bad: `({ a, b }) => pipe({ a, b }, f, g)` → Good: `pipe(f, g)`

## 2. Function design & currying

- **Separate config from piped data:** curry fixed configuration `c` first so every function returns a unary stage over the changing piped data `a` and drops directly into `pipe`, `assign`, `all`, or `map` without a repacking wrapper lambda:
  - Formal (`c` = config, `a` = piped data, `f`, `g` = stages):
    - Bad: `const h = ({ c, a }) => f(c, a);` called as `pipe(a, (x) => h({ c, a: x }), g);`
    - Good: `const h = ({ c }) => (a) => f(c, a);` called as `pipe(a, h({ c }), g);`
  - `joinIn` (fixed file name vs. piped directory):
    - Bad: `const joinPath = (dir, file) => join(dir, file);` called as `assign({ path: ({ dir }) => joinPath(dir, "account.json") });`
    - Good: `const joinIn = (file) => (dir) => join(dir, file);` called as `assign({ path: pipe(get("dir"), joinIn("account.json")) });`
- **Single parameter or options object ([`riocuru/no-multiple-params`](references/no-multiple-params.md)):** prefer `(a) => ...` or `({ a, b }) => ...` over positional `(a, b) => ...`, and take dependencies as parameters rather than reading module globals. Curried outer functions such as `(a, b) => ({ c, d }) => pipe(...)` and positional callbacks passed to calls are allowed, also a named function used only as the callback of `reduce`, `reduceRight` or `scan`, or as the recovery of `tryCatch`.
- **No selector parameters (`riocuru/no-selector-param`):** take the value directly and let the caller compose `pipe(get("a"), g)`.
  - Bad: `const f = (g) => pipe(g, h); const run = f(get("a"));` → Good: `const run = pipe(get("a"), h);`
- **Function wrappers take an options object:** pass a wrapped handler inside the options object rather than data-last currying `f(a)(g)`.
  - Bad: `f(a)(g)` → Good: `f({ a, handler: g })` (or `f(g)` when nothing else is configured)
- **Classes ([`riocuru/no-class`](references/no-class.md)).** Use functions and pipelines for transformations. When operations share configuration, return a plain object of functions from a factory. Avoid class declarations and class expressions.
- **Function declarations ([`riocuru/no-function-declaration`](references/no-function-declaration.md)).** Define transformations as named `const` pipelines or expression-bodied arrows. Move initialization above its first use. Preserve receiver binding for methods. Generators (`function*`) are allowed, since an arrow cannot `yield`.
- **Single-expression arrows (`riocuru/no-block-arrow`):** Use expression bodies for every arrow. A block of expression statements run for their effects, such as `tap(() => { assert(a); logger.debug(a); })`, is allowed, and so is a single `throw`. For factories, [extract shared setup](references/no-block-arrow.md#database-factories) into a stage that runs once per resource.
  - Bad: `(a) => { const b = f(a); return g(b); }` → Good: `pipe(f, g)`

## 3. Immutability & objects

- **No `let` or `var` (`riocuru/no-mutable-binding`):** declare with `const` and carry state forward via `pipe`, `assign`, and `all`.
  - Bad: `let a = f(x); a = g(a);` → Good: `const a = pipe(x, f, g);`
- **No in-place mutation (`riocuru/no-object-assign-mutation`):** derive updated objects with `assign({ ... })`. Reserve `Object.assign` strictly for attaching metadata to `new Error(a)`.
  - Bad: `Object.assign(a, { b })` → Good: `pipe(a, assign({ b: () => b }))`
  - Allowed: `Object.assign(new Error(a), { status: b })`
- **Shared state in a nested object ([`riocuru/no-assign-state-mutation`](references/no-assign-state-mutation.md)):** `assign` returns a copy. A value set later, such as a token set by `start`, goes in one nested object that all the copies share.
  - Bad: `assign({ start: (state) => () => { state.token = a; } })` → Good: `assign({ start: ({ session }) => () => { session.token = a; } })`
- **Getters do not survive a copy ([`riocuru/no-copy-spread`](references/no-copy-spread.md)):** a spread, `Object.assign` and `assign` store the current value of a getter. Return the object itself.
- **Omit fields ([`riocuru/no-manual-omit`](references/no-manual-omit.md)).** Replace `({ id, createdAt, ...row }) => row` with `omit(["id", "createdAt"])` or `omit("id", "createdAt")` for plain records. Check that copying nested values is acceptable. Pass data through `pipe(row, omit("id", "createdAt"))`.
- **Pick keys declaratively ([`riocuru/no-manual-pick`](references/no-manual-pick.md)).** When the output needs only selected fields and one extra value, use one `all` stage with a getter for each selected field. Use `pick` alone for a pure selection.
  - Bad: `x => ({ id: x.id, team })` → Good: `all({ id: get("id"), team })`
  - Bad: `({ a, b }) => ({ a, b })` → Good: `pick(["a", "b"])`
  - Bad: `(x) => ({ a: x.a, b: x.b })` / `all({ a: get("a"), b: get("b") })` → Good: `pick(["a", "b"])`. `pick` leaves out a missing key, where these set it to `undefined`.
- **Update the full input ([`riocuru/no-manual-spread-assign`](references/no-manual-spread-assign.md)).** Use `assign` for an input spread or a `() => ({ ...obj, ... })` stage inside `pipe` followed by field updates. Keep per-item computations inside resolvers.
  - Bad: `request => ({ ...request, MessageBody: "Hello" })` → Good: `assign({ MessageBody: "Hello" })`
  - Bad: `({ a, ...b }) => ({ ...b, a: f(a) })` → Good: `assign({ a: pipe(get("a"), f) })`

## 4. Stages & lookups

- **Drop redundant wrappers (`riocuru/no-passthrough-wrapper`):** pass functions directly when extra arguments are harmless. Keep `map(x => parseInt(x))` to discard the index, `(a) => b.f(a)` when `this` binding matters, `(a) => f(a)` when the `const f` is defined further down, and `() => f()` when discarding the stage input. The first stage of `pipe(...)()` gets no input, so pass it directly there, and start the pipe with a constant it was called with. Stages that already ignore their input (`eq(a, b)` with two values, `pipe(() => x, ...)`) need no `() => ...()` wrapper.
  - Bad: `pipe(() => createServer(), listen)()` → Good: `pipe(createServer, listen)()`
  - Bad: `pipe(() => randomBytes(9), hex)()` → Good: `pipe(9, randomBytes, hex)`
  - Bad: `(a) => a` → Good: `identity`
  - Bad: `(a) => f(a)` → Good: `f`
  - Bad: `pipe(a, (b) => Array.from(b))` → Good: `pipe(a, Array.from)`, for the functions of `JSON`, `Math`, `Object`, `Array`, `Number`, `String` and `Buffer`
- **Method calls on the piped value ([`riocuru/no-method-wrapper`](references/no-method-wrapper.md)).** Use the matching Riocuru stage directly. Replace `xs => xs.slice(1)` with `slice(1)` and `text => text.trim()` with `trim`. Use `callProp` for other methods.
- **Configure fixed arguments first ([`riocuru/prefer-curried-function`](references/prefer-curried-function.md)).** Replace `path => readFile(path, "utf8")` in a pipeline with `readWithEncoding("utf8")`, where `const readWithEncoding = encoding => path => readFile(path, encoding)`.
- **Capture the receiver ([`riocuru/prefer-curried-method`](references/prefer-curried-method.md)).** When the pipeline supplies a method argument, capture the receiver and fixed arguments first. Define `const writeHead = (res, code) => headers => res.writeHead(code, headers)` and pass `writeHead(res, 200)` as the stage.
  - Bad: `(a) => a.f(b)` → Good: `callProp("f", b)`
  - In `eq`, `gt`, `gte`, `lt` and `lte`, keep the helper or `callProp` on the same side as the original method call when the other operand is a fixed value. See the [comparison examples](references/no-method-wrapper.md#comparisons).
  - Bad: `p => eq(p.get("DryRun"), "true")` → Good: `eq(callProp("get", "DryRun"), "true")`
- **Resolve method arguments first ([`riocuru/no-computed-callprop-argument`](references/no-computed-callprop-argument.md)).** Keep simple arithmetic such as `offset + 1` and `-suffix.length` inline, and templates or `RegExp`s built from values such as `` `efs://${config.region}.` ``. Move calls into preceding stages, including calls nested in arithmetic, options or arrays. When the pipeline supplies a method argument, capture the receiver in a named stage such as `const end = (res) => (body) => res.end(body)`. When the pipeline supplies the receiver instead, compute the argument in a stage too, gathered with `all`, rather than inside `(client) => client.deleteBlob(getBlobName(name))`: there it cannot be tapped ([`riocuru/no-computed-method-argument`](references/no-computed-method-argument.md)).
  - Bad: `pipe(res, callProp("end", serialize(body)))` → Good: `pipe(body, serialize, end(res))`
- **Chained transform methods (`riocuru/no-method-chain`):** replace chained string/array transform methods (`split`, `join`, `slice`, `trim`, `toLowerCase`, `toUpperCase`, `replace`, `replaceAll`, `startsWith`, `endsWith`, `at`, `reverse`, `sort`) on calls or array literals with `pipe(..., callProp(...))`. Replace a collection method (`map`, `filter`, `flatMap`, `forEach`, `find`, `findIndex`, `some`, `every`, `reduce`, `reduceRight`) on the result of a call with the riocuru function: `pipe(data, Object.entries, find(test))`.
  - Bad: `f(a).split("/").join("-")` / `[a, b].join(".")` → Good: `pipe(a, f, callProp("split", "/"), callProp("join", "-"))` / `pipe(() => [a, b], callProp("join", "."))()`
- **Dynamic key lookup (`riocuru/no-dynamic-bracket-lookup`):** read variable keys with `get([k])` rather than `a[b]` inside a lambda.
  - Bad: `(b) => a[b]` → Good: `(b) => pipe(a, get([b]))`
  - Bad: `(a) => a[b]` → Good: `get([b])`
- **Prefix and suffix strings (`riocuru/no-template-prepend-append`):**
  - Bad: ``(b) => `a${b}` `` → Good: `prepend("a")`
  - Bad: ``(a) => `${a}b` `` → Good: `append("b")`
  - For string concatenation, replace `digest => "SHA256:" + digest` with `prepend("SHA256:")` and `dir => dir + "/agent"` with `append("/agent")`. Preserve arithmetic such as `n => n + 1`.
  - A fixed part computed at each call stays in a template: `prepend` would compute it once, when the stage is built. Gather the values first: `` pipe(all({ accountId: () => config.accountId(), id: identity }), ({ accountId, id }) => `${accountId}:${id}`) ``. See [the guide](references/no-template-prepend-append.md#a-part-computed-at-each-call).
- **Plain objects from entry iterables:** convert `URLSearchParams`, `Headers`, `FormData`, or `Map` with `Object.fromEntries` at the start of `pipe` before `get` or `assign`.

## 5. Collections

- **Pluck one field (`riocuru/no-map-get`):**
  - Bad: `map(get("a"))` → Good: `pluck("a")`
- **Side effects per item (`riocuru/no-map-tap`):**
  - Bad: `map(tap(f))` → Good: `forEach(f)`
- **Use the collection combinators (`riocuru/no-callprop-collection`):** use `map`, `filter`, `every`, `some`, `forEach`, `flatMap`, `reduce` directly instead of `callProp(...)`.
- **Use string and sequence helpers (`riocuru/no-callprop-method`):** use `at`, `endsWith`, `flatten`, `includes`, `indexOf`, `join`, `match`, `matchAll`, `replace`, `replaceAll`, `reverse`, `slice`, `sort`, `split`, `startsWith`, `toLowerCase`, `toUpperCase`, `trim` directly instead of `callProp(...)`. Use `sort()` or `sort(compare)` only when a sorted copy is appropriate.
  - Bad: `callProp("map", f)` → Good: `map(f)`
- **Fuse safe adjacent collection stages (`riocuru/no-consecutive-collection-stages`):** combine only pure unary callbacks. Keep separate stages when callbacks use the index or collection, or when execution order matters. Leave stages separated by `tap(...)` or `[map(f), filter(g)]` untouched (`map` + `filter` returns `f(x)`, while `filter(pipe(f, g))` returns `x`).
  - Bad: `[map(f), map(g)]` → Good: `[map(pipe(f, g))]`
  - Bad: `[filter(f), filter(g)]` → Good: `[filter(and(f, g))]`
  - Bad: `[map(f), some(g)]` → Good: `[some(pipe(f, g))]`
  - Bad: `[map(f), every(g)]` → Good: `[every(pipe(f, g))]`
- **Matching items ([`riocuru/prefer-find`](references/prefer-find.md)).** Use `find(p)` for the first match and `findLast(p)` for the last. Reverse search runs predicates from right to left and stops on a match.
- **Pairing items.** Use [`pairwise`](references/prefer-pairwise.md) for consecutive items of one array. Use [`pipe(right, zip(left))`](references/prefer-zip.md) for pairs from two arrays when stopping at the shorter length is intended.
- **Index or match ([`riocuru/prefer-find-index`](references/prefer-find-index.md)).** Use `findIndex(p)` or `findLastIndex(p)` for the first or last matching index. To test whether an item matches, use `some(p)`, not `findIndex(p)` compared with `-1`.
- **First and last elements ([`riocuru/prefer-first-last`](references/prefer-first-last.md)).** Use `first` and `last`: `pipe(get("authConfig.admins"), first)` for the first configured admin. Preserve explicit defaults and named property paths.
- **Field reads ([`riocuru/prefer-get`](references/prefer-get.md)).** Read a field with `get("a.b")`, not `(x) => x.a.b`, `(x) => x?.a?.b` or `({ a: { b } }) => b`, read then call with `pipe(get("a"), f)`, not `(x) => f(x.a)`, and merge adjacent `get` stages into one path. `get("a", fallback)` replaces `undefined` and `null`, like `x.a ?? fallback`: write it instead of `(x) => x.a ?? fallback`. It calls a function with the input: `get("a", f)` for `(x) => x.a ?? f(x)`.
- **Empty collections ([`riocuru/prefer-is-empty`](references/prefer-is-empty.md)).** Use `isEmpty` for zero elements and `not(isEmpty)` for at least one. Replace adjacent `size, eq(0)` with `isEmpty` and either `size, lt(0)` or `size, Boolean` with `not(isEmpty)`. Both `null` and `undefined` count as empty.
- **Keys and values ([`riocuru/prefer-keys-values`](references/prefer-keys-values.md)).** Use `keys` and `values` instead of `Object.keys` and `Object.values`. They return `[]` for `null`, list a `Map` or `Set`, and give array keys as numbers.
- **Lazy search ([`riocuru/prefer-lazy`](references/prefer-lazy.md)).** Optional, not in `recommended`. Consider `lazy` before costly, synchronous and side-effect-free transformations of a large collection when `first`, `find`, `some` or `every` can stop early. For locally declared async generators the rule suggests `lazyAsync`. On short lists it is slower. The warning has no autofix. Check that the installed Riocuru exports `lazy`.
- **Redundant lazy stages ([`riocuru/no-unnecessary-lazy`](references/no-unnecessary-lazy.md)).** Avoid duplicate wrappers, and `lazy` before stages which end with `Array.from` or `reduce`: every item is read, which is slower. Keep lazy evaluation for bounded reads and for generators whose items do not fit in memory.
- **Lazy compatibility ([`riocuru/no-incompatible-lazy`](references/no-incompatible-lazy.md)).** Use synchronous transformations after `lazy`, and `lazyAsync` for async callbacks, paginators and streams: it runs one item at a time. Materialize finite iterators before operations that require a collection, with `Array.from` after `lazy` and `Array.fromAsync` after `lazyAsync`. Both lazy checks report diagnostics without autofixes.
- **Fields from their own value ([`riocuru/prefer-evolve`](references/prefer-evolve.md)).** Use `evolve({ name: trim })` instead of `assign({ name: pipe(get("name"), trim) })`. `evolve` skips a missing field, while `assign` adds it: keep `assign` when the function gives a default value, and assert a required field first instead of relying on the function to throw. The warning has no autofix. `evolve` needs Riocuru 0.24.0 or later.
- **One field ([`riocuru/prefer-set`](references/prefer-set.md)).** Use `set("order.status", () => status)` for a nested update instead of an `assign` inside an `assign`, and `set("status", "paid")` for a literal. Keep `assign` for fields computed from the object and for several fields at once.
- **Collection counts ([`riocuru/prefer-size`](references/prefer-size.md)).** Use `eq(size, 1)` for exactly one match and `map(size)` to count each group. Only direct `length` selectors are flagged. Fields named `size`, explicit defaults and nested paths are allowed. Both `size(null)` and `size(undefined)` return zero.
- **Text of a value ([`riocuru/prefer-string`](references/prefer-string.md)).** Use `String` instead of `callProp("toString")`. `String(undefined)` is `"undefined"`: when the value can be missing, assert it first instead of relying on `callProp` to throw. Keep `callProp("toString", "hex")`.
- **Empty defaults ([`riocuru/no-empty-defaults-deep`](references/no-empty-defaults-deep.md)).** `defaultsDeep({})` fills nothing and only copies the object: drop the stage, or use the data. Apply `defaultsDeep(defaults)` as a stage, `pipe(data, defaultsDeep(defaults))`, not `defaultsDeep(defaults)(data)`.
- **Map instead of spreading the accumulator ([`riocuru/no-spread-accumulator`](references/no-spread-accumulator.md)):** the spread copies the accumulator at every item.
  - Bad: `reduce((acc, x) => [...acc, f(x)], [])` → Good: `map(f)`
  - Bad: `reduce((acc, x) => ({ ...acc, [x.k]: x.v }), {})` → Good: `pipe(map((x) => [x.k, x.v]), Object.fromEntries)`
- **Inverse filter (`riocuru/no-filter-not`):**
  - Bad: `filter(not(f))` → Good: `filterOut(f)`
  - Use `filterOut.deep(f)` for nested leaf properties instead of `filter.deep(not(f))`.
- **Flatten one level (`flatten`, `flatMap`):** like `Array.prototype.flat`, they spread array items only and keep a string, an object or a set whole. To gather the arrays under a field, write `flatMap(get("resources"))`.
- **When to use `scan`.** `scan(fn, initial)`, since riocuru 0.13.0, takes the arguments of `reduce` and returns an array with the accumulator of each item, for running totals: `scan((sum, n) => sum + n, 0)([1, 2, 3])` is `[1, 3, 6]`. The initial value is not in it.
- **When to use `transform` ([`riocuru/no-simple-transform`](references/no-simple-transform.md)).** `transform(transducer, initial)` sends one item at a time through every step, then adds it to a copy of `initial`, which sets the result: an array, a string, a set, a typed array, an object, or a sink with `write` such as a stream. Chain the steps with `compose(Transducer.filter(p), Transducer.map(f))`, never `pipe` ([`riocuru/no-transducer-pipe`](references/no-transducer-pipe.md)): a transducer wraps the reducer, so in `compose` the first one sees each item first, and in `pipe` the last one does. An array item adds its items to an array, a set or a typed array, like `concat`.
  - Use it when the results go somewhere other than a new array, `transform(Transducer.map(toLine), process.stdout)`, when the source is large or endless, such as an async generator, so that no array is built between the steps, or when each item must go through every step before the next one starts, with `Transducer.tryCatch` to drop the items that fail.
  - Otherwise, use the plain combinators: `map(f)`, not `transform(Transducer.map(f), [])`; `filter(p)`, not `transform(Transducer.filter(p), [])`; `pipe(values, flatten)`, not `transform(Transducer.passthrough, [])` on an object.

## 6. Comparisons & predicates

- **No comparison operators (`riocuru/no-strict-equality`):** `===`, `!==`, `<`, `<=`, `>` and `>=`. A comparison passed directly to `assert(...)` stays: `assert(index >= 0)`.
  - Bad: `x => f(x) === b` / `x => f(x) !== b` → Good: `eq(f, b)` / `not(eq(f, b))`
  - Bad: `x => f(x) <= b` / `x => f(x) > b` → Good: `lte(f, b)` / `gt(f, b)`
- **Compare two fields of one value with a function on each side.** Both functions receive the input, from riocuru 0.10.0. A comparison of two values is a stage, called with `()`: `gt(count, 0)()`.
  - Bad: `x => f(x) === g(x)` / `pipe(all([f, g]), ([a, b]) => eq(a, b)())` → Good: `eq(f, g)`
  - Bad: `x => f(x) < g(x)` → Good: `lt(f, g)`
  - `eq` is `===`, except that two dates are equal when their times are.
  - A single operand is the left one: `lt(10)` is `x => 10 < x`. Write `gt(10)` for `x => x < 10` and `lte(10)` for `x => x >= 10`, not `lt(identity, 10)` or `gte(identity, 10)` (`riocuru/no-strict-equality`).
- **Logical combinators (`riocuru/no-logical-operators`):** use `and` / `or` (`??` is allowed for nullish defaults, and `...(a && { b })` for a conditional spread in an object literal).
  - Bad: `x => f(x) && g(x)` / `x => f(x) || g(x)` → Good: `and(f, g)` / `or(f, g)`
- **Build the request before calling a function or method ([`riocuru/no-inline-call-argument`](references/no-inline-call-argument.md)).** Pass an available request directly to `pipe`. In a lazy pipeline, separate literal arguments from the call, as in `pipe(() => "debian/ssh.config", limaFile)`. If it depends on the previous result, build it in a separate stage. Keep conditional branches lazy with `switchCase(p, pipe(x => ({ x }), f), fallback)`. Split nested calls in `when` and `unless` actions into lazy stages, as in `when(Boolean, pipe(() => 82, encodeByte, wire.send))`. For callbacks in object properties, including nested objects, use `sign: pipe(data => ({ key, data }), signature)`. Pass standalone functions directly. For GruCloud clients, use the operation returned by the client factory, such as `client().modifyVpcAttribute`.
  - Bad: `pipe(() => client.receiveMessage({ QueueUrl }), readBody)()` → Good: `pipe({ QueueUrl }, client().receiveMessage, readBody)`
- **Negation (`riocuru/no-inline-negation`):**
  - Bad: `(a) => !f(a)` / `() => !a` → Good: `not(f)` / `not(() => a)`
- **Type and emptiness checks (`riocuru/no-typeof`):**
  - Bad: `typeof a === "string"` → Good: `isString(a)` (also `isFunction`, `isObject`, `isEmpty`)
  - Bad: `(a) => typeof a !== "object"` → Good: `not(isObject)`. `isObject` rejects `null` and accepts functions; `isString` accepts boxed strings. The types without a predicate, such as `typeof a === "bigint"`, are allowed.
- **Membership checks (`riocuru/no-manual-includes`):** keep the container an array or `Set` (`isIn` matches substrings on strings).
  - Bad: `(x) => [a, b].includes(x)` → Good: `isIn([a, b])`
  - Bad: `({ list, x }) => list.includes(x)` → Good: `({ list, x }) => pipe(x, isIn(list))`
  - Substring: `({ text, part }) => pipe(text, includes(part))`, or a helper, `const isPartOf = (text) => (part) => text.includes(part)`

## 7. Control flow & effects

- **No imperative control flow or `async`/`await` (`riocuru/no-imperative-control-flow`):** no `if`, `switch`, `try/catch`, `for`, `while`, `do..while`, `throw`, `async`, `await`. Use `switchCase`, `tap.if`, `tryCatch`, `map`/`map.series`/`map.pool`, and returned or rejected promises. A loop that contains a `yield` is allowed, and so is a function whose only statement is a `throw`, for an API that must fail at once.
  - Bad: `async x => g(await f(x))` → Good: `pipe(f, g)` when the caller accepts synchronous results too.
- **End every `switchCase` with a default ([`riocuru/no-switchcase-without-default`](references/no-switchcase-without-default.md)).** riocuru throws "Expected predicate/handler pairs and a fallback" when the stage is built without one. Write the fallback: `undefined` when that is intended, `identity` to pass the value on, or `when(p, f)` for a single condition.
- **Factor out duplicate curried calls in `switchCase` ([`riocuru/no-duplicate-switchcase-call`](references/no-duplicate-switchcase-call.md)).** When the condition does not depend on the pipeline input, compute the argument once and call `f` once instead of `switchCase(cond, f(a), f(b))`.
- **Wrap a single value ([`riocuru/prefer-obj-of`](references/prefer-obj-of.md)).** Use `objOf("x")` instead of `x => ({ x })` or `x => ({ id: x })`, and `pipe(objOf("x"), fn)` instead of `x => fn({ x })`.
- **Build independent fields from one input ([`riocuru/prefer-all`](references/prefer-all.md)).** Use `all` with `identity` for the original input, `get` for selected fields and named functions for transformations. Convert an eager field such as `algorithm: pipe(key, createSshReader, readSshText)` to the lazy resolver `algorithm: pipe(createSshReader, readSshText)` inside `all`.
- **Derive arguments from one input ([`riocuru/prefer-all-arguments`](references/prefer-all-arguments.md)).** Use `all({ text: identity, length: size })` before `save({ text, length })`. Curry fixed configuration separately.
- **Apply a value to a handler ([`riocuru/prefer-apply-to`](references/prefer-apply-to.md)).** Use `applyTo(x)` instead of `handler => handler(x)`, and `applyTo()` instead of `(f) => f()`, as in `when(isFunction, applyTo())`.
- **Constant branches as values ([`riocuru/prefer-constant-branch`](references/prefer-constant-branch.md)).** `switchCase`, `when`, and `unless` return a branch that is not a function as it is: write `switchCase(isUp, "UP", "DOWN")` and `unless(Boolean, "")`, not `() => "UP"` or `() => ""`. Keep the arrow for an array or an object, a new one at each call, and in `tryCatch`, which calls its handler.
- **No ternaries (`riocuru/no-ternary`):**
  - Bad: `f(a) ? a : b` → Good: `unless(f, () => b)`
- **Change the value on one branch only ([`riocuru/prefer-when-unless`](references/prefer-when-unless.md)).** Use `when(isString, callProp("trim"))` to transform matching values and `unless(Array.isArray, x => [x])` to transform the others. Only unary functions are flagged, since `switchCase` forwards every argument.
- **Keep continuations in the pipeline ([`riocuru/no-pipe-chain`](references/no-pipe-chain.md)).** Replace `.then()` and `.catch()` on any function or method call with pipeline stages and scoped `tryCatch`. Clean up with its third argument, `tryCatch(f, undefined, clean)`, not `.finally()` ([`riocuru/no-finally`](references/no-finally.md)). Start with the request data and pass the client operation as the next stage.
  - Bad: `client.createVpc(input).then(show)` → Good: `pipe(input, client().createVpc, show)`
  - Bad: `pipe(a, f).then(g)` → Good: `pipe(a, f, g)`
  - Bad: `pipe(a, f).catch(g)` → Good: `pipe(a, tryCatch(f, g))`
  - `tryCatch(f, (a, b) => ...)` passes the caught error as `a` and the tryer's input as `b`.
- **Wrap `console` side effects in `tap` (`riocuru/no-bare-console-stage`):**
  - Bad: `pipe(a, (b) => console.log(b), f)` → Good: `pipe(a, tap((b) => console.log(b)), f)`

## 8. Imports & platform APIs

- Import every helper by name from the single entry point: `import { pipe, all, assign, callProp, switchCase, tryCatch, tap } from "riocuru";`. A bundler keeps only the functions imported.
- Prefer native APIs (`new URL`, `URL.canParse`, `Object.fromEntries`, `Temporal`) and `callProp` string methods over regular expressions and `Date`.
- **Return promises, never block ([`riocuru/no-sync`](references/no-sync.md)).** A synchronous call such as `readFileSync` holds the event loop until it returns. Call the promise API, such as `readFile` from `node:fs/promises`, and return its promise from the stage: `pipe` waits for it.
  - Bad: `readFileSync(path)` → Good: `readFile(path)`

See [How to explain a rule](references/how-to-explain-a-rule.md) when writing or updating rule guides.
