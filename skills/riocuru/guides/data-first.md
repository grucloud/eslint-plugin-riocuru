# Data first

**Pass stages as separate arguments ([`riocuru/prefer-variadic-pipe`](../references/prefer-variadic-pipe.md)).** `pipe(f, g)` composes functions and `pipe(data, f, g)` runs immediately for non-function data. `pipe`, `compose`, `switchCase`, `and` and `or` throw on an array of stages, cases or tests. Arrays that represent data, paths or configuration stay arrays.

**Only `pipe` takes eager data.** See [`riocuru/no-eager-combinator`](../references/no-eager-combinator.md). Pass the raw input to `pipe` and configure the other combinators as stages. Keep the pipeline even for one operation so you can insert a `tap`, set a breakpoint in its callback, or add a stage without rewriting the call.

- **Execute now.** Bad: `map(rows, f)` or `map(f)(rows)` → Good: `pipe(rows, map(f))`
- **Define a reusable stage.** Configure the stages without data, name the result after what it returns, and place it in any pipeline:

  ```js
  const activeEmails = pipe(filter(get("active")), pluck("email"));

  pipe(users, activeEmails, sendNewsletter);
  pipe(team, get("members"), activeEmails, notifyAll);
  ```

  One configured combinator is already a stage: `const emails = pluck("email")`.

- **Raw input first (`riocuru/no-eager-computed-pipe`)** ([details](../references/no-eager-computed-pipe.md)): start eager `pipe` from the raw value (`a`), not a computed call, constructor, arithmetic expression, template interpolation, indexed lookup, member access, `undefined`, or an object with computed fields. Exempts `Promise.resolve(a)`, `process.env`, and `process.argv`.
  - Bad: `pipe(f(a), g)` → Good: `pipe(a, f, g)`
  - Bad: `pipe(a.b, f)` → Good: `pipe(a, get("b"), f)`
  - Bad: `pipe(a[b], f)` → Good: `pipe(a, get([b]), f)`. Keep `callProp("at", b)` for a negative index counted from the end.
  - Bad: ``pipe(`${a}b`, f)`` → Good: `pipe(a, append("b"), f)`
  - Bad: `pipe({ b: f(a) }, g)` → Good: `pipe(a, all({ b: f }), g)`
  - Bad: `pipe(undefined, f, g)` → Good: `pipe(f, g)()`
- **`pipe` for data, `compose` for wrappers ([`riocuru/no-compose-data`](../references/no-compose-data.md)):** `compose(f, g)` is `pipe(g, f)`. Keep `compose` to stack functions that take a handler and return one, such as `const adminJson = compose(admin, withBody)`.
  - Bad: `compose(map(f), filter(p))` → Good: `pipe(filter(p), map(f))`
  - Bad: `compose(x, f, g)` or `compose(f, g, x)` → Good: `pipe(x, g, f)`
- **No function as eager pipe input (`riocuru/no-eager-function-pipe`)** ([details](../references/no-eager-function-pipe.md)): riocuru throws on `pipe(f, [g])`, a form written to run `f` then `g`, or to pass `f` to `g`.
  - Bad: `pipe(f, [g])` → Good: `pipe(f, g)()` (to run `f()` then `g`) or `g(f)` (to pass the function `f` itself into `g`)
- **Data-first combinators (`riocuru/no-data-last-combinator`):** feed data through `pipe` instead of `combinator(cfg)(a)`. Zero-arg `pipe(f, g)()` is allowed.
  - Bad: `switchCase(f, g, h)(a)` → Good: `pipe(a, switchCase(f, g, h))`
  - Bad: `filter(f)(a)` → Good: `pipe(a, filter(f))`
- **No nested curried calls ([`riocuru/no-nested-curried-call`](../references/no-nested-curried-call.md)):** pipe the result of a call, or an object built from the input, into a configured function: `pipe(all({ status: 200, body: identity }), sendJson(res))`, not `(body) => sendJson(res)({ status: 200, body })`.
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
