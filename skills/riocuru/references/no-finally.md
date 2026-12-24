# Clean up with `tryCatch` (`riocuru/no-finally`)

Pass the cleanup as the third argument of `tryCatch` instead of chaining `.finally()`. Pass `undefined` as the second argument when there is nothing to recover: the original error continues after the cleanup.

## Formal patterns

| Bad | Good |
| --- | --- |
| `pipe(a, f, g).finally(clean)` | `pipe(a, tryCatch(pipe(f, g), undefined, clean))` |
| `(a) => pipe(a, f).finally(clean)` | `tryCatch(f, undefined, clean)` |
| `pipe(a, tryCatch(f, recover)).finally(clean)` | `pipe(a, tryCatch(f, recover, clean))` |

## Why this rule exists

`.finally()` exists only on promises. When every stage is synchronous, `pipe(a, f)` returns a plain value and `.finally` is not a function. A composed `pipe(f, g)` returns a function, so `.finally()` on it always throws. A synchronous throw skips the cleanup too, because `.finally()` is never reached.

`tryCatch(attempt, recover, cleanup)` runs the cleanup once in each case: result or error, synchronous or not.

## Close a file after reading it

**Bad**

```js
pipe(file, read).finally(close);
```

**Good**

```js
pipe(file, tryCatch(read, undefined, close));
```

`close` receives `file`, the input of `tryCatch`.

## Scope

The rule reports a call to `finally` on any receiver, including a named promise, an optional call and static bracket access such as `run()["finally"](clean)`. It also reports `callProp("finally", clean)`: `pipe` awaits the promise before the stage, which then has no `finally` to call.

[`riocuru/no-imperative-control-flow`](no-imperative-control-flow.md) reports `try { … } finally { … }`, with the same `tryCatch` replacement. Dynamic keys and property reads such as `run().finally` are left alone. The check is syntactic and can match a non-Promise API with this method name. There is no automatic fix: the cleanup receives an argument in `tryCatch` and none in `.finally()`, so check a cleanup with an optional parameter.
