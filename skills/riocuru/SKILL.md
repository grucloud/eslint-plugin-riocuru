---
name: riocuru
description: Write or review JavaScript built with riocuru pipelines (pipe, all, assign, switchCase, tryCatch, map, filter, get, when). Use for any code that imports riocuru, in any repo.
---

# riocuru pipelines

Apply this style across the entire repo — library modules, examples, helpers, and tests. Enforce it with `eslint-plugin-riocuru`, and run ESLint after each change: its messages say what to write instead.

```js
// eslint.config.js
import riocuru from "eslint-plugin-riocuru";

export default [...riocuru.configs.recommended];
```

## The essentials

1. **Data goes to `pipe`, and only to `pipe`.** Configure the other functions without data: `pipe(rows, filter(get("paid")), size)`, not `filter(rows, f)` or `filter(f)(rows)`.
2. **Start from the raw value.** `pipe(order, get("lines"), total)`, not `pipe(order.lines, total)` or `pipe(f(order), total)`.
3. **A first argument that is a function builds a pipeline** instead of running it. Name it after what it returns: `const activeEmails = pipe(filter(get("active")), pluck("email"));`. Run one without input with `pipe(f, g)()`.
4. **Pass a stage, not an arrow that forwards to it:** `trim`, not `(text) => text.trim()`, and `pipe(f, g)`, not `(x) => g(f(x))`.
5. **Curry fixed configuration first:** `const joinIn = (file) => (dir) => join(dir, file);`.
6. **No `let`, `if`, ternary, loop, `try`, `async`, `await`, `throw` or class.** `pipe` waits for promises.
7. **Never rely on a stage to throw on a missing value.** Most helpers accept one: check a required value first, with `tap((x) => { assert(x, "x is required"); })`.

## Common replacements

| Instead of | Write |
| --- | --- |
| `if (p(x)) …` with several cases | `switchCase(p, f, q, g, fallback)`, always with a fallback |
| a change on one branch only | `when(p, f)` / `unless(p, f)` |
| `try` / `catch` / `finally` | `tryCatch(f, recover, cleanup)` |
| `a && b`, `a \|\| b`, `!a` | `and(f, g)`, `or(f, g)`, `not(f)` |
| `(x) => x.a === 1`, `(x) => x.a < 10` | `eq(get("a"), 1)`, `lt(get("a"), 10)` |
| `(x) => x.a?.b ?? c` | `get("a.b", c)` |
| `map(get("a"))` | `pluck("a")` |
| `(x) => ({ ...x, b: f(x) })` | `assign({ b: f })` |
| `(x) => ({ ...x, a: f(x.a) })` | `evolve({ a: f })`, which skips a missing field |
| a nested copy to change one field | `set("a.b", value)` |
| `(x) => ({ a: x.a, b: x.b })` | `pick(["a", "b"])` |
| an object built from one input | `all({ a: f, b: g })` |
| `Promise.all(xs.map(f))` | `map(f)`, `map.pool(10, f)` to limit it, `map.series(f)` for one at a time |
| a loop for effects | `forEach(f)` / `forEach.series(f)` |
| `[...new Set(xs)]` | `uniq` |
| `(x) => x.method(a)` | the helper (`split(":")`, `includes("a")`), else `callProp("method", a)` |
| `(x) => { log(x); return x; }` | `tap(log)` |

`lt(10)` with one operand is `10 < x`: write `gt(10)` for `x < 10`.

## Guides

Read only the guide for the code at hand.

| Read | When you |
| --- | --- |
| [Data first](guides/data-first.md) | start, compose or nest pipelines |
| [Function design and currying](guides/functions.md) | define a helper, a factory or its parameters |
| [Immutability and objects](guides/objects.md) | update, pick or omit fields, or share state |
| [Stages and lookups](guides/stages.md) | call methods, read dynamic keys or build strings |
| [Collections](guides/collections.md) | search, sort, group, reduce or stream items, or use `lazy` or `transform` |
| [Comparisons and predicates](guides/comparisons.md) | compare values, test types or combine conditions |
| [Control flow and effects](guides/control-flow.md) | branch, recover from errors, clean up or log |
| [Imports and platform APIs](guides/platform.md) | choose between riocuru and a native API |

For an ESLint message, open `references/<rule-name>.md`, without the `riocuru/` prefix. If it does not exist, find the rule in the [rule index](guides/rule-index.md), which lists every rule with a bad and a good example.

See [How to explain a rule](references/how-to-explain-a-rule.md) when writing or updating rule guides.
