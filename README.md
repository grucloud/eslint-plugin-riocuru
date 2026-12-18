# @grucloud/eslint-plugin-rubico

ESLint rules for writing data-first JavaScript with [Rubico](https://rubico.land/) pipelines, aligned with the [GruCloud Rubico skill](skills/rubico/SKILL.md).

## Install

```sh
pnpm add -D @grucloud/eslint-plugin-rubico eslint
```

## Usage (ESLint 9+ Flat Config)

```js
// eslint.config.js
import rubico from "@grucloud/eslint-plugin-rubico";

export default [
  ...rubico.configs.recommended,
];
```

## Rubico agent skill

The [Rubico skill](skills/rubico/SKILL.md) explains the recommended rules with [Bad and Good examples](skills/rubico/references/). Install it for your coding agent with the Skills CLI.

```sh
npx skills add grucloud/eslint-plugin-rubico --skill rubico
```

For development, link the skill from the root of this checkout so local edits take effect immediately.

```sh
mkdir -p ~/.agents/skills ~/.claude/skills
ln -s "$PWD/skills/rubico" ~/.agents/skills/rubico
ln -s "$PWD/skills/rubico" ~/.claude/skills/rubico
```

## Rules (`rubico/recommended`)

| Rule | Description | Example caught | Preferred |
| --- | --- | --- | --- |
| `rubico/no-eager-combinator` | Pass eager data only to `pipe`, even for one operation | `map(rows, f)` / `get(user, "id")` | `pipe(rows, map(f))` / `pipe(user, get("id"))` |
| `rubico/no-eager-computed-pipe` | Disallow computed inputs including constructors, arithmetic, property reads, nested computed values and adjacent single-use temporaries in eager `pipe(data, ...)` (exempts `Promise.resolve(...)`, `process.env`, and `process.argv`) | `pipe(fetch(url), callProp("json"))` / `pipe(node.body.properties, ...)` | `pipe(url, fetch, callProp("json"))` / `pipe(node, get("body.properties"), ...)` |
| `rubico/no-eager-function-pipe` | Disallow eager `pipe(fn, [...])` where the first argument is a function (composes instead of running) | `pipe(getResponse, [respond])` | `pipe(getResponse, respond)()` |
| `rubico/no-flatten` | Disallow Rubico `flatten` (splits strings into characters) | `flatten(args)` | `flatMap((x) => ["--flag", x])` |
| `rubico/no-data-last-combinator` | Disallow data-last calls to Rubico combinators (`fn(cfg)(data)`) while allowing zero-arg `pipe(...)()` | `switchCase([...])(data)` | `pipe(data, switchCase([...]))` |
| `rubico/no-object-assign-mutation` | Disallow in-place `Object.assign(target, ...)` mutation (except `new Error(...)`) | `Object.assign(state, { ready: true })` | `assign({ ready: () => true })` |
| `rubico/no-imperative-control-flow` | Disallow `if`, `switch`, `try/catch`, `for`, `while`, `throw`, `async`, and `await` | `if (ok) return x;` / `try { ... } catch (e) {}` | `switchCase` / `tap.if` / `tryCatch` / returned promises |
| [`rubico/no-inline-method-argument`](skills/rubico/references/no-inline-method-argument.md) | Separate object or array construction from a captured method call | `pipe(id => JSON.stringify({ id }))` | `pipe(id => ({ id }), JSON.stringify)` |
| `rubico/no-inline-negation` | Disallow inline negation arrows (`=> !...`) | `() => !allowedOrigin` | `not(() => allowedOrigin)` |
| `rubico/no-logical-operators` | Disallow inline `&&` and `||` (allows `??` defaults) | `a && b` / `a \|\| b` | `and([a, b])` / `or([a, b])` |
| [`rubico/no-manual-omit`](skills/rubico/references/no-manual-omit.md) | Use `omit` when returning the remaining fields unchanged | `({ id, ...row }) => row` | `omit(["id"])` |
| [`rubico/no-manual-pick`](skills/rubico/references/no-manual-pick.md) | Select unchanged fields and add one fixed value | `({ ReceiptHandle }) => ({ QueueUrl, ReceiptHandle })` | `all({ ReceiptHandle: get("ReceiptHandle"), QueueUrl })` |
| [`rubico/no-manual-spread-assign`](skills/rubico/references/no-manual-spread-assign.md) | Update a record while retaining its other fields | `x => ({ ...x, status: "sent" })` | `assign({ status: "sent" })` |
| `rubico/no-map-get` | Prefer `pluck(path)` over `map(get(path))` | `map(get("name"))` | `pluck("name")` |
| `rubico/no-map-tap` | Prefer `forEach(run)` over `map(tap(run))` | `map(tap(run))` | `forEach(run)` |
| `rubico/no-method-wrapper` | Prefer `callProp` for method wrappers, including comparisons with fixed values | `(reader) => reader.cancel()` | `callProp("cancel")` |
| [`rubico/no-switchcase-without-default`](skills/rubico/references/no-switchcase-without-default.md) | End a `switchCase` array with a default, its last element | `switchCase([isAdmin, grant])` | `switchCase([isAdmin, grant, deny])` |
| [`rubico/no-sync`](skills/rubico/references/no-sync.md) | Disallow calls to synchronous functions such as `readFileSync`: they block the event loop | `readFileSync(path)` | `readFile(path)` |
| `rubico/no-ternary` | Disallow ternary expressions (`? :`) | `ok ? a : b` | `switchCase([ok, a, b])` |
| `rubico/no-block-arrow` | Disallow block-bodied arrow functions (`=> { ... }`) | `(x) => { const y = f(x); return g(y); }` | `pipe(f, g)` |
| `rubico/no-passthrough-wrapper` | Remove redundant forwarding arrows, built-ins such as `Array.from` included. Preserve receivers and argument adapters such as `map(x => parseInt(x))`. `() => f()` as the first stage of `pipe(...)()` is redundant too | `(text) => normalize(text)` | `normalize` |
| `rubico/no-strict-equality` | Disallow inline `===`, `!==`, `<`, `<=`, `>` and `>=` | `x === "valid"` / `x.count <= 10` | `eq(identity, "valid")` / `lte(get("count"), 10)` |
| `rubico/no-destructure-pipe-wrapper` | Disallow `({ x }) => pipe(x, ...)` wrappers, unless a stage reads `x` from the scope | `({ res }) => pipe(res, send)` | `pipe(get("res"), send)` |
| `rubico/no-destructure-call` | Disallow `({ x }) => fn(x)` and `({ x }) => fn(x.y)` wrappers | `({ onRenew: notify }) => checkAndRenew(notify)` | `pipe(get("onRenew"), checkAndRenew)` |
| `rubico/no-dynamic-bracket-lookup` | Disallow `(key) => obj[key]` and `(obj) => obj[key]` dynamic bracket lookups | `(env) => process.env[env]` | `pipe(process.env, get([env]))` |
| `rubico/no-manual-includes` | Prefer `isIn([...])` over `(x) => [...].includes(x)` | `(status) => ["valid", "ready"].includes(status)` | `isIn(["valid", "ready"])` |
| `rubico/no-redundant-pipe-forward` | Disallow forwarding the whole parameter unchanged into `pipe(...)` | `(x) => pipe(x, a, b)` | `pipe(a, b)` |
| `rubico/no-template-prepend-append` | Prefer `prepend(...)` and `append(...)` over prefix/suffix template arrows | ``(name) => `  ${name}` `` / ``(name) => `${name}.js` `` | `prepend("  ")` / `append(".js")` |
| [`rubico/no-pipe-chain`](skills/rubico/references/no-pipe-chain.md) | Disallow `.then()` and `.catch()` on call results. Allow `.finally()` for cleanup | `pipe(data, run).catch(onError)` | `pipe(data, tryCatch(run, onError))` |
| `rubico/no-callprop-collection` | Prefer Rubico collection combinators over `callProp(...)` | `callProp("map", fn)` | `map(fn)` |
| `rubico/no-selector-param` | Disallow selector parameter as first stage of `pipe(...)` | `(idOf) => pipe([idOf, getRow])` | `pipe(get("id"), getRow)` |
| [`rubico/no-spread-accumulator`](skills/rubico/references/no-spread-accumulator.md) | Disallow reduce rebuilding a spread accumulator | `reduce((acc, x) => [...acc, f(x)], [])` / `reduce((acc, x) => ({ ...acc, [x.k]: x.v }), {})` | `map(f)` / `pipe(map((x) => [x.k, x.v]), Object.fromEntries)` |
| `rubico/no-two-fn-comparison` | Disallow functions on both sides of `eq`/`gt`/`gte`/`lt`/`lte` | `eq(get("a"), get("b"))` | Read values first, then compare |
| `rubico/no-nested-call-arrow` | Disallow `(x) => outer(inner(x))` nested call arrows | `(x) => outer(inner(x))` | `pipe(inner, outer)` |
| `rubico/no-mutable-binding` | Disallow mutable `let` and `var` declarations | `let count = 0` | Flow values through `pipe`, `assign`, or `all` |
| `rubico/no-bare-console-stage` | Disallow bare console methods and logging arrows inside `pipe(...)` stages | `pipe(data, (v) => console.log(v), next)` | `tap((v) => console.log(v))` |
| [`rubico/no-nested-curried-call`](skills/rubico/references/no-nested-curried-call.md) | Pipe a value into a configured function instead of nesting the call | `respond(res, 500)(errorXml(error))` | `pipe(error, errorXml, respond(res, 500))` |
| [`rubico/no-compose-data`](skills/rubico/references/no-compose-data.md) | Keep compose for stacking wrappers; data and data stages go through pipe | `compose(x, f, g)` / `compose(map(f), filter(p))` | `pipe(x, g, f)` / `pipe(filter(p), map(f))` |
| [`rubico/no-computed-callprop-argument`](skills/rubico/references/no-computed-callprop-argument.md) | Resolve calls before configuring `callProp`, including nested calls in options and arrays. Simple arithmetic is allowed | `pipe(res, callProp("end", encode(body)))` | `pipe(body, encode, end(res))` |
| `rubico/no-consecutive-collection-stages` | Combine adjacent pure, order-independent unary `map`/`filter`/`some`/`every` stages into single-pass pipelines | `[map(f), map(g)]` / `[filter(f), filter(g)]` | `map(pipe(f, g))` / `filter(and([f, g]))` |
| [`rubico/no-empty-defaults-deep`](skills/rubico/references/no-empty-defaults-deep.md) | Drop `defaultsDeep` with empty defaults, which only copies the object | `pipe([() => props, defaultsDeep({})])()` | `props` |
| `rubico/no-filter-not` | Prefer `filterOut(f)` over `filter(not(f))` | `filter(not(isEmpty))` | `filterOut(isEmpty)` |
| `rubico/no-method-chain` | Prefer `pipe(..., callProp("method", ...))` over chained transform methods | `f(a).split("/").join("-")` / `[a, b].join(".")` | `pipe(f, callProp("split", "/"), callProp("join", "-"))` |
| `rubico/no-typeof` | Disallow `typeof` checks, naming the Rubico predicate for `"string"`, `"function"` and `"object"` | `typeof x === "string"` / `(x) => typeof x !== "object"` | `isString(x)` / `not(isObject)` |
| [`rubico/prefer-find`](skills/rubico/references/prefer-find.md) | Take the first match with `find` | `pipe(filter(p), first)` / `xs.filter(p)[0]` | `find(p)` |
| [`rubico/prefer-find-index`](skills/rubico/references/prefer-find-index.md) | Use Rubico `findIndex` for an index, and `some` for a `findIndex` compared with `-1` | `xs.findIndex(p) !== -1` | `pipe(xs, some(p))` |
| [`rubico/prefer-first-last`](skills/rubico/references/prefer-first-last.md) | Select the first or last element with a named Rubico stage | `get(0)` / `callProp("at", -1)` | `first` / `last` |
| [`rubico/prefer-get`](skills/rubico/references/prefer-get.md) | Read a field with `get`, and merge adjacent `get` stages | `(x) => x.a.b` / `pipe(get("a"), get("b"))` / `(x) => f(x.a)` | `get("a.b")` / `pipe(get("a"), f)` |
| [`rubico/prefer-is-empty`](skills/rubico/references/prefer-is-empty.md) | Test whether a collection is empty | `eq(size, 0)` / `gt(get("length"), 0)` / `xs.length === 0` / `!xs.length` | `isEmpty` / `not(isEmpty)` / `isEmpty(xs)` |
| [`rubico/prefer-keys-values`](skills/rubico/references/prefer-keys-values.md) | Read keys and values with Rubico | `Object.keys(o)` / `map(Object.values)` | `keys(o)` / `map(values)` |
| [`rubico/prefer-set`](skills/rubico/references/prefer-set.md) | Update one field with `set`: a nested update, or a literal | `assign({ order: pipe(get("order"), assign({ status: () => s })) })` | `set("order.status", () => s)` |
| [`rubico/prefer-size`](skills/rubico/references/prefer-size.md) | Use Rubico `size` to count a collection | `eq(get("length"), 1)` / `items => items.length` | `eq(size, 1)` / `size` |
| [`rubico/prefer-variadic-pipe`](skills/rubico/references/prefer-variadic-pipe.md) | Pass stages as separate arguments | `pipe([f, g])` / `pipe(data, [f, g])` | `pipe(f, g)` / `pipe(data, f, g)` |
| [`rubico/prefer-when-unless`](skills/rubico/references/prefer-when-unless.md) | Transform a value on one branch and pass it through on the other | `switchCase([isString, trim, identity])` | `when(isString, trim)` |

## Calling conventions

Rubico 2.24.0 supports both variadic and array pipelines. The recommended config enables `rubico/prefer-variadic-pipe`. Set it to `"off"` to retain bracketed stages while keeping other checks.

Use `pipe(rows, map(f))` to run a stage. Both `map(f)` and `pipe(map(f))` define reusable stages. The eager-call rule distinguishes configuration such as `get("port", 80)`, `map.pool(4, f)` and `tryCatch(read, recover)` from calls with data. Where overloads are ambiguous, linting uses the visible argument shapes. For example, `get(record, path)` may need manual review.

The combinator checks recognize Rubico imports, destructured helpers and unbound names used in standalone examples. They skip unrelated local bindings. The collection rule cannot establish purity for arbitrary external callbacks. Keep separate stages whenever the callback needs its index, the original collection, or a particular execution order.

## License

MIT
